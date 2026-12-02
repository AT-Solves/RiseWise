import { readFileSync } from "node:fs";
import {
  Acquisition,
  type CodePointSpan,
  type EvidenceAnchor,
  type GraphemeRuntime,
  Passage,
  passageContentHash,
  quotedTextHash,
  type SnapshotContext,
  SourceSnapshot,
  sliceCodePoints,
  type Ulid,
} from "@risewise/core";
import { describe, expect, it } from "vitest";
import { pinnedRuntime, referenceSegmenter } from "../../core/test/grapheme-support.js";
import {
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  buildWhyTrace,
  CheckResult,
  checkAnchorReference,
  createAnchorReference,
  createEvidenceRelationship,
  createInquiry,
  createProposition,
  ENABLED_ACCEPTANCE_USES,
  executeReasoningRun,
  executeWhatIfRun,
  getRun,
  type ReasoningRun,
  type RecordRef,
  type RunSourceReader,
  stageRecordsOf,
  type TarkaDeps,
} from "../src/index.js";
import { testDeps, USER, ulid, WS_A } from "./helpers.js";

/*
 * M6.1 in reasoning runs (DR-095 / ADR-0045 §2.4, §2.5): the GRAPHEME_BOUNDARIES
 * concern, run-scoped segmentation provenance and its presence rules, the
 * "Why?" trace, immutability, determinism, and the safety boundary: grapheme
 * validation activates nothing, accepts nothing and changes no status.
 */

const SNAP = ulid(760001);
const ACQ = ulid(760002);
const PASSAGE_ID = ulid(760003);

function stored(original: string, id: Ulid = PASSAGE_ID): Passage {
  return Passage.parse({
    id,
    snapshotId: SNAP,
    text: { contentState: "STORED", original, contentHash: passageContentHash(original) },
  });
}

function readerOf(passages: readonly Passage[]): RunSourceReader {
  const ctx: SnapshotContext = {
    snapshot: SourceSnapshot.parse({
      id: SNAP,
      sourceId: ulid(760004),
      producedBy: { kind: "ACQUISITION", acquisitionId: ACQ },
      passageOrder: passages.map((p) => p.id),
    }),
    passages: new Map(passages.map((p) => [p.id, p])),
  };
  const acquisition = Acquisition.parse({
    id: ACQ,
    method: "USER_UPLOAD",
    acquiredAt: "2026-12-01T08:00:00.000Z",
    agentId: ulid(760005),
    manifest: { files: [{ path: "doc.pdf", sizeBytes: 1, sha256: "a".repeat(64) }] },
  });
  return {
    snapshotContext: (ws, id) => (ws === WS_A && id === SNAP ? ctx : undefined),
    acquisition: (ws, id) => (ws === WS_A && id === ACQ ? acquisition : undefined),
  };
}

function anchorOver(passage: Passage, spans: readonly CodePointSpan[]): EvidenceAnchor {
  if (passage.text.contentState !== "STORED") throw new Error("stored text needed");
  const original = passage.text.original;
  return {
    snapshotId: SNAP,
    segments: spans.map((span) => ({
      passageId: passage.id,
      contentHash: passage.text.contentHash,
      span,
      quotedTextHash: quotedTextHash(original, span),
    })),
    joins: spans.slice(1).map(() => "DISCONTINUOUS" as const),
  };
}

/**
 * An EVIDENCE proposition S anchored verbatim to `span` of `text`, its EVIDENCE kind accepted,
 * S SUPPORTS claim C, and one standard run answering with C.
 */
