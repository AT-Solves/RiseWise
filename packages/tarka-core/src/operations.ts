import type { Ulid } from "@risewise/core";
import {
  ClaimRole,
  Definition,
  type DefinitionScope,
  type EpistemicKind,
  Inquiry,
  KindAssignment,
  type Origin,
  Proposition,
  Question,
  QuestionVersion,
  type RecordOf,
  type RecordType,
} from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.1 operations (DR-085 / ADR-0036). Each operation validates first and
 * appends only when every check passes. No operation edits or deletes a
 * record, and none assigns a status, accepts, verifies or activates anything,
 * or decides materiality. A record's origin is never treated as acceptance.
 */

/**
 * A human owns the research objective and its questions (ADR-0033 §13: the
 * user asks the question; ADR-0036 §2.7: revision versus follow-up is a
 * recorded human decision). Only a USER origin may create an inquiry, pose a
 * question or revise one; an LLM cannot. LLM suggestions stay outside the
 * record store until a user poses them. A USER origin is not acceptance.
 */
function requireHumanDecision(origin: Origin, decision: string): void {
  if (origin.actorType !== "USER") {
    throw new TarkaRuleViolation(
      "HUMAN_DECISION_REQUIRED",
      `${decision} is a recorded human decision and needs a USER origin`,
    );
  }
}

function must<T extends RecordType>(deps: TarkaDeps, type: T, id: Ulid): RecordOf<T> {
  const record = deps.store.get(type, id);
  if (record === undefined)
    throw new TarkaRuleViolation("NOT_FOUND", `${type} ${id} does not exist`);
  return record;
}

/** Records a research objective. Setting the objective is a human decision. */
export function createInquiry(
  deps: TarkaDeps,
  input: { workspaceId: Ulid; objective: string; origin: Origin },
): Inquiry {
  requireHumanDecision(input.origin, "setting a research objective");
  const inquiry = Inquiry.parse({
    type: "Inquiry",
    id: deps.newId(),
    createdAt: deps.now(),
    ...input,
  });
  deps.store.append(inquiry);
  return inquiry;
}

/**
 * Adds a question (new Question identity) with its first version, for the
 * first question and follow-ups alike. Posing a question is a human decision.
 * The Question and its first version are written together or not at all.
 */
export function addQuestion(
  deps: TarkaDeps,
  input: { inquiryId: Ulid; text: string; origin: Origin },
): { question: Question; version: QuestionVersion } {
  must(deps, "Inquiry", input.inquiryId);
  requireHumanDecision(input.origin, "posing a question");
  const createdAt = deps.now();
  const question = Question.parse({
    type: "Question",
    id: deps.newId(),
    inquiryId: input.inquiryId,
    origin: input.origin,
    createdAt,
  });
  const version = QuestionVersion.parse({
    type: "QuestionVersion",
    id: deps.newId(),
    questionId: question.id,
    version: 1,
    text: input.text,
    origin: input.origin,
    createdAt,
  });
  deps.store.appendAll([question, version]);
  return { question, version };
}

export function questionVersions(deps: TarkaDeps, questionId: Ulid): QuestionVersion[] {
  return deps.store
    .list("QuestionVersion")
    .filter((v) => v.questionId === questionId)
    .sort((a, b) => a.version - b.version);
}

/**
 * Records a revised wording as the next version of the same question.
 * Revising rather than adding a follow-up is a human decision (ADR-0036
 * §2.7); no materiality rule is applied (materiality is OPEN).
 */
