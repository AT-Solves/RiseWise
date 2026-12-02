import {
  type AnchorIssue,
  checkEvidenceAnchor,
  checkGraphemeBoundaries,
  determineGraphemeEnvironment,
  EvidenceAnchor,
  type GraphemeEnvironment,
  type GraphemeReason,
  type GraphemeSegmentResult,
  type SegmentationRecord,
  type SnapshotContext,
  sliceCodePoints,
  type Ulid,
} from "@risewise/core";
import { must } from "./guards.js";
import { type AnchorMode, AnchorReference, type Origin } from "./records.js";
import type { TarkaDeps } from "./store.js";
import { TarkaRuleViolation } from "./store.js";

/*
 * M4B.3.1 AnchorReference (DR-087 / ADR-0038 §2.2, §2.7). Recording and
 * checking are separate. The ten concerns of ADR-0038 §2.2 are reported
 * individually; none is inferred from another, and no check result validates,
 * accepts or activates anything.
 */

/**
 * Read access to source snapshots, scoped to one workspace (DR-024).
 * Implementations must never return another workspace's material, as with
 * the M3 PassageIndex.
 */
export interface SourceSnapshotReader {
  snapshotContext(workspaceId: Ulid, snapshotId: Ulid): SnapshotContext | undefined;
}

/** Records an anchor reference. The proposition must exist and the snapshot must be visible in its workspace. */
export function createAnchorReference(
  deps: TarkaDeps,
  sources: SourceSnapshotReader,
  input: { propositionId: Ulid; anchor: EvidenceAnchor; mode: AnchorMode; origin: Origin },
): AnchorReference {
  const proposition = must(deps, "Proposition", input.propositionId);
  const anchor = EvidenceAnchor.parse(input.anchor);
  if (sources.snapshotContext(proposition.workspaceId, anchor.snapshotId) === undefined) {
    throw new TarkaRuleViolation(
      "NOT_FOUND",
      `snapshot ${anchor.snapshotId} is not available in the proposition's workspace`,
    );
  }
  const record = AnchorReference.parse({
    type: "AnchorReference",
    id: deps.newId(),
    propositionId: proposition.id,
    anchor,
    mode: input.mode,
    origin: input.origin,
    createdAt: deps.now(),
  });
  deps.store.append(record);
  return record;
}

/** The ten concerns of ADR-0038 §2.2, in table order. */
export const ANCHOR_CONCERNS = [
  "STRUCTURAL_VALIDATION",
  "SOURCE_SNAPSHOT_IDENTITY",
  "PASSAGE_BOUNDARIES",
  "HASH_INTEGRITY",
  "GRAPHEME_BOUNDARIES",
  "VERBATIM_TEXT_FIDELITY",
  "PARAPHRASE_FAITHFULNESS",
  "CONTEXTUAL_USE_ACCEPTANCE",
  "P6_GROUNDING",
  "P6_ELIGIBILITY",
] as const;
export type AnchorConcern = (typeof ANCHOR_CONCERNS)[number];

/** The deterministic concerns: the ones that decide anchor validity (ADR-0038 §2.2, §2.7). */
export const DETERMINISTIC_ANCHOR_CONCERNS = [
  "STRUCTURAL_VALIDATION",
  "SOURCE_SNAPSHOT_IDENTITY",
  "PASSAGE_BOUNDARIES",
  "HASH_INTEGRITY",
  "GRAPHEME_BOUNDARIES",
  "VERBATIM_TEXT_FIDELITY",
] as const satisfies readonly AnchorConcern[];

export type CheckOutcome = "PASS" | "FAIL" | "NOT_EVALUATED" | "NOT_APPLICABLE";

/** How a concern is established (ADR-0038 §2.2, right-hand column). */
export type EstablishedBy = "DETERMINISTIC_CHECK" | "HUMAN_REVIEW" | "ACCEPTANCE" | "REASONING_RUN";

export interface AnchorConcernResult {
  readonly concern: AnchorConcern;
  readonly establishedBy: EstablishedBy;
  /** Rule identity and version for deterministic checks (ADR-0033 §9.2). */
  readonly rule?: { readonly id: string; readonly version: string };
  readonly outcome: CheckOutcome;
  readonly issues: readonly AnchorIssue[];
  readonly reason?: string;
  /** GRAPHEME_BOUNDARIES only: why it was not evaluated (ADR-0045 §2.4, §2.5). */
  readonly graphemeReason?: GraphemeReason;
  /** GRAPHEME_BOUNDARIES only: per-segment verdicts, when evaluated in a MATCHED environment. */
  readonly graphemeSegments?: readonly GraphemeSegmentResult[];
}

