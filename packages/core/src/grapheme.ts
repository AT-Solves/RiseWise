import { z } from "zod";
import {
  checkEvidenceAnchor,
  type EvidenceAnchor,
  type SnapshotContext,
} from "./evidence-anchor.js";
import { CodePointSpan, NonEmptyString, Sha256Hex, Ulid } from "./primitives.js";
import { codePointLength } from "./text.js";

/*
 * M6.1 grapheme-boundary validation within a Passage (DR-095 / ADR-0045).
 *
 * A DR-052 span boundary satisfies DR-064 grapheme safety only when it is
 * *established* as an extended grapheme cluster boundary under UAX #29
 * revision 47 (Unicode 17.0.0): its result must be identical for the Passage
 * as a whole text and for each of the nine governed context probes
 * (ADR-0045 §2.3). Offsets stay DR-052 code points; segmentation output is
 * converted to code points, never compared as UTF-16 indices; text is never
 * normalised; neighbouring Passages are never used as context (OQ-E22).
 *
 * Segmentation is reached only through the injected GraphemeRuntime port.
 * Production uses ECMAScript Intl.Segmenter with the locale tag `en`. The
 * environment (ADR-0045 §2.4) is determined from the runtime and fails closed:
 * only a MATCHED environment exposes a segmenter. Nothing here activates,
 * accepts or verifies anything; a grapheme PASS says only that no extended
 * grapheme cluster is split.
 */

/** The governed pin (DR-094, DR-095). Changing any value is a governed change. */
export const GRAPHEME_PIN = {
  standard: "UAX29_EXTENDED_GRAPHEME_CLUSTERS",
  standardRevision: "47",
  implementation: "ECMASCRIPT_INTL_SEGMENTER",
  locale: "en",
  nodeVersion: "v24.23.0",
  icuVersion: "78.3",
  unicodeVersion: "17.0",
} as const;

export const GRAPHEME_CONTEXT_PROBES_RULE = {
  id: "risewise.grapheme.context-probes",
  version: "1",
} as const;
export const GRAPHEME_SELF_TEST_RULE = { id: "risewise.grapheme.self-test", version: "1" } as const;
export const GRAPHEME_DIFFERENTIAL_CORPUS_RULE = {
  id: "risewise.grapheme.differential-corpus",
  version: "1",
} as const;

/**
 * SHA-256 of each vendored Unicode 17.0.0 data file (ADR-0045 §2.7), keyed by
 * its path under https://www.unicode.org/Public/17.0.0/ucd/. Tests verify the
 * vendored files against these values.
 */
export const UNICODE_17_DATA_SHA256 = {
  "auxiliary/GraphemeBreakTest.txt":
    "e2d134d2c52919bace503ebb6a551c1855fe1a1faec18478c78fff254a1793ec",
  "auxiliary/GraphemeBreakProperty.txt":
    "d6b51d1d2ae5c33b451b7ed994b48f1f4dc62b2272a5831e7fd418514a6bae89",
  "DerivedCoreProperties.txt": "24c7fed1195c482faaefd5c1e7eb821c5ee1fb6de07ecdbaa64b56a99da22c08",
  "emoji/emoji-data.txt": "2cb2bb9455cda83e8481541ecf5b6dfda66a3bb89efa3fa7c5297eccf607b72b",
} as const;

/**
 * The nine context probes (`risewise.grapheme.context-probes@1`, ADR-0045 §2.3).
 * The empty probes are the Passage as a whole text (start and end of text).
 * Suffix probes apply at offset n only.
 */
export const GRAPHEME_PREFIX_PROBES = [
  "",
  "\u0600",
  "\u000D",
  "\u0915\u094D",
  "\u00A9",
  "\u{1F1E6}",
] as const;
export const GRAPHEME_SUFFIX_PROBES = ["", "\u0300", "\u000A"] as const;

/** One self-test canary (`risewise.grapheme.self-test@1`, ADR-0045 §2.4). */
export interface GraphemeCanary {
  readonly id: "S1′" | "S2" | "S3";
  readonly text: string;
  readonly offset: number;
  /** The required result under revision 47: a break at `offset`, or none. */
  readonly boundary: boolean;
}

/** S1′: conjunct-rule canary. S2, S3: revision-49 GB9c discriminators. */
export const GRAPHEME_CANARIES: readonly GraphemeCanary[] = [
  { id: "S1′", text: "\u0915\u094D\u0924", offset: 2, boundary: false },
  { id: "S2", text: "\u094D\u0915", offset: 1, boundary: true },
  { id: "S3", text: "a\u094D\u0924", offset: 2, boundary: true },
];

