import { readFileSync } from "node:fs";
import {
  type GraphemeRuntime,
  intlGraphemeRuntime,
  quotedTextHash,
  sliceCodePoints,
} from "@risewise/core";
import { hashBytes } from "@risewise/ingestion";
import {
  type RecordRef,
  type TarkaDeps,
  type WhyTrace,
  WhyTrace as WhyTraceSchema,
} from "@risewise/tarka-core";
import { evidenceAnchorFromSearchMatch, WorkbenchError } from "@risewise/workbench";
import { describe, expect, it } from "vitest";
import { deterministicIdClock } from "../src/ids.js";
import {
  createSession,
  DemoError,
  memoryStores,
  parseMaxBytes,
  runWorkflow,
  type WorkflowResult,
} from "../src/workflow.js";
import {
  cp,
  deps,
  input,
  KA,
  KHA,
  pdfFile,
  REPEATED,
  SENTENCE,
  tempDir,
  tempFile,
  UDATTA,
  VIRAMA,
  words,
} from "./fixtures.js";

type Complete = Extract<WorkflowResult, { stage: "COMPLETE" }>;

async function complete(...args: Parameters<typeof runWorkflow>): Promise<Complete> {
  const result = await runWorkflow(...args);
  if (result.stage !== "COMPLETE") throw new Error(`expected COMPLETE, got ${result.stage}`);
  return result;
}

const graphemeCheck = (trace: WhyTrace) =>
  trace.provenance
    .flatMap((p) => p.anchors)
    .flatMap((a) => a.checks)
    .find((c) => c.concern === "GRAPHEME_BOUNDARIES");

/** The safety invariants every completed run must satisfy (P6, DR-086, ADR-0039 §2.6). */
function expectSafety(result: Complete) {
  const { trace, run } = result.result;
  expect(WhyTraceSchema.parse(trace)).toEqual(trace);
  expect(trace.conclusion.status).toBe("UNVERIFIED");
  expect(trace.conclusion.statusAlgorithm).toBe("NOT_GOVERNED");
  expect(trace.conclusion.claims.every((c) => c.status === "UNVERIFIED")).toBe(true);
  expect(trace.grounding.length).toBe(2);
  for (const g of trace.grounding) {
    expect(g.classification).toBe("UNSOURCED");
    expect(g.eligibleBasisKinds).toEqual([]);
    expect([...g.directSourceBases, ...g.derivationBases].some((b) => b.qualifies)).toBe(false);
  }
  // The SUPPORTS relationship is recorded but never active.
  const rel: RecordRef = { type: "EvidenceRelationship", id: result.claim.relationship.id };
  expect(run.activeInputs).not.toContainEqual(rel);
  expect(trace.inputs.active.some((r) => r.type === "EvidenceRelationship")).toBe(false);
  expect(trace.inputs.acceptanceNotAvailable).toContainEqual(
    expect.objectContaining({ record: rel, inactiveReason: "ACCEPTANCE_USE_NOT_ENABLED" }),
  );
  expect(run.activeInputs.every((r) => r.type === "KindAssignment")).toBe(true);
  // Only KIND_ASSIGNMENT acceptance can exist, and only after the explicit decision.
  const acceptances = result.session.tarka.store.list("Acceptance");
  expect(acceptances.every((a) => a.scope.use === "KIND_ASSIGNMENT")).toBe(true);
  expect(acceptances.length).toBe(result.decision.accepted ? 1 : 0);
}

