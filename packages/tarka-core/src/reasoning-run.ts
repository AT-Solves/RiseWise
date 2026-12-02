import {
  type Acquisition,
  determineGraphemeEnvironment,
  type GraphemeEnvironment,
  type SegmentationRecord,
  type Ulid,
} from "@risewise/core";
import { currentAcceptance, kindAssignmentScope } from "./acceptance.js";
import {
  type AnchorReferenceCheck,
  checkAnchorReference,
  DETERMINISTIC_ANCHOR_CONCERNS,
  type SourceSnapshotReader,
} from "./anchor-reference.js";
import { must, requireHumanDecision } from "./guards.js";
import {
  type AcceptancePrincipal,
  type BasisCondition,
  CheckResult,
  Conclusion,
  type Disposition,
  type GroundingBasis,
  GroundingClassification,
  type InactiveReason,
  type Origin,
  ReasoningRun,
  type RecordRef,
  type RuleRef,
  type RunDifference,
  type RunMode,
  type RunSource,
  StageRecord,
  TARKA_STAGES,
  type TarkaStage,
  UncertaintyAssessment,
} from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";
import { requireInWorkspace } from "./workspace.js";

/*
 * M4B.4 reasoning runs (DR-088 / ADR-0039). A run starts from an exact
 * Inquiry, derives its workspace from it and reads only that workspace's
 * records (DR-024). It evaluates the governed conditions that exist and
 * reports the rest honestly: only KIND_ASSIGNMENT acceptance is enabled, so
 * relationship inputs are inactive and never eligible; grapheme checks that
 * cannot be settled (DR-095) are PENDING, never PASS; and every claim and conclusion stays
 * UNVERIFIED (ADR-0039 §2.6). A run never modifies any other record. The run,
 * its stage records, conclusion and uncertainty assessment are written
 * together or not at all.
 */

/**
 * Source access for runs: the AnchorReference reader plus the acquisition
 * that produced a snapshot, for its file SHA-256 values (ADR-0004; ADR-0039
 * §2.1). Implementations must never return another workspace's material.
 */
export interface RunSourceReader extends SourceSnapshotReader {
  acquisition(workspaceId: Ulid, acquisitionId: Ulid): Acquisition | undefined;
}

export const RUN_PIPELINE: RuleRef = { id: "tarka.reasoning-run", version: "1" };
export const RUN_STAGE_VERSION = "1";
export const UNCERTAINTY_RULE: RuleRef = { id: "tarka.run.uncertainty-assessment", version: "1" };
export const UNVERIFIED_REASON =
  "No claim-status algorithm is governed (ADR-0039 §2.6; PR-044, PR-093): status evaluation has not been completed (DR-076).";

const LIMITATIONS = {
  acceptance:
    "Only KIND_ASSIGNMENT acceptance is enabled (DR-086); evidence relationships, inferences, contradictions, premises, assumptions and paraphrase faithfulness cannot be accepted, so none is an active input or an eligible basis.",
  grapheme:
    "Grapheme boundaries are validated within each Passage only (DR-095, ADR-0045): a boundary the Passage alone cannot settle, or any boundary in an unmatched segmentation environment, is PENDING; neighbouring-Passage context is not used (OQ-E22).",
  gates: "DR-022 evidence gates and G4 (DR-089) are not evaluated in this increment.",
  groupings:
    "Arguments are groupings only: their acceptance is DEFERRED and recording or evaluating them activates no component (DR-092).",
  counterarguments:
    "Counterarguments are groupings only; whether one was manufactured (PR-073) cannot be established from its record.",
  assumptions: "ASSUMPTION acceptance is not enabled; no proposition is an active assumption.",
  contradictions: "Contradictions never change status automatically (ADR-0038 §2.5).",
  serialisation:
    "No canonical serialisation or run hash is defined (ADR-0039 §2.1; ADR-0028 §6); the manifest uses governed identifiers and hashes only.",
  provenance:
    "Proposal provenance beyond origin (input references, CorpusState, content as made) is not recorded: its granularity is open (ADR-0033 §9).",
  authentication:
    "The principal's identity is taken from the caller; authentication happens outside tarka-core (PR-192).",
  whatIf:
    "What-if modifications other than exclusions are not governed; only exclusions are applied.",
  selection:
    "Inputs are the principal's explicit selection and the records it explicitly references; no relevance is inferred. Records read only because a governed rule requires them are consulted, never active inputs.",
  candidate:
    "The conclusion proposition is a candidate supplied by the principal; this run did not derive or verify it.",
} as const;

const key = (ref: RecordRef) => `${ref.type}:${ref.id}`;
const ref = (type: RecordRef["type"], id: Ulid): RecordRef => ({ type, id });

interface Scope {
  readonly workspaceId: Ulid;
  readonly inquiryId: Ulid;
  readonly questionId: Ulid;
  readonly questionVersionId: Ulid;
  readonly answerPropositionId: Ulid;
  readonly principal: AcceptancePrincipal;
}

interface StageContent {
  consumed: RecordRef[];
  produced: RecordRef[];
  dispositions: Disposition[];
  checks: CheckResult[];
  limitations: string[];
}

interface Evaluation {
  stages: Record<TarkaStage, StageContent>;
  dispositions: Disposition[];
  consulted: { record: RecordRef; via: RecordRef }[];
  groundingClassifications: GroundingClassification[];
  sources: RunSource[];
  rules: RuleRef[];
  limitations: string[];
  /** Present exactly when at least one AnchorReference was evaluated (DR-095). */
  segmentation?: SegmentationRecord;
}

/**
 * The overall eligibility implied by a set of governed conditions, adding no
 * rule of its own: any UNMET → NOT_ELIGIBLE; else any PENDING →
 * NOT_CURRENTLY_ELIGIBLE (ADR-0038 §2.7); else any NOT_EVALUATED →
 * NOT_EVALUATED; ELIGIBLE only when every condition is MET.
 */