export interface AnchorReferenceCheck {
  readonly anchorReferenceId: Ulid;
  readonly results: readonly AnchorConcernResult[];
  /** The segmentation environment the grapheme concern was evaluated in (DR-095). */
  readonly segmentation: SegmentationRecord;
  /**
   * From the deterministic concerns only: INVALID if any fails; VALID only if
   * every applicable one passes; otherwise PENDING, naming what is pending.
   * A grapheme check that is not evaluated (insufficient Passage context or an
   * unmatched environment) leaves the anchor at most PENDING (ADR-0038 §2.7;
   * DR-095).
   */
  readonly anchorValidity: "INVALID" | "PENDING" | "VALID";
  readonly pending: readonly AnchorConcern[];
  /** True only when every applicable concern of all ten passes. */
  readonly fullyValid: boolean;
}

/** Which deterministic concern each M1 anchor issue code belongs to. */
export const ISSUE_CONCERN: Readonly<Record<string, AnchorConcern>> = {
  EMPTY_SEGMENT: "STRUCTURAL_VALIDATION",
  NO_JOIN_RELATION: "STRUCTURAL_VALIDATION",
  JOIN_INDETERMINATE: "STRUCTURAL_VALIDATION",
  SPLIT_CONTINUOUS_SEGMENT: "STRUCTURAL_VALIDATION",
  JOIN_MISMATCH: "STRUCTURAL_VALIDATION",
  SNAPSHOT_MISMATCH: "SOURCE_SNAPSHOT_IDENTITY",
  PASSAGE_NOT_IN_SNAPSHOT: "SOURCE_SNAPSHOT_IDENTITY",
  TEXT_NOT_HELD: "PASSAGE_BOUNDARIES",
  SPAN_OUT_OF_RANGE: "PASSAGE_BOUNDARIES",
  CONTENT_HASH_MISMATCH: "HASH_INTEGRITY",
  PASSAGE_INTEGRITY_FAILED: "HASH_INTEGRITY",
  QUOTED_TEXT_MISMATCH: "HASH_INTEGRITY",
  GRAPHEME_SPLIT: "GRAPHEME_BOUNDARIES",
};

const RULE_VERSION = "1";

function rule(concern: AnchorConcern) {
  return { id: `tarka.anchor-reference.${concern.toLowerCase()}`, version: RULE_VERSION };
}

/**
 * Evaluates the ten concerns for one anchor reference. Deterministic and
 * repeatable: the same records and environment give the same result. Reuses
 * the M1 EvidenceAnchor checks (ADR-0022 … ADR-0027) and the DR-095 grapheme
 * check, and never repairs or normalises the anchor or the proposition text.
 * A reasoning run passes the environment it determined once; otherwise it is
 * determined here from `deps.grapheme`.
 */
