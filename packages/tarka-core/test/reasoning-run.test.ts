import {
  Acquisition,
  type CodePointSpan,
  type EvidenceAnchor,
  type EvidenceAnchorSegment,
  Passage,
  passageContentHash,
  quotedTextHash,
  type SnapshotContext,
  SourceSnapshot,
  type Ulid,
} from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  Conclusion,
  conclusionOf,
  createAnchorReference,
  createArgument,
  createContradiction,
  createCounterargument,
  createDefinition,
  createEvidenceRelationship,
  createInference,
  createInquiry,
  createProposition,
  type Disposition,
  executeChallengeRun,
  executeReasoningRun,
  executeWhatIfRun,
  getRun,
  type ReasoningRun,
  type RecordRef,
  type RecordType,
  type RunSourceReader,
  reject,
  reviseQuestion,
  runsOf,
  StageRecord,
  stageRecordsOf,
  summariseBasisConditions,
  TARKA_STAGES,
  type TarkaDeps,
  type TarkaRecord,
  TarkaRuleViolation,
  type TarkaViolationCode,
  UNVERIFIED_REASON,
  UncertaintyAssessment,
  uncertaintyAssessmentsOf,
  withdrawAcceptance,
} from "../src/index.js";
import { LLM, testDeps, USER, ulid, WS_A, WS_B } from "./helpers.js";

// --- source fixtures ---------------------------------------------------------

const SNAP = ulid(700001);
const ACQ = ulid(700002);
const TEXT = "The treaty was ratified in 1648.";
const PDF_SHA = "f".repeat(64);

function stored(id: Ulid, snapshotId: Ulid, original: string): Passage {
  return Passage.parse({
    id,
    snapshotId,
    text: { contentState: "STORED", original, contentHash: passageContentHash(original) },
  });
}

function context(
  snapshotId: Ulid,
  acquisitionId: Ulid,
  passages: readonly Passage[],
): SnapshotContext {
  const snapshot = SourceSnapshot.parse({
    id: snapshotId,
    sourceId: ulid(720001),
    producedBy: { kind: "ACQUISITION", acquisitionId },
    passageOrder: passages.map((p) => p.id),
  });
  return { snapshot, passages: new Map(passages.map((p) => [p.id, p])) };
}

function seg(passage: Passage, span: CodePointSpan): EvidenceAnchorSegment {
  if (passage.text.contentState !== "STORED") throw new Error("needs stored text");
  return {
    passageId: passage.id,
    contentHash: passage.text.contentHash,
    span,
    quotedTextHash: quotedTextHash(passage.text.original, span),
  };
}

const passage = stored(ulid(710001), SNAP, TEXT);
const anchor: EvidenceAnchor = {
  snapshotId: SNAP,
  segments: [seg(passage, { start: 0, end: [...TEXT].length })],
  joins: [],
};
const acquisition = Acquisition.parse({
  id: ACQ,
  method: "USER_UPLOAD",
  acquiredAt: "2026-11-30T08:00:00.000Z",
  agentId: ulid(730001),
  manifest: { files: [{ path: "treaty.pdf", sizeBytes: 1024, sha256: PDF_SHA }] },
});

/** Visible only in WS_A. `withAcquisition: false` simulates an unavailable acquisition record. */
function reader(withAcquisition = true): RunSourceReader {
  return {
    snapshotContext: (ws, id) =>
      ws === WS_A && id === SNAP ? context(SNAP, ACQ, [passage]) : undefined,
    acquisition: (ws, id) =>
      withAcquisition && ws === WS_A && id === ACQ ? acquisition : undefined,
  };
}

// --- scenario ------------------------------------------------------------------

