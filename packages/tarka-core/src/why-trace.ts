import { NonEmptyString, SegmentationRecord, Sha256Hex, Ulid } from "@risewise/core";
import { z } from "zod";
import { must } from "./guards.js";
import { conclusionOf, getRun, stageRecordsOf, uncertaintyAssessmentsOf } from "./reasoning-run.js";
import {
  AcceptancePrincipal,
  BasisCondition,
  CheckResult,
  Disposition,
  type GroundingClassification,
  InactiveReason,
  Origin,
  type ReasoningRun,
  RecordRef,
  RunDifference,
  RunMode,
  UncertaintyAssessment,
} from "./records.js";
import type { TarkaDeps } from "./store.js";
import { requireInWorkspace } from "./workspace.js";

/*
 * M4B.5 structured "Why?" trace (ADR-0039 §2.2: "Why?" explanations are
 * derived views, rendered from records and never stored as authority;
 * PR-041, PR-050, PR-051). Built only from one exact run's records and the
 * records they reference, within the run's workspace. It writes nothing,
 * evaluates nothing again, generates no wording and assigns no outcome: every
 * value is copied or filtered from a governed record, and anything not
 * represented is reported as such.
 */

const Conditions = z.array(BasisCondition);

/** One basis of a proposition's grounding, as the run recorded it, with its conditions partitioned. */
const TracedBasis = z.strictObject({
  basisType: z.enum(["OWN_ANCHORED_GROUNDING", "EVIDENCE_RELATIONSHIP", "INFERENCE"]),
  record: RecordRef,
  anchorReferenceIds: z.array(Ulid).optional(),
  eligibility: z.enum(["ELIGIBLE", "NOT_ELIGIBLE", "NOT_CURRENTLY_ELIGIBLE", "NOT_EVALUATED"]),
  /** True only when the run recorded the basis as ELIGIBLE. */
  qualifies: z.boolean(),
  conditions: Conditions,
  metConditions: Conditions,
  unmetConditions: Conditions,
  pendingConditions: Conditions,
  notEvaluatedConditions: Conditions,
});

