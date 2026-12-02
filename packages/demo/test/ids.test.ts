import { Timestamp, Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import { deterministicIdClock, systemIdClock, ulidGenerator } from "../src/ids.js";

describe("ULID generator", () => {
  it("encodes the injected time and randomness as a valid ULID", () => {
    const newId = ulidGenerator({
      clockMs: () => 1_469_918_176_385,
      random: (n) => new Uint8Array(n).fill(0xff),
    });
    // Time part from the ULID specification's example timestamp; 80 one-bits are 16 × "Z".
    expect(newId()).toBe(`01ARYZ6S41${"Z".repeat(16)}`);
  });

  it("is deterministic for injected sources and refuses a repeated identifier", () => {
    const make = () => ulidGenerator({ clockMs: () => 0, random: (n) => new Uint8Array(n) });
    const a = make();
    const b = make();
    expect(a()).toBe("0".repeat(26));
    expect(b()).toBe("0".repeat(26));
    expect(() => a()).toThrow("repeated an identifier");
  });

  it("refuses times outside the 48-bit range and wrong randomness sizes", () => {
    expect(() => ulidGenerator({ clockMs: () => -1 })()).toThrow(RangeError);
    expect(() => ulidGenerator({ clockMs: () => 2 ** 48 })()).toThrow(RangeError);
    expect(() => ulidGenerator({ random: () => new Uint8Array(9) })()).toThrow(RangeError);
  });

  it("produces distinct, valid, time-prefixed ULIDs from the system sources", () => {
    const { newId, now } = systemIdClock();
    const ids = Array.from({ length: 500 }, newId);
    expect(new Set(ids).size).toBe(500);
    for (const id of ids) expect(Ulid.safeParse(id).success).toBe(true);
    expect(Timestamp.safeParse(now()).success).toBe(true);
    const prefix = ulidGenerator({ clockMs: () => Date.now() })().slice(0, 6);
    expect(ids[0]?.slice(0, 6)).toBe(prefix);
  });
});

describe("deterministic identifier and clock source", () => {
  it("issues sequential ULIDs and one-second ticks from the start time", () => {
    const clock = deterministicIdClock("2026-12-02T09:00:00.000Z");
    const ids = [clock.newId(), clock.newId(), clock.newId()];
    for (const id of ids) expect(Ulid.safeParse(id).success).toBe(true);
    expect(ids.map((id) => id.slice(10))).toEqual([
      "0000000000000001",
      "0000000000000002",
      "0000000000000003",
    ]);
    expect([clock.now(), clock.now()]).toEqual([
      "2026-12-02T09:00:00.000Z",
      "2026-12-02T09:00:01.000Z",
    ]);
  });

  it("is reproducible and separable by time prefix", () => {
    expect(deterministicIdClock().newId()).toBe(deterministicIdClock().newId());
    expect(deterministicIdClock(undefined, 1).newId()).not.toBe(
      deterministicIdClock(undefined, 2).newId(),
    );
    expect(() => deterministicIdClock("not a time")).toThrow(RangeError);
  });
});