export function summariseBasisConditions(
  conditions: readonly BasisCondition[],
): NonNullable<Disposition["eligibility"]> {
  if (conditions.some((c) => c.outcome === "UNMET")) return "NOT_ELIGIBLE";
  if (conditions.some((c) => c.outcome === "PENDING")) return "NOT_CURRENTLY_ELIGIBLE";
  if (conditions.some((c) => c.outcome === "NOT_EVALUATED")) return "NOT_EVALUATED";
  return "ELIGIBLE";
}

function inactive(
  record: RecordRef,
  reason: InactiveReason,
): Omit<Disposition, "selection" | "via"> {
  return { record, activation: "INACTIVE", inactiveReason: reason };
}

/**
 * Maps AnchorReference concern results to run check results. A grapheme check
 * not evaluated for insufficient Passage context or an unmatched environment is
 * PENDING; one blocked by a failed prerequisite is NOT_EVALUATED, like every
 * other blocked concern (ADR-0045 §2.4).
 */
function anchorChecks(anchorId: Ulid, check: AnchorReferenceCheck): CheckResult[] {
  return check.results
    .filter((r) => (DETERMINISTIC_ANCHOR_CONCERNS as readonly string[]).includes(r.concern))
    .map((r): CheckResult => {
      const outcome =
        r.outcome === "NOT_EVALUATED" &&
        r.concern === "GRAPHEME_BOUNDARIES" &&
        r.graphemeReason !== "PREREQUISITE_NOT_PASSED"
          ? "PENDING"
          : r.outcome;
      return CheckResult.parse({
        target: ref("AnchorReference", anchorId),
        concern: r.concern,
        ...(r.rule === undefined ? {} : { rule: { ...r.rule } }),
        outcome,
        ...(r.reason === undefined ? {} : { reason: r.reason }),
        ...(r.graphemeReason === undefined ? {} : { graphemeReason: r.graphemeReason }),
        ...(r.graphemeSegments === undefined
          ? {}
          : { graphemeSegments: r.graphemeSegments.map((s) => ({ ...s, span: { ...s.span } })) }),
      });
    });
}

function emptyStages(): Record<TarkaStage, StageContent> {
  const stages = {} as Record<TarkaStage, StageContent>;
  for (const stage of TARKA_STAGES) {
    stages[stage] = { consumed: [], produced: [], dispositions: [], checks: [], limitations: [] };
  }
  return stages;
}

/** Record types a principal may select as run inputs. */
export const SELECTABLE_INPUT_TYPES = [
  "ClaimRole",
  "KindAssignment",
  "Definition",
  "AnchorReference",
  "EvidenceRelationship",
  "Inference",
  "Contradiction",
  "Argument",
  "Counterargument",
] as const satisfies readonly RecordRef["type"][];

interface Input {
  readonly record: RecordRef;
  readonly selection: "SELECTED" | "DEPENDENCY";
  readonly via?: RecordRef;
}

/**
 * Validates an explicit selection and adds the records it explicitly
 * references. Every record must be a selectable type in the inquiry's
 * workspace; inquiry-scoped records (ClaimRole, KindAssignment, an
 * inquiry-scoped Definition) must belong to the run's exact inquiry. No
 * relevance is inferred and nothing else is added.
 */
function resolveInputs(
  deps: TarkaDeps,
  scope: Scope,
  selected: readonly RecordRef[],
): Map<string, Input> {
  const inputs = new Map<string, Input>();
  const check = (r: RecordRef) => {
    if (!(SELECTABLE_INPUT_TYPES as readonly string[]).includes(r.type)) {
      throw new TarkaRuleViolation("SCOPE_MISMATCH", `${r.type} records cannot be run inputs`);
    }
    requireInWorkspace(deps, scope.workspaceId, r);
    const inquiryId =
      r.type === "ClaimRole"
        ? must(deps, "ClaimRole", r.id).inquiryId
        : r.type === "KindAssignment"
          ? must(deps, "KindAssignment", r.id).inquiryId
          : r.type === "Definition"
            ? (() => {
                const d = must(deps, "Definition", r.id);
                return d.scope.kind === "INQUIRY" ? d.scope.inquiryId : undefined;
              })()
            : undefined;
    if (inquiryId !== undefined && inquiryId !== scope.inquiryId) {
      throw new TarkaRuleViolation(
        "SCOPE_MISMATCH",
        `${r.type} ${r.id} belongs to another inquiry`,
      );
    }
  };
  for (const r of selected) {
    check(r);
    inputs.set(key(r), { record: { type: r.type, id: r.id }, selection: "SELECTED" });
  }
  // Explicitly referenced dependencies of groupings, recursively.
  const queue = [...inputs.values()].map((i) => i.record);
  for (let r = queue.shift(); r !== undefined; r = queue.shift()) {
    const referenced: RecordRef[] =
      r.type === "Argument"
        ? must(deps, "Argument", r.id).components
        : r.type === "Counterargument"
          ? (() => {
              const c = must(deps, "Counterargument", r.id);
              return [c.attackTarget, ...c.components];
            })()
          : [];
    for (const dep of referenced) {
      if (dep.type === "Proposition" || inputs.has(key(dep))) continue;
      requireInWorkspace(deps, scope.workspaceId, dep);
      const depRef = { type: dep.type, id: dep.id };
      inputs.set(key(depRef), { record: depRef, selection: "DEPENDENCY", via: r });
      queue.push(depRef);
    }
  }
  return inputs;
}

