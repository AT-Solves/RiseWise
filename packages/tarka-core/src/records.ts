import {
  EntityRef,
  EvidenceAnchor,
  GraphemeReason,
  GraphemeSegmentResult,
  isWellFormedText,
  NonEmptyString,
  SegmentationRecord,
  Sha256Hex,
  Timestamp,
  Ulid,
} from "@risewise/core";
import { z } from "zod";

/*
 * M4B.1 reasoning records (DR-085 / ADR-0036). Every record is immutable and
 * appended once. Changes are new records: a revised proposition is a new
 * Proposition referencing its predecessor; a revised question is a new
 * QuestionVersion.
 */

/** Text a person or model wrote. Kept exactly as given: no trimming or normalisation. */
const ExactText = z
  .string()
  .min(1)
  .refine(isWellFormedText, { message: "text must contain only Unicode scalar values" });

/**
 * Who produced a record (ADR-0033 P5-6 and §9.1: actor type and identity;
 * for model output, provider, model, version and prompt version).
 *
 * - `USER`: an authenticated human initiating the operation (AgentKind USER, DR-081 D5).
 * - `LLM`: model-originated output (`origin: LLM`, DR-017 / ADR-0009 / ADR-0033).
 *
 * Origin is never acceptance: a USER origin does not accept, verify or
 * activate anything (DR-077), and acceptance never replaces origin
 * (Safeguard B). Not yet recorded for LLM proposals, because ADR-0033 §9
 * leaves their schema and granularity open: input references, CorpusState
 * and the content as made.
 */
export const Origin = z.discriminatedUnion("actorType", [
  z.strictObject({ actorType: z.literal("USER"), agentId: Ulid }),
  z.strictObject({
    actorType: z.literal("LLM"),
    agentId: Ulid,
    provider: NonEmptyString,
    model: NonEmptyString,
    modelVersion: NonEmptyString,
    promptVersion: NonEmptyString,
  }),
]);
export type Origin = z.infer<typeof Origin>;

/** The six approved epistemic kinds (DR-003). Kinds are classifications, never verdicts (DR-073 … DR-076). */
export const EpistemicKind = z.enum([
  "FACT",
  "EVIDENCE",
  "INFERENCE",
  "ASSUMPTION",
  "INTERPRETATION",
  "UNCERTAINTY",
]);
export type EpistemicKind = z.infer<typeof EpistemicKind>;

/** A workspace-scoped research context for one research objective (ADR-0036 §2.7). */
export const Inquiry = z.strictObject({
  type: z.literal("Inquiry"),
  id: Ulid,
  workspaceId: Ulid,
  objective: ExactText,
  origin: Origin,
  createdAt: Timestamp,
});
export type Inquiry = z.infer<typeof Inquiry>;

/** A research question within an inquiry. Its wording lives in QuestionVersion records. */
export const Question = z.strictObject({
  type: z.literal("Question"),
  id: Ulid,
  inquiryId: Ulid,
  origin: Origin,
  createdAt: Timestamp,
});
export type Question = z.infer<typeof Question>;

/** One immutable wording of a question; versions are numbered 1, 2, … per question. */
export const QuestionVersion = z.strictObject({
  type: z.literal("QuestionVersion"),
  id: Ulid,
  questionId: Ulid,
  version: z.int().positive(),
  text: ExactText,
  origin: Origin,
  createdAt: Timestamp,
});
export type QuestionVersion = z.infer<typeof QuestionVersion>;

/** A statement Tarka reasons about (ADR-0036 §2.1). Workspace-scoped; independent of any inquiry. */
export const Proposition = z.strictObject({
  type: z.literal("Proposition"),
  id: Ulid,
  workspaceId: Ulid,
  text: ExactText,
  /** The proposition this one revises (A1). Nothing transfers from it. */
  revises: Ulid.optional(),
  origin: Origin,
  createdAt: Timestamp,
});
export type Proposition = z.infer<typeof Proposition>;

/**
 * Marks a proposition as a claim evaluated in an inquiry (ADR-0036 §2.5).
 * A role is not an acceptance and does not make the proposition eligible or
 * active for any reasoning use. ADR-0036 defines no claim-role lifecycle.
 */
export const ClaimRole = z.strictObject({
  type: z.literal("ClaimRole"),
  id: Ulid,
  inquiryId: Ulid,
  propositionId: Ulid,
  origin: Origin,
  createdAt: Timestamp,
});
export type ClaimRole = z.infer<typeof ClaimRole>;

/**
 * An epistemic kind attached to a proposition in an inquiry context
 * (ADR-0036 §2.4). Several may exist (no exclusivity). Whether rules may
 * consume it depends on acceptance (KIND_ASSIGNMENT, ADR-0037), recorded
 * separately in M4B.2.
 */
