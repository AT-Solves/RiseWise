import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ClaimRole,
  Definition,
  EpistemicKind,
  Inquiry,
  KindAssignment,
  Origin,
  Proposition,
  QuestionVersion,
  TarkaRecord,
} from "../src/index.js";
import { HUMAN, MODEL, RULE, ulid, WS_A } from "./helpers.js";

const at = "2026-11-30T09:00:00.000Z";

describe("record schemas", () => {
  it("accepts the three origin shapes and rejects incomplete model origins", () => {
    for (const o of [HUMAN, MODEL, RULE]) expect(Origin.safeParse(o).success).toBe(true);
    const { promptVersion: _omit, ...noPrompt } = MODEL as Extract<Origin, { actorType: "MODEL" }>;
    expect(Origin.safeParse(noPrompt).success).toBe(false);
    expect(Origin.safeParse({ actorType: "LLM", agentId: ulid(1) }).success).toBe(false);
    expect(Origin.safeParse({ ...HUMAN, extra: 1 }).success).toBe(false);
  });

  it("allows exactly the six approved epistemic kinds", () => {
    expect(EpistemicKind.options).toEqual([
      "FACT",
      "EVIDENCE",
      "INFERENCE",
      "ASSUMPTION",
      "INTERPRETATION",
      "UNCERTAINTY",
    ]);
    expect(EpistemicKind.safeParse("CLAIM").success).toBe(false);
    expect(EpistemicKind.safeParse("SUPPORTED").success).toBe(false);
  });

  it("keeps proposition text exactly, rejecting empty or ill-formed text", () => {
    const base = {
      type: "Proposition",
      id: ulid(1),
      workspaceId: WS_A,
      origin: HUMAN,
      createdAt: at,
    };
    expect(Proposition.parse({ ...base, text: "  spaced  " }).text).toBe("  spaced  ");
    expect(Proposition.safeParse({ ...base, text: "" }).success).toBe(false);
    expect(
      Proposition.safeParse({ ...base, text: `bad ${String.fromCharCode(0xd800)}` }).success,
    ).toBe(false);
  });

  it("has no status, verdict, confidence or acceptance fields on any record", () => {
    const base = { id: ulid(1), origin: HUMAN, createdAt: at };
    for (const extra of ["status", "verdict", "confidence", "accepted", "material"]) {
      expect(
        Inquiry.safeParse({
          ...base,
          type: "Inquiry",
          workspaceId: WS_A,
          objective: "o",
          [extra]: "x",
        }).success,
      ).toBe(false);
      expect(
        Proposition.safeParse({
          ...base,
          type: "Proposition",
          workspaceId: WS_A,
          text: "p",
          [extra]: "x",
        }).success,
      ).toBe(false);
      expect(
        KindAssignment.safeParse({
          ...base,
          type: "KindAssignment",
          propositionId: ulid(2),
          inquiryId: ulid(3),
          kind: "FACT",
          [extra]: "x",
        }).success,
      ).toBe(false);
      expect(
        ClaimRole.safeParse({
          ...base,
          type: "ClaimRole",
          inquiryId: ulid(2),
          propositionId: ulid(3),
          [extra]: "x",
        }).success,
      ).toBe(false);
    }
  });

  it("requires positive integer question versions", () => {
    const base = {
      type: "QuestionVersion",
      id: ulid(1),
      questionId: ulid(2),
      text: "q",
      origin: HUMAN,
      createdAt: at,
    };
    expect(QuestionVersion.safeParse({ ...base, version: 1 }).success).toBe(true);
    for (const version of [0, -1, 1.5])
      expect(QuestionVersion.safeParse({ ...base, version }).success).toBe(false);
  });

  it("requires a definition scope; a universal scope does not exist", () => {
    const base = {
      type: "Definition",
      id: ulid(1),
      workspaceId: WS_A,
      term: "t",
      content: "c",
      origin: HUMAN,
      createdAt: at,
    };
    expect(
      Definition.safeParse({ ...base, scope: { kind: "INQUIRY", inquiryId: ulid(2) } }).success,
    ).toBe(true);
    expect(
      Definition.safeParse({ ...base, scope: { kind: "DOMAIN", extensionId: "law" } }).success,
    ).toBe(true);
    expect(Definition.safeParse(base).success).toBe(false);
    expect(Definition.safeParse({ ...base, scope: { kind: "UNIVERSAL" } }).success).toBe(false);
  });

  it("rejects unknown record types", () => {
    expect(TarkaRecord.safeParse({ type: "Acceptance", id: ulid(1) }).success).toBe(false);
  });
});

describe("package boundaries", () => {
  it("tarka-core source imports only zod, @risewise/core and its own modules", () => {
    const srcDir = join(import.meta.dirname, "..", "src");
    const files = readdirSync(srcDir, { recursive: true, encoding: "utf8" }).filter((f) =>
      f.endsWith(".ts"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(join(srcDir, file), "utf8");
      for (const m of text.matchAll(/from\s+"([^"]+)"/g)) {
        const spec = m[1] ?? "";
        expect(
          spec === "zod" || spec === "@risewise/core" || spec.startsWith("."),
          `${file} imports ${spec}`,
        ).toBe(true);
      }
    }
  });
});

describe("test helper", () => {
  it("produces distinct, valid ULIDs", () => {
    const ids = Array.from({ length: 2000 }, (_, i) => ulid(i));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
  });
});