function expectViolation(fn: () => unknown, code: TarkaViolationCode) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(TarkaRuleViolation);
    expect((e as TarkaRuleViolation).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

/**
 * WS_A: an inquiry with one question (v1, v2); claim C; EVIDENCE source S anchored verbatim;
 * premise P; rival D. Kinds: S EVIDENCE accepted for v2; C FACT unaccepted; P ASSUMPTION
 * rejected; D INTERPRETATION accepted then withdrawn. Relationships: S SUPPORTS C, P → C,
 * C contradicts D, an Argument for C and a Counterargument against it, an inquiry definition.
 * WS_B: a parallel inquiry with its own records, which no WS_A run may read.
 */
function scenario() {
  const deps = testDeps();
  const sources = reader();
  const inquiry = createInquiry(deps, {
    workspaceId: WS_A,
    objective: "Treaty dating",
    origin: USER,
  });
  const { question, version: v1 } = addQuestion(deps, {
    inquiryId: inquiry.id,
    text: "When?",
    origin: USER,
  });
  const v2 = reviseQuestion(deps, {
    questionId: question.id,
    text: "In which year?",
    origin: USER,
  });
  const prop = (text: string) => createProposition(deps, { workspaceId: WS_A, text, origin: LLM });
  const C = prop("The treaty was ratified in 1648.");
  const S = prop(TEXT);
  const P = prop("The treaty was signed in 1648.");
  const D = prop("The treaty was ratified in 1650.");
  const role = assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: C.id, origin: USER });
  const kind = (propositionId: Ulid, k: "EVIDENCE" | "FACT" | "ASSUMPTION" | "INTERPRETATION") =>
    assignKind(deps, { propositionId, inquiryId: inquiry.id, kind: k, origin: LLM });
  const scopeOf = (target: Ulid, questionVersionId = v2.id) => ({
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId,
    use: "KIND_ASSIGNMENT" as const,
    target: { type: "KindAssignment", id: target },
    principal: USER,
  });
  const kS = kind(S.id, "EVIDENCE");
  const kC = kind(C.id, "FACT");
  const kP = kind(P.id, "ASSUMPTION");
  const kD = kind(D.id, "INTERPRETATION");
  const acceptS = accept(deps, scopeOf(kS.id));
  reject(deps, scopeOf(kP.id));
  const acceptD = accept(deps, scopeOf(kD.id));
  withdrawAcceptance(deps, { acceptanceId: acceptD.id, principal: USER });
  const anchorRef = createAnchorReference(deps, sources, {
    propositionId: S.id,
    anchor,
    mode: "VERBATIM",
    origin: LLM,
  });
  const rel = createEvidenceRelationship(deps, {
    sourcePropositionId: S.id,
    targetPropositionId: C.id,
    polarity: "SUPPORTS",
    origin: LLM,
  });
  const inf = createInference(deps, {
    premisePropositionIds: [P.id],
    derivedPropositionId: C.id,
    method: "m",
    origin: LLM,
  });
  const contradiction = createContradiction(deps, {
    propositionIds: [C.id, D.id],
    basis: "different years",
    origin: LLM,
  });
  const argument = createArgument(deps, {
    targetPropositionId: C.id,
    components: [
      { type: "EvidenceRelationship", id: rel.id },
      { type: "Inference", id: inf.id },
      { type: "Proposition", id: P.id },
    ],
    origin: USER,
  });
  const counter = createCounterargument(deps, {
    attackTarget: { type: "Argument", id: argument.id },
    components: [{ type: "Proposition", id: D.id }],
    origin: LLM,
  });
  const definition = createDefinition(deps, {
    workspaceId: WS_A,
    term: "ratified",
    content: "formally confirmed",
    scope: { kind: "INQUIRY", inquiryId: inquiry.id },
    origin: USER,
  });
  // Workspace B: everything a careless run might pick up.
  const foreignInquiry = createInquiry(deps, { workspaceId: WS_B, objective: "B", origin: USER });
  const fq = addQuestion(deps, { inquiryId: foreignInquiry.id, text: "B?", origin: USER });
  const F1 = createProposition(deps, { workspaceId: WS_B, text: "F1.", origin: USER });
  const F2 = createProposition(deps, { workspaceId: WS_B, text: "F2.", origin: USER });
  assignClaimRole(deps, { inquiryId: foreignInquiry.id, propositionId: F1.id, origin: USER });
  assignKind(deps, {
    propositionId: F1.id,
    inquiryId: foreignInquiry.id,
    kind: "EVIDENCE",
    origin: USER,
  });
  const fRel = createEvidenceRelationship(deps, {
    sourcePropositionId: F1.id,
    targetPropositionId: F2.id,
    polarity: "CONTRADICTS",
    origin: USER,
  });
  createInference(deps, {
    premisePropositionIds: [F1.id],
    derivedPropositionId: F2.id,
    method: "m",
    origin: USER,
  });
  createContradiction(deps, { propositionIds: [F1.id, F2.id], basis: "b", origin: USER });
  const fDefinition = createDefinition(deps, {
    workspaceId: WS_B,
    term: "ratified",
    content: "foreign sense",
    scope: { kind: "DOMAIN", extensionId: "general" },
    origin: USER,
  });

  /** The explicit selection used by default: every WS_A input of the scenario. */
  const inputs: RecordRef[] = [
    { type: "ClaimRole", id: role.id },
    { type: "KindAssignment", id: kS.id },
    { type: "KindAssignment", id: kC.id },
    { type: "KindAssignment", id: kP.id },
    { type: "KindAssignment", id: kD.id },
    { type: "Definition", id: definition.id },
    { type: "AnchorReference", id: anchorRef.id },
    { type: "EvidenceRelationship", id: rel.id },
    { type: "Inference", id: inf.id },
    { type: "Contradiction", id: contradiction.id },
    { type: "Argument", id: argument.id },
    { type: "Counterargument", id: counter.id },
  ];
  const run = (
    questionVersionId = v2.id,
    over: Partial<Parameters<typeof executeReasoningRun>[2]> = {},
  ) =>
    executeReasoningRun(deps, sources, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId,
      answerPropositionId: C.id,
      inputs,
      principal: USER,
      ...over,
    });
  return {
    deps,
    sources,
    inquiry,
    question,
    v1,
    v2,
    C,
    S,
    P,
    D,
    role,
    kS,
    kC,
    kP,
    kD,
    acceptS,
    anchorRef,
    rel,
    inf,
    contradiction,
    argument,
    counter,
    definition,
    foreign: {
      inquiry: foreignInquiry,
      question: fq.question,
      version: fq.version,
      F1,
      F2,
      fRel,
      fDefinition,
    },
    run,
    scopeOf,
    inputs,
  };
}

function dispositions(deps: TarkaDeps, run: ReasoningRun): Map<string, Disposition> {
  return new Map(
    stageRecordsOf(deps, WS_A, run.id).flatMap((s) =>
      s.dispositions.map((d) => [`${d.record.type}:${d.record.id}`, d]),
    ),
  );
}

function disposition(deps: TarkaDeps, run: ReasoningRun, type: RecordType, id: Ulid): Disposition {
  const d = dispositions(deps, run).get(`${type}:${id}`);
  if (d === undefined) throw new Error(`no disposition for ${type} ${id}`);
  return d;
}

/** Every record reference reachable from a run's records. */
function allRefs(deps: TarkaDeps, run: ReasoningRun): RecordRef[] {
  const stages = stageRecordsOf(deps, WS_A, run.id);
  return [
    ...run.activeInputs,
    ...run.excludedInputs.map((e) => e.record),
    ...stages.flatMap((s) => [
      ...s.consumed,
      ...s.produced,
      ...s.dispositions.map((d) => d.record),
      ...s.checks.map((c) => c.target),
    ]),
    ...uncertaintyAssessmentsOf(deps, WS_A, run.id).flatMap((u) => u.openRecords),
  ];
}

function snapshotStore(deps: TarkaDeps): Record<string, readonly TarkaRecord[]> {
  const types: RecordType[] = [
    "Inquiry",
    "Question",
    "QuestionVersion",
    "Proposition",
    "ClaimRole",
    "KindAssignment",
    "Definition",
    "Acceptance",
    "AnchorReference",
    "EvidenceRelationship",
    "Inference",
    "Contradiction",
    "Argument",
    "Counterargument",
  ];
  return Object.fromEntries(types.map((t) => [t, deps.store.list(t)]));
}

// --- ReasoningRun --------------------------------------------------------------