function world(
  text: string,
  span: CodePointSpan,
  options: { runtime?: GraphemeRuntime; reader?: RunSourceReader } = {},
) {
  const base = testDeps();
  const deps: TarkaDeps & { store: typeof base.store } =
    options.runtime === undefined ? base : { ...base, grapheme: options.runtime };
  const passage = stored(text);
  const reader = options.reader ?? readerOf([passage]);
  const inquiry = createInquiry(deps, {
    workspaceId: WS_A,
    objective: "Find the year.",
    origin: USER,
  });
  const { question, version } = addQuestion(deps, {
    inquiryId: inquiry.id,
    text: "When was it ratified?",
    origin: USER,
  });
  const quote = sliceCodePoints(text, span);
  const S = createProposition(deps, { workspaceId: WS_A, text: quote, origin: USER });
  const C = createProposition(deps, {
    workspaceId: WS_A,
    text: "It was ratified in 1648.",
    origin: USER,
  });
  const anchorRef = createAnchorReference(deps, readerOf([passage]), {
    propositionId: S.id,
    anchor: anchorOver(passage, [span]),
    mode: "VERBATIM",
    origin: USER,
  });
  const kind = assignKind(deps, {
    propositionId: S.id,
    inquiryId: inquiry.id,
    kind: "EVIDENCE",
    origin: USER,
  });
  const acceptance = accept(deps, {
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId: version.id,
    use: "KIND_ASSIGNMENT",
    target: { type: "KindAssignment", id: kind.id },
    principal: USER,
  });
  const relationship = createEvidenceRelationship(deps, {
    sourcePropositionId: S.id,
    targetPropositionId: C.id,
    polarity: "SUPPORTS",
    origin: USER,
  });
  const claim = assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: C.id, origin: USER });
  const inputs: RecordRef[] = [
    { type: "ClaimRole", id: claim.id },
    { type: "KindAssignment", id: kind.id },
    { type: "AnchorReference", id: anchorRef.id },
    { type: "EvidenceRelationship", id: relationship.id },
  ];
  const run = (selected: readonly RecordRef[] = inputs, d: TarkaDeps = deps) =>
    executeReasoningRun(d, reader, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: version.id,
      answerPropositionId: C.id,
      inputs: selected,
      principal: USER,
    });
  return {
    deps,
    reader,
    passage,
    inquiry,
    question,
    version,
    S,
    C,
    anchorRef,
    kind,
    acceptance,
    relationship,
    claim,
    inputs,
    run,
  };
}

const TEXT = "The treaty was ratified in 1648.";
const graphemeCheck = (deps: TarkaDeps, run: ReasoningRun) =>
  stageRecordsOf(deps, WS_A, run.id)
    .flatMap((s) => s.checks)
    .find((c) => c.concern === "GRAPHEME_BOUNDARIES");

describe("grapheme outcomes in reasoning runs", () => {
  it("PASS: internal established boundaries are recorded with per-segment verdicts and the environment", () => {
    const w = world(TEXT, { start: 4, end: 10 }); // "treaty"
    const run = w.run();
    expect(graphemeCheck(w.deps, run)).toEqual({
      target: { type: "AnchorReference", id: w.anchorRef.id },
      concern: "GRAPHEME_BOUNDARIES",
      rule: { id: "tarka.anchor-reference.grapheme_boundaries", version: "1" },
      outcome: "PASS",
      graphemeSegments: [
        {
          segmentIndex: 0,
          passageId: w.passage.id,
          passageContentHash: passageContentHash(TEXT),
          span: { start: 4, end: 10 },
          start: "ESTABLISHED_BOUNDARY",
          end: "ESTABLISHED_BOUNDARY",
        },
      ],
    });
    expect(run.segmentation).toMatchObject({
      environment: "MATCHED",
      selfTest: "PASSED",
      standardRevision: "47",
      requestedLocale: "en",
      resolvedLocale: { status: "REPORTED", value: "en" },
      observed: {
        nodeVersion: "v24.23.0",
        icuVersion: { value: "78.3" },
        unicodeVersion: { value: "17.0" },
      },
    });
    expect(checkAnchorReference(w.deps, w.reader, w.anchorRef.id).anchorValidity).toBe("VALID");
  });

  it("FAIL: an established split makes the anchor INVALID and names the split", () => {
    const text = "re\u0301sume\u0301 here";
    const w = world(text, { start: 0, end: 2 }); // ends between e and U+0301
    const check = graphemeCheck(w.deps, w.run());
    expect(check).toMatchObject({ outcome: "FAIL" });
    expect(check?.graphemeReason).toBeUndefined();
    expect(check?.graphemeSegments?.[0]).toMatchObject({ end: "ESTABLISHED_SPLIT" });
    const anchorCheck = checkAnchorReference(w.deps, w.reader, w.anchorRef.id);
    expect(anchorCheck.anchorValidity).toBe("INVALID");
    expect(anchorCheck.results.find((r) => r.concern === "GRAPHEME_BOUNDARIES")?.issues).toEqual([
      expect.objectContaining({ segment: 0, code: "GRAPHEME_SPLIT" }),
    ]);
  });

  it("PENDING: a boundary the Passage alone cannot settle (whole-Passage quote)", () => {
    const w = world(TEXT, { start: 0, end: [...TEXT].length });
    const check = graphemeCheck(w.deps, w.run());
    expect(check).toMatchObject({ outcome: "PENDING", graphemeReason: "PASSAGE_CONTEXT_REQUIRED" });
    expect(check?.graphemeSegments?.[0]).toMatchObject({
      start: "CONTEXT_DEPENDENT",
      end: "CONTEXT_DEPENDENT",
    });
  });
});