export const KindAssignment = z.strictObject({
  type: z.literal("KindAssignment"),
  id: Ulid,
  propositionId: Ulid,
  inquiryId: Ulid,
  kind: EpistemicKind,
  origin: Origin,
  createdAt: Timestamp,
});
export type KindAssignment = z.infer<typeof KindAssignment>;

/**
 * Where a definition applies (ADR-0036 §2.6). Never universal. A DOMAIN
 * scope names the domain extension (ADR-0011). Extensions are versioned, but
 * no extension-version identifier is defined yet, so the extension version a
 * definition applies to is not recorded (known gap).
 */
export const DefinitionScope = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("INQUIRY"), inquiryId: Ulid }),
  z.strictObject({ kind: z.literal("DOMAIN"), extensionId: NonEmptyString }),
]);
export type DefinitionScope = z.infer<typeof DefinitionScope>;

/**
 * A scoped, traceable definition (ADR-0036 §2.6). Its acceptance requirement
 * is OPEN. Optional anchoring to source text is not implemented yet: it
 * depends on AnchorReference (ADR-0038).
 */
export const Definition = z.strictObject({
  type: z.literal("Definition"),
  id: Ulid,
  workspaceId: Ulid,
  term: ExactText,
  content: ExactText,
  scope: DefinitionScope,
  origin: Origin,
  createdAt: Timestamp,
});
export type Definition = z.infer<typeof Definition>;

/** The seven approved acceptance uses (DR-086 / ADR-0037 §2.2). Uses are not kinds, statuses or roles. */
export const AcceptanceUse = z.enum([
  "PREMISE",
  "ASSUMPTION",
  "EVIDENCE_RELATIONSHIP",
  "INFERENCE",
  "CONTRADICTION",
  "KIND_ASSIGNMENT",
  "PARAPHRASE_FAITHFULNESS",
]);
export type AcceptanceUse = z.infer<typeof AcceptanceUse>;

/** Uses that can be recorded in this slice (M4B.2). The other six are not enabled yet. */
export const ENABLED_ACCEPTANCE_USES = [
  "KIND_ASSIGNMENT",
] as const satisfies readonly AcceptanceUse[];

export const AcceptanceDecision = z.enum(["ACCEPT", "REJECT", "WITHDRAW"]);
export type AcceptanceDecision = z.infer<typeof AcceptanceDecision>;

/**
 * The accountable human principal (ADR-0037 §2.5). Only a USER can be a
 * principal: no model, rule or workflow can produce an acceptance (DR-077).
 * The principal is recorded separately from the target record's origin.
 */
export const AcceptancePrincipal = z.strictObject({ actorType: z.literal("USER"), agentId: Ulid });
export type AcceptancePrincipal = z.infer<typeof AcceptancePrincipal>;

/**
 * Structured acceptance scope (ADR-0037 §2.1). Every field is compared
 * exactly; free text never defines scope.
 *
 * - The Question identity and version are always recorded and always part
 *   of the scope here, so an acceptance is never reused across questions or
 *   question versions. ADR-0037 §2.4 permits reuse of an Inquiry-scoped
 *   acceptance across related questions only when the use is "genuinely
 *   identical"; that judgment is not implemented.
 * - The target is the exact record identifier; records are immutable, so the
 *   identifier fixes the version.
 * - Only KIND_ASSIGNMENT targeting a KindAssignment is enabled in this slice.
 * - The optional operation limit (a relationship or inference) is not yet
 *   representable: those records do not exist until M4B.3.
 */
export const AcceptanceScope = z.strictObject({
  inquiryId: Ulid,
  questionId: Ulid,
  questionVersionId: Ulid,
  use: z.literal("KIND_ASSIGNMENT"),
  target: z.strictObject({ type: z.literal("KindAssignment"), id: Ulid }),
});
export type AcceptanceScope = z.infer<typeof AcceptanceScope>;

/**
 * One append-only acceptance event (ADR-0037 §2.3). ACCEPT authorizes the use
 * in scope; REJECT records that the proposed use was not accepted; WITHDRAW
 * withdraws a previously granted ACCEPT, which it references. No event
 * establishes truth, support, evidential sufficiency or a status.
 *
 * Provenance: the decision time (`createdAt`) and the advisory material shown
 * (DR-077 P5-5). No advisory-material record exists yet and there is no LLM
 * integration, so the list must be empty: it records that none was shown.
 */