describe("ReasoningRun", () => {
  it("records the exact inquiry, question, version, workspace and principal, with all outputs written together", () => {
    const s = scenario();
    const run = s.run();
    expect(run).toMatchObject({
      type: "ReasoningRun",
      workspaceId: WS_A,
      inquiryId: s.inquiry.id,
      questionId: s.question.id,
      questionVersionId: s.v2.id,
      principal: USER,
      mode: { kind: "STANDARD" },
      pipeline: { id: "tarka.reasoning-run", version: "1" },
    });
    expect(s.deps.store.get("ReasoningRun", run.id)).toEqual(run);
    const stages = stageRecordsOf(s.deps, WS_A, run.id);
    expect(stages.map((x) => x.id)).toEqual(run.outputs.stageRecordIds);
    expect(conclusionOf(s.deps, WS_A, run.id).id).toBe(run.outputs.conclusionId);
    expect(uncertaintyAssessmentsOf(s.deps, WS_A, run.id).map((u) => u.id)).toEqual(
      run.outputs.uncertaintyAssessmentIds,
    );
    expect(run.limitations).toContain(UNVERIFIED_REASON);
  });

  it("evaluates the exact version requested and never substitutes a newer one or carries acceptance across versions", () => {
    const s = scenario();
    const onV1 = s.run(s.v1.id);
    const onV2 = s.run(s.v2.id);
    expect(onV1.questionVersionId).toBe(s.v1.id);
    // The EVIDENCE kind was accepted for v2 only.
    expect(disposition(s.deps, onV1, "KindAssignment", s.kS.id)).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "NOT_ACCEPTED",
    });
    expect(disposition(s.deps, onV2, "KindAssignment", s.kS.id)).toMatchObject({
      activation: "ACTIVE",
      acceptanceId: s.acceptS.id,
    });
    expect(onV1.activeInputs).toEqual([]);
    expect(onV2.activeInputs).toEqual([{ type: "KindAssignment", id: s.kS.id }]);
    expect(onV2.acceptancesReliedOn).toEqual([s.acceptS.id]);
  });

  it("does not transfer acceptance between principals", () => {
    const s = scenario();
    const other = { actorType: "USER" as const, agentId: ulid(800009) };
    const run = s.run(s.v2.id, { principal: other });
    expect(run.principal).toEqual(other);
    expect(run.activeInputs).toEqual([]);
    expect(disposition(s.deps, run, "KindAssignment", s.kS.id).inactiveReason).toBe("NOT_ACCEPTED");
  });

  it("rejects an LLM principal, unknown or mismatched references and a foreign answer, writing nothing", () => {
    const s = scenario();
    const before = s.deps.store.size;
    expectViolation(() => s.run(s.v2.id, { principal: LLM }), "HUMAN_DECISION_REQUIRED");
    expectViolation(() => s.run(s.v2.id, { inquiryId: ulid(777) }), "NOT_FOUND");
    expectViolation(() => s.run(s.v2.id, { questionId: s.foreign.question.id }), "SCOPE_MISMATCH");
    expectViolation(() => s.run(s.foreign.version.id), "SCOPE_MISMATCH");
    expectViolation(
      () => s.run(s.foreign.version.id, { questionId: s.foreign.question.id }),
      "SCOPE_MISMATCH",
    );
    expectViolation(() => s.run(ulid(778)), "NOT_FOUND");
    expectViolation(() => s.run(s.v2.id, { answerPropositionId: ulid(779) }), "NOT_FOUND");
    expectViolation(
      () => s.run(s.v2.id, { answerPropositionId: s.foreign.F1.id }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(() => s.run(s.v2.id, { answerPropositionId: s.kS.id }), "NOT_FOUND");
    expect(s.deps.store.size).toBe(before);
  });

  it("reads only its own workspace: no record of another workspace appears anywhere in the run", () => {
    const s = scenario();
    const run = s.run();
    const foreignIds = new Set<string>(
      [
        s.foreign.inquiry.id,
        s.foreign.F1.id,
        s.foreign.F2.id,
        s.foreign.fRel.id,
        s.foreign.fDefinition.id,
      ].concat(
        (["ClaimRole", "KindAssignment", "Inference", "Contradiction"] as const).flatMap((t) =>
          s.deps.store
            .list(t)
            .filter((r) => JSON.stringify(r).includes(s.foreign.F1.id))
            .map((r) => r.id),
        ),
      ),
    );
    const refs = allRefs(s.deps, run);
    expect(refs.length).toBeGreaterThan(10);
    for (const r of refs) expect(foreignIds.has(r.id), `${r.type} ${r.id}`).toBe(false);
  });

  it("is immutable and leaves every other record unchanged", () => {
    const s = scenario();
    const before = snapshotStore(s.deps);
    const first = s.run();
    const firstStages = stageRecordsOf(s.deps, WS_A, first.id);
    const second = s.run();
    expect(second.id).not.toBe(first.id);
    expect(s.deps.store.get("ReasoningRun", first.id)).toEqual(first);
    expect(stageRecordsOf(s.deps, WS_A, first.id)).toEqual(firstStages);
    expect(snapshotStore(s.deps)).toEqual(before);
    expect(() => s.deps.store.append({ ...first, limitations: [] })).toThrow(/append-only/);
  });

  it("writes nothing when any output cannot be written (atomic)", () => {
    const s = scenario();
    const before = s.deps.store.size;
    let n = 0;
    const clash: TarkaDeps = { ...s.deps, newId: () => (n++ === 5 ? s.C.id : ulid(990000 + n)) };
    expect(() =>
      executeReasoningRun(clash, s.sources, {
        inquiryId: s.inquiry.id,
        questionId: s.question.id,
        questionVersionId: s.v2.id,
        answerPropositionId: s.C.id,
        inputs: s.inputs,
        principal: USER,
      }),
    ).toThrow(/append-only/);
    expect(s.deps.store.size).toBe(before);
    expect(s.deps.store.list("ReasoningRun")).toEqual([]);
  });

  it("is deterministic with injected IDs and clock", () => {
    expect(scenario().run()).toEqual(scenario().run());
  });

  it("exposes runs only through their workspace", () => {
    const s = scenario();
    const run = s.run();
    expectViolation(() => getRun(s.deps, WS_B, run.id), "WORKSPACE_MISMATCH");
    expectViolation(() => stageRecordsOf(s.deps, WS_B, run.id), "WORKSPACE_MISMATCH");
    expectViolation(() => conclusionOf(s.deps, WS_B, run.id), "WORKSPACE_MISMATCH");
    expectViolation(() => uncertaintyAssessmentsOf(s.deps, WS_B, run.id), "WORKSPACE_MISMATCH");
    expectViolation(() => runsOf(s.deps, WS_B, s.inquiry.id), "WORKSPACE_MISMATCH");
    expectViolation(() => getRun(s.deps, WS_A, s.C.id), "NOT_FOUND");
    expect(runsOf(s.deps, WS_A, s.inquiry.id)).toEqual([run]);
  });
});

// --- StageRecord ---------------------------------------------------------------

