import { z } from "zod";
import { passageContentHash, quotedTextHash } from "./hashing.js";
import { CodePointSpan, Sha256Hex, Ulid } from "./primitives.js";
import type { Passage, SourceSnapshot } from "./source-chain.js";
import { codePointLength, spanFits } from "./text.js";

/*
 * EvidenceAnchor: a value object for one cited textual selection — one or
 * more ordered, passage-local segments in exactly one SourceSnapshot
 * (ADR-0022, ADR-0023). It has no ULID.
 *
 * Implemented from approved rules:
 * - segment verification (Passage identity and contentHash, DR-052 span,
 *   quotedTextHash per ADR-0027);
 * - join relations CONTINUOUS / DISCONTINUOUS, derived mechanically in the
 *   snapshot's DR-068 order and compared with the declared ones (ADR-0025);
 * - structural well-formedness (ADR-0026).
 *
 * Not evaluated here: grapheme-cluster safety of spans, which is the separate
 * check `checkGraphemeBoundaries` (DR-095 / ADR-0045), so this function never
 * reports an anchor fully valid.
 *
 * Not implemented, because the rules are undecided:
 * - the composite whole-anchor hash (OQ-E18);
 * - carrying anchors to a new snapshot (OQ-E19).
 * Structural validity says nothing about whether an anchor supports a claim.
 */

export const JoinRelation = z.enum(["CONTINUOUS", "DISCONTINUOUS"]);
export type JoinRelation = z.infer<typeof JoinRelation>;

export const EvidenceAnchorSegment = z.strictObject({
  passageId: Ulid,
  contentHash: Sha256Hex,
  span: CodePointSpan,
  quotedTextHash: Sha256Hex,
});
export type EvidenceAnchorSegment = z.infer<typeof EvidenceAnchorSegment>;

export const EvidenceAnchor = z
  .strictObject({
    snapshotId: Ulid,
    segments: z.array(EvidenceAnchorSegment).min(1),
    /** joins[i] is the declared relation between segments[i] and segments[i + 1]. */
    joins: z.array(JoinRelation),
  })
  .refine((a) => a.joins.length === a.segments.length - 1, {
    message: "an anchor declares exactly one join relation per consecutive pair of segments",
  });
export type EvidenceAnchor = z.infer<typeof EvidenceAnchor>;

/** NONE: no DR-069 relation exists (reverse order, overlap, repetition). INDETERMINATE: intervening text is not held. */
export type DerivedJoin = JoinRelation | "NONE" | "INDETERMINATE";

export interface SnapshotContext {
  readonly snapshot: SourceSnapshot;
  readonly passages: ReadonlyMap<string, Passage>;
}

function storedLength(passage: Passage | undefined): number | undefined {
  return passage?.text.contentState === "STORED"
    ? codePointLength(passage.text.original)
    : undefined;
}

/** Mechanically derives the DR-069 relation between two consecutive segments in DR-068 order. */
export function deriveJoin(
  prev: EvidenceAnchorSegment,
  next: EvidenceAnchorSegment,
  ctx: SnapshotContext,
): DerivedJoin {
  const order = ctx.snapshot.passageOrder;
  const a = order.indexOf(prev.passageId as Ulid);
  const b = order.indexOf(next.passageId as Ulid);
  if (a < 0 || b < 0 || b < a) return "NONE";
  if (a === b) {
    if (next.span.start > prev.span.end) return "DISCONTINUOUS";
    return next.span.start === prev.span.end ? "CONTINUOUS" : "NONE";
  }
  const lengthA = storedLength(ctx.passages.get(prev.passageId));
  if (lengthA === undefined) return "INDETERMINATE";
  let between = lengthA - prev.span.end + next.span.start;
  for (let i = a + 1; i < b; i++) {
    const id = order[i];
    const length = id === undefined ? undefined : storedLength(ctx.passages.get(id));
    if (length === undefined) return "INDETERMINATE";
    between += length;
  }
  return between === 0 ? "CONTINUOUS" : "DISCONTINUOUS";
}

export interface AnchorIssue {
  readonly segment?: number;
  readonly code: string;
  readonly message: string;
}

