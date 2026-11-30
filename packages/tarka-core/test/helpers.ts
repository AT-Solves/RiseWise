import type { Ulid } from "@risewise/core";
import { memoryTarkaStore, type Origin, type TarkaDeps } from "../src/index.js";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Deterministic, collision-free ULID from a non-negative integer (Crockford base32, zero-padded). */
export function ulid(n: number): Ulid {
  let body = "";
  for (let v = n; v > 0; v = Math.floor(v / 32)) body = CROCKFORD[v % 32] + body;
  return `01${body.padStart(24, "0")}` as Ulid;
}

export const WS_A = ulid(900001);
export const WS_B = ulid(900002);
export const HUMAN: Origin = { actorType: "HUMAN", agentId: ulid(800001) };
export const MODEL: Origin = {
  actorType: "MODEL",
  agentId: ulid(800002),
  provider: "example-provider",
  model: "example-model",
  modelVersion: "2026-01",
  promptVersion: "prompt@1",
};
export const RULE: Origin = { actorType: "RULE", ruleId: "tarka.rule.example", ruleVersion: "1" };

export function testDeps(): TarkaDeps & { store: ReturnType<typeof memoryTarkaStore> } {
  let next = 1;
  let tick = 0;
  return {
    store: memoryTarkaStore(),
    newId: () => ulid(next++),
    now: () => new Date(Date.UTC(2026, 10, 30, 9, 0, tick++)).toISOString(),
  };
}
