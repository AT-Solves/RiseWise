import type { Ulid } from "@risewise/core";
import { must } from "./guards.js";
import { Contradiction, type Origin } from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.3.4 Contradiction (DR-087 / ADR-0038 §2.5; DR-091 / ADR-0042).
 * Recording checks structure only: two different, existing propositions in
 * one workspace (DR-024) and a basis. It reads no kind, role, acceptance or
 * inference, compares no text, detects or resolves nothing, and activates
 * nothing: every recorded Contradiction is an inactive proposal.
 */

/** Records a proposed contradiction between two propositions, in the order given. */
export function createContradiction(
  deps: TarkaDeps,
  input: { propositionIds: readonly [Ulid, Ulid]; basis: string; origin: Origin },
): Contradiction {
  const [firstId, secondId] = input.propositionIds;
  if (firstId === secondId) {
    throw new TarkaRuleViolation(
      "IDENTICAL_ENDPOINTS",
      "a contradiction needs two different propositions",
    );
  }
  const first = must(deps, "Proposition", firstId);
  const second = must(deps, "Proposition", secondId);
  if (first.workspaceId !== second.workspaceId) {
    throw new TarkaRuleViolation(
      "WORKSPACE_MISMATCH",
      "the two propositions belong to different workspaces",
    );
  }
  const contradiction = Contradiction.parse({
    type: "Contradiction",
    id: deps.newId(),
    propositionIds: [first.id, second.id],
    basis: input.basis,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(contradiction);
  return contradiction;
}

/** Contradictions with the given proposition in either endpoint position, in order. */
export function contradictionsInvolving(deps: TarkaDeps, propositionId: Ulid): Contradiction[] {
  return deps.store.list("Contradiction").filter((c) => c.propositionIds.includes(propositionId));
}
