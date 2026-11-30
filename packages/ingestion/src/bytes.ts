import { createHash } from "node:crypto";
import { Sha256Hex } from "@risewise/core";

/** SHA-256 of exact file bytes (ADR-0004, ADR-0021): the identity of an acquired file. */
export function hashBytes(bytes: Uint8Array): Sha256Hex {
  return Sha256Hex.parse(createHash("sha256").update(bytes).digest("hex"));
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"
/** PDF readers accept the header within the first 1024 bytes. */
const HEADER_WINDOW = 1024;

/** True when a `%PDF-` header appears within the first 1024 bytes. Says nothing about validity. */
export function hasPdfHeader(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, HEADER_WINDOW) - PDF_MAGIC.length;
  for (let i = 0; i <= limit; i++) {
    if (PDF_MAGIC.every((b, j) => bytes[i + j] === b)) return true;
  }
  return false;
}

/** Re-reads stored original bytes and confirms they still hash to the recorded identity. */
export async function verifyStoredOriginal(
  get: (sha256: Sha256Hex) => Promise<Uint8Array | undefined>,
  sha256: Sha256Hex,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bytes = await get(sha256);
  if (bytes === undefined) return { ok: false, reason: "original bytes are not held" };
  return hashBytes(bytes) === sha256
    ? { ok: true }
    : { ok: false, reason: "stored bytes no longer match their SHA-256" };
}