export const SELF_TEST_CHECK_IDS = ["L0", "S1′", "S2", "S3"] as const;
export type SelfTestCheckId = (typeof SELF_TEST_CHECK_IDS)[number];

// --- the segmentation port ---------------------------------------------------------------

/** A grapheme segmenter: the clusters of a text, in order, as substrings. */
export interface GraphemeSegmenter {
  /** The locale the segmenter actually resolved, if it reports one. */
  readonly resolvedLocale: string | undefined;
  segment(text: string): Iterable<string>;
}

/** The runtime that provides grapheme segmentation, with the versions it reports. */
export interface GraphemeRuntime {
  readonly nodeVersion: string;
  readonly icuVersion: string | undefined;
  readonly unicodeVersion: string | undefined;
  readonly v8Version: string | undefined;
  /** A segmenter for the locale, or undefined if unavailable. May throw; that is unavailability too. */
  createSegmenter(locale: string): GraphemeSegmenter | undefined;
}

/** The production runtime: this process's Intl.Segmenter and reported versions. No fallback. */
export function intlGraphemeRuntime(): GraphemeRuntime {
  return {
    nodeVersion: process.version,
    icuVersion: process.versions["icu"],
    unicodeVersion: process.versions["unicode"],
    v8Version: process.versions.v8,
    createSegmenter(locale) {
      if (typeof Intl.Segmenter !== "function") return undefined;
      const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
      return {
        resolvedLocale: segmenter.resolvedOptions().locale,
        *segment(text) {
          for (const s of segmenter.segment(text)) yield s.segment;
        },
      };
    },
  };
}

// --- environment and provenance (ADR-0045 §2.4, §2.5) --------------------------------------

export const GraphemeEnvironmentStatus = z.enum([
  "MATCHED",
  "SEGMENTER_UNAVAILABLE",
  "VERSION_NOT_REPORTED",
  "VERSION_MISMATCH",
  "SELF_TEST_FAILED",
]);
export type GraphemeEnvironmentStatus = z.infer<typeof GraphemeEnvironmentStatus>;

export const ReportedValue = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("REPORTED"), value: NonEmptyString }),
  z.strictObject({ status: z.literal("NOT_REPORTED") }),
]);
export type ReportedValue = z.infer<typeof ReportedValue>;

const RuleId = z.strictObject({ id: NonEmptyString, version: NonEmptyString });

const PRE_SELF_TEST_STATUSES: readonly GraphemeEnvironmentStatus[] = [
  "SEGMENTER_UNAVAILABLE",
  "VERSION_NOT_REPORTED",
  "VERSION_MISMATCH",
];

/** `ReasoningRun.segmentation` (ADR-0045 §2.5): run-scoped provenance only; no serialisation, hash or identity. */
export const SegmentationRecord = z
  .strictObject({
    standard: z.literal(GRAPHEME_PIN.standard),
    standardRevision: z.literal(GRAPHEME_PIN.standardRevision),
    implementation: z.literal(GRAPHEME_PIN.implementation),
    requestedLocale: z.literal(GRAPHEME_PIN.locale),
    resolvedLocale: ReportedValue,
    pinned: z.strictObject({
      nodeVersion: z.literal(GRAPHEME_PIN.nodeVersion),
      icuVersion: z.literal(GRAPHEME_PIN.icuVersion),
      unicodeVersion: z.literal(GRAPHEME_PIN.unicodeVersion),
      probeSet: RuleId,
      selfTest: RuleId,
      differentialCorpus: RuleId,
    }),
    observed: z.strictObject({
      nodeVersion: NonEmptyString,
      icuVersion: ReportedValue,
      unicodeVersion: ReportedValue,
      v8Version: ReportedValue,
    }),
    selfTest: z.enum(["PASSED", "FAILED", "NOT_RUN"]),
    selfTestFailures: z.array(z.enum(SELF_TEST_CHECK_IDS)).min(1).optional(),
    conformanceDataSha256: z.strictObject({
      "auxiliary/GraphemeBreakTest.txt": z.literal(
        UNICODE_17_DATA_SHA256["auxiliary/GraphemeBreakTest.txt"],
      ),
      "auxiliary/GraphemeBreakProperty.txt": z.literal(
        UNICODE_17_DATA_SHA256["auxiliary/GraphemeBreakProperty.txt"],
      ),
      "DerivedCoreProperties.txt": z.literal(UNICODE_17_DATA_SHA256["DerivedCoreProperties.txt"]),
      "emoji/emoji-data.txt": z.literal(UNICODE_17_DATA_SHA256["emoji/emoji-data.txt"]),
    }),
    environment: GraphemeEnvironmentStatus,
  })
  .refine((r) => (r.selfTest === "FAILED") === (r.selfTestFailures !== undefined), {
    message: "selfTestFailures is present if and only if the self-test FAILED",
  })
  .refine((r) => (r.environment === "SELF_TEST_FAILED") === (r.selfTest === "FAILED"), {
    message: "SELF_TEST_FAILED is the environment exactly when the self-test failed",
  })
  .refine((r) => (r.environment === "MATCHED") === (r.selfTest === "PASSED"), {
    message: "the environment is MATCHED exactly when the self-test passed",
  })
  .refine((r) => PRE_SELF_TEST_STATUSES.includes(r.environment) === (r.selfTest === "NOT_RUN"), {
    message: "the self-test is NOT_RUN exactly for the statuses determined before it",
  });
