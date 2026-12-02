import {
  type Acquisition,
  passageContentHash,
  quotedTextHash,
  sliceCodePoints,
  type Ulid,
} from "@risewise/core";
import { hashBytes } from "@risewise/ingestion";
import {
  memoryPassageIndex,
  type PassageIndex,
  type PdfPageSnapshot,
  type SearchMatch,
  searchPassages,
  segmentPdfByPage,
} from "@risewise/passages";
import {
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  buildWhyTrace,
  createAnchorReference,
  createEvidenceRelationship,
  createInquiry,
  createProposition,
  executeReasoningRun,
  getRun,
  type Origin,
  type ReasoningRun,
  type RecordRef,
  stageRecordsOf,
  TarkaRuleViolation,
} from "@risewise/tarka-core";
import { describe, expect, it } from "vitest";
import {
  ANUDATTA,
  ASTRAL,
  acquire,
  buildPdf,
  GA,
  id,
  KA,
  KHA,
  NFD_E,
  newId,
  now,
  UDATTA,
  WORKSPACE_A,
  WORKSPACE_B,
} from "../../passages/test/helpers.js";
import { testDeps } from "../../tarka-core/test/helpers.js";
import {
  evidenceAnchorFromSearchMatch,
  memoryAcquisitionRecords,
  passageIndexSourceReader,
  WorkbenchError,
  type WorkbenchErrorCode,
} from "../src/index.js";

// --- fixture: two private PDFs, one per workspace ------------------------------------------

const SENTENCE = [
  "The ",
  "record ",
  "states ",
  "that ",
  "the ",
  "treaty ",
  "was ",
  "ratified ",
  "in ",
  "1648.",
];
const SOURCE_TEXT = SENTENCE.join("");
const QUOTE = "the treaty was ratified in 1648.";
/** Synthetic Devanagari with Vedic accents (not a quotation of any source). */
const VEDIC = [KA, UDATTA, KHA, ANUDATTA, GA];
const VEDIC_TEXT = VEDIC.join("");
/** Astral (non-BMP) and decomposed (NFD) code points: code-point offsets ≠ UTF-16 offsets, no normalisation. */
const MIXED = [ASTRAL, NFD_E, KA, UDATTA];
const MIXED_TEXT = MIXED.join("");
const PAGES = [{ lines: [SENTENCE] }, { lines: [VEDIC] }, { lines: [MIXED] }];
const USER: Origin = { actorType: "USER", agentId: id(1) };

async function world() {
  const index = memoryPassageIndex();
  const acquisitions = memoryAcquisitionRecords();
  const ingest = async (workspaceId: Ulid, sourceId: Ulid) => {
    const { outcome, blobStore } = await acquire(PAGES, workspaceId, sourceId);
    const bundle = segmentPdfByPage(outcome, sourceId, { newId, now, segmenterAgentId: id(5) });
    index.add(bundle);
    acquisitions.register(outcome);
    return { outcome, bundle, blobStore };
  };
  const a = await ingest(WORKSPACE_A, id(3));
  const b = await ingest(WORKSPACE_B, id(4));
  const reader = passageIndexSourceReader(index, acquisitions);
  return { index, acquisitions, reader, a, b };
}

function match(
  index: ReturnType<typeof memoryPassageIndex>,
  workspaceId: Ulid,
  query: string,
): SearchMatch {
  const response = searchPassages(index, workspaceId, query);
  if (response.outcome !== "MATCHES") throw new Error(`no match for ${query}`);
  const m = response.matches[0];
  if (m === undefined) throw new Error("no match");
  return m;
}