export function checkAnchorReference(
  deps: TarkaDeps,
  sources: SourceSnapshotReader,
  anchorReferenceId: Ulid,
  environment: GraphemeEnvironment = determineGraphemeEnvironment(deps.grapheme),
): AnchorReferenceCheck {
  const ref = must(deps, "AnchorReference", anchorReferenceId);
  const proposition = must(deps, "Proposition", ref.propositionId);
  const ctx = sources.snapshotContext(proposition.workspaceId, ref.anchor.snapshotId);

  const byConcern = new Map<AnchorConcern, AnchorIssue[]>();
  let joins: readonly string[] = [];
  if (ctx === undefined) {
    byConcern.set("SOURCE_SNAPSHOT_IDENTITY", [
      {
        code: "SNAPSHOT_NOT_AVAILABLE",
        message: "the snapshot is not available in this workspace",
      },
    ]);
  } else {
    const core = checkEvidenceAnchor(ref.anchor, ctx);
    joins = core.derivedJoins;
    for (const issue of core.issues) {
      // An issue code this module does not know is never dropped: it fails structural validation.
      const concern = ISSUE_CONCERN[issue.code] ?? "STRUCTURAL_VALIDATION";
      byConcern.set(concern, [...(byConcern.get(concern) ?? []), issue]);
    }
  }

  const failed = (c: AnchorConcern) => (byConcern.get(c)?.length ?? 0) > 0;
  const deterministic = (
    concern: AnchorConcern,
    blockedBy: readonly AnchorConcern[],
  ): AnchorConcernResult => {
    const issues = byConcern.get(concern) ?? [];
    if (issues.length > 0) {
      return {
        concern,
        establishedBy: "DETERMINISTIC_CHECK",
        rule: rule(concern),
        outcome: "FAIL",
        issues,
      };
    }
    const blocker = blockedBy.find(failed);
    if (blocker !== undefined) {
      return {
        concern,
        establishedBy: "DETERMINISTIC_CHECK",
        rule: rule(concern),
        outcome: "NOT_EVALUATED",
        issues: [],
        reason: `not evaluated because ${blocker} failed`,
      };
    }
    return {
      concern,
      establishedBy: "DETERMINISTIC_CHECK",
      rule: rule(concern),
      outcome: "PASS",
      issues: [],
    };
  };

  const identity = deterministic("SOURCE_SNAPSHOT_IDENTITY", []);
  const boundaries = deterministic("PASSAGE_BOUNDARIES", ["SOURCE_SNAPSHOT_IDENTITY"]);
  const hash = deterministic("HASH_INTEGRITY", ["SOURCE_SNAPSHOT_IDENTITY", "PASSAGE_BOUNDARIES"]);
  const structural = deterministic("STRUCTURAL_VALIDATION", ["SOURCE_SNAPSHOT_IDENTITY"]);

  const grapheme = ((): AnchorConcernResult => {
    const concern = "GRAPHEME_BOUNDARIES";
    const base = { concern, establishedBy: "DETERMINISTIC_CHECK", rule: rule(concern) } as const;
    // Prerequisites (ADR-0045 §2.4): snapshot identity, passage boundaries, hash integrity.
    const blocker = [identity, boundaries, hash].find((r) => r.outcome !== "PASS");
    const g = checkGraphemeBoundaries(ref.anchor, ctx, environment, blocker === undefined);
    if (g.outcome === "PASS")
      return { ...base, outcome: "PASS", issues: [], graphemeSegments: g.segments };
    if (g.outcome === "FAIL") {
      return {
        ...base,
        outcome: "FAIL",
        issues: g.splits.map((s) => ({
          segment: s.segmentIndex,
          code: "GRAPHEME_SPLIT",
          message: `the span ${s.side} at code-point offset ${s.offset} splits an extended grapheme cluster (UAX #29 revision 47)`,
        })),
        graphemeSegments: g.segments,
      };
    }
    if (g.reason === "PREREQUISITE_NOT_PASSED") {
      return {
        ...base,
        outcome: "NOT_EVALUATED",
        issues: [],
        reason: `not evaluated because ${blocker?.concern ?? "SOURCE_SNAPSHOT_IDENTITY"} did not pass`,
        graphemeReason: g.reason,
      };
    }
    if (g.reason === "PASSAGE_CONTEXT_REQUIRED") {
      return {
        ...base,
        outcome: "NOT_EVALUATED",
        issues: [],
        reason:
          "a span boundary is context-dependent: the Passage alone cannot settle it (DR-095; neighbouring-Passage context is OQ-E22)",
        graphemeReason: g.reason,
        graphemeSegments: g.segments,
      };
    }
    return {
      ...base,
      outcome: "NOT_EVALUATED",
      issues: [],
      reason: `the segmentation environment is ${g.reason}; no segmentation result is trusted (DR-095)`,
      graphemeReason: g.reason,
    };
  })();

  const verbatim = ((): AnchorConcernResult => {
    const concern = "VERBATIM_TEXT_FIDELITY";
    if (ref.mode !== "VERBATIM") {
      return {
        concern,
        establishedBy: "DETERMINISTIC_CHECK",
        outcome: "NOT_APPLICABLE",
        issues: [],
      };
    }
    const base = { concern, establishedBy: "DETERMINISTIC_CHECK", rule: rule(concern) } as const;
    const blocker = [identity, boundaries, hash, structural].find((r) => r.outcome !== "PASS");
    if (blocker !== undefined || ctx === undefined) {
      return {
        ...base,
        outcome: "NOT_EVALUATED",
        issues: [],
        reason: `not evaluated because ${blocker?.concern ?? "SOURCE_SNAPSHOT_IDENTITY"} did not pass`,
      };
    }
    if (joins.some((j) => j !== "CONTINUOUS")) {
      return {
        ...base,
        outcome: "NOT_EVALUATED",
        issues: [],
        reason: "no approved rule defines the verbatim text of a discontinuous anchor",
      };
    }
    let quoted = "";
    for (const seg of ref.anchor.segments) {
      const passage = ctx.passages.get(seg.passageId);
      if (passage?.text.contentState !== "STORED") {
        return {
          ...base,
          outcome: "NOT_EVALUATED",
          issues: [],
          reason: "passage text is not held",
        };
      }
      quoted += sliceCodePoints(passage.text.original, seg.span);
    }
    return quoted === proposition.text
      ? { ...base, outcome: "PASS", issues: [] }
      : {
          ...base,
          outcome: "FAIL",
          issues: [
            {
              code: "VERBATIM_TEXT_MISMATCH",
              message: "the proposition text is not exactly the anchored text",
            },
          ],
        };
  })();

  const paraphrase: AnchorConcernResult =
    ref.mode === "PARAPHRASE"
      ? {
          concern: "PARAPHRASE_FAITHFULNESS",
          establishedBy: "HUMAN_REVIEW",
          outcome: "NOT_EVALUATED",
          issues: [],
          reason:
            "requires human review recorded as PARAPHRASE_FAITHFULNESS acceptance, which is not enabled",
        }
      : {
          concern: "PARAPHRASE_FAITHFULNESS",
          establishedBy: "HUMAN_REVIEW",
          outcome: "NOT_APPLICABLE",
          issues: [],
        };

  const elsewhere = (
    concern: AnchorConcern,
    establishedBy: EstablishedBy,
    reason: string,
  ): AnchorConcernResult => ({
    concern,
    establishedBy,
    outcome: "NOT_EVALUATED",
    issues: [],
    reason,
  });

  const results: AnchorConcernResult[] = [
    structural,
    identity,
    boundaries,
    hash,
    grapheme,
    verbatim,
    paraphrase,
    elsewhere(
      "CONTEXTUAL_USE_ACCEPTANCE",
      "ACCEPTANCE",
      "established by accepting an EvidenceRelationship (EVIDENCE_RELATIONSHIP), which is not enabled",
    ),
    elsewhere("P6_GROUNDING", "REASONING_RUN", "computed in a reasoning run (ADR-0039)"),
    elsewhere(
      "P6_ELIGIBILITY",
      "REASONING_RUN",
      "computed per operation in a reasoning run (ADR-0039)",
    ),
  ];

  return {
    anchorReferenceId: ref.id,
    results,
    segmentation: environment.record,
    ...summariseAnchorChecks(results),
  };
}

