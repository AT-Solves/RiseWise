import {
  EntityRef,
  EvidenceAnchor,
  isWellFormedText,
  NonEmptyString,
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
]);
export type TarkaRecord = z.infer<typeof TarkaRecord>;
export type RecordType = TarkaRecord["type"];
export type RecordOf<T extends RecordType> = Extract<TarkaRecord, { type: T }>;