export function reviseQuestion(
  deps: TarkaDeps,
  input: { questionId: Ulid; text: string; origin: Origin },
): QuestionVersion {
  must(deps, "Question", input.questionId);
  requireHumanDecision(input.origin, "revising a question");
  const latest = questionVersions(deps, input.questionId).at(-1);
  const version = QuestionVersion.parse({
    type: "QuestionVersion",
    id: deps.newId(),
    questionId: input.questionId,
    version: (latest?.version ?? 0) + 1,
    text: input.text,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(version);
  return version;
}

export function latestQuestionVersion(
  deps: TarkaDeps,
  questionId: Ulid,
): QuestionVersion | undefined {
  return questionVersions(deps, questionId).at(-1);
}

export function createProposition(
  deps: TarkaDeps,
  input: { workspaceId: Ulid; text: string; origin: Origin },
): Proposition {
  const proposition = Proposition.parse({
    type: "Proposition",
    id: deps.newId(),
    createdAt: deps.now(),
    ...input,
  });
  deps.store.append(proposition);
  return proposition;
}

/**
 * Records a revision (A1): a new proposition, with a new identity, that
 * references its predecessor. Nothing transfers — no role, kind, acceptance
 * or relationship of the predecessor applies to the revision.
 */
export function reviseProposition(
  deps: TarkaDeps,
  input: { revises: Ulid; text: string; origin: Origin },
): Proposition {
  const predecessor = must(deps, "Proposition", input.revises);
  if (predecessor.text === input.text) {
    throw new TarkaRuleViolation(
      "INVALID_REVISION",
      "a revision must change the proposition's text",
    );
  }
  const proposition = Proposition.parse({
    type: "Proposition",
    id: deps.newId(),
    workspaceId: predecessor.workspaceId,
    text: input.text,
    revises: predecessor.id,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(proposition);
  return proposition;
}

/** Propositions that directly revise the given one. */
export function revisionsOf(deps: TarkaDeps, propositionId: Ulid): Proposition[] {
  return deps.store.list("Proposition").filter((p) => p.revises === propositionId);
}

/**
 * All claim-role records for an inquiry. "Current" means recorded; it says
 * nothing about acceptance, verification, eligibility or activation.
 */
export function currentClaimRoles(deps: TarkaDeps, inquiryId: Ulid): ClaimRole[] {
  return deps.store.list("ClaimRole").filter((r) => r.inquiryId === inquiryId);
}

/** Marks a proposition as a claim evaluated in an inquiry. Same workspace only (DR-024). */
export function assignClaimRole(
  deps: TarkaDeps,
  input: { inquiryId: Ulid; propositionId: Ulid; origin: Origin },
): ClaimRole {
  const inquiry = must(deps, "Inquiry", input.inquiryId);
  const proposition = must(deps, "Proposition", input.propositionId);
  if (inquiry.workspaceId !== proposition.workspaceId) {
    throw new TarkaRuleViolation(
      "WORKSPACE_MISMATCH",
      "the proposition and the inquiry belong to different workspaces",
    );
  }
  if (currentClaimRoles(deps, inquiry.id).some((r) => r.propositionId === proposition.id)) {
    throw new TarkaRuleViolation(
      "DUPLICATE_CLAIM_ROLE",
      "the proposition already has a claim role in this inquiry",
    );
  }
  const role = ClaimRole.parse({
    type: "ClaimRole",
    id: deps.newId(),
    createdAt: deps.now(),
    ...input,
  });
  deps.store.append(role);
  return role;
}

/**
 * Records a proposed epistemic kind for a proposition in an inquiry context.
 * Several kinds may coexist (no exclusivity, ADR-0036 §2.4). Recording a kind
 * neither accepts it (ADR-0037) nor affects any status.
 */
export function assignKind(
  deps: TarkaDeps,
  input: { propositionId: Ulid; inquiryId: Ulid; kind: EpistemicKind; origin: Origin },
): KindAssignment {
  const inquiry = must(deps, "Inquiry", input.inquiryId);
  const proposition = must(deps, "Proposition", input.propositionId);
  if (inquiry.workspaceId !== proposition.workspaceId) {
    throw new TarkaRuleViolation(
      "WORKSPACE_MISMATCH",
      "the proposition and the inquiry belong to different workspaces",
    );
  }
  const assignment = KindAssignment.parse({
    type: "KindAssignment",
    id: deps.newId(),
    createdAt: deps.now(),
    ...input,
  });
  deps.store.append(assignment);
  return assignment;
}

export function kindAssignmentsOf(
  deps: TarkaDeps,
  propositionId: Ulid,
  inquiryId?: Ulid,
): KindAssignment[] {
  return deps.store
    .list("KindAssignment")
    .filter(
      (k) =>
        k.propositionId === propositionId && (inquiryId === undefined || k.inquiryId === inquiryId),
    );
}

/** Records a scoped definition. An INQUIRY scope must name an inquiry in the same workspace. */
export function createDefinition(
  deps: TarkaDeps,
  input: {
    workspaceId: Ulid;
    term: string;
    content: string;
    scope: DefinitionScope;
    origin: Origin;
  },
): Definition {
  if (input.scope.kind === "INQUIRY") {
    const inquiry = must(deps, "Inquiry", input.scope.inquiryId);
    if (inquiry.workspaceId !== input.workspaceId) {
      throw new TarkaRuleViolation(
        "WORKSPACE_MISMATCH",
        "the definition's inquiry belongs to another workspace",
      );
    }
  }
  const definition = Definition.parse({
    type: "Definition",
    id: deps.newId(),
    createdAt: deps.now(),
    ...input,
  });
  deps.store.append(definition);
  return definition;
}

/**
 * Definitions whose scope is this inquiry. Domain-scoped definitions are not
 * included; no query for them exists yet.
 */
export function definitionsForInquiry(deps: TarkaDeps, inquiryId: Ulid): Definition[] {
  return deps.store
    .list("Definition")
    .filter((d) => d.scope.kind === "INQUIRY" && d.scope.inquiryId === inquiryId);
}
