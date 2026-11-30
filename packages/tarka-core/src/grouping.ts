import type { Ulid } from "@risewise/core";
import { must } from "./guards.js";
import {
  Argument,
  type AttackTarget,
  Counterargument,
  type GroupingComponent,
  type Origin,
} from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.3.5 Argument and Counterargument (DR-087 / ADR-0038 §2.6; DR-092 /
 * ADR-0043). Recording checks structure only: every referenced record exists
 * with its declared type and all belong to one workspace (DR-024). It reads
 * no kind, role or acceptance, evaluates no reasoning, and accepts nothing.
 */

type Referenced = GroupingComponent | AttackTarget;

/** The workspace of a referenced record; it must exist with the declared type. */
function workspaceOf(deps: TarkaDeps, ref: Referenced): Ulid {
  switch (ref.type) {
    case "Proposition":
      return must(deps, "Proposition", ref.id).workspaceId;
    case "EvidenceRelationship":
      return must(
        deps,
        "Proposition",
        must(deps, "EvidenceRelationship", ref.id).sourcePropositionId,
      ).workspaceId;
    case "Inference":
      return must(deps, "Proposition", must(deps, "Inference", ref.id).derivedPropositionId)
        .workspaceId;
    case "Argument":
      return must(deps, "Proposition", must(deps, "Argument", ref.id).targetPropositionId)
        .workspaceId;
  }
}

function checkComponents(
  deps: TarkaDeps,
  workspaceId: Ulid,
  components: readonly GroupingComponent[],
): void {
  for (const component of components) {
    if (workspaceOf(deps, component) !== workspaceId) {
      throw new TarkaRuleViolation(
        "WORKSPACE_MISMATCH",
        `component ${component.type} ${component.id} belongs to another workspace`,
      );
    }
  }
}

/** Records an Argument: a target proposition and ordered component references. */
export function createArgument(
  deps: TarkaDeps,
  input: { targetPropositionId: Ulid; components: readonly GroupingComponent[]; origin: Origin },
): Argument {
  const argument = Argument.parse({
    type: "Argument",
    id: deps.newId(),
    targetPropositionId: input.targetPropositionId,
    components: input.components.map((c) => ({ ...c })),
    origin: input.origin,
    createdAt: deps.now(),
  });
  const workspaceId = must(deps, "Proposition", argument.targetPropositionId).workspaceId;
  checkComponents(deps, workspaceId, argument.components);
  deps.store.append(argument);
  return argument;
}

/** Records a Counterargument as an inactive proposal: one attack target and ordered component references. */
export function createCounterargument(
  deps: TarkaDeps,
  input: { attackTarget: AttackTarget; components: readonly GroupingComponent[]; origin: Origin },
): Counterargument {
  const counterargument = Counterargument.parse({
    type: "Counterargument",
    id: deps.newId(),
    attackTarget: { ...input.attackTarget },
    components: input.components.map((c) => ({ ...c })),
    origin: input.origin,
    createdAt: deps.now(),
  });
  const workspaceId = workspaceOf(deps, counterargument.attackTarget);
  checkComponents(deps, workspaceId, counterargument.components);
  deps.store.append(counterargument);
  return counterargument;
}

/** Arguments recorded for a target proposition, in order. */
export function argumentsFor(deps: TarkaDeps, propositionId: Ulid): Argument[] {
  return deps.store.list("Argument").filter((a) => a.targetPropositionId === propositionId);
}

/** Counterarguments recorded against one attack target, in order. */
export function counterargumentsAgainst(deps: TarkaDeps, target: AttackTarget): Counterargument[] {
  return deps.store
    .list("Counterargument")
    .filter((c) => c.attackTarget.type === target.type && c.attackTarget.id === target.id);
}