describe("StageRecord", () => {
  it("writes one record per DR-002 stage, in order, each belonging to the run", () => {
    const s = scenario();
    const run = s.run();
    const stages = stageRecordsOf(s.deps, WS_A, run.id);
    expect(stages.map((x) => x.stage)).toEqual([...TARKA_STAGES]);
    expect(stages.map((x) => x.sequence)).toEqual(TARKA_STAGES.map((_, i) => i + 1));
    for (const st of stages) expect(st.runId).toBe(run.id);
    expect(stages[0]?.consumed).toEqual([
      { type: "Inquiry", id: s.inquiry.id },
      { type: "Question", id: s.question.id },
      { type: "QuestionVersion", id: s.v2.id },
    ]);
  });

  it("rejects an unknown stage or a sequence out of DR-002 order", () => {
    const s = scenario();
    const st = stageRecordsOf(s.deps, WS_A, s.run().id)[1] as StageRecord;
    expect(StageRecord.safeParse({ ...st, sequence: 3 }).success).toBe(false);
    expect(StageRecord.safeParse({ ...st, stage: "SCORING" }).success).toBe(false);
    expect(StageRecord.safeParse({ ...st, sequence: 14 }).success).toBe(false);
  });

  it("records executed checks with rule identity and version; the grapheme check is PENDING, never PASS", () => {
    const s = scenario();
    const sourcesStage = stageRecordsOf(s.deps, WS_A, s.run().id).find(
      (x) => x.stage === "SOURCES",
    ) as StageRecord;
    const byConcern = new Map(sourcesStage.checks.map((c) => [c.concern, c]));
    expect(byConcern.get("GRAPHEME_BOUNDARIES")).toMatchObject({ outcome: "PENDING" });
    expect(byConcern.get("GRAPHEME_BOUNDARIES")?.reason).toMatch(/OQ-E13/);
    for (const concern of [
      "STRUCTURAL_VALIDATION",
      "SOURCE_SNAPSHOT_IDENTITY",
      "PASSAGE_BOUNDARIES",
      "HASH_INTEGRITY",
      "VERBATIM_TEXT_FIDELITY",
    ]) {
      expect(byConcern.get(concern), concern).toMatchObject({
        outcome: "PASS",
        target: { type: "AnchorReference", id: s.anchorRef.id },
        rule: { id: `tarka.anchor-reference.${concern.toLowerCase()}`, version: "1" },
      });
    }
    expect(
      sourcesStage.checks.every(
        (c) => !(c.concern === "GRAPHEME_BOUNDARIES" && c.outcome === "PASS"),
      ),
    ).toBe(true);
    const run = s.deps.store.list("ReasoningRun")[0] as ReasoningRun;
    expect(run.rules).toContainEqual({ id: "tarka.anchor-reference.hash_integrity", version: "1" });
  });

  it("records a failed check as FAIL and the run marks P6 grounding UNMET", () => {
    const s = scenario();
    const wrong = createProposition(s.deps, {
      workspaceId: WS_A,
      text: "Not the anchored text.",
      origin: USER,
    });
    const badAnchor = createAnchorReference(s.deps, s.sources, {
      propositionId: wrong.id,
      anchor,
      mode: "VERBATIM",
      origin: USER,
    });
    const rel = createEvidenceRelationship(s.deps, {
      sourcePropositionId: wrong.id,
      targetPropositionId: s.C.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    const run = s.run(s.v2.id, {
      inputs: [...s.inputs, { type: "EvidenceRelationship", id: rel.id }],
    });
    const checks = (
      stageRecordsOf(s.deps, WS_A, run.id).find((x) => x.stage === "SOURCES") as StageRecord
    ).checks;
    expect(
      checks.find((c) => c.target.id === badAnchor.id && c.concern === "VERBATIM_TEXT_FIDELITY")
        ?.outcome,
    ).toBe("FAIL");
    const d = disposition(s.deps, run, "EvidenceRelationship", rel.id);
    expect(d.conditions?.find((c) => c.condition === "P6_GROUNDING")?.outcome).toBe("UNMET");
  });

  it("is append-only", () => {
    const s = scenario();
    const st = stageRecordsOf(s.deps, WS_A, s.run().id)[0] as StageRecord;
    expect(() => s.deps.store.append({ ...st, limitations: ["edited"] })).toThrow(/append-only/);
  });
});

// --- Dispositions: activation, eligibility, status ----------------------------

describe("input dispositions", () => {
  it("reports each KindAssignment by the latest acceptance event in the exact scope", () => {
    const s = scenario();
    const run = s.run();
    expect(disposition(s.deps, run, "KindAssignment", s.kS.id)).toMatchObject({
      activation: "ACTIVE",
    });
    expect(disposition(s.deps, run, "KindAssignment", s.kC.id)).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "NOT_ACCEPTED",
    });
    expect(disposition(s.deps, run, "KindAssignment", s.kP.id)).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "REJECTED",
    });
    expect(disposition(s.deps, run, "KindAssignment", s.kD.id)).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "WITHDRAWN",
    });
    const provenance = stageRecordsOf(s.deps, WS_A, run.id).find(
      (x) => x.stage === "PROVENANCE",
    ) as StageRecord;
    expect(provenance.consumed).toEqual([{ type: "Acceptance", id: s.acceptS.id }]);
  });

  it("keeps an EvidenceRelationship inactive and not eligible, naming every governed condition", () => {
    const s = scenario();
    const d = disposition(s.deps, s.run(), "EvidenceRelationship", s.rel.id);
    expect(d).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "ACCEPTANCE_USE_NOT_ENABLED",
      eligibility: "NOT_ELIGIBLE",
    });
    expect(Object.fromEntries((d.conditions ?? []).map((c) => [c.condition, c.outcome]))).toEqual({
      EVIDENCE_CLASSIFICATION: "MET",
      RELATIONSHIP_ACCEPTANCE: "UNMET",
      P6_GROUNDING: "PENDING",
    });
    const onV1 = disposition(s.deps, s.run(s.v1.id), "EvidenceRelationship", s.rel.id);
    expect(onV1.conditions?.find((c) => c.condition === "EVIDENCE_CLASSIFICATION")?.outcome).toBe(
      "UNMET",
    );
  });

  it("adds the paraphrase-faithfulness condition for a paraphrased source and reports an unanchored source as not evaluated", () => {
    const s = scenario();
    createAnchorReference(s.deps, s.sources, {
      propositionId: s.S.id,
      anchor,
      mode: "PARAPHRASE",
      origin: USER,
    });
    const unanchored = createEvidenceRelationship(s.deps, {
      sourcePropositionId: s.P.id,
      targetPropositionId: s.C.id,
      polarity: "CONTRADICTS",
      origin: USER,
    });
    const run = s.run(s.v2.id, {
      inputs: [...s.inputs, { type: "EvidenceRelationship", id: unanchored.id }],
    });
    const d = disposition(s.deps, run, "EvidenceRelationship", s.rel.id);
    expect(d.conditions?.find((c) => c.condition === "PARAPHRASE_FAITHFULNESS")?.outcome).toBe(
      "UNMET",
    );
    const u = disposition(s.deps, run, "EvidenceRelationship", unanchored.id);
    expect(u.conditions?.find((c) => c.condition === "P6_GROUNDING")?.outcome).toBe(
      "NOT_EVALUATED",
    );
    expect(u.eligibility).toBe("NOT_ELIGIBLE");
  });

  it("keeps inferences, contradictions, groupings and definitions inactive for their governed reasons", () => {
    const s = scenario();
    const run = s.run();
    expect(disposition(s.deps, run, "Inference", s.inf.id)).toMatchObject({
      activation: "INACTIVE",
      inactiveReason: "ACCEPTANCE_USE_NOT_ENABLED",
      eligibility: "NOT_ELIGIBLE",
    });
    expect(
      disposition(s.deps, run, "Inference", s.inf.id).conditions?.map((c) => [
        c.condition,
        c.outcome,
      ]),
    ).toEqual([
      ["STEP_ACCEPTANCE", "UNMET"],
      ["PREMISE_ACCEPTANCE", "UNMET"],
    ]);
    expect(disposition(s.deps, run, "Contradiction", s.contradiction.id)).toMatchObject({
      inactiveReason: "ACCEPTANCE_USE_NOT_ENABLED",
    });
    expect(disposition(s.deps, run, "Argument", s.argument.id)).toMatchObject({
      inactiveReason: "ACCEPTANCE_DEFERRED",
    });
    expect(disposition(s.deps, run, "Counterargument", s.counter.id)).toMatchObject({
      inactiveReason: "ACCEPTANCE_DEFERRED",
    });
    expect(disposition(s.deps, run, "Definition", s.definition.id)).toMatchObject({
      inactiveReason: "ACCEPTANCE_OPEN",
    });
    expect(
      disposition(s.deps, run, "Contradiction", s.contradiction.id).eligibility,
    ).toBeUndefined();
  });

  it("never makes any basis eligible and relies on no source while acceptance uses are disabled", () => {
    const s = scenario();
    const run = s.run();
    for (const d of dispositions(s.deps, run).values()) expect(d.eligibility).not.toBe("ELIGIBLE");
    expect(run.activeInputs.every((r) => r.type === "KindAssignment")).toBe(true);
    expect(run.sources.every((x) => !x.reliedOn)).toBe(true);
  });

  it("does not activate an Argument's components or create any acceptance", () => {
    const s = scenario();
    const before = s.deps.store.list("Acceptance");
    const run = s.run();
    expect(s.deps.store.list("Acceptance")).toEqual(before);
    for (const r of [
      { type: "EvidenceRelationship" as const, id: s.rel.id },
      { type: "Inference" as const, id: s.inf.id },
    ]) {
      expect(disposition(s.deps, run, r.type, r.id).activation).toBe("INACTIVE");
      expect(run.activeInputs).not.toContainEqual(r);
    }
  });

  it("records claims as UNVERIFIED regardless of kind or acceptance", () => {
    const s = scenario();
    accept(s.deps, s.scopeOf(s.kC.id));
    const run = s.run();
    expect(disposition(s.deps, run, "KindAssignment", s.kC.id).activation).toBe("ACTIVE");
    expect(disposition(s.deps, run, "ClaimRole", s.role.id)).toMatchObject({
      activation: "NOT_APPLICABLE",
      status: "UNVERIFIED",
    });
    expect(conclusionOf(s.deps, WS_A, run.id).status).toBe("UNVERIFIED");
  });
});