/**
 * Summarises concern results (ADR-0038 §2.2, §2.7). Anchor validity uses the
 * deterministic concerns only; `fullyValid` needs every applicable concern of
 * all ten to pass. A NOT_APPLICABLE concern never counts as passed or pending.
 */
export function summariseAnchorChecks(
  results: readonly AnchorConcernResult[],
): Pick<AnchorReferenceCheck, "anchorValidity" | "pending" | "fullyValid"> {
  const det = results.filter((r) =>
    (DETERMINISTIC_ANCHOR_CONCERNS as readonly string[]).includes(r.concern),
  );
  const applicableDet = det.filter((r) => r.outcome !== "NOT_APPLICABLE");
  const anchorValidity = det.some((r) => r.outcome === "FAIL")
    ? "INVALID"
    : applicableDet.every((r) => r.outcome === "PASS")
      ? "VALID"
      : "PENDING";
  const pending =
    anchorValidity === "PENDING"
      ? applicableDet.filter((r) => r.outcome === "NOT_EVALUATED").map((r) => r.concern)
      : [];
  const fullyValid = results
    .filter((r) => r.outcome !== "NOT_APPLICABLE")
    .every((r) => r.outcome === "PASS");
  return { anchorValidity, pending, fullyValid };
}

/** Anchor references recorded for a proposition, in order. */
export function anchorReferencesOf(deps: TarkaDeps, propositionId: Ulid): AnchorReference[] {
  return deps.store.list("AnchorReference").filter((a) => a.propositionId === propositionId);
}