export const WhyTrace = z.strictObject({
  kind: z.literal("WhyTrace"),
  /** A derived view: never stored, never authority (ADR-0039 §2.2). */
  derivedView: z.literal(true),
  run: z.strictObject({
    runId: Ulid,
    workspaceId: Ulid,
    inquiryId: Ulid,
    questionId: Ulid,
    questionVersionId: Ulid,
    mode: z.enum(["STANDARD", "WHAT_IF", "CHALLENGE"]),
    principal: AcceptancePrincipal,
    /** The principal's identity is caller-supplied and unauthenticated (DR-093 §4; PR-192). */
    principalAuthenticated: z.literal(false),
    pipeline: z.strictObject({ id: NonEmptyString, version: NonEmptyString }),
    createdAt: z.string(),
    limitations: z.array(NonEmptyString),
    /** The run's recorded grapheme segmentation environment, shown as recorded (DR-095). */
    segmentation: SegmentationRecord.optional(),
  }),
  conclusion: z.strictObject({
    conclusionId: Ulid,
    propositionId: Ulid,
    propositionSelection: z.literal("REQUESTED_BY_PRINCIPAL"),
    status: z.literal("UNVERIFIED"),
    statusReason: NonEmptyString,
    /** No claim-status algorithm is governed; every claim and conclusion is UNVERIFIED (ADR-0039 §2.6). */
    statusAlgorithm: z.literal("NOT_GOVERNED"),
    claims: z.array(z.strictObject({ claimRoleId: Ulid, status: z.literal("UNVERIFIED") })),
  }),
  grounding: z.array(
    z.strictObject({
      propositionId: Ulid,
      candidateConclusion: z.boolean(),
      referencedBy: z.array(RecordRef),
      classification: z.enum(["DIRECTLY_SOURCED", "DERIVED", "UNSOURCED"]),
      eligibleBasisKinds: z.array(z.enum(["DIRECT_SOURCE", "DERIVATION"])),
      directSourceBases: z.array(TracedBasis),
      derivationBases: z.array(TracedBasis),
      /** Grounding is not truth, relevance, sufficiency, correctness or status (DR-079 P6-1). */
      establishes: z.literal("GROUNDING_CLASSIFICATION_ONLY"),
    }),
  ),
  contradictions: z.array(
    z.strictObject({
      contradictionId: Ulid,
      propositionIds: z.tuple([Ulid, Ulid]),
      basis: NonEmptyString,
      origin: Origin,
      selection: z.enum(["SELECTED", "DEPENDENCY", "CONSULTED"]),
      activation: z.enum(["ACTIVE", "INACTIVE", "NOT_APPLICABLE"]),
      inactiveReason: InactiveReason.optional(),
      /** Recorded only: no governed mechanism evaluates contradictions (ADR-0038 §2.5; ADR-0033 §6). */
      evaluated: z.literal(false),
    }),
  ),
  assumptions: z.strictObject({
    /** No acceptance can record a proposition as an assumption: the ASSUMPTION use is not enabled. */
    assumptionUseEnabled: z.literal(false),
    acceptedAsAssumptions: z.array(Ulid).length(0),
    /** KindAssignments of the ASSUMPTION kind in the run. A kind is not the assumption use (ADR-0036 §2.2). */
    assumptionKindAssignments: z.array(
      z.strictObject({
        kindAssignmentId: Ulid,
        propositionId: Ulid,
        activation: z.enum(["ACTIVE", "INACTIVE", "NOT_APPLICABLE"]),
        inactiveReason: InactiveReason.optional(),
        acceptanceId: Ulid.optional(),
      }),
    ),
  }),
  inputs: z.strictObject({
    selected: z.array(RecordRef),
    active: z.array(RecordRef),
    /** Inactive inputs that a future acceptance could activate under an enabled use. */
    awaitingAcceptance: z.array(Disposition),
    /** Inactive inputs whose acceptance use is not enabled, deferred or open. */
    acceptanceNotAvailable: z.array(Disposition),
    /** Inactive inputs whose latest acceptance event is REJECT or WITHDRAW. */
    rejectedOrWithdrawn: z.array(Disposition),
    excludedByWhatIf: z.array(Disposition),
    /** Inputs with a recorded eligibility other than ELIGIBLE (P6-2). */
    notEligible: z.array(Disposition),
    /** Read only because a governed rule required them; never inputs (DR-093 §2). */
    consulted: z.array(z.strictObject({ record: RecordRef, via: RecordRef })),
  }),
  uncertainty: z.strictObject({
    assessments: z.array(UncertaintyAssessment),
    pendingChecks: z.array(CheckResult),
    unevaluatedChecks: z.array(CheckResult),
    failedChecks: z.array(CheckResult),
    pendingConditions: z.array(z.strictObject({ record: RecordRef, condition: BasisCondition })),
    unevaluatedConditions: z.array(
      z.strictObject({ record: RecordRef, condition: BasisCondition }),
    ),
    /** Recorded limitations naming absent decisions or capabilities. */
    recordedLimitations: z.array(NonEmptyString),
  }),
  provenance: z.array(
    z.strictObject({
      propositionId: Ulid,
      anchors: z.array(
        z.strictObject({
          anchorReferenceId: Ulid,
          mode: z.enum(["VERBATIM", "PARAPHRASE"]),
          selection: z.enum(["SELECTED", "DEPENDENCY", "CONSULTED"]),
          snapshotId: Ulid,
          snapshotAvailableAtRun: z.union([z.boolean(), z.literal("NOT_RECORDED")]),
          segments: z.array(
            z.strictObject({
              passageId: Ulid,
              span: z.strictObject({ start: z.int(), end: z.int() }),
              quotedTextHash: Sha256Hex,
              /** The contentHash the anchor states. */
              anchorContentHash: Sha256Hex,
              /** The passage's governed contentHash recorded by the run, if recorded. */
              passageContentHash: z.union([Sha256Hex, z.literal("NOT_RECORDED")]),
            }),
          ),
          acquisition: z.union([
            z.strictObject({
              acquisitionId: Ulid,
              files: z.union([
                z.array(z.strictObject({ path: NonEmptyString, sha256: Sha256Hex })),
                z.literal("UNAVAILABLE_AT_RUN"),
              ]),
            }),
            z.literal("NOT_RECORDED"),
          ]),
          /** No canonical SourceSnapshot content hash is defined (ADR-0028 §6). */
          snapshotContentHash: z.literal("NOT_DEFINED"),
          checks: z.array(CheckResult),
        }),
      ),
      /** NOT_REPRESENTED: the run examined no anchor reference for this proposition. */
      anchorProvenance: z.enum(["RECORDED", "NOT_REPRESENTED"]),
    }),
  ),
  history: z.strictObject({
    thisRun: RunMode,
    /** Later runs that record this run as their base or challenged run. */
    derivedRuns: z.array(
      z.strictObject({
        runId: Ulid,
        kind: z.enum(["WHAT_IF", "CHALLENGE"]),
        exclusions: z.array(RecordRef).optional(),
        challengedConclusionId: Ulid.optional(),
        differences: z.array(RunDifference).optional(),
      }),
    ),
    /** Challenge outcomes are not governed (PR-074); none is reported. */
    outcomesAssigned: z.literal(false),
  }),
});
export type WhyTrace = z.infer<typeof WhyTrace>;