// --- Sources manifest -------------------------------------------------------------

describe("source manifest", () => {
  it("records the snapshot, the passage's governed contentHash, the quotedTextHash and the acquisition file SHA-256", () => {
    const s = scenario();
    const run = s.run();
    expect(run.sources).toEqual([
      {
        snapshotId: SNAP,
        available: true,
        passages: [{ passageId: passage.id, contentHash: passage.text.contentHash }],
        quotedTextHashes: [anchor.segments[0]?.quotedTextHash],
        acquisition: { acquisitionId: ACQ, files: [{ path: "treaty.pdf", sha256: PDF_SHA }] },
        reliedOn: false,
      },
    ]);
  });

  it("records an unavailable acquisition as missing and never substitutes another hash", () => {
    const s = scenario();
    const run = executeReasoningRun(s.deps, reader(false), {
      inquiryId: s.inquiry.id,
      questionId: s.question.id,
      questionVersionId: s.v2.id,
      answerPropositionId: s.C.id,
      inputs: s.inputs,
      principal: USER,
    });
    expect(run.sources[0]?.acquisition).toEqual({ acquisitionId: ACQ });
    expect(JSON.stringify(run.sources)).not.toContain(PDF_SHA);
    const sourcesStage = stageRecordsOf(s.deps, WS_A, run.id).find(
      (x) => x.stage === "SOURCES",
    ) as StageRecord;
    expect(
      sourcesStage.limitations.some(
        (l) => l.includes(ACQ) && l.includes("no other hash is substituted"),
      ),
    ).toBe(true);
  });
});

// --- Conclusion and UncertaintyAssessment -------------------------------------------

describe("Conclusion", () => {
  it("belongs to its run, refers to the answer proposition and is UNVERIFIED with the reason", () => {
    const s = scenario();
    const run = s.run();
    const c = conclusionOf(s.deps, WS_A, run.id);
    expect(c).toMatchObject({
      runId: run.id,
      propositionId: s.C.id,
      status: "UNVERIFIED",
      statusReason: UNVERIFIED_REASON,
    });
    const conclusionStage = stageRecordsOf(s.deps, WS_A, run.id).find(
      (x) => x.stage === "CONCLUSION",
    ) as StageRecord;
    expect(conclusionStage.produced).toEqual([{ type: "Conclusion", id: c.id }]);
  });

  it("cannot carry any status other than UNVERIFIED, nor truth or sufficiency fields", () => {
    const s = scenario();
    const c = conclusionOf(s.deps, WS_A, s.run().id);
    for (const status of [
      "SUPPORTED",
      "PARTIALLY_SUPPORTED",
      "CONTRADICTED",
      "CONTESTED",
      "INSUFFICIENT_EVIDENCE",
      "INFERRED",
    ]) {
      expect(Conclusion.safeParse({ ...c, status }).success, status).toBe(false);
    }
    for (const field of ["truth", "verified", "supported", "sufficient", "confidence"]) {
      expect(Conclusion.safeParse({ ...c, [field]: true }).success, field).toBe(false);
    }
  });
});

