import type { Ulid } from "@risewise/core";
import { must } from "./guards.js";
import { Inference, type Origin } from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.3.3 Inference (DR-087 / ADR-0038 §2.4). Recording checks structure only:
 * every premise and the derived proposition exist and share a workspace
 * (DR-024), and the inference dependency graph stays acyclic. It reads no
 * KindAssignment, ClaimRole or Acceptance, assigns no kind or status, and
 * decides nothing about validity, acceptance or eligibility.
 */

/**
 * Whether adding `premises → derived` would close a cycle in the inference
 * dependency graph. Edges run from each premise to the proposition derived
 * from it, over Inference records only. A cycle exists if `derived` is itself
 * a premise, or if any premise already depends, directly or transitively, on
 * `derived`.
 */
export function wouldCreateInferenceCycle(
  deps: TarkaDeps,
  premisePropositionIds: readonly Ulid[],
  derivedPropositionId: Ulid,
): boolean {
  const premises = new Set<string>(premisePropositionIds);
  if (premises.has(derivedPropositionId)) return true;
  const dependents = new Map<string, string[]>();
  for (const inference of deps.store.list("Inference")) {
    for (const premise of inference.premisePropositionIds) {
      const list = dependents.get(premise) ?? [];
      list.push(inference.derivedPropositionId);
      dependents.set(premise, list);
    }
  }
  const seen = new Set<string>([derivedPropositionId]);
  const queue: string[] = [derivedPropositionId];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    for (const dependent of dependents.get(next) ?? []) {
      if (premises.has(dependent)) return true;
      if (!seen.has(dependent)) {
        seen.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return false;
}

/** Records a proposed inference. All propositions must exist in one workspace; the graph must stay acyclic. */
export function createInference(
  deps: TarkaDeps,
  input: {
    premisePropositionIds: readonly Ulid[];
    derivedPropositionId: Ulid;
    method: string;
    origin: Origin;
  },
): Inference {
  const derived = must(deps, "Proposition", input.derivedPropositionId);
  for (const premiseId of input.premisePropositionIds) {
    const premise = must(deps, "Proposition", premiseId);
    if (premise.workspaceId !== derived.workspaceId) {
      throw new TarkaRuleViolation(
        "WORKSPACE_MISMATCH",
        "every premise must belong to the derived proposition's workspace",
      );
    }
  }
  if (wouldCreateInferenceCycle(deps, input.premisePropositionIds, derived.id)) {
    throw new TarkaRuleViolation(
      "INFERENCE_CYCLE",
      "the inference would make a proposition depend on itself",
    );
  }
  const inference = Inference.parse({
    type: "Inference",
    id: deps.newId(),
    premisePropositionIds: [...input.premisePropositionIds],
    derivedPropositionId: derived.id,
    method: input.method,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(inference);
  return inference;
}

/** Inferences that derive the given proposition, in order. */
export function inferencesDeriving(deps: TarkaDeps, propositionId: Ulid): Inference[] {
  return deps.store.list("Inference").filter((i) => i.derivedPropositionId === propositionId);
}

/** Inferences that use the given proposition as a premise, in order. */
export function inferencesUsingPremise(deps: TarkaDeps, propositionId: Ulid): Inference[] {
  return deps.store
    .list("Inference")
    .filter((i) => i.premisePropositionIds.includes(propositionId));
}