/** Evaluates the selected inputs, their dependencies and the records governed rules require. Pure: writes nothing. */
function evaluate(
  deps: TarkaDeps,
  sources: RunSourceReader,
  scope: Scope,
  inputs: ReadonlyMap<string, Input>,
  exclusions: ReadonlySet<string>,
): Evaluation {
  const ws = scope.workspaceId;
  const stages = emptyStages();
  const consulted = new Map<string, { record: RecordRef; via: RecordRef }>();
  const origin = (r: RecordRef): Pick<Disposition, "selection" | "via"> => {
    const input = inputs.get(key(r));
    if (input !== undefined) {
      return input.via === undefined
        ? { selection: input.selection }
        : { selection: input.selection, via: input.via };
    }
    const c = consulted.get(key(r));
    if (c === undefined) throw new Error(`internal: ${key(r)} is neither an input nor consulted`);
    return { selection: "CONSULTED", via: c.via };
  };
  const add = (stage: TarkaStage, d: Omit<Disposition, "selection" | "via">) => {
    const full = { ...origin(d.record), ...d } as Disposition;
    stages[stage].consumed.push(full.record);
    stages[stage].dispositions.push(full);
  };
  const excluded = (r: RecordRef) => exclusions.has(key(r));
  const ofType = <T extends RecordRef["type"]>(type: T) =>
    [...inputs.values()].filter((i) => i.record.type === type).map((i) => i.record.id);

  const claimRoles = ofType("ClaimRole").map((id) => must(deps, "ClaimRole", id));
  const relationships = ofType("EvidenceRelationship").map((id) =>
    must(deps, "EvidenceRelationship", id),
  );
  const inferences = ofType("Inference").map((id) => must(deps, "Inference", id));
  const contradictions = ofType("Contradiction").map((id) => must(deps, "Contradiction", id));
  const groupings = ofType("Argument").map((id) => must(deps, "Argument", id));
  const counters = ofType("Counterargument").map((id) => must(deps, "Counterargument", id));
  const definitions = ofType("Definition").map((id) => must(deps, "Definition", id));

  // Records a governed rule requires for each relationship (DR-090 §2.2; P6): the source's EVIDENCE
  // KindAssignments in this inquiry and the source's AnchorReferences. Consulted, never inputs.
  const consult = (record: RecordRef, via: RecordRef) => {
    if (!inputs.has(key(record)) && !consulted.has(key(record)))
      consulted.set(key(record), { record, via });
  };
  for (const rel of relationships) {
    const via = ref("EvidenceRelationship", rel.id);
    for (const k of deps.store.list("KindAssignment")) {
      if (
        k.inquiryId === scope.inquiryId &&
        k.propositionId === rel.sourcePropositionId &&
        k.kind === "EVIDENCE"
      ) {
        consult(ref("KindAssignment", k.id), via);
      }
    }
    for (const a of deps.store.list("AnchorReference")) {
      if (a.propositionId === rel.sourcePropositionId) consult(ref("AnchorReference", a.id), via);
    }
  }
  // Classification scope (DR-093): the candidate conclusion and every proposition an input references.
  const classificationScope = new Map<Ulid, RecordRef[]>([[scope.answerPropositionId, []]]);
  const refersTo = (propositionId: Ulid, by: RecordRef) => {
    const list = classificationScope.get(propositionId) ?? [];
    if (!list.some((x) => key(x) === key(by))) list.push(by);
    classificationScope.set(propositionId, list);
  };
  for (const input of inputs.values()) {
    const r = input.record;
    const props: Ulid[] =
      r.type === "ClaimRole"
        ? [must(deps, "ClaimRole", r.id).propositionId]
        : r.type === "KindAssignment"
          ? [must(deps, "KindAssignment", r.id).propositionId]
          : r.type === "AnchorReference"
            ? [must(deps, "AnchorReference", r.id).propositionId]
            : r.type === "EvidenceRelationship"
              ? (() => {
                  const e = must(deps, "EvidenceRelationship", r.id);
                  return [e.sourcePropositionId, e.targetPropositionId];
                })()
              : r.type === "Inference"
                ? (() => {
                    const i = must(deps, "Inference", r.id);
                    return [...i.premisePropositionIds, i.derivedPropositionId];
                  })()
                : r.type === "Contradiction"
                  ? [...must(deps, "Contradiction", r.id).propositionIds]
                  : r.type === "Argument"
                    ? (() => {
                        const g = must(deps, "Argument", r.id);
                        return [
                          g.targetPropositionId,
                          ...g.components.filter((c) => c.type === "Proposition").map((c) => c.id),
                        ];
                      })()
                    : r.type === "Counterargument"
                      ? must(deps, "Counterargument", r.id)
                          .components.filter((c) => c.type === "Proposition")
                          .map((c) => c.id)
                      : [];
    for (const id of props) refersTo(id, r);
  }
  // P6 own grounding of each classified proposition needs its EVIDENCE kinds and anchors: consulted.
  for (const propositionId of classificationScope.keys()) {
    const via = ref("Proposition", propositionId);
    for (const k of deps.store.list("KindAssignment")) {
      if (
        k.inquiryId === scope.inquiryId &&
        k.propositionId === propositionId &&
        k.kind === "EVIDENCE"
      ) {
        consult(ref("KindAssignment", k.id), via);
      }
    }
    for (const a of deps.store.list("AnchorReference")) {
      if (a.propositionId === propositionId) consult(ref("AnchorReference", a.id), via);
    }
  }
  const kinds = [
    ...ofType("KindAssignment"),
    ...[...consulted.values()]
      .filter((c) => c.record.type === "KindAssignment")
      .map((c) => c.record.id),
  ].map((id) => must(deps, "KindAssignment", id));
  const anchors = [
    ...ofType("AnchorReference"),
    ...[...consulted.values()]
      .filter((c) => c.record.type === "AnchorReference")
      .map((c) => c.record.id),
  ].map((id) => must(deps, "AnchorReference", id));

  stages.QUESTION.consumed.push(
    ref("Inquiry", scope.inquiryId),
    ref("Question", scope.questionId),
    ref("QuestionVersion", scope.questionVersionId),
  );

  // Claims: candidate claims are evaluated without being accepted (DR-077 P5-1); status stays UNVERIFIED.
  for (const role of claimRoles) {
    const r = ref("ClaimRole", role.id);
    add(
      "CLAIMS",
      excluded(r)
        ? inactive(r, "EXCLUDED_BY_WHAT_IF")
        : { record: r, activation: "NOT_APPLICABLE", status: "UNVERIFIED" },
    );
  }
  if (claimRoles.length > 0) stages.CLAIMS.limitations.push(UNVERIFIED_REASON);

  // Kinds: active only with a current KIND_ASSIGNMENT acceptance in the exact scope (DR-086; DR-077 P5-9).
  const activeEvidenceKinds = new Map<string, Ulid>();
  for (const kind of kinds) {
    const r = ref("KindAssignment", kind.id);
    const { latest } = currentAcceptance(
      deps,
      kindAssignmentScope({
        kindAssignmentId: kind.id,
        inquiryId: scope.inquiryId,
        questionId: scope.questionId,
        questionVersionId: scope.questionVersionId,
      }),
      scope.principal.agentId,
    );
    const acceptance = latest === undefined ? {} : { acceptanceId: latest.id };
    let d: Omit<Disposition, "selection" | "via">;
    if (excluded(r)) d = { ...inactive(r, "EXCLUDED_BY_WHAT_IF"), ...acceptance };
    else if (latest?.decision === "ACCEPT")
      d = { record: r, activation: "ACTIVE", acceptanceId: latest.id };
    else
      d = {
        ...inactive(
          r,
          latest === undefined
            ? "NOT_ACCEPTED"
            : latest.decision === "REJECT"
              ? "REJECTED"
              : "WITHDRAWN",
        ),
        ...acceptance,
      };
    if (d.activation === "ACTIVE" && kind.kind === "EVIDENCE")
      activeEvidenceKinds.set(kind.propositionId, kind.id);
    add("CLAIMS", d);
  }

  for (const definition of definitions) {
    const r = ref("Definition", definition.id);
    add("DEFINITIONS", inactive(r, excluded(r) ? "EXCLUDED_BY_WHAT_IF" : "ACCEPTANCE_OPEN"));
  }

  // Sources: anchor checks (executed, with rule identity and version) and the source manifest.
  const anchorResults = new Map<string, AnchorReferenceCheck>();
  const rules = new Map<string, RuleRef>([
    [`${RUN_PIPELINE.id}@${RUN_PIPELINE.version}`, RUN_PIPELINE],
  ]);
  // The segmentation environment is determined once per run, before the first anchor is
  // evaluated and independently of anchor prerequisites (ADR-0045 §2.4).
  let environment: GraphemeEnvironment | undefined;
  for (const anchor of anchors) {
    const r = ref("AnchorReference", anchor.id);
    if (excluded(r)) {
      add("SOURCES", inactive(r, "EXCLUDED_BY_WHAT_IF"));
      continue;
    }
    add("SOURCES", { record: r, activation: "NOT_APPLICABLE" });
    environment ??= determineGraphemeEnvironment(deps.grapheme);
    const check = checkAnchorReference(deps, sources, anchor.id, environment);
    anchorResults.set(anchor.id, check);
    for (const c of anchorChecks(anchor.id, check)) {
      stages.SOURCES.checks.push(c);
      if (c.rule !== undefined) rules.set(`${c.rule.id}@${c.rule.version}`, c.rule);
    }
  }
  if (anchorResults.size > 0)
    stages.SOURCES.limitations.push(LIMITATIONS.grapheme, LIMITATIONS.gates);

  /**
   * The governed conditions for a proposition's own grounding as an EVIDENCE proposition in anchored
   * text (DR-079 P6-1, P6-4; DR-077 P5-7): an accepted EVIDENCE kind in the exact scope; paraphrase
   * faithfulness for a paraphrase; anchor checks; DR-022 gates. The first condition is always the
   * EVIDENCE classification.
   */
  const ownGroundingConditions = (propositionId: Ulid, subject: string): BasisCondition[] => {
    const kindId = activeEvidenceKinds.get(propositionId);
    const own = anchors.filter((a) => a.propositionId === propositionId && anchorResults.has(a.id));
    const conditions: BasisCondition[] = [
      kindId === undefined
        ? {
            condition: "EVIDENCE_CLASSIFICATION",
            outcome: "UNMET",
            reason: `${subject} has no accepted EVIDENCE KindAssignment in this inquiry, question version and principal scope`,
          }
        : {
            condition: "EVIDENCE_CLASSIFICATION",
            outcome: "MET",
            reason: `accepted EVIDENCE KindAssignment ${kindId}`,
          },
    ];
    if (own.some((a) => a.mode === "PARAPHRASE")) {
      conditions.push({
        condition: "PARAPHRASE_FAITHFULNESS",
        outcome: "UNMET",
        reason: "PARAPHRASE_FAITHFULNESS acceptance is not enabled",
      });
    }
    const checks = own.map((a) => anchorResults.get(a.id) as AnchorReferenceCheck);
    if (checks.length === 0) {
      conditions.push({
        condition: "P6_GROUNDING",
        outcome: "NOT_EVALUATED",
        reason: `${subject} has no anchor reference; other grounding bases are not evaluated`,
      });
    } else if (checks.some((c) => c.anchorValidity === "PENDING")) {
      const pending = [...new Set(checks.flatMap((c) => c.pending))].join(", ");
      conditions.push({
        condition: "P6_GROUNDING",
        outcome: "PENDING",
        reason: `anchor checks pending: ${pending}`,
      });
    } else if (checks.every((c) => c.anchorValidity === "INVALID")) {
      conditions.push({
        condition: "P6_GROUNDING",
        outcome: "UNMET",
        reason: `every anchor reference of ${subject} is INVALID`,
      });
    } else {
      conditions.push({
        condition: "P6_GROUNDING",
        outcome: "NOT_EVALUATED",
        reason: LIMITATIONS.gates,
      });
    }
    return conditions;
  };
  const relationshipBases = new Map<
    Ulid,
    { eligibility: GroundingBasis["eligibility"]; conditions: BasisCondition[] }
  >();

  // Evidence relationships: DR-090 Stage 2 conditions, each reported; never eligible while acceptance is disabled.
  const eligibleSources = new Set<Ulid>();
  for (const rel of relationships) {
    const r = ref("EvidenceRelationship", rel.id);
    if (excluded(r)) {
      add("EVIDENCE", inactive(r, "EXCLUDED_BY_WHAT_IF"));
      continue;
    }
    const [classification, ...grounding] = ownGroundingConditions(
      rel.sourcePropositionId,
      "the source",
    );
    const conditions: BasisCondition[] = [
      classification as BasisCondition,
      {
        condition: "RELATIONSHIP_ACCEPTANCE",
        outcome: "UNMET",
        reason: "EVIDENCE_RELATIONSHIP acceptance is not enabled",
      },
      ...grounding,
    ];
    const eligibility = summariseBasisConditions(conditions);
    if (eligibility === "ELIGIBLE") eligibleSources.add(rel.sourcePropositionId);
    relationshipBases.set(rel.id, { eligibility, conditions });
    add("EVIDENCE", { ...inactive(r, "ACCEPTANCE_USE_NOT_ENABLED"), eligibility, conditions });
  }

  for (const grouping of groupings) {
    const r = ref("Argument", grouping.id);
    add("ARGUMENTS", inactive(r, excluded(r) ? "EXCLUDED_BY_WHAT_IF" : "ACCEPTANCE_DEFERRED"));
  }
  if (groupings.length > 0) stages.ARGUMENTS.limitations.push(LIMITATIONS.groupings);
  for (const counter of counters) {
    const r = ref("Counterargument", counter.id);
    add(
      "COUNTERARGUMENTS",
      inactive(r, excluded(r) ? "EXCLUDED_BY_WHAT_IF" : "ACCEPTANCE_DEFERRED"),
    );
  }
  if (counters.length > 0) stages.COUNTERARGUMENTS.limitations.push(LIMITATIONS.counterarguments);

  stages.ASSUMPTIONS.limitations.push(LIMITATIONS.assumptions);

  // P6-1 grounding classification and inference (derivation-basis) eligibility. Recursion follows
  // input inferences only; the inference graph is acyclic (ADR-0038 §2.4), so it terminates.
  const inputInferences = inferences.filter((i) => !excluded(ref("Inference", i.id)));
  const inputSupports = relationships.filter(
    (r) => r.polarity === "SUPPORTS" && !excluded(ref("EvidenceRelationship", r.id)),
  );
  const inferenceBases = new Map<
    Ulid,
    { eligibility: GroundingBasis["eligibility"]; conditions: BasisCondition[] }
  >();
  const classifications = new Map<Ulid, GroundingClassification>();
  const classify = (propositionId: Ulid): GroundingClassification => {
    const known = classifications.get(propositionId);
    if (known !== undefined) return known;
    const directSourceBases: GroundingBasis[] = [];
    const ownAnchors = anchors.filter(
      (a) => a.propositionId === propositionId && anchorResults.has(a.id),
    );
    if (ownAnchors.length > 0) {
      const conditions = ownGroundingConditions(propositionId, "the proposition");
      directSourceBases.push({
        basisType: "OWN_ANCHORED_GROUNDING",
        record: ref("Proposition", propositionId),
        anchorReferenceIds: ownAnchors.map((a) => a.id),
        eligibility: summariseBasisConditions(conditions),
        conditions,
      });
    }
    for (const rel of inputSupports.filter((r) => r.targetPropositionId === propositionId)) {
      const basis = relationshipBases.get(rel.id);
      if (basis !== undefined) {
        directSourceBases.push({
          basisType: "EVIDENCE_RELATIONSHIP",
          record: ref("EvidenceRelationship", rel.id),
          ...basis,
        });
      }
    }
    const derivationBases: GroundingBasis[] = inputInferences
      .filter((i) => i.derivedPropositionId === propositionId)
      .map((i) => ({
        basisType: "INFERENCE" as const,
        record: ref("Inference", i.id),
        ...inferenceBasis(i.id),
      }));
    const direct = directSourceBases.some((b) => b.eligibility === "ELIGIBLE");
    const derived = derivationBases.some((b) => b.eligibility === "ELIGIBLE");
    const result = GroundingClassification.parse({
      propositionId,
      referencedBy: classificationScope.get(propositionId) ?? [],
      candidateConclusion: propositionId === scope.answerPropositionId,
      classification: direct ? "DIRECTLY_SOURCED" : derived ? "DERIVED" : "UNSOURCED",
      eligibleBasisKinds: [
        ...(direct ? ["DIRECT_SOURCE"] : []),
        ...(derived ? ["DERIVATION"] : []),
      ],
      directSourceBases,
      derivationBases,
    });
    classifications.set(propositionId, result);
    return result;
  };
  const inferenceBasis = (inferenceId: Ulid) => {
    const known = inferenceBases.get(inferenceId);
    if (known !== undefined) return known;
    const inference = must(deps, "Inference", inferenceId);
    const conditions: BasisCondition[] = [
      {
        condition: "STEP_ACCEPTANCE",
        outcome: "UNMET",
        reason: "INFERENCE acceptance is not enabled",
      },
      {
        condition: "PREMISE_ACCEPTANCE",
        outcome: "UNMET",
        reason: "PREMISE acceptance is not enabled",
      },
    ];
    for (const premiseId of new Set(inference.premisePropositionIds)) {
      const premise = classify(premiseId);
      const bases = [...premise.directSourceBases, ...premise.derivationBases];
      conditions.push(
        premise.classification !== "UNSOURCED"
          ? {
              condition: "PREMISE_GROUNDING",
              outcome: "MET",
              reason: `premise ${premiseId} is ${premise.classification}`,
            }
          : bases.some((b) => b.eligibility === "NOT_CURRENTLY_ELIGIBLE")
            ? {
                condition: "PREMISE_GROUNDING",
                outcome: "PENDING",
                reason: `premise ${premiseId} has a basis pending a check`,
              }
            : bases.some((b) => b.eligibility === "NOT_EVALUATED")
              ? {
                  condition: "PREMISE_GROUNDING",
                  outcome: "NOT_EVALUATED",
                  reason: `premise ${premiseId} has a basis not evaluated`,
                }
              : {
                  condition: "PREMISE_GROUNDING",
                  outcome: "UNMET",
                  reason: `premise ${premiseId} is UNSOURCED`,
                },
      );
    }
    const result = { eligibility: summariseBasisConditions(conditions), conditions };
    inferenceBases.set(inferenceId, result);
    return result;
  };
  for (const propositionId of classificationScope.keys()) classify(propositionId);

  for (const inference of inferences) {
    const r = ref("Inference", inference.id);
    if (excluded(r)) {
      add("INFERENCES", inactive(r, "EXCLUDED_BY_WHAT_IF"));
      continue;
    }
    add("INFERENCES", {
      ...inactive(r, "ACCEPTANCE_USE_NOT_ENABLED"),
      ...inferenceBasis(inference.id),
    });
  }

  for (const contradiction of contradictions) {
    const r = ref("Contradiction", contradiction.id);
    add(
      "CONTRADICTIONS",
      inactive(r, excluded(r) ? "EXCLUDED_BY_WHAT_IF" : "ACCEPTANCE_USE_NOT_ENABLED"),
    );
  }
  if (contradictions.length > 0) stages.CONTRADICTIONS.limitations.push(LIMITATIONS.contradictions);

  // Source manifest, by snapshot, from anchors examined.
  const runSources: RunSource[] = [];
  const bySnapshot = new Map<Ulid, typeof anchors>();
  for (const anchor of anchors.filter((a) => anchorResults.has(a.id))) {
    bySnapshot.set(anchor.anchor.snapshotId, [
      ...(bySnapshot.get(anchor.anchor.snapshotId) ?? []),
      anchor,
    ]);
  }
  for (const [snapshotId, group] of bySnapshot) {
    const ctx = sources.snapshotContext(ws, snapshotId);
    const passages: RunSource["passages"] = [];
    const quoted: RunSource["quotedTextHashes"] = [];
    for (const anchor of group) {
      for (const segment of anchor.anchor.segments) {
        if (!quoted.includes(segment.quotedTextHash)) quoted.push(segment.quotedTextHash);
        const passage = ctx?.passages.get(segment.passageId);
        if (passage !== undefined && !passages.some((p) => p.passageId === passage.id)) {
          passages.push({ passageId: passage.id, contentHash: passage.text.contentHash });
        }
      }
    }
    let acquisition: RunSource["acquisition"];
    if (ctx !== undefined) {
      const acquisitionId = ctx.snapshot.producedBy.acquisitionId;
      const record = sources.acquisition(ws, acquisitionId);
      acquisition =
        record === undefined
          ? { acquisitionId }
          : {
              acquisitionId,
              files: record.manifest.files.map((f) => ({ path: f.path, sha256: f.sha256 })),
            };
      if (record === undefined) {
        stages.SOURCES.limitations.push(
          `Acquisition ${acquisitionId} of snapshot ${snapshotId} is unavailable; its file SHA-256 is not recorded and no other hash is substituted.`,
        );
      }
    }
    runSources.push({
      snapshotId,
      available: ctx !== undefined,
      passages,
      quotedTextHashes: quoted,
      ...(acquisition === undefined ? {} : { acquisition }),
      reliedOn: group.some((a) => eligibleSources.has(a.propositionId)),
    });
  }

  const dispositions = TARKA_STAGES.flatMap((s) => stages[s].dispositions);
  const limitations = [
    UNVERIFIED_REASON,
    LIMITATIONS.acceptance,
    LIMITATIONS.grapheme,
    LIMITATIONS.gates,
    LIMITATIONS.serialisation,
    LIMITATIONS.provenance,
    LIMITATIONS.authentication,
  ];
  stages.PROVENANCE.limitations.push(
    LIMITATIONS.serialisation,
    LIMITATIONS.provenance,
    LIMITATIONS.authentication,
  );
  rules.set(`${UNCERTAINTY_RULE.id}@${UNCERTAINTY_RULE.version}`, UNCERTAINTY_RULE);
  return {
    stages,
    dispositions,
    consulted: [...consulted.values()],
    groundingClassifications: [...classificationScope.keys()].map((id) => classify(id)),
    sources: runSources,
    rules: [...rules.values()],
    limitations,
    ...(environment === undefined ? {} : { segmentation: environment.record }),
  };
}

