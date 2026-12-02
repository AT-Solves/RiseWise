import { randomBytes } from "node:crypto";
import { Ulid } from "@risewise/core";

/*
 * Identifier and clock sources for the M7 demonstrator. No production
 * generator exists: every RiseWise package takes `newId` and `now` as injected
 * dependencies. The demonstrator supplies a ULID generator and the system
 * clock; tests inject the deterministic versions below so that whole runs are
 * reproducible.
 */

/** The identifier and time sources every workflow step uses. */
export interface IdClock {
  readonly newId: () => Ulid;
  /** An ISO 8601 timestamp with offset. */
  readonly now: () => string;
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const MAX_TIME = 2 ** 48 - 1;

function encodeTime(ms: number): string {
  if (!Number.isInteger(ms) || ms < 0 || ms > MAX_TIME) {
    throw new RangeError("ULID time must be an integer number of milliseconds in [0, 2^48)");
  }
  let out = "";
  for (let v = ms, i = 0; i < 10; i++, v = Math.floor(v / 32)) out = CROCKFORD[v % 32] + out;
  return out;
}

function encodeRandom(bytes: Uint8Array): string {
  if (bytes.length !== 10) throw new RangeError("ULID randomness must be exactly 10 bytes");
  // 80 bits as 16 Crockford base32 characters, most significant first.
  let bits = 0n;
  for (const b of bytes) bits = (bits << 8n) | BigInt(b);
  let out = "";
  for (let i = 0; i < 16; i++, bits >>= 5n) out = CROCKFORD[Number(bits & 31n)] + out;
  return out;
}

/**
 * A ULID generator (48-bit millisecond time + 80 random bits). Identifiers are
 * validated against the core Ulid schema; uniqueness within a process relies
 * on the 80 random bits, and a repeated identifier is refused.
 */
export function ulidGenerator(
  options: { readonly clockMs?: () => number; readonly random?: (size: number) => Uint8Array } = {},
): () => Ulid {
  const clockMs = options.clockMs ?? Date.now;
  const random = options.random ?? ((size: number) => new Uint8Array(randomBytes(size)));
  const issued = new Set<string>();
  return () => {
    const id = Ulid.parse(encodeTime(clockMs()) + encodeRandom(random(10)));
    if (issued.has(id)) throw new Error("the identifier source repeated an identifier");
    issued.add(id);
    return id;
  };
}

/** The production source: random ULIDs and the system clock. */
export function systemIdClock(): IdClock {
  return { newId: ulidGenerator(), now: () => new Date().toISOString() };
}

/**
 * A deterministic source for tests: sequential ULIDs under a fixed time prefix
 * and a clock that advances one second per call from `start`.
 */
export function deterministicIdClock(
  start = "2026-12-02T09:00:00.000Z",
  timePrefixMs = Date.parse(start),
): IdClock {
  let next = 1;
  let tick = 0;
  const startMs = Date.parse(start);
  if (Number.isNaN(startMs)) throw new RangeError("start must be an ISO 8601 timestamp");
  const prefix = encodeTime(timePrefixMs);
  return {
    newId: () => {
      let body = "";
      for (let v = next++; v > 0; v = Math.floor(v / 32)) body = CROCKFORD[v % 32] + body;
      if (body.length > 16) throw new RangeError("deterministic identifier space exhausted");
      return Ulid.parse(prefix + body.padStart(16, "0"));
    },
    now: () => new Date(startMs + 1000 * tick++).toISOString(),
  };
}
