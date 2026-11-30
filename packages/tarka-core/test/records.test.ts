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
  Question,
  QuestionVersion,
  TarkaRecord,
} from "../src/index.js";
import { LLM, USER, ulid, WS_A } from "./helpers.js";

const at = "2026-11-30T09:00:00.000Z";
const base = { id: ulid(1), origin: USER, createdAt: at };

/** One valid example of every record type in M4B.1. */
const VALID_RECORDS = {
  Inquiry: { ...base, type: "Inquiry", workspaceId: WS_A, objective: "o" },
  Question: { ...base, type: "Question", inquiryId: ulid(2) },
  QuestionVersion: { ...base, type: "QuestionVersion", questionId: ulid(2), version: 1, text: "q" },
  Proposition: { ...base, type: "Proposition", workspaceId: WS_A, text: "p" },
  ClaimRole: { ...base, type: "ClaimRole", inquiryId: ulid(2), propositionId: ulid(3) },
  KindAssignment: {
    ...base,
    type: "KindAssignment",
    propositionId: ulid(2),
    inquiryId: ulid(3),
    kind: "FACT",
  },
  Definition: {
    ...base,
    type: "Definition",
    workspaceId: WS_A,
    term: "t",
    content: "c",
    scope: { kind: "INQUIRY", inquiryId: ulid(2) },
  },
} as const;

const SCHEMAS = {
  Inquiry,
  Question,
  QuestionVersion,
  Proposition,
  ClaimRole,
  KindAssignment,
  Definition,
} as const;

describe("record schemas", () => {
  it("accepts USER and LLM origins and rejects incomplete or unapproved origins", () => {
    for (const o of [USER, LLM]) expect(Origin.safeParse(o).success).toBe(true);
    const { promptVersion: _omit, ...noPrompt } = LLM as Extract<Origin, { actorType: "LLM" }>;
    expect(Origin.safeParse(noPrompt).success).toBe(false);
    for (const actorType of ["MODEL", "RULE", "HUMAN", "SYSTEM"]) {
      expect(Origin.safeParse({ actorType, agentId: ulid(1) }).success).toBe(false);
    }
    expect(Origin.safeParse({ actorType: "RULE", ruleId: "r", ruleVersion: "1" }).success).toBe(
      false,
    );
    expect(Origin.safeParse({ ...USER, extra: 1 }).success).toBe(false);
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
    const p = VALID_RECORDS.Proposition;
    expect(Proposition.parse({ ...p, text: "  spaced  " }).text).toBe("  spaced  ");
    expect(Proposition.safeParse({ ...p, text: "" }).success).toBe(false);
    expect(
      Proposition.safeParse({ ...p, text: `bad ${String.fromCharCode(0xd800)}` }).success,
    ).toBe(false);
  });

  it("covers every record type in the TarkaRecord union", () => {
    expect(Object.keys(SCHEMAS).sort()).toEqual(
      TarkaRecord.options.map((o) => o.shape.type.value).sort(),
    );
    for (const [name, record] of Object.entries(VALID_RECORDS)) {
      expect(TarkaRecord.safeParse(record).success, name).toBe(true);
    }
  });

  it("has no status, verdict, truth, acceptance, eligibility or materiality field on any record type", () => {
    const forbidden = [
      "status",
      "verdict",
      "truth",
      "supported",
      "confidence",
      "accepted",
      "acceptance",
      "active",
      "eligible",
      "verified",
      "material",
    ];
    for (const [name, record] of Object.entries(VALID_RECORDS)) {
      const schema = SCHEMAS[name as keyof typeof SCHEMAS];
      expect(schema.safeParse(record).success, name).toBe(true);
      for (const field of forbidden) {
        expect(schema.safeParse({ ...record, [field]: "x" }).success, `${name}.${field}`).toBe(
          false,
        );
        expect(TarkaRecord.safeParse({ ...record, [field]: "x" }).success, `${name}.${field}`).toBe(
          false,
        );
      }
    }
  });

  it("requires positive integer question versions", () => {
    const v = VALID_RECORDS.QuestionVersion;
    for (const version of [0, -1, 1.5]) {
      expect(QuestionVersion.safeParse({ ...v, version }).success).toBe(false);
    }
  });

  it("requires a definition scope; a universal scope does not exist", () => {
    const { scope: _scope, ...noScope } = VALID_RECORDS.Definition;
    expect(
      Definition.safeParse({ ...noScope, scope: { kind: "DOMAIN", extensionId: "law" } }).success,
    ).toBe(true);
    expect(Definition.safeParse(noScope).success).toBe(false);
    expect(Definition.safeParse({ ...noScope, scope: { kind: "UNIVERSAL" } }).success).toBe(false);
  });

  it("does not define withdrawal, acceptance or other unapproved record types", () => {
    for (const type of ["ClaimRoleWithdrawal", "Acceptance", "DefinitionApplication"]) {
      expect(TarkaRecord.safeParse({ ...base, type, claimRoleId: ulid(2) }).success).toBe(false);
    }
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
