import { describe, expect, it } from "vitest";
import { EvidenceAnchor } from "../src/evidence-anchor.js";
import {
  boundaryClassifier,
  checkGraphemeBoundaries,
  determineGraphemeEnvironment,
  type GraphemeEnvironment,
  intlGraphemeRuntime,
} from "../src/grapheme.js";
import type { Passage } from "../src/source-chain.js";
import { id, segment, snapshotContext, storedPassage } from "./fixtures.js";
import { pinnedRuntime, referenceSegmenter } from "./grapheme-support.js";

/* Verdicts and outcomes of DR-095 (4) / ADR-0045 §2.2, §2.4, on the production runtime. */

const SNAP = id(1);
const production = determineGraphemeEnvironment(intlGraphemeRuntime());
const matched = (): GraphemeEnvironment => {
  if (production.record.environment !== "MATCHED") {
    throw new Error(
      `the pinned runtime is required (environment ${production.record.environment})`,
    );
  }
  return production;
};

const passage = (text: string, n = 10) => storedPassage(id(100 + n), SNAP, text);
function check(
  passages: readonly Passage[],
  spans: readonly { p: Passage; start: number; end: number }[],
  env: GraphemeEnvironment = matched(),
  prerequisitesPassed = true,
) {
  const anchor = EvidenceAnchor.parse({
    snapshotId: SNAP,
    segments: spans.map((s) => segment(s.p, { start: s.start, end: s.end })),
    joins: spans.slice(1).map(() => "DISCONTINUOUS"),
  });
  return checkGraphemeBoundaries(anchor, snapshotContext(SNAP, passages), env, prerequisitesPassed);
}
const one = (text: string, start: number, end: number) => {
  const p = passage(text);
  return check([p], [{ p, start, end }]);
};
const verdict = (text: string, offset: number) =>
  boundaryClassifier(
    matched().segmenter as NonNullable<GraphemeEnvironment["segmenter"]>,
    text,
  )(offset);

describe("boundary verdicts (production Intl.Segmenter, nine probes)", () => {
  it("established splits: an internal boundary that no context can make a break", () => {
    expect(verdict("\u0915\u0951\u0915", 1)).toBe("ESTABLISHED_SPLIT"); // \u0915 | U+0951 (Vedic udātta)
    expect(verdict("\u0915\u094D\u0937\u0915", 2)).toBe("ESTABLISHED_SPLIT"); // \u0915\u094D | \u0937 (conjunct)
    expect(verdict("ae\u0301b", 2)).toBe("ESTABLISHED_SPLIT"); // e | U+0301 (NFD)
    expect(verdict("x\u2764\u200D\u{1F642}y", 3)).toBe("ESTABLISHED_SPLIT"); // \u2764 ZWJ | \u{1F642}
    expect(verdict("a\u0600xb", 2)).toBe("ESTABLISHED_SPLIT"); // Prepend | x
    expect(verdict("a\u1100\u1161b", 2)).toBe("ESTABLISHED_SPLIT"); // L | V
  });

  it("context-dependent boundaries: the Passage alone cannot settle them", () => {
    expect(verdict("ab", 0)).toBe("CONTEXT_DEPENDENT"); // offset 0
    expect(verdict("ab", 2)).toBe("CONTEXT_DEPENDENT"); // offset n
    expect(verdict("\u0951\u0915", 1)).toBe("CONTEXT_DEPENDENT"); // U+0951 \u0915 at 1 (GB9c with a preceding consonant + virama)
    expect(verdict("\u094D\u0937", 1)).toBe("CONTEXT_DEPENDENT"); // U+094D \u0937 at 1 (page broke inside \u0915\u094D\u0937)
    expect(verdict("\u200D\u{1F642}", 1)).toBe("CONTEXT_DEPENDENT"); // ZWJ \u{1F642} at 1
    expect(verdict("\u{1F1E6}\u{1F1E6}\u{1F1E6}", 2)).toBe("CONTEXT_DEPENDENT"); // regional-indicator run
  });

  it("Control, CR and LF edges follow ADR-0045 §2.2", () => {
    expect(verdict("\u0001ab", 0)).toBe("ESTABLISHED_BOUNDARY");
    expect(verdict("\rab", 0)).toBe("ESTABLISHED_BOUNDARY");
    expect(verdict("\nab", 0)).toBe("CONTEXT_DEPENDENT");
    expect(verdict("ab\n", 3)).toBe("ESTABLISHED_BOUNDARY");
    expect(verdict("ab\u0001", 3)).toBe("ESTABLISHED_BOUNDARY");
    expect(verdict("ab\r", 3)).toBe("CONTEXT_DEPENDENT");
  });

  it("evaluates the whole Passage, not the quoted substring", () => {
    // x | \u{1F1E6}\u{1F1E6} | \u{1F1E6} : offset 2 lies inside a flag pair; the substring from 2 would look like a boundary.
    expect(verdict("x\u{1F1E6}\u{1F1E6}\u{1F1E6}", 2)).toBe("ESTABLISHED_SPLIT");
    expect(verdict("x\u{1F1E6}\u{1F1E6}\u{1F1E6}", 3)).toBe("ESTABLISHED_BOUNDARY");
  });

  it("uses code-point offsets: positions after an astral character are not UTF-16 indices", () => {
    // \u{1D538} (U+1D538) is one code point but two UTF-16 units.
    expect(verdict("x\u{1D538}yz", 2)).toBe("ESTABLISHED_BOUNDARY");
    expect(verdict("\u{1D538}\u{1D538}a\u0301b", 3)).toBe("ESTABLISHED_SPLIT");
    expect(verdict("\u{1D538}\u{1D538}a\u0301b", 4)).toBe("ESTABLISHED_BOUNDARY");
    expect(() => verdict("x\u{1D538}", 4)).toThrow(RangeError);
  });

  it("never normalises: NFD and NFC texts are classified as stored", () => {
    expect(verdict("ae\u0301b", 2)).toBe("ESTABLISHED_SPLIT");
    expect(verdict("a\u00E9b", 2)).toBe("ESTABLISHED_BOUNDARY");
    const nfd = passage("ae\u0301b");
    const result = check([nfd], [{ p: nfd, start: 1, end: 3 }]);
    expect(result).toMatchObject({ outcome: "PASS" });
    expect(nfd.text.contentState === "STORED" && nfd.text.original).toBe("ae\u0301b");
  });
});