describe("fail-closed environments in runs (injected doubles, pinned metadata)", () => {
  const cases: [string, GraphemeRuntime, string, readonly string[] | undefined][] = [
    ["unavailable", pinnedRuntime(undefined), "SEGMENTER_UNAVAILABLE", undefined],
    [
      "unreported Unicode",
      pinnedRuntime(referenceSegmenter("REV47"), { unicodeVersion: undefined }),
      "VERSION_NOT_REPORTED",
      undefined,
    ],
    [
      "mismatched Unicode",
      pinnedRuntime(referenceSegmenter("REV47"), { unicodeVersion: "18.0" }),
      "VERSION_MISMATCH",
      undefined,
    ],
    [
      "revision-49 GB9c",
      pinnedRuntime(referenceSegmenter("REV49_GB9C")),
      "SELF_TEST_FAILED",
      ["S2", "S3"],
    ],
    [
      "conjunct-broken",
      pinnedRuntime(referenceSegmenter("WITHOUT_GB9C")),
      "SELF_TEST_FAILED",
      ["S1′"],
    ],
    [
      "locale en-US",
      pinnedRuntime(referenceSegmenter("REV47", "en-US")),
      "SELF_TEST_FAILED",
      ["L0"],
    ],
  ];
  for (const [label, runtime, status, failures] of cases) {
    it(`${label}: ${status}, PENDING, no segments, never PASS or FAIL`, () => {
      const w = world(TEXT, { start: 4, end: 10 }, { runtime });
      const run = w.run();
      expect(run.segmentation?.environment).toBe(status);
      expect(run.segmentation?.selfTestFailures).toEqual(failures);
      const check = graphemeCheck(w.deps, run);
      expect(check).toMatchObject({ outcome: "PENDING", graphemeReason: status });
      expect(check?.graphemeSegments).toBeUndefined();
      expect(checkAnchorReference(w.deps, w.reader, w.anchorRef.id).anchorValidity).toBe("PENDING");
    });
  }

  it("the revision-47 double on pinned metadata behaves exactly like Intl.Segmenter", () => {
    const viaDouble = world(
      TEXT,
      { start: 4, end: 10 },
      { runtime: pinnedRuntime(referenceSegmenter("REV47")) },
    );
    const viaIntl = world(TEXT, { start: 4, end: 10 });
    expect(graphemeCheck(viaDouble.deps, viaDouble.run())).toEqual(
      graphemeCheck(viaIntl.deps, viaIntl.run()),
    );
  });
});