function expectWorkbench(fn: () => unknown, code: WorkbenchErrorCode) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(WorkbenchError);
    expect((e as WorkbenchError).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

const pageOne = (bundle: PdfPageSnapshot) => {
  const p = bundle.passages[0];
  if (p === undefined || p.text.contentState !== "STORED") throw new Error("page 1 passage");
  return p as typeof p & { text: { contentState: "STORED"; original: string } };
};

// --- adapter ---------------------------------------------------------------------------------

describe("PassageIndex → RunSourceReader adapter", () => {
  it("returns the indexed snapshot and its passages exactly, within the workspace", async () => {
    const w = await world();
    const ctx = w.reader.snapshotContext(WORKSPACE_A, w.a.bundle.snapshot.id);
    expect(ctx?.snapshot).toEqual(w.a.bundle.snapshot);
    expect([...(ctx?.passages.values() ?? [])]).toEqual(w.a.bundle.passages);
    expect(pageOne(w.a.bundle).text.original).toBe(SOURCE_TEXT);
    expect(w.a.bundle.passages[1]?.text).toMatchObject({ original: VEDIC_TEXT });
    expect(pageOne(w.a.bundle).text.contentHash).toBe(passageContentHash(SOURCE_TEXT));
  });

  it("returns the recorded M2 Acquisition, whose file SHA-256 is the PDF's", async () => {
    const w = await world();
    const acq = w.reader.acquisition(
      WORKSPACE_A,
      w.a.bundle.segmentation.acquisitionId,
    ) as Acquisition;
    expect(acq).toEqual(w.a.outcome.acquisition);
    expect(acq.manifest.files[0]?.sha256).toBe(hashBytes(buildPdf(PAGES)));
    expect(acq.manifest.files[0]?.sha256).toBe(w.a.bundle.segmentation.pdfSha256);
  });

  it("never returns another workspace's snapshot, acquisition or source context", async () => {
    const w = await world();
    expect(w.reader.snapshotContext(WORKSPACE_A, w.b.bundle.snapshot.id)).toBeUndefined();
    expect(
      w.reader.acquisition(WORKSPACE_A, w.b.bundle.segmentation.acquisitionId),
    ).toBeUndefined();
    expect(w.reader.sourceContext(WORKSPACE_A, w.b.bundle.snapshot.id)).toBeUndefined();
    expect(w.reader.snapshotContext(WORKSPACE_B, w.b.bundle.snapshot.id)?.snapshot.id).toBe(
      w.b.bundle.snapshot.id,
    );
  });

  it("reports an unregistered acquisition or unknown snapshot as missing, never reconstructing them", async () => {
    const index = memoryPassageIndex();
    const { outcome } = await acquire(PAGES, WORKSPACE_A, id(3));
    const bundle = segmentPdfByPage(outcome, id(3), { newId, now, segmenterAgentId: id(5) });
    index.add(bundle);
    const reader = passageIndexSourceReader(index, memoryAcquisitionRecords());
    expect(reader.acquisition(WORKSPACE_A, bundle.segmentation.acquisitionId)).toBeUndefined();
    expect(reader.snapshotContext(WORKSPACE_A, id(999))).toBeUndefined();
    expect(
      reader.snapshotContext(WORKSPACE_A, bundle.snapshot.id)?.passages.get(id(998)),
    ).toBeUndefined();
  });

  it("refuses a recorded acquisition that does not contain the snapshot's PDF SHA-256", async () => {
    const index = memoryPassageIndex();
    const acquisitions = memoryAcquisitionRecords();
    const { outcome } = await acquire(PAGES, WORKSPACE_A, id(3));
    const bundle = segmentPdfByPage(outcome, id(3), { newId, now, segmenterAgentId: id(5) });
    index.add(bundle);
    const tampered = structuredClone(outcome);
    (tampered.acquisition.manifest.files[0] as { sha256: string }).sha256 = "0".repeat(64);
    acquisitions.register(tampered);
    expectWorkbench(
      () =>
        passageIndexSourceReader(index, acquisitions).acquisition(
          WORKSPACE_A,
          bundle.segmentation.acquisitionId,
        ),
      "PROVENANCE_MISMATCH",
    );
    expectWorkbench(() => acquisitions.register(outcome), "CONFLICTING_RECORD");
  });

  it("stays workspace-scoped and copy-safe even over an index that leaks or shares records", async () => {
    const w = await world();
    const all = [...w.index.snapshotsIn(WORKSPACE_A), ...w.index.snapshotsIn(WORKSPACE_B)];
    // A defective index: ignores the workspace and hands out the same live objects every time.
    const leaky: PassageIndex = { snapshotsIn: () => all };
    const reader = passageIndexSourceReader(leaky, w.acquisitions);
    expect(reader.snapshotContext(WORKSPACE_A, w.b.bundle.snapshot.id)).toBeUndefined();
    expect(reader.sourceContext(WORKSPACE_A, w.b.bundle.snapshot.id)).toBeUndefined();
    const mB = match(w.index, WORKSPACE_B, QUOTE);
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(leaky, {
          workspaceId: WORKSPACE_A,
          match: { ...mB, rights: { ...mB.rights, workspaceId: WORKSPACE_A } },
          occurrence: 0,
        }),
      "STALE_MATCH",
    );
    const before = structuredClone(all);
    const ctx = reader.snapshotContext(WORKSPACE_A, w.a.bundle.snapshot.id);
    const src = reader.sourceContext(WORKSPACE_A, w.a.bundle.snapshot.id);
    if (ctx === undefined || src === undefined) throw new Error("context");
    (ctx.snapshot.passageOrder as Ulid[]).reverse();
    (src.segmentation as { pdfSha256: string }).pdfSha256 = "0".repeat(64);
    expect(all).toEqual(before);
  });

  it("registers only private-research acquisitions and keeps identical re-registration idempotent", async () => {
    const { outcome } = await acquire(PAGES, WORKSPACE_A, id(3));
    const records = memoryAcquisitionRecords();
    const official = {
      ...outcome,
      context: { ...outcome.context, corpus: "OFFICIAL" },
    } as unknown as typeof outcome;
    expectWorkbench(() => records.register(official), "NOT_PRIVATE_RESEARCH");
    expect(records.get(WORKSPACE_A, outcome.acquisition.id)).toBeUndefined();
    records.register(outcome);
    records.register(structuredClone(outcome));
    expect(records.get(WORKSPACE_A, outcome.acquisition.id)).toEqual(outcome.acquisition);
    expect(records.get(WORKSPACE_B, outcome.acquisition.id)).toBeUndefined();
    const moved = { ...outcome, context: { ...outcome.context, workspaceId: WORKSPACE_B } };
    expectWorkbench(() => records.register(moved), "CONFLICTING_RECORD");
  });

  it("preserves rights metadata exactly as recorded", async () => {
    const w = await world();
    expect(w.reader.sourceContext(WORKSPACE_A, w.a.bundle.snapshot.id)).toEqual({
      workspaceId: WORKSPACE_A,
      sourceId: w.a.bundle.sourceId,
      snapshotId: w.a.bundle.snapshot.id,
      rightsAttestation: w.a.bundle.rightsAttestation,
      segmentation: w.a.bundle.segmentation,
    });
    expect(match(w.index, WORKSPACE_A, QUOTE).rights).toEqual({
      pathway: "USER_SUPPLIED",
      workspaceId: WORKSPACE_A,
      accessInWorkspace: "INTERNAL_USE_ONLY",
      licence: "USER_ATTESTED_UNVERIFIED",
      sharedOrPublicUse: "NOT_PERMITTED",
    });
  });

  it("is deterministic and leaves M2/M3 records unchanged", async () => {
    const w = await world();
    const before = {
      indexA: w.index.snapshotsIn(WORKSPACE_A),
      acq: w.acquisitions.get(WORKSPACE_A, w.a.outcome.acquisition.id),
    };
    const read = () => [
      w.reader.snapshotContext(WORKSPACE_A, w.a.bundle.snapshot.id),
      w.reader.acquisition(WORKSPACE_A, w.a.outcome.acquisition.id),
      w.reader.sourceContext(WORKSPACE_A, w.a.bundle.snapshot.id),
    ];
    expect(read()).toEqual(read());
    const ctx = w.reader.snapshotContext(WORKSPACE_A, w.a.bundle.snapshot.id);
    if (ctx === undefined) throw new Error("context");
    (ctx.snapshot.passageOrder as Ulid[]).reverse();
    expect(w.index.snapshotsIn(WORKSPACE_A)).toEqual(before.indexA);
    expect(w.acquisitions.get(WORKSPACE_A, w.a.outcome.acquisition.id)).toEqual(before.acq);
  });
});