describe("checkGraphemeBoundaries outcomes (ADR-0045 §2.4)", () => {
  it("PASS only when every boundary of every segment is established, with per-segment results", () => {
    const p = passage("The cat sat on the mat.");
    expect(one("The cat sat on the mat.", 4, 7)).toEqual({
      outcome: "PASS",
      segments: [
        {
          segmentIndex: 0,
          passageId: p.id,
          passageContentHash: p.text.contentHash,
          span: { start: 4, end: 7 },
          start: "ESTABLISHED_BOUNDARY",
          end: "ESTABLISHED_BOUNDARY",
        },
      ],
    });
  });

  it("FAIL on an established split, naming segment, side and code-point offset", () => {
    expect(one("ae\u0301b", 0 + 1, 2)).toMatchObject({
      outcome: "FAIL",
      splits: [{ segmentIndex: 0, side: "end", offset: 2 }],
    });
  });

  it("NOT_EVALUATED (PASSAGE_CONTEXT_REQUIRED) with segments when a boundary is context-dependent", () => {
    const r = one("The cat sat.", 4, 12);
    expect(r).toMatchObject({
      outcome: "NOT_EVALUATED",
      reason: "PASSAGE_CONTEXT_REQUIRED",
      segments: [{ start: "ESTABLISHED_BOUNDARY", end: "CONTEXT_DEPENDENT" }],
    });
  });

  it("evaluates every segment, and a split outranks a context-dependent boundary", () => {
    const a = passage("The cat sat.", 1);
    const b = passage("ae\u0301b", 2);
    const r = check(
      [a, b],
      [
        { p: a, start: 0, end: 3 },
        { p: b, start: 2, end: 4 },
      ],
    );
    expect(r.outcome).toBe("FAIL");
    expect("segments" in r && r.segments.map((s) => [s.segmentIndex, s.start, s.end])).toEqual([
      [0, "CONTEXT_DEPENDENT", "ESTABLISHED_BOUNDARY"],
      [1, "ESTABLISHED_SPLIT", "CONTEXT_DEPENDENT"],
    ]);
  });

  it("a non-MATCHED environment gives its status as the reason and no segments", () => {
    for (const runtime of [
      pinnedRuntime(undefined),
      pinnedRuntime(referenceSegmenter("REV47"), { unicodeVersion: undefined }),
      pinnedRuntime(referenceSegmenter("REV47"), { unicodeVersion: "16.0" }),
      pinnedRuntime(referenceSegmenter("REV49_GB9C")),
    ]) {
      const env = determineGraphemeEnvironment(runtime);
      const p = passage("The cat sat on the mat.");
      const r = check([p], [{ p, start: 4, end: 7 }], env);
      expect(r).toEqual({ outcome: "NOT_EVALUATED", reason: env.record.environment });
    }
  });

  it("a failed prerequisite outranks the environment and gives PREREQUISITE_NOT_PASSED", () => {
    const p = passage("The cat sat on the mat.");
    expect(check([p], [{ p, start: 4, end: 7 }], matched(), false)).toEqual({
      outcome: "NOT_EVALUATED",
      reason: "PREREQUISITE_NOT_PASSED",
    });
    const unavailable = determineGraphemeEnvironment(pinnedRuntime(undefined));
    expect(check([p], [{ p, start: 4, end: 7 }], unavailable, false)).toEqual({
      outcome: "NOT_EVALUATED",
      reason: "PREREQUISITE_NOT_PASSED",
    });
    // The anchor's own M1 prerequisites: a passage that is not in the snapshot.
    const other = passage("elsewhere", 3);
    const anchor = EvidenceAnchor.parse({
      snapshotId: SNAP,
      segments: [segment(other, { start: 0, end: 4 })],
      joins: [],
    });
    expect(checkGraphemeBoundaries(anchor, snapshotContext(SNAP, [p]), matched())).toEqual({
      outcome: "NOT_EVALUATED",
      reason: "PREREQUISITE_NOT_PASSED",
    });
    expect(checkGraphemeBoundaries(anchor, undefined, matched())).toEqual({
      outcome: "NOT_EVALUATED",
      reason: "PREREQUISITE_NOT_PASSED",
    });
  });

  it("gives the same result with the revision-47 reference double as with Intl.Segmenter", () => {
    const reference = determineGraphemeEnvironment(pinnedRuntime(referenceSegmenter("REV47")));
    for (const [text, start, end] of [
      ["The cat sat on the mat.", 4, 7],
      ["ae\u0301b", 1, 2],
      ["The cat sat.", 4, 12],
      ["x\u{1F1E6}\u{1F1E6}\u{1F1E6}", 1, 2],
    ] as const) {
      const p = passage(text);
      expect(check([p], [{ p, start, end }], reference)).toEqual(check([p], [{ p, start, end }]));
    }
  });
});