describe("presence and absence of provenance (ADR-0045 §2.5)", () => {
  it("records the environment even when every anchor fails a prerequisite; the reason is PREREQUISITE_NOT_PASSED", () => {
    // The reader serves a different text for the same Passage, so HASH_INTEGRITY fails.
    const tampered = readerOf([stored("The treaty was signed in 1649.")]);
    const w = world(
      TEXT,
      { start: 4, end: 10 },
      { runtime: pinnedRuntime(undefined), reader: tampered },
    );
    const run = w.run();
    expect(run.segmentation?.environment).toBe("SEGMENTER_UNAVAILABLE");
    const check = graphemeCheck(w.deps, run);
    expect(check).toMatchObject({
      outcome: "NOT_EVALUATED",
      graphemeReason: "PREREQUISITE_NOT_PASSED",
    });
    expect(check?.graphemeSegments).toBeUndefined();
    expect(checkAnchorReference(w.deps, w.reader, w.anchorRef.id).anchorValidity).toBe("INVALID");
  });

  it("omits the environment when the run evaluates no AnchorReference", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const run = w.run([{ type: "ClaimRole", id: w.claim.id }]);
    expect(run.segmentation).toBeUndefined();
    expect(
      buildWhyTrace(w.deps, { workspaceId: WS_A, runId: run.id }).run.segmentation,
    ).toBeUndefined();
  });

  it("omits the environment in a what-if run that excludes the only AnchorReference", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const base = w.run();
    expect(base.segmentation?.environment).toBe("MATCHED");
    const whatIf = executeWhatIfRun(w.deps, w.reader, {
      workspaceId: WS_A,
      baseRunId: base.id,
      exclusions: [{ type: "AnchorReference", id: w.anchorRef.id }],
      principal: USER,
    });
    expect(whatIf.segmentation).toBeUndefined();
    expect(graphemeCheck(w.deps, whatIf)).toBeUndefined();
    expect(getRun(w.deps, WS_A, base.id).segmentation?.environment).toBe("MATCHED");
  });

  it("determines the environment once per run, however many anchors are evaluated", () => {
    const runtime = pinnedRuntime(referenceSegmenter("REV47"));
    const w = world(TEXT, { start: 4, end: 10 }, { runtime });
    const second = createAnchorReference(w.deps, w.reader, {
      propositionId: w.S.id,
      anchor: anchorOver(w.passage, [{ start: 4, end: 10 }]),
      mode: "VERBATIM",
      origin: USER,
    });
    runtime.requestedLocales.length = 0;
    w.run([...w.inputs, { type: "AnchorReference", id: second.id }]);
    expect(runtime.requestedLocales).toEqual(["en"]);
  });

  it("schema: grapheme fields belong to GRAPHEME_BOUNDARIES only, with the approved invariants", () => {
    const target = { type: "AnchorReference" as const, id: ulid(1) };
    const seg = {
      segmentIndex: 0,
      passageId: ulid(2),
      passageContentHash: "b".repeat(64),
      span: { start: 0, end: 1 },
      start: "ESTABLISHED_BOUNDARY" as const,
      end: "ESTABLISHED_BOUNDARY" as const,
    };
    const ok = (c: object) => expect(CheckResult.safeParse(c).success).toBe(true);
    const bad = (c: object) => expect(CheckResult.safeParse(c).success).toBe(false);
    ok({ target, concern: "GRAPHEME_BOUNDARIES", outcome: "PASS", graphemeSegments: [seg] });
    bad({ target, concern: "HASH_INTEGRITY", outcome: "PASS", graphemeSegments: [seg] });
    bad({ target, concern: "GRAPHEME_BOUNDARIES", outcome: "PASS" }); // PASS needs segments
    bad({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "PASS",
      graphemeSegments: [{ ...seg, end: "CONTEXT_DEPENDENT" }],
    });
    bad({ target, concern: "GRAPHEME_BOUNDARIES", outcome: "FAIL", graphemeSegments: [seg] }); // no split
    bad({ target, concern: "GRAPHEME_BOUNDARIES", outcome: "PENDING" }); // reason missing
    bad({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "PENDING",
      graphemeReason: "PREREQUISITE_NOT_PASSED",
    });
    bad({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "NOT_EVALUATED",
      graphemeReason: "VERSION_MISMATCH",
    });
    bad({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "PENDING",
      graphemeReason: "VERSION_MISMATCH",
      graphemeSegments: [seg],
    });
    bad({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "PENDING",
      graphemeReason: "PASSAGE_CONTEXT_REQUIRED",
    });
    ok({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "PENDING",
      graphemeReason: "VERSION_MISMATCH",
    });
    ok({
      target,
      concern: "GRAPHEME_BOUNDARIES",
      outcome: "NOT_EVALUATED",
      graphemeReason: "PREREQUISITE_NOT_PASSED",
    });
  });
});

