import type { Ulid } from "@risewise/core";
import { must, requireHumanDecision } from "./guards.js";
import {
  Acceptance,
  type AcceptanceDecision,
  AcceptanceScope,
  type AcceptanceUse,
  ENABLED_ACCEPTANCE_USES,
  type KindAssignment,
  type Origin,
} from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.2 acceptance (DR-086 / ADR-0037). Acceptance authorizes one use of one
 * exact record in one exact scope, by an accountable human. It never
 * establishes truth, support, evidential sufficiency or a status, and never
 * changes the accepted record or its origin. Events are append-only.
 */

/** Input for an ACCEPT or REJECT decision. `use` is checked against the enabled uses. */
export interface AcceptanceDecisionInput {
  readonly inquiryId: Ulid;
  readonly questionId: Ulid;
  readonly questionVersionId: Ulid;
  readonly use: AcceptanceUse;
  readonly target: { readonly type: string; readonly id: Ulid };
  readonly principal: Origin;
  readonly note?: string;
}

/** Two scopes are the same only when every field is identical (ADR-0037 §2.4). */
export function sameScope(a: AcceptanceScope, b: AcceptanceScope): boolean {
  return (
    a.inquiryId === b.inquiryId &&
    a.questionId === b.questionId &&
    a.questionVersionId === b.questionVersionId &&
    a.use === b.use &&
    a.target.type === b.target.type &&
    a.target.id === b.target.id
  );
}

/**
 * Whether an event belongs to the exact scope of a principal. The principal
 * is matched too: cross-reviewer reuse is OPEN (DR-086), so one principal's
 * acceptance is never applied to another's.
 */
function inScope(event: Acceptance, scope: AcceptanceScope, principalAgentId: Ulid): boolean {
  return sameScope(event.scope, scope) && event.principal.agentId === principalAgentId;
}

/** Every event for an exact scope and principal, oldest first. */
export function acceptanceHistory(
  deps: TarkaDeps,
  scope: AcceptanceScope,
  principalAgentId: Ulid,
): Acceptance[] {
  const exact = AcceptanceScope.parse(scope);
  return deps.store.list("Acceptance").filter((e) => inScope(e, exact, principalAgentId));
}

/**
 * The current acceptance state for an exact scope (ADR-0037 §2.3): the most
 * recent event decides. None, REJECT or WITHDRAW means not accepted; ACCEPT
 * means accepted. An older ACCEPT never revives after a WITHDRAW or REJECT.
 */
export function currentAcceptance(
  deps: TarkaDeps,
  scope: AcceptanceScope,
  principalAgentId: Ulid,
): { readonly accepted: boolean; readonly latest: Acceptance | undefined } {
  const latest = acceptanceHistory(deps, scope, principalAgentId).at(-1);
  return { accepted: latest?.decision === "ACCEPT", latest };
}

/**
 * Validates a scope against the records it names: the use must be enabled,
 * the question must belong to the inquiry, the version to the question, and
 * the target must be a KindAssignment recorded in the same inquiry (and so
 * the same workspace, DR-024).
 */
function resolveScope(
  deps: TarkaDeps,
  input: AcceptanceDecisionInput,
): { scope: AcceptanceScope; kindAssignment: KindAssignment } {
  if (!(ENABLED_ACCEPTANCE_USES as readonly string[]).includes(input.use)) {
    throw new TarkaRuleViolation(
      "USE_NOT_ENABLED",
      `acceptance use ${input.use} is not enabled; only ${ENABLED_ACCEPTANCE_USES.join(", ")} is`,
    );
  }
  if (input.target.type !== "KindAssignment") {
    throw new TarkaRuleViolation(
      "SCOPE_MISMATCH",
      "a KIND_ASSIGNMENT acceptance must target a KindAssignment",
    );
  }
  must(deps, "Inquiry", input.inquiryId);
  const question = must(deps, "Question", input.questionId);
  const version = must(deps, "QuestionVersion", input.questionVersionId);
  const kindAssignment = must(deps, "KindAssignment", input.target.id);
  if (question.inquiryId !== input.inquiryId) {
    throw new TarkaRuleViolation("SCOPE_MISMATCH", "the question belongs to another inquiry");
  }
  if (version.questionId !== question.id) {
    throw new TarkaRuleViolation(
      "SCOPE_MISMATCH",
      "the question version belongs to another question",
    );
  }
  if (kindAssignment.inquiryId !== input.inquiryId) {
    throw new TarkaRuleViolation(
      "SCOPE_MISMATCH",
      "the kind assignment was recorded in another inquiry",
    );
  }
  const scope = AcceptanceScope.parse({
    inquiryId: input.inquiryId,
    questionId: question.id,
    questionVersionId: version.id,
    use: input.use,
    target: { type: "KindAssignment", id: kindAssignment.id },
  });
  return { scope, kindAssignment };
}