// --- SearchMatch → EvidenceAnchor ---------------------------------------------------------

describe("SearchMatch → EvidenceAnchor", () => {
  it("converts the exact occurrence: code-point span, recorded contentHash, canonical quotedTextHash, VERBATIM", async () => {
    const w = await world();
    const m = match(w.index, WORKSPACE_A, QUOTE);
    const result = evidenceAnchorFromSearchMatch(w.index, {
      workspaceId: WORKSPACE_A,
      match: m,
      occurrence: 0,
    });
    const passage = pageOne(w.a.bundle);
    const start = [...SOURCE_TEXT].length - [...QUOTE].length;
    expect(m.occurrences[0]).toMatchObject({ start, end: [...SOURCE_TEXT].length });
    expect(result).toEqual({
      anchor: {
        snapshotId: w.a.bundle.snapshot.id,
        segments: [
          {
            passageId: passage.id,
            contentHash: passage.text.contentHash,
            span: { start, end: [...SOURCE_TEXT].length },
            quotedTextHash: quotedTextHash(SOURCE_TEXT, { start, end: [...SOURCE_TEXT].length }),
          },
        ],
        joins: [],
      },
      mode: "VERBATIM",
      quotedText: QUOTE,
      check: { status: "VALID_PENDING_GRAPHEME_CHECK", graphemeSafety: "NOT_EVALUATED" },
    });
  });

  it("preserves combining marks and Vedic accents exactly, with code-point offsets", async () => {
    const w = await world();
    const query = KHA + ANUDATTA + GA;
    const m = match(w.index, WORKSPACE_A, query);
    const result = evidenceAnchorFromSearchMatch(w.index, {
      workspaceId: WORKSPACE_A,
      match: m,
      occurrence: 0,
    });
    expect(result.quotedText).toBe(query);
    expect(result.anchor.segments[0]?.span).toEqual({ start: 2, end: 5 });
    expect(sliceCodePoints(VEDIC_TEXT, { start: 2, end: 5 })).toBe(query);
    expect(result.check.graphemeSafety).toBe("NOT_EVALUATED");
    expect(result.anchor.segments[0]?.quotedTextHash).toBe(
      quotedTextHash(VEDIC_TEXT, { start: 2, end: 5 }),
    );
  });

  it("uses code-point offsets after an astral character and never normalises NFD text", async () => {
    const w = await world();
    const query = NFD_E + KA;
    const m = match(w.index, WORKSPACE_A, query);
    const result = evidenceAnchorFromSearchMatch(w.index, {
      workspaceId: WORKSPACE_A,
      match: m,
      occurrence: 0,
    });
    // ASTRAL is one code point but two UTF-16 units: the span is 1..4, not 2..5.
    expect(result.anchor.segments[0]?.span).toEqual({ start: 1, end: 4 });
    expect(result.quotedText).toBe(query);
    expect(result.quotedText).not.toBe(query.normalize("NFC"));
    expect(result.anchor.segments[0]?.contentHash).toBe(passageContentHash(MIXED_TEXT));
    expect(result.anchor.segments[0]?.quotedTextHash).toBe(
      quotedTextHash(MIXED_TEXT, { start: 1, end: 4 }),
    );
    expect(result.anchor.segments[0]?.quotedTextHash).not.toBe(
      quotedTextHash(MIXED_TEXT.normalize("NFC"), { start: 1, end: 3 }),
    );
  });

  it("rejects a match from another workspace, a stale match and an invalid occurrence", async () => {
    const w = await world();
    const m = match(w.index, WORKSPACE_A, QUOTE);
    const mB = match(w.index, WORKSPACE_B, QUOTE);
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: mB,
          occurrence: 0,
        }),
      "CROSS_WORKSPACE",
    );
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: { ...mB, rights: { ...mB.rights, workspaceId: WORKSPACE_A } },
          occurrence: 0,
        }),
      "STALE_MATCH",
    );
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: { ...m, original: `${m.original} ` },
          occurrence: 0,
        }),
      "STALE_MATCH",
    );
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: { ...m, pdfSha256: hashBytes(new Uint8Array([1])) },
          occurrence: 0,
        }),
      "STALE_MATCH",
    );
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: { ...m, passageId: id(997) },
          occurrence: 0,
        }),
      "STALE_MATCH",
    );
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: m,
          occurrence: 1,
        }),
      "INVALID_OCCURRENCE",
    );
    // Code-point bound, not UTF-16: the astral passage has 5 code points but 6 UTF-16 units.
    const mixed = match(w.index, WORKSPACE_A, NFD_E + KA);
    expectWorkbench(
      () =>
        evidenceAnchorFromSearchMatch(w.index, {
          workspaceId: WORKSPACE_A,
          match: {
            ...mixed,
            occurrences: [
              { start: 0, end: 6, startsWithCombiningMark: false, followedByCombiningMark: false },
            ],
          },
          occurrence: 0,
        }),
      "INVALID_OCCURRENCE",
    );
    for (const span of [
      { start: 3, end: 3 },
      { start: -1, end: 2 },
      { start: 0, end: 999 },
      { start: 0.5, end: 2 },
    ]) {
      const bad = {
        ...m,
        occurrences: [{ ...span, startsWithCombiningMark: false, followedByCombiningMark: false }],
      };
      expectWorkbench(
        () =>
          evidenceAnchorFromSearchMatch(w.index, {
            workspaceId: WORKSPACE_A,
            match: bad,
            occurrence: 0,
          }),
        "INVALID_OCCURRENCE",
      );
    }
  });
});