/** Builds and atomically writes a run and its outputs. */
function writeRun(
  deps: TarkaDeps,
  scope: Scope,
  selectedInputs: readonly RecordRef[],
  mode: RunMode,
  evaluation: Evaluation,
  extraLimitations: readonly string[],
): ReasoningRun {
  const runId = deps.newId();
  const stageIds = TARKA_STAGES.map(() => deps.newId());
  const conclusionId = deps.newId();
  const assessmentId = deps.newId();
  const createdAt = deps.now();
  const { stages, dispositions } = evaluation;

  const inputs = dispositions.filter((d) => d.selection !== "CONSULTED");
  const active = inputs.filter((d) => d.activation === "ACTIVE");
  const notActive = inputs.filter((d) => d.activation === "INACTIVE");
  const open = inputs
    .filter(
      (d) =>
        d.activation === "INACTIVE" ||
        (d.eligibility !== undefined && d.eligibility !== "ELIGIBLE"),
    )
    .map((d) => d.record);
  const acceptancesReliedOn = active.flatMap((d) =>
    d.acceptanceId === undefined ? [] : [d.acceptanceId],
  );

  stages.UNCERTAINTY.produced.push(ref("UncertaintyAssessment", assessmentId));
  stages.CONCLUSION.consumed.push(ref("Proposition", scope.answerPropositionId));
  stages.CONCLUSION.produced.push(ref("Conclusion", conclusionId));
  stages.CONCLUSION.limitations.push(UNVERIFIED_REASON);
  stages.PROVENANCE.consumed.push(...acceptancesReliedOn.map((id) => ref("Acceptance", id)));

  const limitations = [
    ...evaluation.limitations,
    LIMITATIONS.selection,
    LIMITATIONS.candidate,
    ...extraLimitations,
  ];
  const run = ReasoningRun.parse({
    type: "ReasoningRun",
    id: runId,
    workspaceId: scope.workspaceId,
    inquiryId: scope.inquiryId,
    questionId: scope.questionId,
    questionVersionId: scope.questionVersionId,
    principal: scope.principal,
    mode,
    pipeline: RUN_PIPELINE,
    rules: evaluation.rules,
    selectedInputs,
    consultedRecords: evaluation.consulted,
    groundingClassifications: evaluation.groundingClassifications,
    activeInputs: active.map((d) => d.record),
    acceptancesReliedOn,
    excludedInputs: notActive.map((d) => ({ record: d.record, reason: d.inactiveReason })),
    sources: evaluation.sources,
    ...(evaluation.segmentation === undefined ? {} : { segmentation: evaluation.segmentation }),
    outputs: { stageRecordIds: stageIds, conclusionId, uncertaintyAssessmentIds: [assessmentId] },
    limitations,
    createdAt,
  });
  const stageRecords = TARKA_STAGES.map((stage, i) =>
    StageRecord.parse({
      type: "StageRecord",
      id: stageIds[i],
      runId,
      stage,
      stageVersion: RUN_STAGE_VERSION,
      sequence: i + 1,
      ...stages[stage],
      createdAt,
    }),
  );
  const conclusion = Conclusion.parse({
    type: "Conclusion",
    id: conclusionId,
    runId,
    propositionId: scope.answerPropositionId,
    propositionSelection: "REQUESTED_BY_PRINCIPAL",
    status: "UNVERIFIED",
    statusReason: UNVERIFIED_REASON,
    limitations,
    createdAt,
  });
  const assessment = UncertaintyAssessment.parse({
    type: "UncertaintyAssessment",
    id: assessmentId,
    runId,
    target: { type: "Conclusion", id: conclusionId },
    statement:
      "Status evaluation has not been completed. The referenced inputs are inactive, not eligible, not currently eligible or not evaluated in this run.",
    openRecords: open,
    rule: UNCERTAINTY_RULE,
    createdAt,
  });
  deps.store.appendAll([run, ...stageRecords, conclusion, assessment]);
  return run;
}