const ACCEPTANCE_NOT_AVAILABLE: readonly InactiveReason[] = [
  "ACCEPTANCE_USE_NOT_ENABLED",
  "ACCEPTANCE_DEFERRED",
  "ACCEPTANCE_OPEN",
];

function partition(conditions: readonly BasisCondition[]) {
  const by = (outcome: BasisCondition["outcome"]) =>
    conditions.filter((c) => c.outcome === outcome);
  return {
    conditions: [...conditions],
    metConditions: by("MET"),
    unmetConditions: by("UNMET"),
    pendingConditions: by("PENDING"),
    notEvaluatedConditions: by("NOT_EVALUATED"),
  };
}

function traceBasis(basis: GroundingClassification["directSourceBases"][number]) {
  return {
    basisType: basis.basisType,
    record: basis.record,
    ...(basis.anchorReferenceIds === undefined
      ? {}
      : { anchorReferenceIds: basis.anchorReferenceIds }),
    eligibility: basis.eligibility,
    qualifies: basis.eligibility === "ELIGIBLE",
    ...partition(basis.conditions),
  };
}

/**
 * Builds the structured "Why?" trace of one exact run, which must belong to
 * the given workspace. Read-only and deterministic: the same records give the
 * same trace.
 */
export function buildWhyTrace(
  deps: TarkaDeps,
  input: { workspaceId: Ulid; runId: Ulid },
): WhyTrace {
  const run: ReasoningRun = getRun(deps, input.workspaceId, input.runId);
  const ws = run.workspaceId;
  const stages = stageRecordsOf(deps, ws, run.id);
  const conclusion = conclusionOf(deps, ws, run.id);
  const assessments = uncertaintyAssessmentsOf(deps, ws, run.id);
  const dispositions = stages.flatMap((s) => s.dispositions);
  const inputDispositions = dispositions.filter((d) => d.selection !== "CONSULTED");
  const checks = stages.flatMap((s) => s.checks);
  const loadInWorkspace = <T extends "Contradiction" | "AnchorReference" | "KindAssignment">(
    type: T,
    id: Ulid,
  ) => {
    requireInWorkspace(deps, ws, { type, id });
    return must(deps, type, id);
  };

  // A. Conclusion and claims.
  const claims = dispositions
    .filter((d) => d.record.type === "ClaimRole" && d.status === "UNVERIFIED")
    .map((d) => ({ claimRoleId: d.record.id, status: "UNVERIFIED" as const }));

  // B. Grounding, copied from the run's recorded classifications.
  const grounding = run.groundingClassifications.map((g) => ({
    propositionId: g.propositionId,
    candidateConclusion: g.candidateConclusion,
    referencedBy: g.referencedBy,
    classification: g.classification,
    eligibleBasisKinds: g.eligibleBasisKinds,
    directSourceBases: g.directSourceBases.map(traceBasis),
    derivationBases: g.derivationBases.map(traceBasis),
    establishes: "GROUNDING_CLASSIFICATION_ONLY" as const,
  }));

  // C. Contradictions in the run.
  const contradictions = dispositions
    .filter((d) => d.record.type === "Contradiction")
    .map((d) => {
      const c = loadInWorkspace("Contradiction", d.record.id);
      return {
        contradictionId: c.id,
        propositionIds: c.propositionIds,
        basis: c.basis,
        origin: c.origin,
        selection: d.selection,
        activation: d.activation,
        ...(d.inactiveReason === undefined ? {} : { inactiveReason: d.inactiveReason }),
        evaluated: false as const,
      };
    });

  // D. Assumptions (kind only; the use is not enabled) and input states.
  const assumptionKindAssignments = dispositions
    .filter((d) => d.record.type === "KindAssignment")
    .map((d) => ({ d, k: loadInWorkspace("KindAssignment", d.record.id) }))
    .filter(({ k }) => k.kind === "ASSUMPTION")
    .map(({ d, k }) => ({
      kindAssignmentId: k.id,
      propositionId: k.propositionId,
      activation: d.activation,
      ...(d.inactiveReason === undefined ? {} : { inactiveReason: d.inactiveReason }),
      ...(d.acceptanceId === undefined ? {} : { acceptanceId: d.acceptanceId }),
    }));
  const inactiveWith = (reasons: readonly InactiveReason[]) =>
    inputDispositions.filter(
      (d) => d.inactiveReason !== undefined && reasons.includes(d.inactiveReason),
    );

  // E. Uncertainty and unresolved conditions.
  const conditionsWith = (outcome: BasisCondition["outcome"]) => [
    ...inputDispositions.flatMap((d) =>
      (d.conditions ?? [])
        .filter((c) => c.outcome === outcome)
        .map((condition) => ({ record: d.record, condition })),
    ),
    ...run.groundingClassifications.flatMap((g) =>
      g.directSourceBases
        .filter((b) => b.basisType === "OWN_ANCHORED_GROUNDING")
        .flatMap((b) =>
          b.conditions
            .filter((c) => c.outcome === outcome)
            .map((condition) => ({ record: b.record, condition })),
        ),
    ),
  ];

  // F. Provenance from the run's recorded source manifest only.
  const anchorDispositions = dispositions.filter((d) => d.record.type === "AnchorReference");
  const byProposition = new Map<Ulid, WhyTrace["provenance"][number]["anchors"]>();
  for (const d of anchorDispositions) {
    const a = loadInWorkspace("AnchorReference", d.record.id);
    const source = run.sources.find((s) => s.snapshotId === a.anchor.snapshotId);
    const entry = {
      anchorReferenceId: a.id,
      mode: a.mode,
      selection: d.selection,
      snapshotId: a.anchor.snapshotId,
      snapshotAvailableAtRun: source === undefined ? ("NOT_RECORDED" as const) : source.available,
      segments: a.anchor.segments.map((s) => ({
        passageId: s.passageId,
        span: { start: s.span.start, end: s.span.end },
        quotedTextHash: s.quotedTextHash,
        anchorContentHash: s.contentHash,
        passageContentHash:
          source?.passages.find((p) => p.passageId === s.passageId)?.contentHash ??
          ("NOT_RECORDED" as const),
      })),
      acquisition:
        source?.acquisition === undefined
          ? ("NOT_RECORDED" as const)
          : {
              acquisitionId: source.acquisition.acquisitionId,
              files: source.acquisition.files ?? ("UNAVAILABLE_AT_RUN" as const),
            },
      snapshotContentHash: "NOT_DEFINED" as const,
      checks: checks.filter((c) => c.target.type === "AnchorReference" && c.target.id === a.id),
    };
    byProposition.set(a.propositionId, [...(byProposition.get(a.propositionId) ?? []), entry]);
  }
  const provenance = run.groundingClassifications.map((g) => {
    const anchors = byProposition.get(g.propositionId) ?? [];
    return {
      propositionId: g.propositionId,
      anchors,
      anchorProvenance: anchors.length > 0 ? ("RECORDED" as const) : ("NOT_REPRESENTED" as const),
    };
  });

  // G. History: runs recording this run as their base or challenged run (same inquiry).
  const derivedRuns = deps.store
    .list("ReasoningRun")
    .filter((r) => r.workspaceId === ws && r.inquiryId === run.inquiryId)
    .flatMap((r): WhyTrace["history"]["derivedRuns"] => {
      if (r.mode.kind === "WHAT_IF" && r.mode.baseRunId === run.id) {
        return [{ runId: r.id, kind: "WHAT_IF" as const, exclusions: r.mode.exclusions }];
      }
      if (r.mode.kind === "CHALLENGE" && r.mode.challengedRunId === run.id) {
        return [
          {
            runId: r.id,
            kind: "CHALLENGE" as const,
            challengedConclusionId: r.mode.challengedConclusionId,
            differences: r.mode.differences,
          },
        ];
      }
      return [];
    });

  return WhyTrace.parse({
    kind: "WhyTrace",
    derivedView: true,
    run: {
      runId: run.id,
      workspaceId: ws,
      inquiryId: run.inquiryId,
      questionId: run.questionId,
      questionVersionId: run.questionVersionId,
      mode: run.mode.kind,
      principal: run.principal,
      principalAuthenticated: false,
      pipeline: run.pipeline,
      createdAt: run.createdAt,
      limitations: run.limitations,
      ...(run.segmentation === undefined ? {} : { segmentation: run.segmentation }),
    },
    conclusion: {
      conclusionId: conclusion.id,
      propositionId: conclusion.propositionId,
      propositionSelection: conclusion.propositionSelection,
      status: conclusion.status,
      statusReason: conclusion.statusReason,
      statusAlgorithm: "NOT_GOVERNED",
      claims,
    },
    grounding,
    contradictions,
    assumptions: {
      assumptionUseEnabled: false,
      acceptedAsAssumptions: [],
      assumptionKindAssignments,
    },
    inputs: {
      selected: run.selectedInputs,
      active: run.activeInputs,
      awaitingAcceptance: inactiveWith(["NOT_ACCEPTED"]),
      acceptanceNotAvailable: inactiveWith(ACCEPTANCE_NOT_AVAILABLE),
      rejectedOrWithdrawn: inactiveWith(["REJECTED", "WITHDRAWN"]),
      excludedByWhatIf: inactiveWith(["EXCLUDED_BY_WHAT_IF"]),
      notEligible: inputDispositions.filter(
        (d) => d.eligibility !== undefined && d.eligibility !== "ELIGIBLE",
      ),
      consulted: run.consultedRecords,
    },
    uncertainty: {
      assessments,
      pendingChecks: checks.filter((c) => c.outcome === "PENDING"),
      unevaluatedChecks: checks.filter((c) => c.outcome === "NOT_EVALUATED"),
      failedChecks: checks.filter((c) => c.outcome === "FAIL"),
      pendingConditions: conditionsWith("PENDING"),
      unevaluatedConditions: conditionsWith("NOT_EVALUATED"),
      recordedLimitations: [
        ...new Set([...run.limitations, ...stages.flatMap((s) => s.limitations)]),
      ],
    },
    provenance,
    history: { thisRun: run.mode, derivedRuns, outcomesAssigned: false },
  });
}