// --- end-to-end: PDF bytes → WhyTrace -----------------------------------------------------

async function endToEnd() {
  const w = await world();
  const deps = testDeps();
  const inquiry = createInquiry(deps, {
    workspaceId: WORKSPACE_A,
    objective: "When was the treaty ratified?",
    origin: USER,
  });
  const { question, version } = addQuestion(deps, {
    inquiryId: inquiry.id,
    text: "In which year was the treaty ratified?",
    origin: USER,
  });
  const m = match(w.index, WORKSPACE_A, QUOTE);
  const anchored = evidenceAnchorFromSearchMatch(w.index, {
    workspaceId: WORKSPACE_A,
    match: m,
    occurrence: 0,
  });
  const source = createProposition(deps, {
    workspaceId: WORKSPACE_A,
    text: anchored.quotedText,
    origin: USER,
  });
  const target = createProposition(deps, {
    workspaceId: WORKSPACE_A,
    text: "The treaty was ratified in 1648.",
    origin: USER,
  });
  const anchorRef = createAnchorReference(deps, w.reader, {
    propositionId: source.id,
    anchor: anchored.anchor,
    mode: anchored.mode,
    origin: USER,
  });
  const evidenceKind = assignKind(deps, {
    propositionId: source.id,
    inquiryId: inquiry.id,
    kind: "EVIDENCE",
    origin: USER,
  });
  const acceptance = accept(deps, {
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId: version.id,
    use: "KIND_ASSIGNMENT",
    target: { type: "KindAssignment", id: evidenceKind.id },
    principal: USER,
  });
  const relationship = createEvidenceRelationship(deps, {
    sourcePropositionId: source.id,
    targetPropositionId: target.id,
    polarity: "SUPPORTS",
    origin: USER,
  });
  const claim = assignClaimRole(deps, {
    inquiryId: inquiry.id,
    propositionId: target.id,
    origin: USER,
  });
  const inputs: RecordRef[] = [
    { type: "ClaimRole", id: claim.id },
    { type: "KindAssignment", id: evidenceKind.id },
    { type: "AnchorReference", id: anchorRef.id },
    { type: "EvidenceRelationship", id: relationship.id },
  ];
  const run = executeReasoningRun(deps, w.reader, {
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId: version.id,
    answerPropositionId: target.id,
    inputs,
    principal: USER,
  });
  const trace = buildWhyTrace(deps, { workspaceId: WORKSPACE_A, runId: run.id });
  return {
    w,
    deps,
    inquiry,
    question,
    version,
    m,
    anchored,
    source,
    target,
    anchorRef,
    evidenceKind,
    acceptance,
    relationship,
    claim,
    run,
    trace,
  };
}