export const Acceptance = z
  .strictObject({
    type: z.literal("Acceptance"),
    id: Ulid,
    scope: AcceptanceScope,
    principal: AcceptancePrincipal,
    decision: AcceptanceDecision,
    /** The ACCEPT event this WITHDRAW withdraws; present only on WITHDRAW. */
    withdraws: Ulid.optional(),
    advisoryMaterialShown: z.array(EntityRef).length(0),
    /** Display only; never part of the scope. */
    note: ExactText.optional(),
    createdAt: Timestamp,
  })
  .refine((a) => (a.decision === "WITHDRAW") === (a.withdraws !== undefined), {
    message: "a WITHDRAW must reference the ACCEPT it withdraws, and only a WITHDRAW may",
    path: ["withdraws"],
  });
export type Acceptance = z.infer<typeof Acceptance>;

/** How a proposition relates to its anchored text (ADR-0038 §2.2). */
export const AnchorMode = z.enum(["VERBATIM", "PARAPHRASE"]);
export type AnchorMode = z.infer<typeof AnchorMode>;

/**
 * A durable relationship between a Proposition and an EvidenceAnchor
 * (ADR-0038 §2.2, R2), with its own origin. The EvidenceAnchor is the M1
 * value object (ADR-0022, ADR-0023), held exactly as given.
 *
 * Recording an anchor reference validates nothing and activates nothing: its
 * checks are evaluated separately, and it never establishes truth, support,
 * evidential sufficiency, eligibility, authorship or authority. An LLM may
 * propose one (DR-077); it is an inactive proposal.
 */
export const AnchorReference = z.strictObject({
  type: z.literal("AnchorReference"),
  id: Ulid,
  propositionId: Ulid,
  anchor: EvidenceAnchor,
  mode: AnchorMode,
  origin: Origin,
  createdAt: Timestamp,
});
export type AnchorReference = z.infer<typeof AnchorReference>;

/** The only approved polarities (ADR-0038 §2.3; DR-074 leaves other values undecided). */
export const EvidencePolarity = z.enum(["SUPPORTS", "CONTRADICTS"]);
export type EvidencePolarity = z.infer<typeof EvidencePolarity>;

/**
 * A proposed evidence-to-claim relationship (ADR-0038 §2.3), recorded under
 * DR-090 / ADR-0041 Stage 1: two existing propositions in one workspace, an
 * approved polarity, and origin. It has no inquiry field (ADR-0036 §2.1;
 * ADR-0041 §2.1).
 *
 * The source endpoint is named neutrally: whether it is an `EVIDENCE`
 * proposition is established per inquiry when a reasoning operation relies on
 * the relationship (ADR-0041 §2.2), not when it is recorded. A recorded
 * relationship is inactive (DR-077 P5-1, P5-4) and implies no acceptance,
 * verification, eligibility, truth, sufficiency or status. `SUPPORTS` is not
 * `SUPPORTED`; `CONTRADICTS` is not false. A change of endpoint or polarity is
 * a new record.
 */
export const EvidenceRelationship = z.strictObject({
  type: z.literal("EvidenceRelationship"),
  id: Ulid,
  sourcePropositionId: Ulid,
  targetPropositionId: Ulid,
  polarity: EvidencePolarity,
  origin: Origin,
  createdAt: Timestamp,
});
export type EvidenceRelationship = z.infer<typeof EvidenceRelationship>;

/**
 * An explicit derivation (ADR-0038 §2.4, R6): ordered premise propositions
 * (exact versions; records are immutable) → one derived proposition, with
 * origin and method. Inference dependencies are acyclic; no other
 * relationship type is subject to that rule.
 *
 * An Inference is not the `INFERENCE` kind and never assigns `INFERRED`
 * (DR-075: rules only). It is an inactive proposal until accepted
 * (`INFERENCE`, ADR-0037), which is not enabled; accepting it would not accept
 * its premises (DR-077 Safeguard A). It establishes no truth, support,
 * sufficiency or status, and has no inquiry field (ADR-0036 §2.1).
 *
 * `method` is the stated method of the step as descriptive text: ADR-0038
 * names it but defines no vocabulary. "The inputs used" (ADR-0038 §2.4) is not
 * yet represented beyond the premises (see the M4B.3.3 report).
 */
export const Inference = z.strictObject({
  type: z.literal("Inference"),
  id: Ulid,
  premisePropositionIds: z.array(Ulid).min(1),
  derivedPropositionId: Ulid,
  method: ExactText,
  origin: Origin,
  createdAt: Timestamp,
});
export type Inference = z.infer<typeof Inference>;