describe("WhyTrace, immutability and determinism", () => {
  it("the WhyTrace shows the recorded environment and checks unchanged, and rebuilds identically", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const run = w.run();
    const trace = buildWhyTrace(w.deps, { workspaceId: WS_A, runId: run.id });
    expect(trace.run.segmentation).toEqual(run.segmentation);
    const traced = trace.provenance
      .flatMap((p) => p.anchors)
      .flatMap((a) => a.checks)
      .find((c) => c.concern === "GRAPHEME_BOUNDARIES");
    expect(traced).toEqual(graphemeCheck(w.deps, run));
    expect(buildWhyTrace(w.deps, { workspaceId: WS_A, runId: run.id })).toEqual(trace);
  });

  it("an earlier PASS is never rewritten; a changed environment gives a new run with PENDING", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const first = w.run();
    const firstCopy = structuredClone(first);
    const anchorBefore = structuredClone(w.deps.store.get("AnchorReference", w.anchorRef.id));
    const mismatched: TarkaDeps = {
      ...w.deps,
      grapheme: pinnedRuntime(referenceSegmenter("REV47"), { nodeVersion: "v24.22.3" }),
    };
    const second = w.run(w.inputs, mismatched);
    expect(second.id).not.toBe(first.id);
    expect(second.segmentation?.environment).toBe("VERSION_MISMATCH");
    expect(graphemeCheck(w.deps, second)).toMatchObject({
      outcome: "PENDING",
      graphemeReason: "VERSION_MISMATCH",
    });
    expect(getRun(w.deps, WS_A, first.id)).toEqual(firstCopy);
    expect(graphemeCheck(w.deps, first)).toMatchObject({ outcome: "PASS" });
    expect(w.deps.store.get("AnchorReference", w.anchorRef.id)).toEqual(anchorBefore);
  });

  it("provenance is deterministic: the same records and runtime give identical runs", () => {
    const a = world(TEXT, { start: 4, end: 10 });
    const b = world(TEXT, { start: 4, end: 10 });
    const runA = a.run();
    const runB = b.run();
    expect(runB).toEqual(runA);
    expect(stageRecordsOf(b.deps, WS_A, runB.id)).toEqual(stageRecordsOf(a.deps, WS_A, runA.id));
    expect(buildWhyTrace(b.deps, { workspaceId: WS_A, runId: runB.id })).toEqual(
      buildWhyTrace(a.deps, { workspaceId: WS_A, runId: runA.id }),
    );
  });
});

