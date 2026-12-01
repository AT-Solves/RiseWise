import {
  Acquisition,
  type EvidenceAnchor,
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
  buildWhyTrace,
  conclusionOf,
  createAnchorReference,
  createArgument,
  createContradiction,
  createEvidenceRelationship,
  createInference,
  createInquiry,
  createProposition,
  executeChallengeRun,
  executeReasoningRun,
  executeWhatIfRun,
  type GroundingClassification,
  type ReasoningRun,
  type RecordRef,
  type RecordType,
  type RunSourceReader,
  reject,
  reviseQuestion,
  type StageRecord,
  stageRecordsOf,
  type TarkaDeps,
  TarkaRuleViolation,
  type TarkaViolationCode,
  uncertaintyAssessmentsOf,
  WhyTrace,
  withdrawAcceptance,
} from "../src/index.js";
import { LLM, testDeps, USER, ulid, WS_A, WS_B } from "./helpers.js";

// --- fixtures ----------------------------------------------------------------------

const SNAP = ulid(700001);
const ACQ = ulid(700002);
const TEXT = "The treaty was ratified in 1648.";
const PDF_SHA = "f".repeat(64);
const passage = Passage.parse({
  id: ulid(710001),
  snapshotId: SNAP,
  text: { contentState: "STORED", original: TEXT, contentHash: passageContentHash(TEXT) },
});
const span = { start: 0, end: [...TEXT].length };
const anchor: EvidenceAnchor = {
  snapshotId: SNAP,
  segments: [
    {
      passageId: passage.id,
      contentHash: passageContentHash(TEXT),
      span,
      quotedTextHash: quotedTextHash(TEXT, span),
    },
  ],
  joins: [],
};
const acquisition = Acquisition.parse({
  id: ACQ,
  method: "USER_UPLOAD",
  acquiredAt: "2026-11-30T08:00:00.000Z",
  agentId: ulid(730001),
  manifest: { files: [{ path: "treaty.pdf", sizeBytes: 1024, sha256: PDF_SHA }] },
});
const ctx: SnapshotContext = {
  snapshot: SourceSnapshot.parse({
    id: SNAP,
    sourceId: ulid(720001),
    producedBy: { kind: "ACQUISITION", acquisitionId: ACQ },
    passageOrder: [passage.id],
  }),
  passages: new Map([[passage.id, passage]]),
};
function reader(opts: { snapshot?: boolean; acquisition?: boolean } = {}): RunSourceReader {
  const { snapshot = true, acquisition: acq = true } = opts;
  return {
    snapshotContext: (ws, id) => (snapshot && ws === WS_A && id === SNAP ? ctx : undefined),
    acquisition: (ws, id) => (acq && ws === WS_A && id === ACQ ? acquisition : undefined),
  };
}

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

/** C (candidate claim), S (EVIDENCE, anchored), P (premise, ASSUMPTION kind rejected), D (rival). */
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
  const scopeOf = (id: Ulid, questionVersionId = v2.id) => ({
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId,
    use: "KIND_ASSIGNMENT" as const,
    target: { type: "KindAssignment", id },
    principal: USER,
  });
  const kS = assignKind(deps, {
    propositionId: S.id,
    inquiryId: inquiry.id,
    kind: "EVIDENCE",
    origin: LLM,
  });
  const kC = assignKind(deps, {
    propositionId: C.id,
    inquiryId: inquiry.id,
    kind: "FACT",
    origin: LLM,
  });
  const kP = assignKind(deps, {
    propositionId: P.id,
    inquiryId: inquiry.id,
    kind: "ASSUMPTION",
    origin: LLM,
  });
  const kD = assignKind(deps, {
    propositionId: D.id,
    inquiryId: inquiry.id,
    kind: "ASSUMPTION",
    origin: LLM,
  });
  accept(deps, scopeOf(kS.id));
  reject(deps, scopeOf(kP.id));
  const accD = accept(deps, scopeOf(kD.id));
  withdrawAcceptance(deps, { acceptanceId: accD.id, principal: USER });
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
    basis: "  Different years, 1648 vs 1650. ",
    origin: LLM,
  });
  const argument = createArgument(deps, {
    targetPropositionId: C.id,
    components: [{ type: "EvidenceRelationship", id: rel.id }],
    origin: USER,
  });
  const inputs: RecordRef[] = [
    { type: "ClaimRole", id: role.id },
    { type: "KindAssignment", id: kS.id },
    { type: "KindAssignment", id: kC.id },
    { type: "KindAssignment", id: kP.id },
    { type: "KindAssignment", id: kD.id },
    { type: "AnchorReference", id: anchorRef.id },
    { type: "EvidenceRelationship", id: rel.id },
    { type: "Inference", id: inf.id },
    { type: "Contradiction", id: contradiction.id },
    { type: "Argument", id: argument.id },
  ];
  const run = (
    opts: { questionVersionId?: Ulid; inputs?: RecordRef[]; sources?: RunSourceReader } = {},
  ) =>
    executeReasoningRun(deps, opts.sources ?? sources, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: opts.questionVersionId ?? v2.id,
      answerPropositionId: C.id,
      inputs: opts.inputs ?? inputs,
      principal: USER,
    });
  const trace = (r: ReasoningRun, workspaceId: Ulid = WS_A) =>
    buildWhyTrace(deps, { workspaceId, runId: r.id });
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
    anchorRef,
    rel,
    inf,
    contradiction,
    argument,
    inputs,
    run,
    trace,
  };
}