describe("successful workflow from a PDF file on disk", () => {
  it("ingests, indexes, searches, anchors verbatim, runs and traces with provenance", async () => {
    const path = pdfFile([{ lines: [words(SENTENCE)] }], "notes.pdf");
    const result = await complete(input({ pdfPath: path }), deps());
    const { selected, source, result: run } = result;

    expect(source.outcome.result).toBe("ACQUIRED");
    expect(source.outcome.context).toEqual({
      corpus: "PRIVATE_RESEARCH",
      workspaceId: result.session.ids.workspaceId,
    });
    expect(source.outcome.rightsAttestation?.statement).toBe(input().rightsStatement);
    expect(source.outcome.rightsAttestation?.attestedBy).toBe(result.session.ids.userId);
    expect(selected.anchored.quotedText).toBe("the treaty was ratified in 1648");
    expect(selected.sourceProposition.text).toBe(selected.anchored.quotedText);
    expect(selected.anchorReference.mode).toBe("VERBATIM");
    expect(selected.choice.match.pdfPageIndex).toBe(1);
    expect(selected.choice.occurrence).toMatchObject({ start: 23, end: 54 });
    expect(selected.kindAssignment.kind).toBe("EVIDENCE");
    expect(result.decision.accepted).toBe(true);
    expect(result.claim.relationship.polarity).toBe("SUPPORTS");
    expect(run.trace.conclusion.propositionId).toBe(result.claim.targetProposition.id);
    expect(run.run.segmentation?.environment).toBe("MATCHED");
    expect(graphemeCheck(run.trace)?.outcome).toBe("PASS");
    expectSafety(result);
  });

  it("records the WhyTrace provenance back to the exact file bytes, page, span and hashes", async () => {
    const path = pdfFile([{ lines: [words("Front matter only.")] }, { lines: [words(SENTENCE)] }]);
    const result = await complete(input({ pdfPath: path }), deps());
    const fileSha256 = hashBytes(new Uint8Array(readFileSync(path)));
    const passage = result.source.snapshot.passages.find(
      (p) => p.id === result.selected.choice.match.passageId,
    );
    if (passage?.text.contentState !== "STORED") throw new Error("stored passage expected");
    const span = { start: 23, end: 54 };

    expect(result.selected.choice.match.pdfPageIndex).toBe(2);
    expect(result.selected.choice.match.pdfSha256).toBe(fileSha256);
    expect(sliceCodePoints(passage.text.original, span)).toBe(result.selected.anchored.quotedText);
    const anchors = result.result.trace.provenance.flatMap((p) => p.anchors);
    expect(anchors).toHaveLength(1);
    const [anchor] = anchors;
    expect(anchor?.snapshotId).toBe(result.source.snapshot.snapshot.id);
    expect(anchor?.segments).toEqual([
      {
        passageId: passage.id,
        span,
        quotedTextHash: quotedTextHash(passage.text.original, span),
        anchorContentHash: passage.text.contentHash,
        passageContentHash: passage.text.contentHash,
      },
    ]);
    expect(anchor?.acquisition).toEqual({
      acquisitionId: result.source.outcome.acquisition.id,
      files: [{ path: path.split(/[\\/]/).at(-1), sha256: fileSha256 }],
    });
    expect(anchor?.snapshotContentHash).toBe("NOT_DEFINED");
  });
});

describe("deterministic identifier and clock injection", () => {
  it("gives identical records and traces for identical inputs and sources", async () => {
    const path = pdfFile([{ lines: [words(SENTENCE)] }]);
    const a = await complete(input({ pdfPath: path }), deterministicIdClock());
    const b = await complete(input({ pdfPath: path }), deterministicIdClock());
    expect(JSON.stringify(b.result.trace)).toBe(JSON.stringify(a.result.trace));
    expect(b.session.tarka.store.list("Proposition")).toEqual(
      a.session.tarka.store.list("Proposition"),
    );
    expect(a.session.ids.workspaceId).toBe(deterministicIdClock().newId());
    expect(a.result.trace.run.createdAt.startsWith("2026-12-02T09:")).toBe(true);
  });

  it("uses only the injected sources for identifiers and times", async () => {
    const issued: string[] = [];
    const times: string[] = [];
    const base = deterministicIdClock("2030-01-01T00:00:00.000Z");
    const result = await complete(input(), {
      newId: () => {
        const id = base.newId();
        issued.push(id);
        return id;
      },
      now: () => {
        const t = base.now();
        times.push(t);
        return t;
      },
    });
    const store = result.session.tarka.store;
    for (const record of [
      ...store.list("Proposition"),
      ...store.list("ReasoningRun"),
      ...store.list("Acceptance"),
    ]) {
      expect(issued).toContain(record.id);
      expect(times).toContain(record.createdAt);
    }
    expect(issued).toContain(result.source.outcome.acquisition.id);
    expect(times).toContain(result.source.outcome.acquisition.acquiredAt);
  });
});

