import { z } from "zod";

/**
 * Opaque, immutable primary identifier (ADR-0017 / DR-054): a ULID.
 * Validated by format only. Human-readable keys are aliases, never identity,
 * and locus strings are never embedded in an ID. ID generation is an
 * infrastructure concern and is not part of the domain kernel.
 */
export const Ulid = z
  .string()
  .regex(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/, "must be a 26-character Crockford base32 ULID")
  .brand<"Ulid">();
export type Ulid = z.infer<typeof Ulid>;

/**
 * A SHA-256 digest value (ADR-0004) as 64 lowercase hexadecimal characters.
 * How the encoding rule and algorithm are identified alongside a stored hash
 * is not yet decided (ADR-0027 rule 9); this type carries the digest only.
 */
export const Sha256Hex = z
  .string()
  .regex(/^[0-9a-f]{64}$/, "must be a lowercase hexadecimal SHA-256 digest")
  .brand<"Sha256Hex">();
export type Sha256Hex = z.infer<typeof Sha256Hex>;

export const NonEmptyString = z.string().min(1);

export const Timestamp = z.iso.datetime({ offset: true });

/**
 * A span over the exact stored Passage `original` (ADR-0015 / DR-052):
 * Unicode scalar-value (code point) offsets, zero-based, half-open [start, end).
 * Never byte offsets, never grapheme offsets, never over normalised text.
 */
export const CodePointSpan = z
  .strictObject({
    start: z.int().nonnegative(),
    end: z.int().nonnegative(),
  })
  .refine((s) => s.start <= s.end, { message: "span start must not exceed end" });
export type CodePointSpan = z.infer<typeof CodePointSpan>;

/** A typed reference to another record, optionally pinned to a content hash. */
export const EntityRef = z.strictObject({
  type: NonEmptyString,
  id: Ulid,
  contentHash: Sha256Hex.optional(),
});
export type EntityRef = z.infer<typeof EntityRef>;