/**
 * Appends a copy of `base` (new identities) whose recorded classifications are replaced. Used only for
 * the DIRECTLY_SOURCED / DERIVED states, which no run can produce while acceptance uses are disabled.
 * The copy must still satisfy the GroundingClassification rule.
 */
function syntheticRun(
  deps: TarkaDeps,
  base: ReasoningRun,
  classifications: GroundingClassification[],
  mapStage: (stage: StageRecord) => StageRecord = (x) => x,
): ReasoningRun {
  const id = deps.newId();
  const stageIds = base.outputs.stageRecordIds.map(() => deps.newId());
  const conclusionId = deps.newId();
  const assessmentIds = base.outputs.uncertaintyAssessmentIds.map(() => deps.newId());
  const run: ReasoningRun = {
    ...base,
    id,
    groundingClassifications: classifications,
    outputs: { stageRecordIds: stageIds, conclusionId, uncertaintyAssessmentIds: assessmentIds },
  };
  const stages = stageRecordsOf(deps, base.workspaceId, base.id).map((s, i) =>
    mapStage({
      ...s,
      id: stageIds[i] as Ulid,
      runId: id,
    }),
  );
  const conclusion = {
    ...conclusionOf(deps, base.workspaceId, base.id),
    id: conclusionId,
    runId: id,
  };
  const assessments = uncertaintyAssessmentsOf(deps, base.workspaceId, base.id).map((u, i) => ({
    ...u,
    id: assessmentIds[i] as Ulid,
    runId: id,
  }));
  deps.store.appendAll([run, ...stages, conclusion, ...assessments]);
  return run;
}

const eligibleBasis = (basisType: "EVIDENCE_RELATIONSHIP" | "INFERENCE", recordId: Ulid) => ({
  basisType,
  record: {
    type: basisType === "INFERENCE" ? ("Inference" as const) : ("EvidenceRelationship" as const),
    id: recordId,
  },
  eligibility: "ELIGIBLE" as const,
  conditions: [
    {
      condition: "P6_GROUNDING" as const,
      outcome: "MET" as const,
      reason: "synthetic: all conditions met",
    },
  ],
});

function allRecords(deps: TarkaDeps) {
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
    "ReasoningRun",
    "StageRecord",
    "Conclusion",
    "UncertaintyAssessment",
  ];
  return Object.fromEntries(types.map((t) => [t, deps.store.list(t)]));
}

const grounding = (t: WhyTrace, propositionId: Ulid) => {
  const g = t.grounding.find((x) => x.propositionId === propositionId);
  if (g === undefined) throw new Error(`no grounding for ${propositionId}`);
  return g;
};

// --- A/B: conclusion and grounding -------------------------------------------------------