describe("exact search", () => {
  it("matches code points exactly: no case folding, normalisation or trimming", async () => {
    const e = cp(0x0065, 0x0301); // NFD é
    const path = pdfFile([{ lines: [words(`Caf${e} ratified the treaty.`)] }]);
    for (const query of ["The treaty", `Caf${cp(0x00e9)}`, " the treaty  ", "ratified  the"]) {
      const result = await runWorkflow(input({ pdfPath: path, query }), deps());
      expect(result.stage).toBe("SEARCH");
      if (result.stage === "SEARCH") expect(result.response.outcome).toBe("NO_MATCH");
    }
    const exact = await complete(input({ pdfPath: path, query: `Caf${e}` }), deps());
    expect(exact.selected.anchored.quotedText).toBe(`Caf${e}`);
    expect([...exact.selected.anchored.quotedText]).toHaveLength(5);
  });

  it("lists every occurrence in source order and anchors the one the user chooses", async () => {
    const path = pdfFile([{ lines: [words(REPEATED)] }, { lines: [words(REPEATED)] }]);
    const session = createSession(deps());
    session.attestRights("Mine.");
    session.ask("When?");
    await session.ingest(path, 1_000_000);
    const { choices } = session.search("the treaty was ratified in 1648");
    expect(choices.map((c) => [c.number, c.match.pdfPageIndex, c.occurrence.start])).toEqual([
      [1, 1, 45],
      [2, 2, 45],
    ]);
    const lower = session.search("treaty was ratified");
    expect(lower.choices.map((c) => [c.number, c.match.pdfPageIndex, c.occurrence.start])).toEqual([
      [1, 1, 4],
      [2, 1, 49],
      [3, 2, 4],
      [4, 2, 49],
    ]);
    const chosen = session.select(3);
    expect(chosen.choice.match.pdfPageIndex).toBe(2);
    expect(chosen.anchorReference.anchor.segments[0]?.span).toEqual({ start: 4, end: 23 });
  });

  it("reports an invalid query and stops before anchoring", async () => {
    for (const query of ["", cp(0x61) + String.fromCharCode(0xd800)]) {
      const result = await runWorkflow(input({ query }), deps());
      expect(result.stage).toBe("SEARCH");
      if (result.stage === "SEARCH") expect(result.response.outcome).toBe("INVALID_QUERY");
    }
  });
});

describe("occurrence selection", () => {
  it("refuses an occurrence number that is not listed, recording nothing", async () => {
    for (const occurrence of [0, 2, 1.5, -1, Number.NaN]) {
      const session = createSession(deps());
      session.attestRights("Mine.");
      session.ask("When?");
      await session.ingest(pdfFile([{ lines: [words(SENTENCE)] }]), 1_000_000);
      session.search("the treaty");
      const before = session.tarka.store.list("Proposition").length;
      expect(() => session.select(occurrence)).toThrow(
        expect.objectContaining({ code: "INVALID_OCCURRENCE" }),
      );
      expect(session.tarka.store.list("Proposition")).toHaveLength(before);
      expect(session.tarka.store.list("AnchorReference")).toHaveLength(0);
    }
  });

  it("cannot select after a search that found nothing", async () => {
    const session = createSession(deps());
    session.attestRights("Mine.");
    session.ask("When?");
    await session.ingest(pdfFile([{ lines: [words(SENTENCE)] }]), 1_000_000);
    session.search("absent text");
    expect(() => session.select(1)).toThrow(DemoError);
  });
});

describe("file and ingestion problems", () => {
  it("reports a missing file and a directory without recording an acquisition", async () => {
    const missing = await runWorkflow(
      input({ pdfPath: `${tempDir()}/does-not-exist.pdf` }),
      deps(),
    );
    expect(missing).toMatchObject({ stage: "FILE", problem: { reason: "FILE_NOT_FOUND" } });
    const directory = await runWorkflow(input({ pdfPath: tempDir() }), deps());
    expect(directory).toMatchObject({ stage: "FILE", problem: { reason: "NOT_A_FILE" } });
  });

  it("rejects empty, oversized and non-PDF files with ingestion's own outcomes", async () => {
    const empty = await runWorkflow(input({ pdfPath: tempFile(new Uint8Array()) }), deps());
    expect(empty).toMatchObject({
      stage: "INGESTION",
      outcome: { result: "REJECTED", reason: "EMPTY_FILE" },
    });
    const pdf = pdfFile([{ lines: [words(SENTENCE)] }]);
    const size = readFileSync(pdf).length;
    const large = await runWorkflow(input({ pdfPath: pdf, maxBytes: size - 1 }), deps());
    expect(large).toMatchObject({
      stage: "INGESTION",
      outcome: {
        result: "REJECTED",
        reason: "TOO_LARGE",
        message: `the file exceeds ${size - 1} bytes`,
      },
    });
    const exact = await runWorkflow(input({ pdfPath: pdf, maxBytes: size }), deps());
    expect(exact.stage).toBe("COMPLETE");
    const text = await runWorkflow(input({ pdfPath: tempFile("just some text") }), deps());
    expect(text).toMatchObject({
      stage: "INGESTION",
      outcome: { result: "REJECTED", reason: "NOT_PDF" },
    });
  });

  it("reports a parse failure and keeps going no further", async () => {
    const broken = tempFile("%PDF-1.7\nthis is not a valid PDF body\n%%EOF\n");
    const result = await runWorkflow(input({ pdfPath: broken }), deps());
    expect(result).toMatchObject({
      stage: "INGESTION",
      outcome: { result: "PARSE_FAILED", lifecycleState: "PARSE_FAILED" },
    });
  });

  it("requires an explicit, positive whole-number maximum size", async () => {
    for (const bad of [
      "",
      "0",
      "-1",
      "1e6",
      "1.5",
      " 10",
      "10 ",
      "abc",
      "9007199254740993",
      0,
      2.5,
    ]) {
      expect(() => parseMaxBytes(bad)).toThrow(
        expect.objectContaining({ code: "INVALID_MAX_BYTES" }),
      );
    }
    expect(parseMaxBytes("1048576")).toBe(1048576);
    await expect(runWorkflow(input({ maxBytes: 0 }), deps())).rejects.toThrow(DemoError);
  });

  it("discloses image-only pages as not searched", async () => {
    const path = pdfFile([{ lines: [words(SENTENCE)] }, { image: true }, {}]);
    const result = await complete(input({ pdfPath: path }), deps());
    expect(result.search.outcome).toBe("MATCHES");
    if (result.search.outcome !== "MATCHES") return;
    expect(result.search.notSearched.map((n) => [n.pdfPageIndex, n.reason])).toEqual([
      [2, "IMAGE_ONLY"],
      [3, "NO_CONTENT"],
    ]);
    expect(result.source.snapshot.passages).toHaveLength(1);
    expectSafety(result);
  });
});