describe("UncertaintyAssessment", () => {
  it("is produced by the run for its Conclusion, listing the open inputs, with its rule and no score", () => {
    const s = scenario();
    const run = s.run();
    const [u] = uncertaintyAssessmentsOf(s.deps, WS_A, run.id);
    expect(u).toMatchObject({
      runId: run.id,
      target: { type: "Conclusion", id: run.outputs.conclusionId },
      rule: { id: "tarka.run.uncertainty-assessment", version: "1" },
    });
    expect(u?.openRecords).toContainEqual({ type: "EvidenceRelationship", id: s.rel.id });
    expect(u?.openRecords).not.toContainEqual({ type: "KindAssignment", id: s.kS.id });
    for (const field of ["score", "confidence", "band", "threshold", "probability"]) {
      expect(UncertaintyAssessment.safeParse({ ...u, [field]: 0.5 }).success, field).toBe(false);
    }
  });

  it("is distinct from an UNCERTAINTY-kind Proposition: the run creates no proposition or kind", () => {
    const s = scenario();
    const asserted = createProposition(s.deps, {
      workspaceId: WS_A,
      text: "The year is disputed.",
      origin: USER,
    });
    const k = assignKind(s.deps, {
      propositionId: asserted.id,
      inquiryId: s.inquiry.id,
      kind: "UNCERTAINTY",
      origin: USER,
    });
    const before = {
      props: s.deps.store.list("Proposition"),
      kinds: s.deps.store.list("KindAssignment"),
    };
    const run = s.run(s.v2.id, { inputs: [...s.inputs, { type: "KindAssignment", id: k.id }] });
    expect(s.deps.store.list("Proposition")).toEqual(before.props);
    expect(s.deps.store.list("KindAssignment")).toEqual(before.kinds);
    expect(disposition(s.deps, run, "KindAssignment", k.id).inactiveReason).toBe("NOT_ACCEPTED");
    expect(
      uncertaintyAssessmentsOf(s.deps, WS_A, run.id).every((u) => u.target.type === "Conclusion"),
    ).toBe(true);
  });
});

// --- What-if --------------------------------------------------------------------------