/** Resolves and validates a run scope from an exact Inquiry, Question and QuestionVersion. */
function resolveScope(
  deps: TarkaDeps,
  input: {
    inquiryId: Ulid;
    questionId: Ulid;
    questionVersionId: Ulid;
    answerPropositionId: Ulid;
    principal: Origin;
  },
): Scope {
  requireHumanDecision(input.principal, "requesting a reasoning run");
  const inquiry = must(deps, "Inquiry", input.inquiryId);
  const question = must(deps, "Question", input.questionId);
  const version = must(deps, "QuestionVersion", input.questionVersionId);
  if (question.inquiryId !== inquiry.id) {
    throw new TarkaRuleViolation("SCOPE_MISMATCH", "the question belongs to another inquiry");
  }
  if (version.questionId !== question.id) {
    throw new TarkaRuleViolation(
      "SCOPE_MISMATCH",
      "the question version belongs to another question",
    );
  }
  requireInWorkspace(deps, inquiry.workspaceId, ref("Proposition", input.answerPropositionId));
  return {
    workspaceId: inquiry.workspaceId,
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId: version.id,
    answerPropositionId: input.answerPropositionId,
    principal: { actorType: "USER", agentId: input.principal.agentId },
  };
}

/**
 * Executes a reasoning run for an exact Inquiry, Question and QuestionVersion
 * (never a substitute version). `answerPropositionId` is the proposition the
 * Conclusion refers to; it must be in the inquiry's workspace.
 */