export interface AnchorCheck {
  /** INVALID, or structurally and textually valid with the grapheme check still outstanding. */
  readonly status: "INVALID" | "VALID_PENDING_GRAPHEME_CHECK";
  readonly issues: readonly AnchorIssue[];
  readonly derivedJoins: readonly DerivedJoin[];
  /** Grapheme safety is evaluated separately by `checkGraphemeBoundaries` (DR-095), never here. */
  readonly graphemeSafety: {
    readonly status: "NOT_EVALUATED";
    readonly reason: "SEPARATE_CHECK_DR-095";
  };
}

/** Verifies an anchor against its snapshot and Passages. Never repairs or normalises the anchor. */
export function checkEvidenceAnchor(anchor: EvidenceAnchor, ctx: SnapshotContext): AnchorCheck {
  const issues: AnchorIssue[] = [];
  if (anchor.snapshotId !== ctx.snapshot.id) {
    issues.push({
      code: "SNAPSHOT_MISMATCH",
      message: "anchor does not identify this SourceSnapshot",
    });
  }

  anchor.segments.forEach((seg, i) => {
    const passage = ctx.passages.get(seg.passageId);
    if (
      passage === undefined ||
      passage.snapshotId !== ctx.snapshot.id ||
      !ctx.snapshot.passageOrder.includes(seg.passageId)
    ) {
      issues.push({
        segment: i,
        code: "PASSAGE_NOT_IN_SNAPSHOT",
        message: "segment Passage is not in the anchor's snapshot",
      });
      return;
    }
    if (seg.contentHash !== passage.text.contentHash) {
      issues.push({
        segment: i,
        code: "CONTENT_HASH_MISMATCH",
        message: "segment contentHash differs from the Passage",
      });
    }
    if (passage.text.contentState !== "STORED") {
      issues.push({
        segment: i,
        code: "TEXT_NOT_HELD",
        message: `Passage text is ${passage.text.contentState}; the span cannot be verified`,
      });
      return;
    }
    const original = passage.text.original;
    if (passageContentHash(original) !== passage.text.contentHash) {
      issues.push({
        segment: i,
        code: "PASSAGE_INTEGRITY_FAILED",
        message: "stored text does not match the Passage contentHash",
      });
    }
    if (seg.span.start >= seg.span.end) {
      issues.push({
        segment: i,
        code: "EMPTY_SEGMENT",
        message: "segment span must be non-empty (ADR-0026 rule 2)",
      });
    }
    if (!spanFits(seg.span, codePointLength(original))) {
      issues.push({
        segment: i,
        code: "SPAN_OUT_OF_RANGE",
        message: "span does not fit the Passage text",
      });
      return;
    }
    if (quotedTextHash(original, seg.span) !== seg.quotedTextHash) {
      issues.push({
        segment: i,
        code: "QUOTED_TEXT_MISMATCH",
        message: "quotedTextHash does not match the spanned text",
      });
    }
  });

  const derivedJoins: DerivedJoin[] = [];
  for (let i = 0; i + 1 < anchor.segments.length; i++) {
    const prev = anchor.segments[i];
    const next = anchor.segments[i + 1];
    if (prev === undefined || next === undefined) continue;
    const derived = deriveJoin(prev, next, ctx);
    derivedJoins.push(derived);
    if (derived === "NONE") {
      issues.push({
        segment: i + 1,
        code: "NO_JOIN_RELATION",
        message: "reverse, overlapping or repeated selection (ADR-0026 rule 3)",
      });
    } else if (derived === "INDETERMINATE") {
      issues.push({
        segment: i + 1,
        code: "JOIN_INDETERMINATE",
        message: "intervening text is not held, so the join cannot be derived",
      });
    } else {
      if (derived === "CONTINUOUS" && prev.passageId === next.passageId) {
        issues.push({
          segment: i + 1,
          code: "SPLIT_CONTINUOUS_SEGMENT",
          message: "same-Passage continuous text must be one segment (ADR-0026 rule 5)",
        });
      }
      if (anchor.joins[i] !== derived) {
        issues.push({
          segment: i + 1,
          code: "JOIN_MISMATCH",
          message: `declared ${anchor.joins[i]} but derived ${derived} (ADR-0025)`,
        });
      }
    }
  }

  return {
    status: issues.length === 0 ? "VALID_PENDING_GRAPHEME_CHECK" : "INVALID",
    issues,
    derivedJoins,
    graphemeSafety: { status: "NOT_EVALUATED", reason: "SEPARATE_CHECK_DR-095" },
  };
}