function decide(
  deps: TarkaDeps,
  input: AcceptanceDecisionInput,
  decision: Extract<AcceptanceDecision, "ACCEPT" | "REJECT">,
): Acceptance {
  requireHumanDecision(input.principal, `recording an ${decision} decision`);
  const { scope } = resolveScope(deps, input);
  const event = Acceptance.parse({
    type: "Acceptance",
    id: deps.newId(),
    scope,
    principal: input.principal,
    decision,
    advisoryMaterialShown: [],
    ...(input.note === undefined ? {} : { note: input.note }),
    createdAt: deps.now(),
  });
  deps.store.append(event);
  return event;
}

/** Records an ACCEPT: the principal authorizes the use in this exact scope. */
export function accept(deps: TarkaDeps, input: AcceptanceDecisionInput): Acceptance {
  return decide(deps, input, "ACCEPT");
}

/** Records a REJECT: the proposed use in this exact scope was not accepted. */
export function reject(deps: TarkaDeps, input: AcceptanceDecisionInput): Acceptance {
  return decide(deps, input, "REJECT");
}

/**
 * Records a WITHDRAW of a previously granted ACCEPT. It copies the ACCEPT's
 * scope, so it can only affect that scope. Only the ACCEPT currently in force
 * for its scope can be withdrawn, and only by the principal who granted it.
 */
export function withdrawAcceptance(
  deps: TarkaDeps,
  input: { acceptanceId: Ulid; principal: Origin; note?: string },
): Acceptance {
  requireHumanDecision(input.principal, "withdrawing an acceptance");
  const target = must(deps, "Acceptance", input.acceptanceId);
  if (target.decision !== "ACCEPT") {
    throw new TarkaRuleViolation("INVALID_TRANSITION", "only an ACCEPT can be withdrawn");
  }
  if (target.principal.agentId !== input.principal.agentId) {
    throw new TarkaRuleViolation(
      "PRINCIPAL_MISMATCH",
      "only the principal who granted an acceptance can withdraw it",
    );
  }
  const latest = currentAcceptance(deps, target.scope, target.principal.agentId).latest;
  if (latest?.id !== target.id) {
    throw new TarkaRuleViolation(
      "INVALID_TRANSITION",
      "the acceptance is not in force for its scope (already withdrawn or superseded)",
    );
  }
  const event = Acceptance.parse({
    type: "Acceptance",
    id: deps.newId(),
    scope: target.scope,
    principal: input.principal,
    decision: "WITHDRAW",
    withdraws: target.id,
    advisoryMaterialShown: [],
    ...(input.note === undefined ? {} : { note: input.note }),
    createdAt: deps.now(),
  });
  deps.store.append(event);
  return event;
}

/** The scope of a KIND_ASSIGNMENT acceptance of one kind assignment. */
export function kindAssignmentScope(input: {
  kindAssignmentId: Ulid;
  inquiryId: Ulid;
  questionId: Ulid;
  questionVersionId: Ulid;
}): AcceptanceScope {
  return AcceptanceScope.parse({
    inquiryId: input.inquiryId,
    questionId: input.questionId,
    questionVersionId: input.questionVersionId,
    use: "KIND_ASSIGNMENT",
    target: { type: "KindAssignment", id: input.kindAssignmentId },
  });
}

export type KindAssignmentDecisionState = "NONE" | AcceptanceDecision;

/**
 * Kind assignments in an inquiry, each with the latest decision for its exact
 * KIND_ASSIGNMENT scope under the given question version and principal.
 * "ACCEPT" means rules may consume the kind in that scope (DR-077 P5-9); it
 * does not make the kind true, exclusive or a verdict.
 */
export function kindAssignmentDecisions(
  deps: TarkaDeps,
  input: { inquiryId: Ulid; questionId: Ulid; questionVersionId: Ulid; principalAgentId: Ulid },
): { kindAssignment: KindAssignment; state: KindAssignmentDecisionState }[] {
  return deps.store
    .list("KindAssignment")
    .filter((k) => k.inquiryId === input.inquiryId)
    .map((kindAssignment) => {
      const scope = kindAssignmentScope({ ...input, kindAssignmentId: kindAssignment.id });
      const latest = currentAcceptance(deps, scope, input.principalAgentId).latest;
      return { kindAssignment, state: latest?.decision ?? "NONE" };
    });
}

/** Kind assignments whose exact KIND_ASSIGNMENT scope is currently accepted. */
export function acceptedKindAssignments(
  deps: TarkaDeps,
  input: { inquiryId: Ulid; questionId: Ulid; questionVersionId: Ulid; principalAgentId: Ulid },
): KindAssignment[] {
  return kindAssignmentDecisions(deps, input)
    .filter((d) => d.state === "ACCEPT")
    .map((d) => d.kindAssignment);
}