describe("WhyTrace: conclusion and grounding", () => {
  it("explains an UNSOURCED candidate conclusion from the exact run, question version and recorded reason", () => {
    const s = scenario();
    const run = s.run();
    const t = s.trace(run);
    expect(t).toMatchObject({
      kind: "WhyTrace",
      derivedView: true,
      run: {
        runId: run.id,
        workspaceId: WS_A,
        inquiryId: s.inquiry.id,
        questionId: s.question.id,
        questionVersionId: s.v2.id,
        mode: "STANDARD",
        principalAuthenticated: false,
      },
      conclusion: {
        conclusionId: run.outputs.conclusionId,
        propositionId: s.C.id,
        propositionSelection: "REQUESTED_BY_PRINCIPAL",
        status: "UNVERIFIED",
        statusReason: conclusionOf(s.deps, WS_A, run.id).statusReason,
        statusAlgorithm: "NOT_GOVERNED",
        claims: [{ claimRoleId: s.role.id, status: "UNVERIFIED" }],
      },
    });
    const g = grounding(t, s.C.id);
    expect(g).toMatchObject({
      candidateConclusion: true,
      classification: "UNSOURCED",
      eligibleBasisKinds: [],
      establishes: "GROUNDING_CLASSIFICATION_ONLY",
    });
  });

  it("shows why an incoming SUPPORTS relationship does not qualify, partitioning its conditions", () => {
    const s = scenario();
    const basis = grounding(s.trace(s.run()), s.C.id).directSourceBases[0];
    expect(basis).toMatchObject({
      basisType: "EVIDENCE_RELATIONSHIP",
      record: { id: s.rel.id },
      eligibility: "NOT_ELIGIBLE",
      qualifies: false,
    });
    expect(basis?.metConditions.map((c) => c.condition)).toEqual(["EVIDENCE_CLASSIFICATION"]);
    expect(basis?.unmetConditions.map((c) => c.condition)).toEqual(["RELATIONSHIP_ACCEPTANCE"]);
    expect(basis?.pendingConditions.map((c) => c.condition)).toEqual(["P6_GROUNDING"]);
    expect(basis?.notEvaluatedConditions).toEqual([]);
  });

  it("shows own anchored grounding as pending and derivation as not eligible, with their exact conditions", () => {
    const s = scenario();
    const t = s.trace(s.run());
    expect(grounding(t, s.S.id).directSourceBases[0]).toMatchObject({
      basisType: "OWN_ANCHORED_GROUNDING",
      anchorReferenceIds: [s.anchorRef.id],
      eligibility: "NOT_CURRENTLY_ELIGIBLE",
      qualifies: false,
    });
    const derivation = grounding(t, s.C.id).derivationBases[0];
    expect(derivation?.unmetConditions.map((c) => c.condition)).toEqual([
      "STEP_ACCEPTANCE",
      "PREMISE_ACCEPTANCE",
      "PREMISE_GROUNDING",
    ]);
  });

  it("reports missing EVIDENCE acceptance (another question version) as an unmet condition", () => {
    const s = scenario();
    const basis = grounding(s.trace(s.run({ questionVersionId: s.v1.id })), s.C.id)
      .directSourceBases[0];
    expect(basis?.unmetConditions.map((c) => c.condition)).toEqual([
      "EVIDENCE_CLASSIFICATION",
      "RELATIONSHIP_ACCEPTANCE",
    ]);
  });

  it("renders a recorded DIRECTLY_SOURCED classification without changing it", () => {
    const s = scenario();
    const synthetic = syntheticRun(s.deps, s.run(), [
      {
        propositionId: s.C.id,
        referencedBy: [],
        candidateConclusion: true,
        classification: "DIRECTLY_SOURCED",
        eligibleBasisKinds: ["DIRECT_SOURCE"],
        directSourceBases: [eligibleBasis("EVIDENCE_RELATIONSHIP", s.rel.id)],
        derivationBases: [],
      },
    ]);
    const g = grounding(s.trace(synthetic), s.C.id);
    expect(g).toMatchObject({
      classification: "DIRECTLY_SOURCED",
      eligibleBasisKinds: ["DIRECT_SOURCE"],
    });
    expect(g.directSourceBases[0]).toMatchObject({
      qualifies: true,
      unmetConditions: [],
      pendingConditions: [],
    });
  });

  it("renders a recorded DERIVED classification", () => {
    const s = scenario();
    const synthetic = syntheticRun(s.deps, s.run(), [
      {
        propositionId: s.C.id,
        referencedBy: [],
        candidateConclusion: true,
        classification: "DERIVED",
        eligibleBasisKinds: ["DERIVATION"],
        directSourceBases: [],
        derivationBases: [eligibleBasis("INFERENCE", s.inf.id)],
      },
    ]);
    expect(grounding(s.trace(synthetic), s.C.id)).toMatchObject({
      classification: "DERIVED",
      eligibleBasisKinds: ["DERIVATION"],
    });
  });

  it("keeps DIRECTLY_SOURCED precedence and both labels when both basis types are eligible", () => {
    const s = scenario();
    const synthetic = syntheticRun(s.deps, s.run(), [
      {
        propositionId: s.C.id,
        referencedBy: [],
        candidateConclusion: true,
        classification: "DIRECTLY_SOURCED",
        eligibleBasisKinds: ["DIRECT_SOURCE", "DERIVATION"],
        directSourceBases: [eligibleBasis("EVIDENCE_RELATIONSHIP", s.rel.id)],
        derivationBases: [eligibleBasis("INFERENCE", s.inf.id)],
      },
    ]);
    const g = grounding(s.trace(synthetic), s.C.id);
    expect(g.classification).toBe("DIRECTLY_SOURCED");
    expect(g.eligibleBasisKinds).toEqual(["DIRECT_SOURCE", "DERIVATION"]);
  });

  it("never marks a basis as qualifying unless the run recorded it ELIGIBLE", () => {
    const s = scenario();
    const t = s.trace(s.run());
    const bases = t.grounding.flatMap((g) => [...g.directSourceBases, ...g.derivationBases]);
    expect(bases.length).toBeGreaterThan(0);
    for (const b of bases) expect(b.qualifies).toBe(b.eligibility === "ELIGIBLE");
    expect(bases.every((b) => !b.qualifies)).toBe(true);
    const tampered = { ...t, grounding: t.grounding.map((g) => ({ ...g, establishes: "TRUTH" })) };
    expect(WhyTrace.safeParse(tampered).success).toBe(false);
  });
});