describe("safety boundary: grapheme validation activates, accepts and verifies nothing", () => {
  it("with a grapheme PASS, nothing becomes eligible, active, accepted or verified", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const acceptancesBefore = w.deps.store.list("Acceptance");
    const run = w.run();
    expect(graphemeCheck(w.deps, run)?.outcome).toBe("PASS");
    // No new acceptance; acceptance semantics unchanged.
    expect(w.deps.store.list("Acceptance")).toEqual(acceptancesBefore);
    expect(ENABLED_ACCEPTANCE_USES).toEqual(["KIND_ASSIGNMENT"]);
    expect(run.acceptancesReliedOn).toEqual([w.acceptance.id]);
    expect(run.activeInputs).toEqual([{ type: "KindAssignment", id: w.kind.id }]);
    // The EvidenceRelationship stays inactive.
    expect(run.excludedInputs).toContainEqual({
      record: { type: "EvidenceRelationship", id: w.relationship.id },
      reason: "ACCEPTANCE_USE_NOT_ENABLED",
    });
    // Grounding: still UNSOURCED, no eligible basis; nothing relied on.
    for (const g of run.groundingClassifications) {
      expect(g.classification).toBe("UNSOURCED");
      expect(g.eligibleBasisKinds).toEqual([]);
      for (const b of g.directSourceBases) expect(b.eligibility).not.toBe("ELIGIBLE");
    }
    const own = run.groundingClassifications.find((g) => g.propositionId === w.S.id);
    expect(
      own?.directSourceBases[0]?.conditions.find((c) => c.condition === "P6_GROUNDING"),
    ).toMatchObject({
      outcome: "NOT_EVALUATED",
    });
    expect(run.sources.every((s) => !s.reliedOn)).toBe(true);
    // Claim status and conclusion stay UNVERIFIED.
    const trace = buildWhyTrace(w.deps, { workspaceId: WS_A, runId: run.id });
    expect(trace.conclusion.status).toBe("UNVERIFIED");
    expect(trace.conclusion.claims.every((c) => c.status === "UNVERIFIED")).toBe(true);
  });

  it("with a grapheme FAIL or PENDING, classifications and statuses are unchanged too", () => {
    for (const [text, span] of [
      ["re\u0301sume\u0301 here", { start: 0, end: 2 }],
      [TEXT, { start: 0, end: [...TEXT].length }],
    ] as const) {
      const run = world(text, span).run();
      expect(run.groundingClassifications.every((g) => g.classification === "UNSOURCED")).toBe(
        true,
      );
      expect(run.activeInputs.map((r) => r.type)).toEqual(["KindAssignment"]);
    }
  });

  it("source records are untouched: Passage text, content hash and snapshot are as supplied", () => {
    const w = world(TEXT, { start: 4, end: 10 });
    const before = structuredClone(w.reader.snapshotContext(WS_A, SNAP));
    w.run();
    expect(w.reader.snapshotContext(WS_A, SNAP)).toEqual(before);
    expect(w.passage.text).toEqual({
      contentState: "STORED",
      original: TEXT,
      contentHash: passageContentHash(TEXT),
    });
  });

  it("does not close OQ-E22: neighbouring-Passage context remains an open question", () => {
    const questions = readFileSync(
      new URL("../../../docs/OPEN_QUESTIONS.md", import.meta.url),
      "utf8",
    );
    expect(questions).toMatch(/^\| OQ-E22 \| May neighbouring Passages supply grapheme context/m);
    expect(questions).not.toContain("~~OQ-E22~~");
  });
});

