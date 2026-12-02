import { createHash } from "node:crypto";
import { type CodePointSpan, Sha256Hex } from "./primitives.js";
import { isWellFormedText, sliceCodePoints } from "./text.js";

/**
 * Canonical hashing of a single source text value (ADR-0027 / DR-071):
 * the exact stored Unicode scalar-value sequence, encoded as standard
 * well-formed UTF-8 with no byte order mark added and no normalisation,
 * line-ending conversion or other transformation, hashed with SHA-256
 * (ADR-0004).
 *
 * Out of scope here, because the rules are not yet decided:
 * - the SourceSnapshot hash serialisation (ADR-0028 §6),
 * - the composite EvidenceAnchor hash (OQ-E18),
 * - how the encoding rule and algorithm are identified with a stored hash
 *   (ADR-0027 rule 9).
 */
export function hashSourceText(text: string): Sha256Hex {
  if (!isWellFormedText(text)) {
    // Encoding would silently substitute U+FFFD, which ADR-0021 forbids.
    throw new RangeError("text contains unpaired surrogates and cannot be hashed (ADR-0021)");
  }
  const digest = createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
  return Sha256Hex.parse(digest);
}

/** `Passage.contentHash`: the canonical hash of the exact stored `original`. */
export function passageContentHash(original: string): Sha256Hex {
  return hashSourceText(original);
}

/** `quotedTextHash`: the canonical hash of the DR-052 span of `original`, cut in code points. */
export function quotedTextHash(original: string, span: CodePointSpan): Sha256Hex {
  return hashSourceText(sliceCodePoints(original, span));
}
