import { describe, expect, it } from "vitest";
import { checkEvidenceAnchor, EvidenceAnchor } from "../src/evidence-anchor.js";
import { passageContentHash } from "../src/hashing.js";
import { Passage } from "../src/source-chain.js";
import { id, segment, snapshotContext, storedPassage } from "./fixtures.js";

const snap = id(1);
const A = storedPassage(id(10), snap, "abc");
const EMPTY = storedPassage(id(11), snap, "");
const B = storedPassage(id(12), snap, "def");
const C = storedPassage(id(13), snap, "ghi");
const ctx = snapshotContext(snap, [A, EMPTY, B, C]);

const anchor = (segments: ReturnType<typeof segment>[], joins: string[]) =>
  EvidenceAnchor.parse({ snapshotId: snap, segments, joins });

const codes = (a: EvidenceAnchor, c = ctx) => checkEvidenceAnchor(a, c).issues.map((i) => i.code);

describe("EvidenceAnchor verification", () => {
  it("never reports an anchor fully valid: grapheme safety is the separate DR-095 check", () => {
    const result = checkEvidenceAnchor(anchor([segment(A, { start: 0, end: 2 })], []), ctx);
    expect(result.status).toBe("VALID_PENDING_GRAPHEME_CHECK");
    expect(result.graphemeSafety).toEqual({
      status: "NOT_EVALUATED",
      reason: "SEPARATE_CHECK_DR-095",
    });
  });

  it("requires one declared join per consecutive pair", () => {
    expect(
      EvidenceAnchor.safeParse({
        snapshotId: snap,
        segments: [segment(A, { start: 0, end: 1 })],
        joins: ["CONTINUOUS"],
      }).success,
    ).toBe(false);
    expect(EvidenceAnchor.safeParse({ snapshotId: snap, segments: [], joins: [] }).success).toBe(
      false,
    );
  });

  it("detects a tampered quoted text hash, a changed passage and a wrong snapshot", () => {
    const seg = { ...segment(A, { start: 0, end: 2 }), quotedTextHash: passageContentHash("xx") };
    expect(codes(anchor([seg], []))).toContain("QUOTED_TEXT_MISMATCH");

    const changedA = Passage.parse({
      ...A,
      text: { contentState: "STORED", original: "abX", contentHash: A.text.contentHash },
    });
    const changedCtx = snapshotContext(snap, [changedA, EMPTY, B, C]);
    expect(codes(anchor([segment(A, { start: 0, end: 2 })], []), changedCtx)).toContain(
      "PASSAGE_INTEGRITY_FAILED",
    );

    const other = EvidenceAnchor.parse({
      snapshotId: id(2),
      segments: [segment(A, { start: 0, end: 1 })],
      joins: [],
    });
    expect(codes(other)).toContain("SNAPSHOT_MISMATCH");
  });

  it("rejects empty and out-of-range spans and passages from another snapshot", () => {
    expect(codes(anchor([segment(A, { start: 1, end: 1 })], []))).toContain("EMPTY_SEGMENT");
    const outOfRange = { ...segment(A, { start: 0, end: 3 }), span: { start: 0, end: 4 } };
    expect(codes(anchor([outOfRange], []))).toContain("SPAN_OUT_OF_RANGE");
    const foreign = storedPassage(id(20), id(2), "abc");
    expect(codes(anchor([segment(foreign, { start: 0, end: 1 })], []))).toContain(
      "PASSAGE_NOT_IN_SNAPSHOT",
    );
  });
});

describe("join relations (ADR-0025) and well-formedness (ADR-0026)", () => {
  it("derives CONTINUOUS across a Passage boundary, including across an empty Passage", () => {
    const a = anchor(
      [segment(A, { start: 1, end: 3 }), segment(B, { start: 0, end: 2 })],
      ["CONTINUOUS"],
    );
    const result = checkEvidenceAnchor(a, ctx);
    expect(result.derivedJoins).toEqual(["CONTINUOUS"]);
    expect(result.status).toBe("VALID_PENDING_GRAPHEME_CHECK");
  });

  it("derives DISCONTINUOUS when citable text lies between segments", () => {
    const a = anchor(
      [segment(A, { start: 0, end: 2 }), segment(C, { start: 1, end: 3 })],
      ["DISCONTINUOUS"],
    );
    expect(checkEvidenceAnchor(a, ctx).status).toBe("VALID_PENDING_GRAPHEME_CHECK");
  });

  it("accepts a repeated Passage with separated spans, joined DISCONTINUOUS", () => {
    const a = anchor(
      [segment(A, { start: 0, end: 1 }), segment(A, { start: 2, end: 3 })],
      ["DISCONTINUOUS"],
    );
    expect(checkEvidenceAnchor(a, ctx).status).toBe("VALID_PENDING_GRAPHEME_CHECK");
  });

  it("fails a declared relation that does not match the derived one", () => {
    const a = anchor(
      [segment(A, { start: 0, end: 2 }), segment(C, { start: 0, end: 1 })],
      ["CONTINUOUS"],
    );
    expect(codes(a)).toContain("JOIN_MISMATCH");
  });

  it("rejects same-Passage continuous text split into two segments (rule 5)", () => {
    const a = anchor(
      [segment(A, { start: 0, end: 1 }), segment(A, { start: 1, end: 3 })],
      ["CONTINUOUS"],
    );
    expect(codes(a)).toEqual(["SPLIT_CONTINUOUS_SEGMENT"]);
  });

  it("rejects reverse order, overlap, repetition and returning to an earlier Passage (rules 3–4)", () => {
    const reverse = anchor(
      [segment(B, { start: 0, end: 1 }), segment(A, { start: 0, end: 1 })],
      ["DISCONTINUOUS"],
    );
    const overlap = anchor(
      [segment(A, { start: 0, end: 2 }), segment(A, { start: 1, end: 3 })],
      ["DISCONTINUOUS"],
    );
    const repeat = anchor(
      [segment(A, { start: 0, end: 2 }), segment(A, { start: 0, end: 2 })],
      ["DISCONTINUOUS"],
    );
    const back = anchor(
      [
        segment(A, { start: 0, end: 1 }),
        segment(B, { start: 0, end: 1 }),
        segment(A, { start: 2, end: 3 }),
      ],
      ["DISCONTINUOUS", "DISCONTINUOUS"],
    );
    for (const a of [reverse, overlap, repeat, back])
      expect(codes(a)).toContain("NO_JOIN_RELATION");
  });

  it("cannot derive a join across a Passage whose text is not held", () => {
    const hidden = Passage.parse({
      id: id(11),
      snapshotId: snap,
      text: { contentState: "WITHHELD", contentHash: passageContentHash("zz") },
    });
    const withheldCtx = snapshotContext(snap, [A, hidden, B, C]);
    const a = anchor(
      [segment(A, { start: 0, end: 3 }), segment(B, { start: 0, end: 1 })],
      ["CONTINUOUS"],
    );
    expect(checkEvidenceAnchor(a, withheldCtx).derivedJoins).toEqual(["INDETERMINATE"]);
    expect(codes(a, withheldCtx)).toContain("JOIN_INDETERMINATE");
  });
});
