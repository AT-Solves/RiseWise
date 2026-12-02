import type { Ulid } from "@risewise/core";
import { must } from "./guards.js";
import type { RecordRef } from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

// Internal: workspace resolution shared by the operation modules (DR-024). Not exported from the package.

/**
 * The workspace of a referenced record. The record must exist with the
 * declared type (NOT_FOUND otherwise). Records that carry no workspace take
 * it from the records they reference: propositions, an inquiry or a run.
 */
export function workspaceOf(deps: TarkaDeps, ref: RecordRef): Ulid {
  const proposition = (id: Ulid) => must(deps, "Proposition", id).workspaceId;
  const inquiry = (id: Ulid) => must(deps, "Inquiry", id).workspaceId;
  switch (ref.type) {
    case "Inquiry":
      return inquiry(ref.id);
    case "Question":
      return inquiry(must(deps, "Question", ref.id).inquiryId);
    case "QuestionVersion": {
      const version = must(deps, "QuestionVersion", ref.id);
      return inquiry(must(deps, "Question", version.questionId).inquiryId);
    }
    case "Proposition":
      return proposition(ref.id);
    case "ClaimRole":
      return inquiry(must(deps, "ClaimRole", ref.id).inquiryId);
    case "KindAssignment":
      return inquiry(must(deps, "KindAssignment", ref.id).inquiryId);
    case "Definition":
      return must(deps, "Definition", ref.id).workspaceId;
    case "Acceptance":
      return inquiry(must(deps, "Acceptance", ref.id).scope.inquiryId);
    case "AnchorReference":
      return proposition(must(deps, "AnchorReference", ref.id).propositionId);
    case "EvidenceRelationship":
      return proposition(must(deps, "EvidenceRelationship", ref.id).sourcePropositionId);
    case "Inference":
      return proposition(must(deps, "Inference", ref.id).derivedPropositionId);
    case "Contradiction":
      return proposition(must(deps, "Contradiction", ref.id).propositionIds[0]);
    case "Argument":
      return proposition(must(deps, "Argument", ref.id).targetPropositionId);
    case "Counterargument":
      return workspaceOf(deps, must(deps, "Counterargument", ref.id).attackTarget);
    case "ReasoningRun":
      return must(deps, "ReasoningRun", ref.id).workspaceId;
    case "StageRecord":
      return must(deps, "ReasoningRun", must(deps, "StageRecord", ref.id).runId).workspaceId;
    case "Conclusion":
      return must(deps, "ReasoningRun", must(deps, "Conclusion", ref.id).runId).workspaceId;
    case "UncertaintyAssessment":
      return must(deps, "ReasoningRun", must(deps, "UncertaintyAssessment", ref.id).runId)
        .workspaceId;
  }
}

/** Throws WORKSPACE_MISMATCH unless the referenced record exists in the given workspace. */
export function requireInWorkspace(deps: TarkaDeps, workspaceId: Ulid, ref: RecordRef): void {
  if (workspaceOf(deps, ref) !== workspaceId) {
    throw new TarkaRuleViolation(
      "WORKSPACE_MISMATCH",
      `${ref.type} ${ref.id} belongs to another workspace`,
    );
  }
}
