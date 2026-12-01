import {
  checkEvidenceAnchor,
  codePointLength,
  EvidenceAnchor,
  quotedTextHash,
  sliceCodePoints,
  type Ulid,
} from "@risewise/core";
import type { PassageIndex, SearchMatch } from "@risewise/passages";
import { WorkbenchError } from "./errors.js";

export interface AnchoredOccurrence {
  readonly anchor: EvidenceAnchor;
  /** The anchor is a verbatim selection; the quoted text is exactly the passage's code points. */
  readonly mode: "VERBATIM";
  readonly quotedText: string;
  /** Structural checks passed; the grapheme check is pending OQ-E13, so the anchor is not fully valid. */
  readonly check: {
    readonly status: "VALID_PENDING_GRAPHEME_CHECK";
    readonly graphemeSafety: "NOT_EVALUATED";
  };
}

/**
 * Converts one occurrence of an M3 SearchMatch into an M1 EvidenceAnchor (M5).
 * The match is re-resolved in the given workspace and must still describe the
 * indexed passage exactly; the anchor uses the passage's recorded contentHash,
 * the occurrence's code-point span (DR-052) and the canonical quotedTextHash
 * (ADR-0027), and must pass the M1 anchor checks. No locus or citation is
 * invented, nothing is paraphrased, and no full validity is claimed.
 */
export function evidenceAnchorFromSearchMatch(
  index: PassageIndex,
  input: { workspaceId: Ulid; match: SearchMatch; occurrence: number },
): AnchoredOccurrence {
  const { workspaceId, match } = input;
  if (match.rights.workspaceId !== workspaceId) {
    throw new WorkbenchError("CROSS_WORKSPACE", "the search match belongs to another workspace");
  }
  const bundle = index
    .snapshotsIn(workspaceId)
    .map((s) => s.bundle)
    .find((b) => b.workspaceId === workspaceId && b.snapshot.id === match.snapshotId);
  if (bundle === undefined) {
    throw new WorkbenchError(
      "STALE_MATCH",
      "the match's snapshot is not indexed in this workspace",
    );
  }
  const passage = bundle.passages.find((p) => p.id === match.passageId);
  if (passage?.text.contentState !== "STORED" || passage.text.original !== match.original) {
    throw new WorkbenchError(
      "STALE_MATCH",
      "the match no longer describes the indexed passage text",
    );
  }
  if (
    bundle.sourceId !== match.sourceId ||
    bundle.segmentation.acquisitionId !== match.acquisitionId ||
    bundle.segmentation.pdfSha256 !== match.pdfSha256
  ) {
    throw new WorkbenchError(
      "STALE_MATCH",
      "the match's source provenance differs from the indexed snapshot",
    );
  }
  const occurrence = match.occurrences[input.occurrence];
  const original = passage.text.original;
  if (
    occurrence === undefined ||
    !Number.isInteger(occurrence.start) ||
    !Number.isInteger(occurrence.end) ||
    occurrence.start < 0 ||
    occurrence.start >= occurrence.end ||
    occurrence.end > codePointLength(original)
  ) {
    throw new WorkbenchError(
      "INVALID_OCCURRENCE",
      "the occurrence is not a non-empty span of the passage",
    );
  }
  const span = { start: occurrence.start, end: occurrence.end };
  const anchor = EvidenceAnchor.parse({
    snapshotId: bundle.snapshot.id,
    segments: [
      {
        passageId: passage.id,
        contentHash: passage.text.contentHash,
        span,
        quotedTextHash: quotedTextHash(original, span),
      },
    ],
    joins: [],
  });
  const check = checkEvidenceAnchor(anchor, {
    snapshot: bundle.snapshot,
    passages: new Map(bundle.passages.map((p) => [p.id, p])),
  });
  if (check.status !== "VALID_PENDING_GRAPHEME_CHECK") {
    throw new WorkbenchError(
      "INVALID_ANCHOR",
      `the anchor fails M1 checks: ${check.issues.map((i) => i.code).join(", ")}`,
    );
  }
  return {
    anchor,
    mode: "VERBATIM",
    quotedText: sliceCodePoints(original, span),
    check: { status: check.status, graphemeSafety: check.graphemeSafety.status },
  };
}