describe("end-to-end: private PDF → Tarka → WhyTrace", () => {
  it("anchors the exact passage text to a separate source proposition and keeps the target distinct", async () => {
    const e = await endToEnd();
    expect(e.source.text).toBe(QUOTE);
    expect(e.source.id).not.toBe(e.target.id);
    expect(e.anchorRef).toMatchObject({
      propositionId: e.source.id,
      anchor: e.anchored.anchor,
      mode: "VERBATIM",
    });
    expect(e.relationship).toMatchObject({
      sourcePropositionId: e.source.id,
      targetPropositionId: e.target.id,
      polarity: "SUPPORTS",
    });
  });

  it("records the run on the exact question version with the PDF's hashes in its manifest", async () => {
    const e = await endToEnd();
    const pdfSha = hashBytes(buildPdf(PAGES));
    const passage = pageOne(e.w.a.bundle);
    expect(e.run).toMatchObject({
      inquiryId: e.inquiry.id,
      questionId: e.question.id,
      questionVersionId: e.version.id,
    });
    expect(e.run.sources).toEqual([
      {
        snapshotId: e.w.a.bundle.snapshot.id,
        available: true,
        passages: [{ passageId: passage.id, contentHash: passage.text.contentHash }],
        quotedTextHashes: [e.anchored.anchor.segments[0]?.quotedTextHash],
        acquisition: {
          acquisitionId: e.w.a.outcome.acquisition.id,
          files: [{ path: "synthetic.pdf", sha256: pdfSha }],
        },
        reliedOn: false,
      },
    ]);
    expect(e.run.activeInputs).toEqual([{ type: "KindAssignment", id: e.evidenceKind.id }]);
    expect(e.run.acceptancesReliedOn).toEqual([e.acceptance.id]);
  });

  it("explains the actual state honestly: accepted EVIDENCE kind, inactive SUPPORTS, pending grapheme check, UNSOURCED, UNVERIFIED", async () => {
    const e = await endToEnd();
    const t = e.trace;
    expect(t.conclusion).toMatchObject({
      propositionId: e.target.id,
      status: "UNVERIFIED",
      statusAlgorithm: "NOT_GOVERNED",
      propositionSelection: "REQUESTED_BY_PRINCIPAL",
    });
    const target = t.grounding.find((g) => g.propositionId === e.target.id);
    expect(target).toMatchObject({
      candidateConclusion: true,
      classification: "UNSOURCED",
      eligibleBasisKinds: [],
    });
    const basis = target?.directSourceBases[0];
    expect(basis).toMatchObject({
      basisType: "EVIDENCE_RELATIONSHIP",
      record: { id: e.relationship.id },
      eligibility: "NOT_ELIGIBLE",
      qualifies: false,
    });
    expect(basis?.metConditions.map((c) => c.condition)).toEqual(["EVIDENCE_CLASSIFICATION"]);
    expect(basis?.unmetConditions.map((c) => c.condition)).toEqual(["RELATIONSHIP_ACCEPTANCE"]);
    expect(basis?.pendingConditions.map((c) => c.condition)).toEqual(["P6_GROUNDING"]);
    const source = t.grounding.find((g) => g.propositionId === e.source.id);
    expect(source?.directSourceBases[0]).toMatchObject({
      basisType: "OWN_ANCHORED_GROUNDING",
      eligibility: "NOT_CURRENTLY_ELIGIBLE",
      qualifies: false,
    });
    expect(t.inputs.acceptanceNotAvailable.map((d) => d.record.id)).toEqual([e.relationship.id]);
    expect(t.uncertainty.pendingChecks.map((c) => c.concern)).toEqual(["GRAPHEME_BOUNDARIES"]);
    expect(
      t.uncertainty.recordedLimitations.some((l) => l.includes("DR-022 evidence gates and G4")),
    ).toBe(true);
  });

  it("traces the source proposition to the exact passage, PDF SHA-256 and hashes", async () => {
    const e = await endToEnd();
    const p = e.trace.provenance.find((x) => x.propositionId === e.source.id);
    const passage = pageOne(e.w.a.bundle);
    const span = e.anchored.anchor.segments[0]?.span;
    expect(p?.anchorProvenance).toBe("RECORDED");
    expect(p?.anchors[0]).toMatchObject({
      anchorReferenceId: e.anchorRef.id,
      mode: "VERBATIM",
      snapshotId: e.w.a.bundle.snapshot.id,
      snapshotAvailableAtRun: true,
      segments: [
        {
          passageId: passage.id,
          span,
          quotedTextHash: quotedTextHash(SOURCE_TEXT, span as { start: number; end: number }),
          anchorContentHash: passageContentHash(SOURCE_TEXT),
          passageContentHash: passageContentHash(SOURCE_TEXT),
        },
      ],
      acquisition: {
        acquisitionId: e.w.a.outcome.acquisition.id,
        files: [{ path: "synthetic.pdf", sha256: hashBytes(buildPdf(PAGES)) }],
      },
    });
    const outcomes = Object.fromEntries(
      (p?.anchors[0]?.checks ?? []).map((c) => [c.concern, c.outcome]),
    );
    expect(outcomes).toEqual({
      STRUCTURAL_VALIDATION: "PASS",
      SOURCE_SNAPSHOT_IDENTITY: "PASS",
      PASSAGE_BOUNDARIES: "PASS",
      HASH_INTEGRITY: "PASS",
      GRAPHEME_BOUNDARIES: "PENDING",
      VERBATIM_TEXT_FIDELITY: "PASS",
    });
    expect(stageRecordsOf(e.deps, WORKSPACE_A, e.run.id).length).toBe(13);
  });

  it("rejects cross-workspace access across the whole workflow", async () => {
    const e = await endToEnd();
    const mB = match(e.w.index, WORKSPACE_B, QUOTE);
    const anchorB = evidenceAnchorFromSearchMatch(e.w.index, {
      workspaceId: WORKSPACE_B,
      match: mB,
      occurrence: 0,
    }).anchor;
    try {
      createAnchorReference(e.deps, e.w.reader, {
        propositionId: e.source.id,
        anchor: anchorB,
        mode: "VERBATIM",
        origin: USER,
      });
      throw new Error("expected NOT_FOUND");
    } catch (err) {
      expect((err as TarkaRuleViolation).code).toBe("NOT_FOUND");
    }
    expect(() => buildWhyTrace(e.deps, { workspaceId: WORKSPACE_B, runId: e.run.id })).toThrow(
      TarkaRuleViolation,
    );
    expect(() => getRun(e.deps, WORKSPACE_B, e.run.id)).toThrow(TarkaRuleViolation);
    expect(JSON.stringify(e.trace)).not.toContain(e.w.b.bundle.snapshot.id);
    expect(JSON.stringify(e.trace)).not.toContain(e.w.b.outcome.acquisition.id);
  });

  it("leaves M2 and M3 records unchanged and is deterministic", async () => {
    const e = await endToEnd();
    // Same records → same trace. (A second fixture run allocates fresh M2/M3 ids from the shared
    // test id counter, so only its id-independent content is compared.)
    expect(buildWhyTrace(e.deps, { workspaceId: WORKSPACE_A, runId: e.run.id })).toEqual(e.trace);
    const again = await endToEnd();
    expect(again.anchored.anchor.segments.map(({ passageId: _, ...s }) => s)).toEqual(
      e.anchored.anchor.segments.map(({ passageId: _, ...s }) => s),
    );
    expect(again.trace.conclusion.status).toBe(e.trace.conclusion.status);
    expect(e.w.index.snapshotsIn(WORKSPACE_A).map((s) => s.bundle)).toEqual([e.w.a.bundle]);
    expect(e.w.acquisitions.get(WORKSPACE_A, e.w.a.outcome.acquisition.id)).toEqual(
      e.w.a.outcome.acquisition,
    );
    expect(await e.w.a.blobStore.get(e.w.a.bundle.segmentation.pdfSha256)).toEqual(buildPdf(PAGES));
    const run: ReasoningRun = getRun(e.deps, WORKSPACE_A, e.run.id);
    expect(run).toEqual(e.run);
  });
});