export function executeReasoningRun(
  deps: TarkaDeps,
  sources: RunSourceReader,
  input: {
    inquiryId: Ulid;
    questionId: Ulid;
    questionVersionId: Ulid;
    answerPropositionId: Ulid;
    /** The principal's explicit input selection (SELECTABLE_INPUT_TYPES only). */
    inputs: readonly RecordRef[];
    principal: Origin;
  },
): ReasoningRun {
  const scope = resolveScope(deps, input);
  const selected = dedupe(input.inputs);
  return writeRun(
    deps,
    scope,
    selected,
    { kind: "STANDARD" },
    evaluate(deps, sources, scope, resolveInputs(deps, scope, selected), new Set()),
    [],
  );
}

/** Removes repeated references, keeping first-occurrence order, and copies each. */
function dedupe(refs: readonly RecordRef[]): RecordRef[] {
  const seen = new Set<string>();
  const out: RecordRef[] = [];
  for (const r of refs) {
    if (!seen.has(key(r))) {
      seen.add(key(r));
      out.push({ type: r.type, id: r.id });
    }
  }
  return out;
}

/** The run with this ID, provided it belongs to the given workspace. */
export function getRun(deps: TarkaDeps, workspaceId: Ulid, runId: Ulid): ReasoningRun {
  requireInWorkspace(deps, workspaceId, ref("ReasoningRun", runId));
  return must(deps, "ReasoningRun", runId);
}