describe("what-if runs", () => {
  it("is a separate run with an exclusion manifest; the base run is untouched", () => {
    const s = scenario();
    const base = s.run();
    const baseStages = stageRecordsOf(s.deps, WS_A, base.id);
    const whatIf = executeWhatIfRun(s.deps, s.sources, {
      workspaceId: WS_A,
      baseRunId: base.id,
      exclusions: [{ type: "KindAssignment", id: s.kS.id }],
      principal: USER,
    });
    expect(whatIf.id).not.toBe(base.id);
    expect(whatIf.mode).toEqual({
      kind: "WHAT_IF",
      baseRunId: base.id,
      exclusions: [{ type: "KindAssignment", id: s.kS.id }],
    });
    expect(whatIf.questionVersionId).toBe(base.questionVersionId);
    expect(whatIf.activeInputs).toEqual([]);
    expect(disposition(s.deps, whatIf, "KindAssignment", s.kS.id).inactiveReason).toBe(
      "EXCLUDED_BY_WHAT_IF",
    );
    expect(
      disposition(s.deps, whatIf, "EvidenceRelationship", s.rel.id).conditions?.[0]?.outcome,
    ).toBe("UNMET");
    expect(s.deps.store.get("ReasoningRun", base.id)).toEqual(base);
    expect(stageRecordsOf(s.deps, WS_A, base.id)).toEqual(baseStages);
  });

  it("rejects exclusions that are not inputs of the base run, are foreign, or are empty, writing nothing", () => {
    const s = scenario();
    const base = s.run();
    const before = s.deps.store.size;
    const whatIf = (exclusions: RecordRef[], workspaceId = WS_A) =>
      executeWhatIfRun(s.deps, s.sources, {
        workspaceId,
        baseRunId: base.id,
        exclusions,
        principal: USER,
      });
    expectViolation(() => whatIf([{ type: "Proposition", id: s.C.id }]), "SCOPE_MISMATCH");
    expectViolation(
      () => whatIf([{ type: "EvidenceRelationship", id: s.foreign.fRel.id }]),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () => whatIf([{ type: "KindAssignment", id: s.kS.id }], WS_B),
      "WORKSPACE_MISMATCH",
    );
    expect(() => whatIf([])).toThrow();
    expectViolation(
      () =>
        executeWhatIfRun(s.deps, s.sources, {
          workspaceId: WS_A,
          baseRunId: base.id,
          exclusions: [{ type: "KindAssignment", id: s.kS.id }],
          principal: LLM,
        }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(s.deps.store.size).toBe(before);
  });
});

// --- Challenge ------------------------------------------------------------------------

describe("challenge runs", () => {
  it("targets the exact Conclusion, reports differences only, assigns no outcome and leaves the original untouched", () => {
    const s = scenario();
    const original = s.run();
    const originalConclusion = conclusionOf(s.deps, WS_A, original.id);
    const originalStages = stageRecordsOf(s.deps, WS_A, original.id);
    // Between the runs: the EVIDENCE acceptance is withdrawn and a counter-relationship is recorded.
    withdrawAcceptance(s.deps, { acceptanceId: s.acceptS.id, principal: USER });
    const counterRel = createEvidenceRelationship(s.deps, {
      sourcePropositionId: s.D.id,
      targetPropositionId: s.C.id,
      polarity: "CONTRADICTS",
      origin: USER,
    });
    const challenge = executeChallengeRun(s.deps, s.sources, {
      workspaceId: WS_A,
      conclusionId: originalConclusion.id,
      challengeInputs: [{ type: "EvidenceRelationship", id: counterRel.id }],
      principal: USER,
    });
    expect(challenge.id).not.toBe(original.id);
    expect(challenge.mode).toMatchObject({
      kind: "CHALLENGE",
      challengedRunId: original.id,
      challengedConclusionId: originalConclusion.id,
      challengeInputs: [{ type: "EvidenceRelationship", id: counterRel.id }],
      searches: { counterEvidence: "NOT_PERFORMED", contradiction: "NOT_PERFORMED" },
      conclusionStatus: { before: "UNVERIFIED", after: "UNVERIFIED" },
    });
    if (challenge.mode.kind !== "CHALLENGE") throw new Error("mode");
    const diff = new Map(
      challenge.mode.differences.map((d) => [`${d.record.type}:${d.record.id}`, d]),
    );
    expect(diff.get(`KindAssignment:${s.kS.id}`)).toMatchObject({
      change: "CHANGED",
      before: { activation: "ACTIVE" },
      after: { activation: "INACTIVE", inactiveReason: "WITHDRAWN" },
    });
    expect(diff.get(`EvidenceRelationship:${counterRel.id}`)?.change).toBe("ADDED");
    expect(diff.has(`Inference:${s.inf.id}`)).toBe(false);
    expect(JSON.stringify(challenge)).not.toMatch(/UPHELD|STRENGTHENED|WEAKENED|OVERTURNED/);
    expect(s.deps.store.get("ReasoningRun", original.id)).toEqual(original);
    expect(s.deps.store.get("Conclusion", originalConclusion.id)).toEqual(originalConclusion);
    expect(stageRecordsOf(s.deps, WS_A, original.id)).toEqual(originalStages);
  });

  it("has no outcome field and rejects foreign conclusions or challenge inputs, writing nothing", () => {
    const s = scenario();
    const original = s.run();
    const conclusionId = original.outputs.conclusionId;
    const before = s.deps.store.size;
    const challenge = (over: Partial<Parameters<typeof executeChallengeRun>[2]>) =>
      executeChallengeRun(s.deps, s.sources, {
        workspaceId: WS_A,
        conclusionId,
        challengeInputs: [],
        principal: USER,
        ...over,
      });
    expectViolation(() => challenge({ workspaceId: WS_B }), "WORKSPACE_MISMATCH");
    expectViolation(
      () => challenge({ challengeInputs: [{ type: "Inference", id: s.foreign.fRel.id }] }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        challenge({ challengeInputs: [{ type: "EvidenceRelationship", id: s.foreign.fRel.id }] }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(() => challenge({ conclusionId: original.id }), "NOT_FOUND");
    expectViolation(() => challenge({ principal: LLM }), "HUMAN_DECISION_REQUIRED");
    expect(s.deps.store.size).toBe(before);
    const ok = challenge({});
    expect("outcome" in ok.mode).toBe(false);
    expect(ok.mode.kind === "CHALLENGE" && ok.mode.differences).toEqual([]);
  });
});

describe("summariseBasisConditions", () => {
  const c = (outcome: "MET" | "UNMET" | "PENDING" | "NOT_EVALUATED") => ({
    condition: "P6_GROUNDING" as const,
    outcome,
    reason: "r",
  });
  it("adds no rule: UNMET, then PENDING, then NOT_EVALUATED decide; ELIGIBLE only when all are MET", () => {
    expect(summariseBasisConditions([c("MET"), c("MET")])).toBe("ELIGIBLE");
    expect(summariseBasisConditions([c("MET"), c("NOT_EVALUATED")])).toBe("NOT_EVALUATED");
    expect(summariseBasisConditions([c("NOT_EVALUATED"), c("PENDING")])).toBe(
      "NOT_CURRENTLY_ELIGIBLE",
    );
    expect(summariseBasisConditions([c("PENDING"), c("UNMET")])).toBe("NOT_ELIGIBLE");
  });
});

// --- explicit input selection (M4B.4 follow-up) --------------------------------------

describe("explicit input selection", () => {
  it("evaluates only selected records: nothing unselected becomes an input", () => {
    const s = scenario();
    const run = s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    const ds = dispositions(s.deps, run);
    expect(run.selectedInputs).toEqual([{ type: "EvidenceRelationship", id: s.rel.id }]);
    expect([...ds.keys()].sort()).toEqual(
      [
        `EvidenceRelationship:${s.rel.id}`,
        `KindAssignment:${s.kS.id}`,
        `AnchorReference:${s.anchorRef.id}`,
      ].sort(),
    );
    for (const absent of [
      s.inf.id,
      s.contradiction.id,
      s.argument.id,
      s.counter.id,
      s.kC.id,
      s.role.id,
      s.definition.id,
    ]) {
      expect(JSON.stringify(run)).not.toContain(absent);
    }
  });

  it("records rule-required records as CONSULTED, never as active inputs, even when accepted", () => {
    const s = scenario();
    const run = s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    const via = { type: "EvidenceRelationship", id: s.rel.id };
    expect(disposition(s.deps, run, "KindAssignment", s.kS.id)).toMatchObject({
      selection: "CONSULTED",
      via,
      activation: "ACTIVE",
    });
    expect(disposition(s.deps, run, "AnchorReference", s.anchorRef.id)).toMatchObject({
      selection: "CONSULTED",
      via,
    });
    expect(run.consultedRecords).toEqual([
      { record: { type: "KindAssignment", id: s.kS.id }, via },
      { record: { type: "AnchorReference", id: s.anchorRef.id }, via },
    ]);
    expect(run.activeInputs).toEqual([]);
    expect(run.acceptancesReliedOn).toEqual([]);
    expect(run.excludedInputs.map((e) => e.record)).toEqual([via]);
    // The consulted acceptance still informs the governed condition it was read for.
    expect(
      disposition(s.deps, run, "EvidenceRelationship", s.rel.id).conditions?.[0]?.outcome,
    ).toBe("MET");
  });

  it("adds explicitly referenced dependencies of groupings, recursively, with their provenance", () => {
    const s = scenario();
    const run = s.run(s.v2.id, { inputs: [{ type: "Counterargument", id: s.counter.id }] });
    const counter = { type: "Counterargument", id: s.counter.id };
    const argument = { type: "Argument", id: s.argument.id };
    expect(disposition(s.deps, run, "Counterargument", s.counter.id).selection).toBe("SELECTED");
    expect(disposition(s.deps, run, "Argument", s.argument.id)).toMatchObject({
      selection: "DEPENDENCY",
      via: counter,
    });
    expect(disposition(s.deps, run, "EvidenceRelationship", s.rel.id)).toMatchObject({
      selection: "DEPENDENCY",
      via: argument,
    });
    expect(disposition(s.deps, run, "Inference", s.inf.id)).toMatchObject({
      selection: "DEPENDENCY",
      via: argument,
    });
    expect(dispositions(s.deps, run).has(`Contradiction:${s.contradiction.id}`)).toBe(false);
    for (const d of dispositions(s.deps, run).values()) {
      if (d.selection !== "CONSULTED") expect(d.activation).not.toBe("ACTIVE");
    }
    expect(run.activeInputs).toEqual([]);
    expect(disposition(s.deps, run, "KindAssignment", s.kS.id).selection).toBe("CONSULTED");
  });

  it("rejects inquiry-scoped records of another inquiry in the same workspace", () => {
    const s = scenario();
    const other = createInquiry(s.deps, {
      workspaceId: WS_A,
      objective: "Another objective",
      origin: USER,
    });
    const otherRole = assignClaimRole(s.deps, {
      inquiryId: other.id,
      propositionId: s.D.id,
      origin: USER,
    });
    const otherKind = assignKind(s.deps, {
      propositionId: s.S.id,
      inquiryId: other.id,
      kind: "EVIDENCE",
      origin: USER,
    });
    const otherDefinition = createDefinition(s.deps, {
      workspaceId: WS_A,
      term: "t",
      content: "c",
      scope: { kind: "INQUIRY", inquiryId: other.id },
      origin: USER,
    });
    const before = s.deps.store.size;
    for (const r of [
      { type: "ClaimRole" as const, id: otherRole.id },
      { type: "KindAssignment" as const, id: otherKind.id },
      { type: "Definition" as const, id: otherDefinition.id },
    ]) {
      expectViolation(() => s.run(s.v2.id, { inputs: [r] }), "SCOPE_MISMATCH");
    }
    expect(s.deps.store.size).toBe(before);
    // The other inquiry's EVIDENCE kind is never consulted for this inquiry.
    const run = s.run(s.v1.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    expect(dispositions(s.deps, run).has(`KindAssignment:${otherKind.id}`)).toBe(false);
  });

  it("accepts a domain-scoped definition of the workspace only when selected", () => {
    const s = scenario();
    const domain = createDefinition(s.deps, {
      workspaceId: WS_A,
      term: "ratified",
      content: "domain sense",
      scope: { kind: "DOMAIN", extensionId: "general" },
      origin: USER,
    });
    expect(dispositions(s.deps, s.run()).has(`Definition:${domain.id}`)).toBe(false);
    const run = s.run(s.v2.id, { inputs: [{ type: "Definition", id: domain.id }] });
    expect(disposition(s.deps, run, "Definition", domain.id)).toMatchObject({
      selection: "SELECTED",
      inactiveReason: "ACCEPTANCE_OPEN",
    });
  });

  it("rejects unselectable types, foreign, missing or mislabelled records, writing nothing", () => {
    const s = scenario();
    const before = s.deps.store.size;
    expectViolation(
      () => s.run(s.v2.id, { inputs: [{ type: "Proposition", id: s.C.id }] }),
      "SCOPE_MISMATCH",
    );
    expectViolation(
      () => s.run(s.v2.id, { inputs: [{ type: "Inquiry", id: s.inquiry.id }] }),
      "SCOPE_MISMATCH",
    );
    expectViolation(
      () => s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.foreign.fRel.id }] }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () => s.run(s.v2.id, { inputs: [{ type: "Inference", id: ulid(777) }] }),
      "NOT_FOUND",
    );
    expectViolation(
      () => s.run(s.v2.id, { inputs: [{ type: "Inference", id: s.rel.id }] }),
      "NOT_FOUND",
    );
    expect(s.deps.store.size).toBe(before);
  });

  it("records the selection in order without duplicates, and allows an empty selection", () => {
    const s = scenario();
    const rel = { type: "EvidenceRelationship" as const, id: s.rel.id };
    const inf = { type: "Inference" as const, id: s.inf.id };
    expect(s.run(s.v2.id, { inputs: [inf, rel, inf] }).selectedInputs).toEqual([inf, rel]);
    const empty = s.run(s.v2.id, { inputs: [] });
    expect(empty.selectedInputs).toEqual([]);
    expect(empty.activeInputs).toEqual([]);
    expect(conclusionOf(s.deps, WS_A, empty.id).status).toBe("UNVERIFIED");
  });

  it("evaluates a challenge input together with the challenged run's selection", () => {
    const s = scenario();
    const original = s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    const challenge = executeChallengeRun(s.deps, s.sources, {
      workspaceId: WS_A,
      conclusionId: original.outputs.conclusionId,
      challengeInputs: [{ type: "Contradiction", id: s.contradiction.id }],
      principal: USER,
    });
    expect(challenge.selectedInputs).toEqual([
      { type: "EvidenceRelationship", id: s.rel.id },
      { type: "Contradiction", id: s.contradiction.id },
    ]);
    if (challenge.mode.kind !== "CHALLENGE") throw new Error("mode");
    expect(challenge.mode.differences.map((d) => [d.record.type, d.change])).toEqual([
      ["Contradiction", "ADDED"],
    ]);
    expectViolation(
      () =>
        executeChallengeRun(s.deps, s.sources, {
          workspaceId: WS_A,
          conclusionId: original.outputs.conclusionId,
          challengeInputs: [{ type: "Proposition", id: s.D.id }],
          principal: USER,
        }),
      "SCOPE_MISMATCH",
    );
  });
});

describe("consulted records are only those the governed rules require", () => {
  it("consults only EVIDENCE kinds and anchors of the relationship's source", () => {
    const s = scenario();
    const factOnSource = assignKind(s.deps, {
      propositionId: s.S.id,
      inquiryId: s.inquiry.id,
      kind: "FACT",
      origin: USER,
    });
    const otherAnchor = createAnchorReference(s.deps, s.sources, {
      propositionId: s.C.id,
      anchor,
      mode: "VERBATIM",
      origin: USER,
    });
    const run = s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    const ds = dispositions(s.deps, run);
    expect(ds.has(`KindAssignment:${factOnSource.id}`)).toBe(false);
    expect(ds.has(`AnchorReference:${otherAnchor.id}`)).toBe(false);
    expect(run.consultedRecords.map((c) => c.record.id).sort()).toEqual(
      [s.kS.id, s.anchorRef.id].sort(),
    );
  });

  it("requires a via reference exactly for DEPENDENCY and CONSULTED dispositions", () => {
    const s = scenario();
    const run = s.run(s.v2.id, { inputs: [{ type: "EvidenceRelationship", id: s.rel.id }] });
    const stage = stageRecordsOf(s.deps, WS_A, run.id).find(
      (x) => x.stage === "EVIDENCE",
    ) as StageRecord;
    const selected = stage.dispositions[0] as Disposition;
    expect(
      StageRecord.safeParse({
        ...stage,
        dispositions: [{ ...selected, via: { type: "Argument", id: s.argument.id } }],
      }).success,
    ).toBe(false);
    expect(
      StageRecord.safeParse({ ...stage, dispositions: [{ ...selected, selection: "CONSULTED" }] })
        .success,
    ).toBe(false);
    expect(
      StageRecord.safeParse({
        ...stage,
        dispositions: [
          { ...selected, selection: "DEPENDENCY", via: { type: "Argument", id: s.argument.id } },
        ],
      }).success,
    ).toBe(true);
  });
});

describe("candidate conclusion", () => {
  it("marks the proposition as a principal-supplied candidate and leaves the proposition untouched", () => {
    const s = scenario();
    const run = s.run();
    const c = conclusionOf(s.deps, WS_A, run.id);
    expect(c.propositionSelection).toBe("REQUESTED_BY_PRINCIPAL");
    expect(c.limitations.some((l) => l.includes("candidate supplied by the principal"))).toBe(true);
    expect(s.deps.store.get("Proposition", s.C.id)).toEqual(s.C);
    expect(s.C.origin).toEqual(LLM);
    expect(Conclusion.safeParse({ ...c, propositionSelection: "DERIVED_BY_RUN" }).success).toBe(
      false,
    );
  });
});