// --- C/D: contradictions, assumptions, inputs ----------------------------------------------

describe("WhyTrace: contradictions, assumptions and inputs", () => {
  it("reports a recorded contradiction with its exact basis and origin, never as evaluated", () => {
    const s = scenario();
    const [c] = s.trace(s.run()).contradictions;
    expect(c).toEqual({
      contradictionId: s.contradiction.id,
      propositionIds: [s.C.id, s.D.id],
      basis: "  Different years, 1648 vs 1650. ",
      origin: LLM,
      selection: "SELECTED",
      activation: "INACTIVE",
      inactiveReason: "ACCEPTANCE_USE_NOT_ENABLED",
      evaluated: false,
    });
  });

  it("lists ASSUMPTION-kind assignments with their acceptance state, never unsupported propositions, and no assumption-use acceptances", () => {
    const s = scenario();
    const a = s.trace(s.run()).assumptions;
    expect(a.assumptionUseEnabled).toBe(false);
    expect(a.acceptedAsAssumptions).toEqual([]);
    expect(a.assumptionKindAssignments).toEqual([
      expect.objectContaining({
        kindAssignmentId: s.kP.id,
        propositionId: s.P.id,
        inactiveReason: "REJECTED",
      }),
      expect.objectContaining({
        kindAssignmentId: s.kD.id,
        propositionId: s.D.id,
        inactiveReason: "WITHDRAWN",
      }),
    ]);
    // C is unsupported (UNSOURCED) but has no ASSUMPTION kind: it is not reported as an assumption.
    expect(a.assumptionKindAssignments.map((x) => x.propositionId)).not.toContain(s.C.id);
  });

  it("separates active, awaiting-acceptance, unavailable-acceptance, rejected or withdrawn, not-eligible and consulted inputs", () => {
    const s = scenario();
    const run = s.run();
    const i = s.trace(run).inputs;
    const ids = (ds: { record: RecordRef }[]) => ds.map((d) => d.record.id).sort();
    expect(i.selected).toEqual(run.selectedInputs);
    expect(i.active).toEqual([{ type: "KindAssignment", id: s.kS.id }]);
    expect(ids(i.awaitingAcceptance)).toEqual([s.kC.id]);
    expect(ids(i.rejectedOrWithdrawn)).toEqual([s.kP.id, s.kD.id].sort());
    expect(ids(i.acceptanceNotAvailable)).toEqual(
      [s.rel.id, s.inf.id, s.contradiction.id, s.argument.id].sort(),
    );
    expect(ids(i.notEligible)).toEqual([s.rel.id, s.inf.id].sort());
    expect(i.excludedByWhatIf).toEqual([]);
    expect(i.consulted).toEqual(run.consultedRecords);
  });
});