function scopeOfRun(deps: TarkaDeps, run: ReasoningRun, principal: Origin): Scope {
  return resolveScope(deps, {
    inquiryId: run.inquiryId,
    questionId: run.questionId,
    questionVersionId: run.questionVersionId,
    answerPropositionId: must(deps, "Conclusion", run.outputs.conclusionId).propositionId,
    principal,
  });
}

/** Every input disposition recorded by a run, keyed by record. */
function dispositionsOfRun(deps: TarkaDeps, run: ReasoningRun): Map<string, Disposition> {
  const map = new Map<string, Disposition>();
  for (const stage of stageRecordsOf(deps, run.workspaceId, run.id)) {
    for (const d of stage.dispositions) map.set(key(d.record), d);
  }
  return map;
}

/**
 * Executes a what-if run (ADR-0039 §2.4): a new run over the base run's exact
 * scope with an explicit exclusion manifest. The base run is never modified.
 * Each exclusion must be an input the base run recorded.
 */
export function executeWhatIfRun(
  deps: TarkaDeps,
  sources: RunSourceReader,
  input: {
    workspaceId: Ulid;
    baseRunId: Ulid;
    exclusions: readonly RecordRef[];
    principal: Origin;
  },
): ReasoningRun {
  const base = getRun(deps, input.workspaceId, input.baseRunId);
  const scope = scopeOfRun(deps, base, input.principal);
  const recorded = dispositionsOfRun(deps, base);
  for (const exclusion of input.exclusions) {
    requireInWorkspace(deps, scope.workspaceId, exclusion);
    if (!recorded.has(key(exclusion))) {
      throw new TarkaRuleViolation(
        "SCOPE_MISMATCH",
        `${exclusion.type} ${exclusion.id} is not an input of the base run`,
      );
    }
  }
  const exclusions = input.exclusions.map((e) => ({ ...e }));
  return writeRun(
    deps,
    scope,
    base.selectedInputs,
    { kind: "WHAT_IF", baseRunId: base.id, exclusions },
    evaluate(
      deps,
      sources,
      scope,
      resolveInputs(deps, scope, base.selectedInputs),
      new Set(exclusions.map(key)),
    ),
    [LIMITATIONS.whatIf],
  );
}

