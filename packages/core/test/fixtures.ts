import type { EvidenceAnchorSegment, SnapshotContext } from "../src/evidence-anchor.js";
import { passageContentHash, quotedTextHash } from "../src/hashing.js";
import { type CodePointSpan, Ulid } from "../src/primitives.js";
import { Passage, SourceSnapshot } from "../src/source-chain.js";

/** Deterministic, valid ULIDs for tests: `id(1)` → 01JD000000000000000000000001. */
export function id(n: number): Ulid {
  return Ulid.parse(`01JD${String(n).padStart(22, "0")}`);
}

export function storedPassage(passageId: Ulid, snapshotId: Ulid, original: string): Passage {
  return Passage.parse({
    id: passageId,
    snapshotId,
    text: { contentState: "STORED", original, contentHash: passageContentHash(original) },
  });
}

export function snapshotContext(snapshotId: Ulid, passages: readonly Passage[]): SnapshotContext {
  const snapshot = SourceSnapshot.parse({
    id: snapshotId,
    sourceId: id(900),
    producedBy: { kind: "ACQUISITION", acquisitionId: id(901) },
    passageOrder: passages.map((p) => p.id),
  });
  return { snapshot, passages: new Map(passages.map((p) => [p.id, p])) };
}

export function segment(passage: Passage, span: CodePointSpan): EvidenceAnchorSegment {
  if (passage.text.contentState !== "STORED") throw new Error("fixture needs stored text");
  return {
    passageId: passage.id,
    contentHash: passage.text.contentHash,
    span,
    quotedTextHash: quotedTextHash(passage.text.original, span),
  };
}