/**
 * Two propositions recorded as conflicting (ADR-0038 §2.5, R7; DR-091 /
 * ADR-0042). It is an inactive proposal by a USER or an LLM until an
 * accountable human accepts it under `CONTRADICTION` (ADR-0037), which is not
 * enabled; acceptance would authorize activation only. A Contradiction never
 * establishes which side is true, never makes either proposition false or
 * rejected, never implies mutual exclusivity, and never changes a kind,
 * eligibility or status.
 *
 * The two endpoints are distinct, kept in the exact supplied order (the order
 * carries no meaning), and have no inquiry field. The basis is required exact
 * text with no vocabulary, preserved exactly. Contradiction is not an
 * Inference: no acyclicity rule applies.
 */
export const Contradiction = z
  .strictObject({
    type: z.literal("Contradiction"),
    id: Ulid,
    propositionIds: z.tuple([Ulid, Ulid]),
    basis: ExactText,
    origin: Origin,
    createdAt: Timestamp,
  })
  .refine((c) => c.propositionIds[0] !== c.propositionIds[1], {
    message: "a contradiction needs two different propositions",
    path: ["propositionIds"],
  });
export type Contradiction = z.infer<typeof Contradiction>;

/** Record types an Argument or Counterargument may reference as components (DR-092 §2.2). */
export const GroupingComponentType = z.enum(["EvidenceRelationship", "Inference", "Proposition"]);
export type GroupingComponentType = z.infer<typeof GroupingComponentType>;

/** A reference to one component record. Components are referenced, never copied. */
export const GroupingComponent = z.strictObject({ type: GroupingComponentType, id: Ulid });
export type GroupingComponent = z.infer<typeof GroupingComponent>;

/**
 * A durable grouping of existing records stating a case for one target
 * proposition (ADR-0038 §2.6; DR-092 / ADR-0043). Components keep their exact
 * order and multiplicity. `origin` identifies who recorded it; there is no
 * separate author. It has no inference logic of its own: nothing checks that
 * the components derive or support the target. It is inactive; its acceptance
 * is DEFERRED, and accepting it would never authorize its components. It
 * carries no strength, sufficiency, truth or status.
 */
export const Argument = z.strictObject({
  type: z.literal("Argument"),
  id: Ulid,
  targetPropositionId: Ulid,
  components: z.array(GroupingComponent).min(1),
  origin: Origin,
  createdAt: Timestamp,
});
export type Argument = z.infer<typeof Argument>;

/**
 * Attack target types available now (DR-092 §2.3). A premise acceptance and a
 * Conclusion are approved targets (ADR-0038 §2.6) but deferred until those
 * records exist.
 */
export const AttackTargetType = z.enum(["Argument", "Inference", "EvidenceRelationship"]);
export type AttackTargetType = z.infer<typeof AttackTargetType>;

export const AttackTarget = z.strictObject({ type: AttackTargetType, id: Ulid });
export type AttackTarget = z.infer<typeof AttackTarget>;

/**
 * A durable grouping of existing records attacking one target (ADR-0038
 * §2.6; DR-092 / ADR-0043), recorded as an inactive proposal. Same component
 * rules as Argument. Nothing checks that the components defeat or undermine
 * the target, and recording cannot establish whether a counterargument was
 * manufactured (PR-073 remains applicable; DR-092 §2.6).
 */
export const Counterargument = z.strictObject({
  type: z.literal("Counterargument"),
  id: Ulid,
  attackTarget: AttackTarget,
  components: z.array(GroupingComponent).min(1),
  origin: Origin,
  createdAt: Timestamp,
});
export type Counterargument = z.infer<typeof Counterargument>;

// ---------------------------------------------------------------------------
// M4B.4 reasoning runs (DR-088 / ADR-0039)
// ---------------------------------------------------------------------------

/** Every Tarka record type, for typed references between records. */
export const RECORD_TYPES = [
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
] as const;

/** A typed reference to one record by its governed identifier. */
export const RecordRef = z.strictObject({ type: z.enum(RECORD_TYPES), id: Ulid });
export type RecordRef = z.infer<typeof RecordRef>;

/** The DR-002 / PR-040 stage sequence, in order. No other stage exists. */
export const TARKA_STAGES = [
  "QUESTION",
  "CLAIMS",
  "DEFINITIONS",
  "EVIDENCE",
  "SOURCES",
  "ARGUMENTS",
  "COUNTERARGUMENTS",
  "ASSUMPTIONS",
  "INFERENCES",
  "CONTRADICTIONS",
  "UNCERTAINTY",
  "CONCLUSION",
  "PROVENANCE",
] as const;
export const TarkaStage = z.enum(TARKA_STAGES);
export type TarkaStage = z.infer<typeof TarkaStage>;