describe("explicit decisions", () => {
  it("records no acceptance when the user declines the EVIDENCE kind", async () => {
    const result = await complete(input({ acceptEvidenceKind: false }), deps());
    expect(result.decision).toEqual({ accepted: false });
    expect(result.session.tarka.store.list("Acceptance")).toEqual([]);
    expect(result.result.run.activeInputs).toEqual([]);
    for (const g of result.result.trace.grounding) {
      const conditions = [...g.directSourceBases, ...g.derivationBases].flatMap(
        (b) => b.conditions,
      );
      expect(conditions).toContainEqual(
        expect.objectContaining({ condition: "EVIDENCE_CLASSIFICATION", outcome: "UNMET" }),
      );
    }
    expectSafety(result);
  });

  it("treats anything but an explicit true as declining", async () => {
    const session = createSession(deps());
    session.attestRights("Mine.");
    session.ask("When?");
    await session.ingest(pdfFile([{ lines: [words(SENTENCE)] }]), 1_000_000);
    session.search("the treaty");
    session.select(1);
    // A non-boolean value, such as the text of a flag, is never taken as acceptance.
    const decision = session.decideEvidenceKind("yes" as unknown as boolean);
    expect(decision).toEqual({ accepted: false });
    expect(session.tarka.store.list("Acceptance")).toEqual([]);
  });

  it("requires the rights attestation before ingestion and records it exactly", async () => {
    const session = createSession(deps());
    session.ask("When?");
    await expect(
      session.ingest(pdfFile([{ lines: [words(SENTENCE)] }]), 1_000_000),
    ).rejects.toThrow(expect.objectContaining({ code: "RIGHTS_ATTESTATION_REQUIRED" }));
    expect(() => session.attestRights("  \t ")).toThrow(
      expect.objectContaining({ code: "RIGHTS_ATTESTATION_REQUIRED" }),
    );
    const statement = "  My copy, bought in 2024.  ";
    expect(session.attestRights(statement).statement).toBe(statement);
    expect(() => session.attestRights("again")).toThrow(DemoError);
  });

  it("enforces the step order and refuses blank questions and targets", async () => {
    const session = createSession(deps());
    expect(() => session.ask(" ")).toThrow(expect.objectContaining({ code: "QUESTION_REQUIRED" }));
    expect(() => session.search("x")).toThrow(expect.objectContaining({ code: "OUT_OF_ORDER" }));
    expect(() => session.claim("x")).toThrow(expect.objectContaining({ code: "OUT_OF_ORDER" }));
    expect(() => session.run()).toThrow(expect.objectContaining({ code: "OUT_OF_ORDER" }));
    session.attestRights("Mine.");
    session.ask("When?");
    await session.ingest(pdfFile([{ lines: [words(SENTENCE)] }]), 1_000_000);
    session.search("the treaty");
    session.select(1);
    session.decideEvidenceKind(false);
    expect(() => session.claim("")).toThrow(expect.objectContaining({ code: "TARGET_REQUIRED" }));
    expect(() => session.decideEvidenceKind(true)).toThrow(DemoError);
  });
});

