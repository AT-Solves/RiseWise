import { isWellFormedText, NonEmptyString, Timestamp, Ulid } from "@risewise/core";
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

export const TarkaRecord = z.discriminatedUnion("type", [
  Inquiry,
  Question,
  QuestionVersion,
  Proposition,
  ClaimRole,
  KindAssignment,
  Definition,
]);
export type TarkaRecord = z.infer<typeof TarkaRecord>;
export type RecordType = TarkaRecord["type"];
export type RecordOf<T extends RecordType> = Extract<TarkaRecord, { type: T }>;