/** Rule or pipeline identity and version (ADR-0033 §9.2, §9.7). */
export const RuleRef = z.strictObject({ id: NonEmptyString, version: NonEmptyString });
export type RuleRef = z.infer<typeof RuleRef>;

/**
 * Why an input is not active in a run. ACCEPTANCE_USE_NOT_ENABLED: the
 * governed use exists but cannot yet be recorded; NOT_ACCEPTED / REJECTED /
 * WITHDRAWN: the latest event in the exact scope (ADR-0037 §2.3);
 * ACCEPTANCE_DEFERRED / ACCEPTANCE_OPEN: no acceptance policy is governed;
 * EXCLUDED_BY_WHAT_IF: excluded by the run's what-if manifest.
 */
export const InactiveReason = z.enum([
  "ACCEPTANCE_USE_NOT_ENABLED",
  "NOT_ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "ACCEPTANCE_DEFERRED",
  "ACCEPTANCE_OPEN",
  "EXCLUDED_BY_WHAT_IF",
]);
export type InactiveReason = z.infer<typeof InactiveReason>;

/**
 * One governed condition for using a record as a reasoning basis (DR-079 P6;
 * DR-090 §2.2). MET and UNMET are established; PENDING means a required check
 * cannot run yet (ADR-0038 §2.7); NOT_EVALUATED means the rule to evaluate it
 * is not implemented.
 */
export const BasisCondition = z.strictObject({
  condition: z.enum([
    "EVIDENCE_CLASSIFICATION",
    "RELATIONSHIP_ACCEPTANCE",
    "PARAPHRASE_FAITHFULNESS",
    "P6_GROUNDING",
    "STEP_ACCEPTANCE",
    "PREMISE_ACCEPTANCE",
    "PREMISE_GROUNDING",
  ]),
  outcome: z.enum(["MET", "UNMET", "PENDING", "NOT_EVALUATED"]),
  reason: NonEmptyString,
});
export type BasisCondition = z.infer<typeof BasisCondition>;

/**
 * How a run treated one input. Activation (acceptance), eligibility (P6, per
 * operation) and status are separate outputs (study §13 step 3). The only
 * status a run can produce is UNVERIFIED (ADR-0039 §2.6).
 */
/**
 * How a record entered a run (DR-088; M4B.4 follow-up). SELECTED: chosen
 * explicitly by the principal. DEPENDENCY: explicitly referenced by a
 * selected record (Argument components; Counterargument target and
 * components). CONSULTED: read only because a governed rule requires it to
 * evaluate a selected record (DR-090 §2.2: the source's EVIDENCE
 * KindAssignment; P6: the source's AnchorReferences). A CONSULTED record is
 * never an active or status-affecting input of the run.
 */
export const InputSelection = z.enum(["SELECTED", "DEPENDENCY", "CONSULTED"]);
export type InputSelection = z.infer<typeof InputSelection>;

export const Disposition = z
  .strictObject({
    record: RecordRef,
    selection: InputSelection,
    /** The record that referenced or required this one; absent for SELECTED. */
    via: RecordRef.optional(),
    activation: z.enum(["ACTIVE", "INACTIVE", "NOT_APPLICABLE"]),
    inactiveReason: InactiveReason.optional(),
    /** The latest acceptance event in the exact scope, when one exists. */
    acceptanceId: Ulid.optional(),
    eligibility: z
      .enum(["ELIGIBLE", "NOT_ELIGIBLE", "NOT_CURRENTLY_ELIGIBLE", "NOT_EVALUATED"])
      .optional(),
    conditions: z.array(BasisCondition).optional(),
    status: z.literal("UNVERIFIED").optional(),
  })
  .refine((d) => (d.activation === "INACTIVE") === (d.inactiveReason !== undefined), {
    message: "an inactive input needs a reason, and only an inactive input has one",
  })
  .refine((d) => (d.selection === "SELECTED") === (d.via === undefined), {
    message:
      "a dependency or consulted record names the record it came from; a selected one does not",
  });
export type Disposition = z.infer<typeof Disposition>;

/**
 * One check executed in a run, with rule identity and version where a rule
 * exists (ADR-0033 §9.2). PENDING (a required check cannot complete yet, e.g.
 * a grapheme boundary the Passage alone cannot settle), NOT_EVALUATED (no rule,
 * or a prerequisite failed) and FAIL are never reported as PASS. For
 * GRAPHEME_BOUNDARIES, ADR-0045 §2.5 adds the reason and per-segment verdicts
 * and fixes when each is present; no other concern carries them.
 */