// --- E/F: uncertainty and provenance ------------------------------------------------------------

describe("WhyTrace: uncertainty and provenance", () => {
  it("reports recorded assessments, pending and unevaluated items, and recorded limitations, with no score", () => {
    const s = scenario();
    const run = s.run();
    const u = s.trace(run).uncertainty;
    expect(u.assessments).toEqual(uncertaintyAssessmentsOf(s.deps, WS_A, run.id));
    expect(u.pendingChecks.map((c) => c.concern)).toEqual(["GRAPHEME_BOUNDARIES"]);
    expect(u.failedChecks).toEqual([]);
    expect(u.pendingConditions.map((p) => [p.record.type, p.condition.condition]).sort()).toEqual(
      [
        ["EvidenceRelationship", "P6_GROUNDING"],
        ["Proposition", "P6_GROUNDING"],
      ].sort(),
    );
    expect(u.recordedLimitations.some((l) => l.includes("DR-095"))).toBe(true);
    expect(JSON.stringify(u)).not.toMatch(/"(score|confidence|probability|threshold)"/);
  });

  it("traces a proposition through anchor, passage, snapshot and acquisition SHA-256 exactly as recorded", () => {
    const s = scenario();
    const p = s.trace(s.run()).provenance.find((x) => x.propositionId === s.S.id);
    expect(p?.anchorProvenance).toBe("RECORDED");
    expect(p?.anchors[0]).toMatchObject({
      anchorReferenceId: s.anchorRef.id,
      mode: "VERBATIM",
      snapshotId: SNAP,
      snapshotAvailableAtRun: true,
      segments: [
        {
          passageId: passage.id,
          span,
          quotedTextHash: quotedTextHash(TEXT, span),
          anchorContentHash: passageContentHash(TEXT),
          passageContentHash: passageContentHash(TEXT),
        },
      ],
      acquisition: { acquisitionId: ACQ, files: [{ path: "treaty.pdf", sha256: PDF_SHA }] },
      snapshotContentHash: "NOT_DEFINED",
    });
    expect(p?.anchors[0]?.checks.find((c) => c.concern === "GRAPHEME_BOUNDARIES")?.outcome).toBe(
      "PENDING",
    );
    expect(s.trace(s.run()).provenance.find((x) => x.propositionId === s.P.id)).toEqual({
      propositionId: s.P.id,
      anchors: [],
      anchorProvenance: "NOT_REPRESENTED",
    });
  });

  it("reports an unavailable acquisition and an unavailable snapshot as such, never reconstructing them", () => {
    const s = scenario();
    const noAcq = s
      .trace(s.run({ sources: reader({ acquisition: false }) }))
      .provenance.find((x) => x.propositionId === s.S.id);
    expect(noAcq?.anchors[0]?.acquisition).toEqual({
      acquisitionId: ACQ,
      files: "UNAVAILABLE_AT_RUN",
    });
    const noSnap = s
      .trace(s.run({ sources: reader({ snapshot: false }) }))
      .provenance.find((x) => x.propositionId === s.S.id);
    expect(noSnap?.anchors[0]).toMatchObject({
      snapshotAvailableAtRun: false,
      acquisition: "NOT_RECORDED",
    });
    expect(noSnap?.anchors[0]?.segments[0]?.passageContentHash).toBe("NOT_RECORDED");
    expect(JSON.stringify(noSnap)).not.toContain(PDF_SHA);
  });
});