export type SegmentationRecord = z.infer<typeof SegmentationRecord>;

/** A determined environment. Only a MATCHED environment carries a segmenter. */
export type GraphemeEnvironment =
  | {
      readonly record: SegmentationRecord & { environment: "MATCHED" };
      readonly segmenter: GraphemeSegmenter;
    }
  | {
      readonly record: SegmentationRecord & {
        environment: Exclude<GraphemeEnvironmentStatus, "MATCHED">;
      };
      readonly segmenter?: undefined;
    };

/** The segmenter's output does not reproduce its input; nothing it says can be trusted. */
export class GraphemeSegmentationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GraphemeSegmentationError";
  }
}

const reported = (value: string | undefined): ReportedValue =>
  value === undefined || value === "" ? { status: "NOT_REPORTED" } : { status: "REPORTED", value };

/**
 * Code-point offsets of every cluster boundary of `text` (0 and n included).
 * Cluster lengths are counted in code points, never UTF-16 units; the clusters
 * must reproduce the text exactly.
 */
export function codePointBoundaries(segmenter: GraphemeSegmenter, text: string): number[] {
  const out = [0];
  let joined = "";
  let offset = 0;
  for (const cluster of segmenter.segment(text)) {
    if (cluster.length === 0) throw new GraphemeSegmentationError("empty grapheme cluster");
    joined += cluster;
    offset += codePointLength(cluster);
    out.push(offset);
  }
  if (joined !== text) {
    throw new GraphemeSegmentationError("the clusters do not reproduce the segmented text");
  }
  return text === "" ? [0] : out;
}

/** Runs the self-test checks (L0, S1′, S2, S3) and returns the IDs that fail, in order. */
export function graphemeSelfTestFailures(segmenter: GraphemeSegmenter): SelfTestCheckId[] {
  const failures: SelfTestCheckId[] = [];
  if (segmenter.resolvedLocale !== GRAPHEME_PIN.locale) failures.push("L0");
  for (const canary of GRAPHEME_CANARIES) {
    let ok: boolean;
    try {
      ok = codePointBoundaries(segmenter, canary.text).includes(canary.offset) === canary.boundary;
    } catch {
      ok = false;
    }
    if (!ok) failures.push(canary.id);
  }
  return failures;
}

/**
 * Determines the segmentation environment once (ADR-0045 §2.4), in the order
 * SEGMENTER_UNAVAILABLE, VERSION_NOT_REPORTED, VERSION_MISMATCH,
 * SELF_TEST_FAILED, MATCHED. Every status is recorded; only MATCHED exposes
 * the segmenter. There is no fallback to another locale, runtime or version.
 */