export const CheckResult = z
  .strictObject({
    target: RecordRef,
    concern: NonEmptyString,
    rule: RuleRef.optional(),
    outcome: z.enum(["PASS", "FAIL", "PENDING", "NOT_EVALUATED", "NOT_APPLICABLE"]),
    reason: NonEmptyString.optional(),
    graphemeReason: GraphemeReason.optional(),
    graphemeSegments: z.array(GraphemeSegmentResult).min(1).optional(),
  })
  .superRefine((c, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (c.concern !== "GRAPHEME_BOUNDARIES") {
      if (c.graphemeReason !== undefined || c.graphemeSegments !== undefined) {
        fail("graphemeReason and graphemeSegments belong to GRAPHEME_BOUNDARIES only");
      }
      return;
    }
    const decided = c.outcome === "PASS" || c.outcome === "FAIL";
    if (decided === (c.graphemeReason !== undefined)) {
      fail("a grapheme reason is present exactly when the check was not evaluated");
    }
    if (c.graphemeReason === "PREREQUISITE_NOT_PASSED" && c.outcome !== "NOT_EVALUATED") {
      fail("a failed prerequisite is NOT_EVALUATED in the run");
    }
    if (
      c.graphemeReason !== undefined &&
      c.graphemeReason !== "PREREQUISITE_NOT_PASSED" &&
      c.outcome !== "PENDING"
    ) {
      fail("an environment or Passage-context reason is PENDING in the run");
    }
    const segmentsExpected = decided || c.graphemeReason === "PASSAGE_CONTEXT_REQUIRED";
    if (segmentsExpected !== (c.graphemeSegments !== undefined)) {
      fail("per-segment verdicts are present exactly when evaluated in a MATCHED environment");
    }
    const verdicts = (c.graphemeSegments ?? []).flatMap((s) => [s.start, s.end]);
    if (c.outcome === "PASS" && verdicts.some((v) => v !== "ESTABLISHED_BOUNDARY")) {
      fail("PASS requires every boundary of every segment to be established");
    }
    if (c.outcome === "FAIL" && !verdicts.includes("ESTABLISHED_SPLIT")) {
      fail("FAIL requires an established split");
    }
    if (
      c.graphemeReason === "PASSAGE_CONTEXT_REQUIRED" &&
      (verdicts.includes("ESTABLISHED_SPLIT") || !verdicts.includes("CONTEXT_DEPENDENT"))
    ) {
      fail("insufficient Passage context means a context-dependent boundary and no split");
    }
  });
export type CheckResult = z.infer<typeof CheckResult>;

/** A durable output of one pipeline stage of one run (ADR-0039 §2.2). Immutable. */
export const StageRecord = z
  .strictObject({
    type: z.literal("StageRecord"),
    id: Ulid,
    runId: Ulid,
    stage: TarkaStage,
    stageVersion: NonEmptyString,
    /** 1-based position of the stage in the DR-002 sequence. */
    sequence: z.int().min(1).max(TARKA_STAGES.length),
    consumed: z.array(RecordRef),
    produced: z.array(RecordRef),
    dispositions: z.array(Disposition),
    checks: z.array(CheckResult),
    limitations: z.array(NonEmptyString),
    createdAt: Timestamp,
  })
  .refine((s) => TARKA_STAGES[s.sequence - 1] === s.stage, {
    message: "a stage's sequence must match its position in the DR-002 sequence",
    path: ["sequence"],
  });
export type StageRecord = z.infer<typeof StageRecord>;

/**
 * A run output for the proposition that answers the question (ADR-0039
 * §2.2). Its status is always UNVERIFIED in this increment: no status
 * algorithm is governed (ADR-0039 §2.6; DR-076). It asserts nothing true,
 * supported or sufficient; wording and "Why?" are derived views.
 */
export const Conclusion = z.strictObject({
  type: z.literal("Conclusion"),
  id: Ulid,
  runId: Ulid,
  propositionId: Ulid,
  /**
   * The proposition is a candidate supplied by the run's principal; the run
   * did not derive or verify it (M4B.4 follow-up decision 2).
   */
  propositionSelection: z.literal("REQUESTED_BY_PRINCIPAL"),
  status: z.literal("UNVERIFIED"),
  statusReason: NonEmptyString,
  limitations: z.array(NonEmptyString),
  createdAt: Timestamp,
});
export type Conclusion = z.infer<typeof Conclusion>;

/**
 * A run-produced statement of what remains open about one target (ADR-0039
 * §2.3, concept B). Distinct from an asserted `UNCERTAINTY`-kind Proposition
 * (concept A). It reports facts about the run and asserts nothing about the
 * world. No score, confidence, band, threshold or reason taxonomy (A6 deferred).
 */
