import type { CodePointSpan } from "./primitives.js";

/**
 * Text utilities over Unicode scalar values (code points). They never
 * normalise, trim or otherwise transform text (ADR-0005, ADR-0021).
 * Grapheme-cluster boundaries are deliberately not handled here: the pinned
 * segmentation library and version are undecided (OQ-E13).
 */

const LONE_SURROGATE = /\p{Surrogate}/u;

/**
 * True when the string consists only of Unicode scalar values (no unpaired
 * surrogate code units). Citable `original` text must satisfy this (ADR-0021).
 */
export function isWellFormedText(text: string): boolean {
  return !LONE_SURROGATE.test(text);
}

/** Number of Unicode scalar values in a well-formed string. */
export function codePointLength(text: string): number {
  let count = 0;
  for (const _ of text) count++;
  return count;
}

/** True when the span lies within a text of `length` code points. */
export function spanFits(span: CodePointSpan, length: number): boolean {
  return span.start <= span.end && span.end <= length;
}

/**
 * The exact substring covered by a DR-052 span, cut in code points.
 * Throws if the text is not well-formed or the span does not fit.
 */
export function sliceCodePoints(text: string, span: CodePointSpan): string {
  if (!isWellFormedText(text)) {
    throw new RangeError("text contains unpaired surrogates and is not citable (ADR-0021)");
  }
  const codePoints = Array.from(text);
  if (!spanFits(span, codePoints.length)) {
    throw new RangeError(
      `span [${span.start}, ${span.end}) does not fit text of ${codePoints.length} code points`,
    );
  }
  return codePoints.slice(span.start, span.end).join("");
}