function summary(d: Disposition) {
  return {
    activation: d.activation,
    ...(d.inactiveReason === undefined ? {} : { inactiveReason: d.inactiveReason }),
    ...(d.eligibility === undefined ? {} : { eligibility: d.eligibility }),
  };
}

/**
 * Executes a challenge (ADR-0039 §2.5) against an exact Conclusion: a new run
 * over the challenged run's exact scope, recording the challenger, the
 * challenge inputs and the (not performed) discovery searches, and reporting
 * differences only. No outcome is assigned (PR-074 is provisional). The
 * challenged run and conclusion are never modified.
 */
export function executeChallengeRun(
  deps: TarkaDeps,
  sources: RunSourceReader,
  input: {
    workspaceId: Ulid;
    conclusionId: Ulid;
    challengeInputs: readonly RecordRef[];
    principal: Origin;
  },
): ReasoningRun {
  requireInWorkspace(deps, input.workspaceId, ref("Conclusion", input.conclusionId));
  const conclusion = must(deps, "Conclusion", input.conclusionId);
  const challenged = getRun(deps, input.workspaceId, conclusion.runId);
  const scope = scopeOfRun(deps, challenged, input.principal);
  // The challenge inputs are evaluated with the challenged run's selection (ADR-0039 §2.5).
  const challengeInputs = dedupe(input.challengeInputs);
  const selected = dedupe([...challenged.selectedInputs, ...challengeInputs]);
  const inputs = resolveInputs(deps, scope, selected);

  const evaluation = evaluate(deps, sources, scope, inputs, new Set());
  const before = dispositionsOfRun(deps, challenged);
  const after = new Map(evaluation.dispositions.map((d) => [key(d.record), d]));
  const differences: RunDifference[] = [];
  for (const [k, d] of after) {
    const old = before.get(k);
    if (old === undefined)
      differences.push({ record: d.record, change: "ADDED", after: summary(d) });
    else if (JSON.stringify(summary(old)) !== JSON.stringify(summary(d))) {
      differences.push({
        record: d.record,
        change: "CHANGED",
        before: summary(old),
        after: summary(d),
      });
    }
  }
  for (const [k, d] of before) {
    if (!after.has(k))
      differences.push({ record: d.record, change: "REMOVED", before: summary(d) });
  }
  return writeRun(
    deps,
    scope,
    selected,
    {
      kind: "CHALLENGE",
      challengedRunId: challenged.id,
      challengedConclusionId: conclusion.id,
      challengeInputs,
      searches: { counterEvidence: "NOT_PERFORMED", contradiction: "NOT_PERFORMED" },
      differences,
      conclusionStatus: { before: conclusion.status, after: "UNVERIFIED" },
    },
    evaluation,
    [],
  );
}

/** A run's stage records in DR-002 order; the run must belong to the workspace. */
export function stageRecordsOf(deps: TarkaDeps, workspaceId: Ulid, runId: Ulid): StageRecord[] {
  getRun(deps, workspaceId, runId);
  return deps.store
    .list("StageRecord")
    .filter((s) => s.runId === runId)
    .sort((a, b) => a.sequence - b.sequence);
}

/** A run's Conclusion; the run must belong to the workspace. */
export function conclusionOf(deps: TarkaDeps, workspaceId: Ulid, runId: Ulid): Conclusion {
  return must(deps, "Conclusion", getRun(deps, workspaceId, runId).outputs.conclusionId);
}

/** A run's uncertainty assessments; the run must belong to the workspace. */
export function uncertaintyAssessmentsOf(
  deps: TarkaDeps,
  workspaceId: Ulid,
  runId: Ulid,
): UncertaintyAssessment[] {
  return getRun(deps, workspaceId, runId).outputs.uncertaintyAssessmentIds.map((id) =>
    must(deps, "UncertaintyAssessment", id),
  );
}

/** Runs of an inquiry, in order; the inquiry must belong to the workspace. */
export function runsOf(deps: TarkaDeps, workspaceId: Ulid, inquiryId: Ulid): ReasoningRun[] {
  requireInWorkspace(deps, workspaceId, ref("Inquiry", inquiryId));
  return deps.store.list("ReasoningRun").filter((r) => r.inquiryId === inquiryId);
}
