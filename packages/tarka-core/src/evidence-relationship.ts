import type { Ulid } from "@risewise/core";
import { must } from "./guards.js";
import { type EvidencePolarity, EvidenceRelationship, type Origin } from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

/*
 * M4B.3.2 EvidenceRelationship, Stage 1 only (DR-090 / ADR-0041 §2.1).
 * Recording checks structure: both endpoints exist, share a workspace
 * (DR-024), and the polarity is approved. It does not read, require, copy or
 * evaluate any KindAssignment, ClaimRole or Acceptance, and it decides
 * nothing about eligibility (Stage 2 is evaluated in reasoning runs).
 */

/** Records a proposed evidence relationship between two propositions of one workspace. */
export function createEvidenceRelationship(
  deps: TarkaDeps,
  input: {
    sourcePropositionId: Ulid;
    targetPropositionId: Ulid;
    polarity: EvidencePolarity;
    origin: Origin;
  },
): EvidenceRelationship {
  const source = must(deps, "Proposition", input.sourcePropositionId);
  const target = must(deps, "Proposition", input.targetPropositionId);
  if (source.workspaceId !== target.workspaceId) {
    throw new TarkaRuleViolation(
      "WORKSPACE_MISMATCH",
      "the source and target propositions belong to different workspaces",
    );
  }
  const relationship = EvidenceRelationship.parse({
    type: "EvidenceRelationship",
    id: deps.newId(),
    sourcePropositionId: source.id,
    targetPropositionId: target.id,
    polarity: input.polarity,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(relationship);
  return relationship;
}

/** Evidence relationships recorded from a source proposition, in order. */
export function evidenceRelationshipsFrom(
  deps: TarkaDeps,
  sourcePropositionId: Ulid,
): EvidenceRelationship[] {
  return deps.store
    .list("EvidenceRelationship")
    .filter((r) => r.sourcePropositionId === sourcePropositionId);
}

/** Evidence relationships recorded towards a target proposition, in order. */
export function evidenceRelationshipsTo(
  deps: TarkaDeps,
  targetPropositionId: Ulid,
): EvidenceRelationship[] {
  return deps.store
    .list("EvidenceRelationship")
    .filter((r) => r.targetPropositionId === targetPropositionId);
}
