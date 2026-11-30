import { describe, expect, it } from "vitest";
import type { Inquiry, TarkaStore } from "../src/index.js";
import { USER, ulid, WS_A } from "./helpers.js";

/**
 * Behaviour every TarkaStore implementation must have (append-only, atomic
 * batches, copies out, exact typing). Run it against each adapter.
 */
export function tarkaStoreContract(name: string, create: () => TarkaStore): void {
  const inquiry = (n: number, objective = "o"): Inquiry => ({
    type: "Inquiry",
    id: ulid(n),
    workspaceId: WS_A,
    objective,
    origin: USER,
    createdAt: "2026-11-30T09:00:00.000Z",
  });

  describe(`TarkaStore contract: ${name}`, () => {
    it("appends and lists records in append order", () => {
      const store = create();
      store.append(inquiry(2));
      store.appendAll([inquiry(1), inquiry(3)]);
      expect(store.list("Inquiry").map((r) => r.id)).toEqual([ulid(2), ulid(1), ulid(3)]);
    });

    it("rejects an existing ID and keeps the original", () => {
      const store = create();
      store.append(inquiry(1));
      expect(() => store.append(inquiry(1, "rewritten"))).toThrow();
      expect(store.get("Inquiry", ulid(1))?.objective).toBe("o");
    });

    it("writes no record of a batch containing an invalid record", () => {
      const store = create();
      expect(() => store.appendAll([inquiry(1), inquiry(2, "")])).toThrow();
      expect(store.list("Inquiry")).toEqual([]);
    });

    it("writes no record of a batch with an ID repeated inside it", () => {
      const store = create();
      expect(() => store.appendAll([inquiry(1), inquiry(1, "again")])).toThrow();
      expect(store.list("Inquiry")).toEqual([]);
    });

    it("writes no record of a batch with an ID already stored", () => {
      const store = create();
      store.append(inquiry(1));
      expect(() => store.appendAll([inquiry(2), inquiry(1)])).toThrow();
      expect(store.list("Inquiry").map((r) => r.id)).toEqual([ulid(1)]);
    });

    it("returns copies that cannot change stored history", () => {
      const store = create();
      const input = inquiry(1);
      store.append(input);
      input.objective = "mutated input";
      const got = store.get("Inquiry", ulid(1));
      if (got === undefined) throw new Error("missing");
      got.objective = "mutated output";
      const listed = store.list("Inquiry")[0];
      if (listed !== undefined) listed.objective = "mutated list";
      expect(store.get("Inquiry", ulid(1))?.objective).toBe("o");
    });

    it("returns a record only under its own type", () => {
      const store = create();
      store.append(inquiry(1));
      expect(store.get("Question", ulid(1))).toBeUndefined();
      expect(store.list("Question")).toEqual([]);
    });
  });
}