export function determineGraphemeEnvironment(runtime: GraphemeRuntime): GraphemeEnvironment {
  let segmenter: GraphemeSegmenter | undefined;
  try {
    segmenter = runtime.createSegmenter(GRAPHEME_PIN.locale);
  } catch {
    segmenter = undefined;
  }
  const base = {
    standard: GRAPHEME_PIN.standard,
    standardRevision: GRAPHEME_PIN.standardRevision,
    implementation: GRAPHEME_PIN.implementation,
    requestedLocale: GRAPHEME_PIN.locale,
    resolvedLocale: reported(segmenter?.resolvedLocale),
    pinned: {
      nodeVersion: GRAPHEME_PIN.nodeVersion,
      icuVersion: GRAPHEME_PIN.icuVersion,
      unicodeVersion: GRAPHEME_PIN.unicodeVersion,
      probeSet: { ...GRAPHEME_CONTEXT_PROBES_RULE },
      selfTest: { ...GRAPHEME_SELF_TEST_RULE },
      differentialCorpus: { ...GRAPHEME_DIFFERENTIAL_CORPUS_RULE },
    },
    observed: {
      nodeVersion: runtime.nodeVersion,
      icuVersion: reported(runtime.icuVersion),
      unicodeVersion: reported(runtime.unicodeVersion),
      v8Version: reported(runtime.v8Version),
    },
    conformanceDataSha256: { ...UNICODE_17_DATA_SHA256 },
  };
  const closed = (
    environment: Exclude<GraphemeEnvironmentStatus, "MATCHED">,
    selfTestFailures?: SelfTestCheckId[],
  ): GraphemeEnvironment => ({
    record: SegmentationRecord.parse({
      ...base,
      selfTest: selfTestFailures === undefined ? "NOT_RUN" : "FAILED",
      ...(selfTestFailures === undefined ? {} : { selfTestFailures }),
      environment,
    }) as SegmentationRecord & { environment: typeof environment },
  });

  if (segmenter === undefined) return closed("SEGMENTER_UNAVAILABLE");
  if (base.observed.icuVersion.status === "NOT_REPORTED") return closed("VERSION_NOT_REPORTED");
  if (base.observed.unicodeVersion.status === "NOT_REPORTED") return closed("VERSION_NOT_REPORTED");
  if (
    runtime.nodeVersion !== GRAPHEME_PIN.nodeVersion ||
    runtime.icuVersion !== GRAPHEME_PIN.icuVersion ||
    runtime.unicodeVersion !== GRAPHEME_PIN.unicodeVersion
  ) {
    return closed("VERSION_MISMATCH");
  }
  const failures = graphemeSelfTestFailures(segmenter);
  if (failures.length > 0) return closed("SELF_TEST_FAILED", failures);
  return {
    record: SegmentationRecord.parse({
      ...base,
      selfTest: "PASSED",
      environment: "MATCHED",
    }) as SegmentationRecord & { environment: "MATCHED" },
    segmenter,
  };
}

// --- boundary classification (ADR-0045 §2.2, §2.3) -----------------------------------------

export const BoundaryVerdict = z.enum([
  "ESTABLISHED_BOUNDARY",
  "ESTABLISHED_SPLIT",
  "CONTEXT_DEPENDENT",
]);
export type BoundaryVerdict = z.infer<typeof BoundaryVerdict>;

/**
 * Classifies code-point offsets of one Passage's complete `original` using the
 * Passage alone and the nine context probes. Probe segmentations are computed
 * once per Passage.
 */
export function boundaryClassifier(
  segmenter: GraphemeSegmenter,
  original: string,
): (offset: number) => BoundaryVerdict {
  const n = codePointLength(original);
  const alone = new Set(codePointBoundaries(segmenter, original));
  const prefixed = GRAPHEME_PREFIX_PROBES.filter((p) => p !== "").map((probe) => ({
    shift: codePointLength(probe),
    boundaries: new Set(codePointBoundaries(segmenter, probe + original)),
  }));
  const suffixed = GRAPHEME_SUFFIX_PROBES.filter((p) => p !== "").map(
    (probe) => new Set(codePointBoundaries(segmenter, original + probe)),
  );
  return (offset) => {
    if (!Number.isInteger(offset) || offset < 0 || offset > n) {
      throw new RangeError(`offset ${offset} is outside the Passage (0..${n})`);
    }
    const results = [
      alone.has(offset),
      ...prefixed.map((p) => p.boundaries.has(p.shift + offset)),
      ...(offset === n ? suffixed.map((s) => s.has(offset)) : []),
    ];
    if (results.every((r) => r)) return "ESTABLISHED_BOUNDARY";
    if (results.every((r) => !r)) return "ESTABLISHED_SPLIT";
    return "CONTEXT_DEPENDENT";
  };
}

// --- the anchor-level check (ADR-0045 §2.4) -------------------------------------------------

export const GraphemeReason = z.enum([
  "PREREQUISITE_NOT_PASSED",
  "SEGMENTER_UNAVAILABLE",
  "VERSION_NOT_REPORTED",
  "VERSION_MISMATCH",
  "SELF_TEST_FAILED",
  "PASSAGE_CONTEXT_REQUIRED",
]);
export type GraphemeReason = z.infer<typeof GraphemeReason>;