// --- G: history ---------------------------------------------------------------------------

describe("WhyTrace: what-if and challenge history", () => {
  it("lists the what-if and challenge runs recorded against a run, with their differences and no outcome", () => {
    const s = scenario();
    const original = s.run();
    const whatIf = executeWhatIfRun(s.deps, s.sources, {
      workspaceId: WS_A,
      baseRunId: original.id,
      exclusions: [{ type: "KindAssignment", id: s.kS.id }],
      principal: USER,
    });
    withdrawAcceptance(s.deps, {
      acceptanceId: s.deps.store.list("Acceptance")[0]?.id as Ulid,
      principal: USER,
    });
    const challenge = executeChallengeRun(s.deps, s.sources, {
      workspaceId: WS_A,
      conclusionId: original.outputs.conclusionId,
      challengeInputs: [],
      principal: USER,
    });
    const h = s.trace(original).history;
    expect(h.thisRun).toEqual({ kind: "STANDARD" });
    expect(h.outcomesAssigned).toBe(false);
    expect(h.derivedRuns).toEqual([
      { runId: whatIf.id, kind: "WHAT_IF", exclusions: [{ type: "KindAssignment", id: s.kS.id }] },
      expect.objectContaining({
        runId: challenge.id,
        kind: "CHALLENGE",
        challengedConclusionId: original.outputs.conclusionId,
      }),
    ]);
    expect(h.derivedRuns[1]?.differences?.[0]).toMatchObject({
      record: { id: s.kS.id },
      change: "CHANGED",
    });
    const challengeTrace = s.trace(challenge);
    expect(challengeTrace.run.mode).toBe("CHALLENGE");
    expect(challengeTrace.history.thisRun).toMatchObject({
      kind: "CHALLENGE",
      challengedRunId: original.id,
    });
    expect(JSON.stringify(challengeTrace)).not.toMatch(/UPHELD|STRENGTHENED|WEAKENED|OVERTURNED/);
    expect(s.trace(whatIf).inputs.excludedByWhatIf.map((d) => d.record.id)).toEqual([s.kS.id]);
  });
});

describe("WhyTrace: targeted negative cases", () => {
  it("never lists a consulted record as an input awaiting acceptance", () => {
    const s = scenario();
    // On v1 the consulted EVIDENCE kind of S is not accepted; it is consulted, not an input.
    const run = s.run({
      questionVersionId: s.v1.id,
      inputs: [{ type: "EvidenceRelationship", id: s.rel.id }],
    });
    const i = s.trace(run).inputs;
    expect(i.consulted.map((c) => c.record.id)).toContain(s.kS.id);
    expect(i.awaitingAcceptance).toEqual([]);
    expect(i.notEligible.map((d) => d.record.id)).toEqual([s.rel.id]);
  });

  it("counts a recorded NOT_CURRENTLY_ELIGIBLE input as not eligible", () => {
    const s = scenario();
    const base = s.run();
    const synthetic = syntheticRun(s.deps, base, base.groundingClassifications, (stage) =>
      stage.stage === "INFERENCES"
        ? {
            ...stage,
            dispositions: stage.dispositions.map((d) => ({
              ...d,
              eligibility: "NOT_CURRENTLY_ELIGIBLE" as const,
              conditions: [
                {
                  condition: "PREMISE_GROUNDING" as const,
                  outcome: "PENDING" as const,
                  reason: "synthetic",
                },
              ],
            })),
          }
        : stage,
    );
    expect(
      s.trace(synthetic).inputs.notEligible.map((d) => [d.record.id, d.eligibility]),
    ).toContainEqual([s.inf.id, "NOT_CURRENTLY_ELIGIBLE"]);
  });

  it("lists only runs that record this exact run as their base or challenged run", () => {
    const s = scenario();
    const first = s.run();
    const second = s.run();
    executeWhatIfRun(s.deps, s.sources, {
      workspaceId: WS_A,
      baseRunId: second.id,
      exclusions: [{ type: "KindAssignment", id: s.kS.id }],
      principal: USER,
    });
    executeChallengeRun(s.deps, s.sources, {
      workspaceId: WS_A,
      conclusionId: second.outputs.conclusionId,
      challengeInputs: [],
      principal: USER,
    });
    expect(s.trace(first).history.derivedRuns).toEqual([]);
    expect(s.trace(second).history.derivedRuns.map((r) => r.kind)).toEqual([
      "WHAT_IF",
      "CHALLENGE",
    ]);
  });

  it("attaches to each anchor only its own checks", () => {
    const s = scenario();
    const second = createAnchorReference(s.deps, s.sources, {
      propositionId: s.S.id,
      anchor,
      mode: "PARAPHRASE",
      origin: USER,
    });
    const anchors =
      s.trace(s.run()).provenance.find((x) => x.propositionId === s.S.id)?.anchors ?? [];
    expect(anchors.map((a) => a.anchorReferenceId).sort()).toEqual(
      [s.anchorRef.id, second.id].sort(),
    );
    for (const a of anchors) {
      expect(a.checks.length).toBeGreaterThan(0);
      expect(a.checks.every((c) => c.target.id === a.anchorReferenceId)).toBe(true);
    }
  });
});