describe("grapheme outcomes (DR-095) in the workflow", () => {
  it("PASS: an internal span on established boundaries", async () => {
    const result = await complete(input(), deps());
    const check = graphemeCheck(result.result.trace);
    expect(check?.outcome).toBe("PASS");
    expect(check?.graphemeSegments?.[0]).toMatchObject({
      start: "ESTABLISHED_BOUNDARY",
      end: "ESTABLISHED_BOUNDARY",
    });
    expectSafety(result);
  });

  it("FAIL: a span ending inside a cluster (a consonant split from its accent)", async () => {
    const path = pdfFile([{ lines: [["Text ", KA, UDATTA, KHA, " end."]] }]);
    const result = await complete(input({ pdfPath: path, query: `Text ${KA}` }), deps());
    expect(result.selected.choice.occurrence.followedByCombiningMark).toBe(true);
    const check = graphemeCheck(result.result.trace);
    expect(check?.outcome).toBe("FAIL");
    expect(check?.graphemeSegments?.[0]?.end).toBe("ESTABLISHED_SPLIT");
    expect(result.result.trace.uncertainty.failedChecks).toContainEqual(check);
    expectSafety(result);
  });

  it("FAIL: a span ending inside a virama conjunct", async () => {
    const path = pdfFile([{ lines: [["Word ", KA, VIRAMA, KHA, " end."]] }]);
    const result = await complete(input({ pdfPath: path, query: `Word ${KA}${VIRAMA}` }), deps());
    expect(graphemeCheck(result.result.trace)?.outcome).toBe("FAIL");
    expectSafety(result);
  });

  it("PENDING: a span at the start of a page needs neighbouring-Passage context (OQ-E22)", async () => {
    const result = await complete(input({ query: "The record" }), deps());
    const check = graphemeCheck(result.result.trace);
    expect(check).toMatchObject({ outcome: "PENDING", graphemeReason: "PASSAGE_CONTEXT_REQUIRED" });
    expect(check?.graphemeSegments?.[0]?.start).toBe("CONTEXT_DEPENDENT");
    expect(result.result.trace.uncertainty.pendingChecks).toContainEqual(check);
    expectSafety(result);
  });

  it("PENDING: an unmatched segmentation environment is recorded and never passes", async () => {
    const real = intlGraphemeRuntime();
    const mismatched: GraphemeRuntime = {
      ...real,
      createSegmenter: real.createSegmenter,
      icuVersion: "77.1",
    };
    const result = await complete(input(), { ...deps(), grapheme: mismatched });
    expect(result.result.run.segmentation?.environment).toBe("VERSION_MISMATCH");
    expect(graphemeCheck(result.result.trace)).toMatchObject({
      outcome: "PENDING",
      graphemeReason: "VERSION_MISMATCH",
    });
    expectSafety(result);
  });

  it("uses the production runtime by default", () => {
    const session = createSession(deterministicIdClock());
    const tarka: TarkaDeps = session.tarka;
    expect(tarka.grapheme.icuVersion).toBe(process.versions["icu"]);
    expect(tarka.grapheme.unicodeVersion).toBe(process.versions["unicode"]);
  });
});

describe("workspace isolation (DR-024)", () => {
  it("keeps each session's workspace separate, even in shared stores", async () => {
    const stores = memoryStores();
    const a = createSession(deterministicIdClock("2026-12-02T09:00:00.000Z", 1), stores);
    const b = createSession(deterministicIdClock("2026-12-02T09:00:00.000Z", 2), stores);
    expect(a.ids.workspaceId).not.toBe(b.ids.workspaceId);
    for (const [session, text] of [
      [a, SENTENCE],
      [b, "Another workspace's private note."],
    ] as const) {
      session.attestRights("Mine.");
      session.ask("When?");
      expect((await session.ingest(pdfFile([{ lines: [words(text)] }]), 1_000_000)).result).toBe(
        "INDEXED",
      );
    }
    expect(stores.index.snapshotsIn(a.ids.workspaceId)).toHaveLength(1);
    expect(b.search("the treaty").response.outcome).toBe("NO_MATCH");
    expect(a.search("private note").response.outcome).toBe("NO_MATCH");

    const fromA = a.search("the treaty");
    const match = fromA.choices[0]?.match;
    if (match === undefined) throw new Error("match expected");
    expect(() =>
      evidenceAnchorFromSearchMatch(stores.index, {
        workspaceId: b.ids.workspaceId,
        match,
        occurrence: 0,
      }),
    ).toThrow(WorkbenchError);
  });

  it("gives every session its own workspace, user and source identities", () => {
    const clock = deterministicIdClock();
    const a = createSession(clock);
    const b = createSession(clock);
    const all = [...Object.values(a.ids), ...Object.values(b.ids)];
    expect(new Set(all).size).toBe(all.length);
  });
});