export const UncertaintyAssessment = z.strictObject({
  type: z.literal("UncertaintyAssessment"),
  id: Ulid,
  runId: Ulid,
  target: z.strictObject({
    type: z.enum([
      "ClaimRole",
      "Inference",
      "EvidenceRelationship",
      "Argument",
      "Counterargument",
      "Conclusion",
    ]),
    id: Ulid,
  }),
  statement: NonEmptyString,
  openRecords: z.array(RecordRef),
  rule: RuleRef,
  createdAt: Timestamp,
});
export type UncertaintyAssessment = z.infer<typeof UncertaintyAssessment>;

const BasisEligibility = z.enum([
  "ELIGIBLE",
  "NOT_ELIGIBLE",
  "NOT_CURRENTLY_ELIGIBLE",
  "NOT_EVALUATED",
]);

/**
 * One basis considered for a proposition's grounding (DR-079 P6-1; DR-093).
 * OWN_ANCHORED_GROUNDING: the proposition's own grounding as an `EVIDENCE`
 * proposition in anchored text (`record` is the Proposition). EVIDENCE_RELATIONSHIP:
 * an incoming SUPPORTS relationship in the run's inputs. INFERENCE: an input
 * Inference deriving the proposition. Each basis keeps its own conditions.
 */
export const GroundingBasis = z.strictObject({
  basisType: z.enum(["OWN_ANCHORED_GROUNDING", "EVIDENCE_RELATIONSHIP", "INFERENCE"]),
  record: RecordRef,
  /** AnchorReferences examined for an own-grounding basis. */
  anchorReferenceIds: z.array(Ulid).optional(),
  eligibility: BasisEligibility,
  conditions: z.array(BasisCondition).min(1),
});
export type GroundingBasis = z.infer<typeof GroundingBasis>;

/**
 * The P6-1 grounding classification of one proposition in a run (DR-079;
 * DR-093). `eligibleBasisKinds` keeps both P6-1 labels (a proposition may be
 * both directly sourced and derived); `classification` presents one value,
 * DIRECTLY_SOURCED taking precedence. Both are derived from eligible bases
 * only, never from the existence of records. Classification is not
 * eligibility of any operation, not status, not truth and not sufficiency.
 */
export const GroundingClassification = z
  .strictObject({
    propositionId: Ulid,
    /** The run inputs that reference this proposition (the classification scope). */
    referencedBy: z.array(RecordRef),
    candidateConclusion: z.boolean(),
    classification: z.enum(["DIRECTLY_SOURCED", "DERIVED", "UNSOURCED"]),
    eligibleBasisKinds: z.array(z.enum(["DIRECT_SOURCE", "DERIVATION"])),
    directSourceBases: z.array(GroundingBasis),
    derivationBases: z.array(GroundingBasis),
  })
  .refine(
    (g) => {
      const direct = g.directSourceBases.some((b) => b.eligibility === "ELIGIBLE");
      const derived = g.derivationBases.some((b) => b.eligibility === "ELIGIBLE");
      const kinds = [...(direct ? ["DIRECT_SOURCE"] : []), ...(derived ? ["DERIVATION"] : [])];
      const expected = direct ? "DIRECTLY_SOURCED" : derived ? "DERIVED" : "UNSOURCED";
      return (
        JSON.stringify(kinds) === JSON.stringify(g.eligibleBasisKinds) &&
        g.classification === expected
      );
    },
    { message: "classification must follow from eligible bases only (DR-079 P6-1)" },
  );
export type GroundingClassification = z.infer<typeof GroundingClassification>;

/**
 * Source references examined by a run (ADR-0039 §2.1): snapshot identifier,
 * each referenced passage with its governed `contentHash` (ADR-0027), anchor
 * `quotedTextHash`es, and the acquisition's file SHA-256 values (ADR-0004).
 * A missing acquisition is recorded as missing, never substituted.
 */
export const RunSource = z.strictObject({
  snapshotId: Ulid,
  available: z.boolean(),
  passages: z.array(z.strictObject({ passageId: Ulid, contentHash: Sha256Hex })),
  quotedTextHashes: z.array(Sha256Hex),
  acquisition: z
    .strictObject({
      acquisitionId: Ulid,
      files: z.array(z.strictObject({ path: NonEmptyString, sha256: Sha256Hex })).optional(),
    })
    .optional(),
  /** Whether an active input relies on this source; examined sources need not be relied on. */
  reliedOn: z.boolean(),
});
export type RunSource = z.infer<typeof RunSource>;