// --- isolation, determinism, read-only -----------------------------------------------------------

describe("WhyTrace: isolation and integrity", () => {
  it("rejects unknown runs, non-run records and other workspaces", () => {
    const s = scenario();
    const run = s.run();
    expectViolation(() => s.trace({ ...run, id: ulid(777) }), "NOT_FOUND");
    expectViolation(() => buildWhyTrace(s.deps, { workspaceId: WS_A, runId: s.C.id }), "NOT_FOUND");
    expectViolation(() => s.trace(run, WS_B), "WORKSPACE_MISMATCH");
  });

  it("is exact to its run: another question version or inquiry's runs do not appear", () => {
    const s = scenario();
    const onV1 = s.run({ questionVersionId: s.v1.id });
    const onV2 = s.run();
    const other = createInquiry(s.deps, { workspaceId: WS_A, objective: "Other", origin: USER });
    const oq = addQuestion(s.deps, { inquiryId: other.id, text: "Other?", origin: USER });
    executeReasoningRun(s.deps, s.sources, {
      inquiryId: other.id,
      questionId: oq.question.id,
      questionVersionId: oq.version.id,
      answerPropositionId: s.C.id,
      inputs: [],
      principal: USER,
    });
    const t1 = s.trace(onV1);
    expect(t1.run.questionVersionId).toBe(s.v1.id);
    expect(t1.inputs.active).toEqual([]);
    expect(s.trace(onV2).inputs.active).toEqual([{ type: "KindAssignment", id: s.kS.id }]);
    expect(t1.history.derivedRuns).toEqual([]);
  });

  it("does not read another workspace even when it holds similar records", () => {
    const s = scenario();
    const fInq = createInquiry(s.deps, { workspaceId: WS_B, objective: "B", origin: USER });
    const fq = addQuestion(s.deps, { inquiryId: fInq.id, text: "B?", origin: USER });
    const F = createProposition(s.deps, { workspaceId: WS_B, text: "F.", origin: USER });
    const fRun = executeReasoningRun(s.deps, s.sources, {
      inquiryId: fInq.id,
      questionId: fq.question.id,
      questionVersionId: fq.version.id,
      answerPropositionId: F.id,
      inputs: [],
      principal: USER,
    });
    const t = s.trace(s.run());
    expect(JSON.stringify(t)).not.toContain(F.id);
    expect(JSON.stringify(t)).not.toContain(fRun.id);
    expect(
      buildWhyTrace(s.deps, { workspaceId: WS_B, runId: fRun.id }).conclusion.propositionId,
    ).toBe(F.id);
  });

  it("is deterministic and writes nothing", () => {
    const s = scenario();
    const run = s.run();
    const before = allRecords(s.deps);
    const size = s.deps.store.size;
    const a = s.trace(run);
    const b = s.trace(run);
    expect(a).toEqual(b);
    expect(s.deps.store.size).toBe(size);
    expect(allRecords(s.deps)).toEqual(before);
  });
});