describe("own-grounding diagnostics pinned per grapheme outcome (DR-093 (8); ADR-0045 §3)", () => {
  // Each grapheme outcome reaches P6 only through anchor validity. The diagnostic label differs;
  // eligibility, activation, classification and status do not.
  const cases = [
    {
      grapheme: "PASS",
      text: TEXT,
      span: { start: 4, end: 10 },
      p6: "NOT_EVALUATED",
      p6Reason: /DR-022 evidence gates and G4/,
      eligibility: "NOT_EVALUATED",
      tracedIn: "notEvaluatedConditions",
    },
    {
      grapheme: "FAIL",
      text: "re\u0301sume\u0301 here",
      span: { start: 0, end: 2 },
      p6: "UNMET",
      p6Reason: /every anchor reference of the proposition is INVALID/,
      eligibility: "NOT_ELIGIBLE",
      tracedIn: "unmetConditions",
    },
    {
      grapheme: "PENDING",
      text: TEXT,
      span: { start: 0, end: [...TEXT].length },
      p6: "PENDING",
      p6Reason: /anchor checks pending: GRAPHEME_BOUNDARIES/,
      eligibility: "NOT_CURRENTLY_ELIGIBLE",
      tracedIn: "pendingConditions",
    },
  ] as const;

  for (const c of cases) {
    it(`grapheme ${c.grapheme} → P6_GROUNDING ${c.p6} → own basis ${c.eligibility}; still UNSOURCED, inactive and UNVERIFIED`, () => {
      const w = world(c.text, c.span);
      const run = w.run();

      // 1. The grapheme result.
      expect(graphemeCheck(w.deps, run)?.outcome).toBe(c.grapheme);

      // 2–3. The source's own anchored basis: its P6_GROUNDING diagnostic and eligibility label.
      const source = run.groundingClassifications.find((g) => g.propositionId === w.S.id);
      const own = source?.directSourceBases.find((b) => b.basisType === "OWN_ANCHORED_GROUNDING");
      const p6 = own?.conditions.find((x) => x.condition === "P6_GROUNDING");
      expect(p6?.outcome).toBe(c.p6);
      expect(p6?.reason).toMatch(c.p6Reason);
      expect(own?.conditions.find((x) => x.condition === "EVIDENCE_CLASSIFICATION")?.outcome).toBe(
        "MET",
      );
      expect(own?.eligibility).toBe(c.eligibility);

      // 4–5. No basis of any proposition is ELIGIBLE; every classification stays UNSOURCED.
      for (const g of run.groundingClassifications) {
        expect(g.classification).toBe("UNSOURCED");
        expect(g.eligibleBasisKinds).toEqual([]);
        for (const b of [...g.directSourceBases, ...g.derivationBases]) {
          expect(b.eligibility).not.toBe("ELIGIBLE");
        }
      }
      const claimBasis = run.groundingClassifications
        .find((g) => g.propositionId === w.C.id)
        ?.directSourceBases.find((b) => b.basisType === "EVIDENCE_RELATIONSHIP");
      expect(claimBasis?.eligibility).toBe("NOT_ELIGIBLE");
      expect(run.sources.every((s) => !s.reliedOn)).toBe(true);

      // 6. The EvidenceRelationship stays inactive; only the accepted KIND_ASSIGNMENT is active.
      expect(run.activeInputs).toEqual([{ type: "KindAssignment", id: w.kind.id }]);
      expect(run.excludedInputs).toContainEqual({
        record: { type: "EvidenceRelationship", id: w.relationship.id },
        reason: "ACCEPTANCE_USE_NOT_ENABLED",
      });

      // 7. Claims and the conclusion stay UNVERIFIED.
      const trace = buildWhyTrace(w.deps, { workspaceId: WS_A, runId: run.id });
      expect(trace.conclusion.status).toBe("UNVERIFIED");
      expect(trace.conclusion.claims.length).toBeGreaterThan(0);
      expect(trace.conclusion.claims.every((x) => x.status === "UNVERIFIED")).toBe(true);

      // WhyTrace shows the same diagnostic, filed under the matching outcome, and never qualifies.
      const traced = trace.grounding
        .find((g) => g.propositionId === w.S.id)
        ?.directSourceBases.find((b) => b.basisType === "OWN_ANCHORED_GROUNDING");
      expect(traced?.eligibility).toBe(c.eligibility);
      expect(traced?.qualifies).toBe(false);
      expect(traced?.[c.tracedIn].map((x) => x.condition)).toContain("P6_GROUNDING");
      expect(trace.grounding.every((g) => g.classification === "UNSOURCED")).toBe(true);
      expect(
        trace.grounding.every((g) =>
          [...g.directSourceBases, ...g.derivationBases].every((b) => !b.qualifies),
        ),
      ).toBe(true);
    });
  }
});