export const GraphemeSegmentResult = z.strictObject({
  segmentIndex: z.int().min(0),
  passageId: Ulid,
  passageContentHash: Sha256Hex,
  span: CodePointSpan,
  start: BoundaryVerdict,
  end: BoundaryVerdict,
});
export type GraphemeSegmentResult = z.infer<typeof GraphemeSegmentResult>;

export interface GraphemeSplit {
  readonly segmentIndex: number;
  readonly side: "start" | "end";
  readonly offset: number;
}

export type GraphemeCheck =
  | { readonly outcome: "PASS"; readonly segments: readonly GraphemeSegmentResult[] }
  | {
      readonly outcome: "FAIL";
      readonly segments: readonly GraphemeSegmentResult[];
      readonly splits: readonly GraphemeSplit[];
    }
  | {
      readonly outcome: "NOT_EVALUATED";
      readonly reason: "PASSAGE_CONTEXT_REQUIRED";
      readonly segments: readonly GraphemeSegmentResult[];
    }
  | {
      readonly outcome: "NOT_EVALUATED";
      readonly reason: Exclude<GraphemeReason, "PASSAGE_CONTEXT_REQUIRED">;
    };

/** The M1 issue codes behind the prerequisite concerns: snapshot identity, passage boundaries, hash integrity. */
const PREREQUISITE_ISSUES = new Set([
  "SNAPSHOT_MISMATCH",
  "PASSAGE_NOT_IN_SNAPSHOT",
  "TEXT_NOT_HELD",
  "SPAN_OUT_OF_RANGE",
  "CONTENT_HASH_MISMATCH",
  "PASSAGE_INTEGRITY_FAILED",
  "QUOTED_TEXT_MISMATCH",
]);

/**
 * Grapheme-boundary validation of one anchor (ADR-0045 §2.4). Reason
 * precedence: a failed prerequisite, then a non-MATCHED environment, then
 * insufficient Passage context. FAIL needs an established split in a MATCHED
 * environment; PASS needs every boundary of every segment established; all
 * segments are evaluated, none is skipped. Never PASS from absence of issues.
 * `prerequisitesPassed` lets a caller apply its own prerequisite concerns;
 * the anchor's own M1 prerequisites are always checked as well.
 */
export function checkGraphemeBoundaries(
  anchor: EvidenceAnchor,
  ctx: SnapshotContext | undefined,
  environment: GraphemeEnvironment,
  prerequisitesPassed = true,
): GraphemeCheck {
  if (
    !prerequisitesPassed ||
    ctx === undefined ||
    checkEvidenceAnchor(anchor, ctx).issues.some((i) => PREREQUISITE_ISSUES.has(i.code))
  ) {
    return { outcome: "NOT_EVALUATED", reason: "PREREQUISITE_NOT_PASSED" };
  }
  if (environment.segmenter === undefined) {
    return { outcome: "NOT_EVALUATED", reason: environment.record.environment };
  }
  const segmenter = environment.segmenter;
  const classifiers = new Map<string, (offset: number) => BoundaryVerdict>();
  const segments: GraphemeSegmentResult[] = [];
  const splits: GraphemeSplit[] = [];
  anchor.segments.forEach((seg, segmentIndex) => {
    const passage = ctx.passages.get(seg.passageId);
    if (passage?.text.contentState !== "STORED") {
      throw new GraphemeSegmentationError("prerequisites passed but the passage text is not held");
    }
    let classify = classifiers.get(passage.id);
    if (classify === undefined) {
      classify = boundaryClassifier(segmenter, passage.text.original);
      classifiers.set(passage.id, classify);
    }
    const start = classify(seg.span.start);
    const end = classify(seg.span.end);
    if (start === "ESTABLISHED_SPLIT")
      splits.push({ segmentIndex, side: "start", offset: seg.span.start });
    if (end === "ESTABLISHED_SPLIT")
      splits.push({ segmentIndex, side: "end", offset: seg.span.end });
    segments.push(
      GraphemeSegmentResult.parse({
        segmentIndex,
        passageId: passage.id,
        passageContentHash: passage.text.contentHash,
        span: { start: seg.span.start, end: seg.span.end },
        start,
        end,
      }),
    );
  });
  if (splits.length > 0) return { outcome: "FAIL", segments, splits };
  if (
    segments.every((s) => s.start === "ESTABLISHED_BOUNDARY" && s.end === "ESTABLISHED_BOUNDARY")
  ) {
    return { outcome: "PASS", segments };
  }
  return { outcome: "NOT_EVALUATED", reason: "PASSAGE_CONTEXT_REQUIRED", segments };
}