const DispositionSummary = z.strictObject({
  activation: z.enum(["ACTIVE", "INACTIVE", "NOT_APPLICABLE"]),
  inactiveReason: InactiveReason.optional(),
  eligibility: z
    .enum(["ELIGIBLE", "NOT_ELIGIBLE", "NOT_CURRENTLY_ELIGIBLE", "NOT_EVALUATED"])
    .optional(),
});

/** A difference between the challenged run and the challenge run (ADR-0039 §2.5). */
export const RunDifference = z.strictObject({
  record: RecordRef,
  change: z.enum(["ADDED", "REMOVED", "CHANGED"]),
  before: DispositionSummary.optional(),
  after: DispositionSummary.optional(),
});
export type RunDifference = z.infer<typeof RunDifference>;

/**
 * How a run relates to other runs. STANDARD; WHAT_IF (ADR-0039 §2.4): a new
 * run with an explicit exclusion manifest against a base run, which is never
 * modified; CHALLENGE (ADR-0039 §2.5): a new evaluation against an exact
 * Conclusion, reporting differences only, with no outcome.
 */
export const RunMode = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("STANDARD") }),
  z.strictObject({
    kind: z.literal("WHAT_IF"),
    baseRunId: Ulid,
    exclusions: z.array(RecordRef).min(1),
  }),
  z.strictObject({
    kind: z.literal("CHALLENGE"),
    challengedRunId: Ulid,
    challengedConclusionId: Ulid,
    challengeInputs: z.array(RecordRef),
    /** Discovery searches disclosed separately (DR-077 P5-8, Safeguard C). */
    searches: z.strictObject({
      counterEvidence: z.literal("NOT_PERFORMED"),
      contradiction: z.literal("NOT_PERFORMED"),
    }),
    differences: z.array(RunDifference),
    conclusionStatus: z.strictObject({
      before: z.literal("UNVERIFIED"),
      after: z.literal("UNVERIFIED"),
    }),
  }),
]);
export type RunMode = z.infer<typeof RunMode>;

/**
 * An immutable reasoning run over one inquiry and an exact Question version
 * (ADR-0039 §2.1). The manifest holds governed identifiers and hashes only;
 * no canonical serialisation or run hash is defined.
 */
export const ReasoningRun = z.strictObject({
  type: z.literal("ReasoningRun"),
  id: Ulid,
  workspaceId: Ulid,
  inquiryId: Ulid,
  questionId: Ulid,
  questionVersionId: Ulid,
  /** The accountable human whose acceptances the run evaluates (ADR-0037 §2.5). */
  principal: AcceptancePrincipal,
  mode: RunMode,
  pipeline: RuleRef,
  rules: z.array(RuleRef),
  /** The principal's explicit input selection, in the order given (duplicates removed). */
  selectedInputs: z.array(RecordRef),
  /** Records read only because a governed rule required them; never active inputs. */
  consultedRecords: z.array(z.strictObject({ record: RecordRef, via: RecordRef })),
  /** Active SELECTED or DEPENDENCY inputs. */
  activeInputs: z.array(RecordRef),
  /** P6-1 grounding classification of every proposition referenced by an input, and of the candidate. */
  groundingClassifications: z.array(GroundingClassification),
  acceptancesReliedOn: z.array(Ulid),
  excludedInputs: z.array(z.strictObject({ record: RecordRef, reason: InactiveReason })),
  sources: z.array(RunSource),
  /**
   * The grapheme segmentation environment, recorded once whenever the run
   * evaluates at least one AnchorReference, whatever its status (DR-095;
   * ADR-0045 §2.5). Provenance only: no serialisation, hash or identity.
   */
  segmentation: SegmentationRecord.optional(),
  outputs: z.strictObject({
    stageRecordIds: z.array(Ulid).length(TARKA_STAGES.length),
    conclusionId: Ulid,
    uncertaintyAssessmentIds: z.array(Ulid),
  }),
  limitations: z.array(NonEmptyString),
  createdAt: Timestamp,
});
export type ReasoningRun = z.infer<typeof ReasoningRun>;

export const TarkaRecord = z.discriminatedUnion("type", [
  Inquiry,
  Question,
  QuestionVersion,
  Proposition,
  ClaimRole,
  KindAssignment,
  Definition,
  Acceptance,
  AnchorReference,
  EvidenceRelationship,
  Inference,
  Contradiction,
  Argument,
  Counterargument,
  ReasoningRun,
  StageRecord,
  Conclusion,
  UncertaintyAssessment,
]);
export type TarkaRecord = z.infer<typeof TarkaRecord>;
export type RecordType = TarkaRecord["type"];
export type RecordOf<T extends RecordType> = Extract<TarkaRecord, { type: T }>;
