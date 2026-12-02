import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  Acceptance,
  AcceptanceUse,
  AnchorReference,
  Argument,
  ClaimRole,
  Conclusion as ConclusionSchema,
  Contradiction,
  Counterargument,
  Definition,
  EpistemicKind,
  EvidenceRelationship,
  Inference,
  Inquiry,
  KindAssignment,
  Origin,
  Proposition,
  Question,
  QuestionVersion,
  RECORD_TYPES,
  ReasoningRun,
  StageRecord,
  TarkaRecord,
  UncertaintyAssessment,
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
  Acceptance: {
    type: "Acceptance",
    id: ulid(1),
    scope: {
      inquiryId: ulid(2),
      questionId: ulid(3),
      questionVersionId: ulid(4),
      use: "KIND_ASSIGNMENT",
      target: { type: "KindAssignment", id: ulid(5) },
    },
    principal: USER,
    decision: "ACCEPT",
    advisoryMaterialShown: [],
    createdAt: at,
  },
  AnchorReference: {
    ...base,
    type: "AnchorReference",
    propositionId: ulid(2),
    anchor: {
      snapshotId: ulid(3),
      segments: [
        {
          passageId: ulid(4),
          contentHash: "a".repeat(64),
          span: { start: 0, end: 1 },
          quotedTextHash: "b".repeat(64),
        },
      ],
      joins: [],
    },
    mode: "VERBATIM",
  },
  EvidenceRelationship: {
    ...base,
    type: "EvidenceRelationship",
    sourcePropositionId: ulid(2),
    targetPropositionId: ulid(3),
    polarity: "SUPPORTS",
  },
  Inference: {
    ...base,
    type: "Inference",
    premisePropositionIds: [ulid(2), ulid(3)],
    derivedPropositionId: ulid(4),
    method: "natural-language step",
  },
  Contradiction: {
    ...base,
    type: "Contradiction",
    propositionIds: [ulid(2), ulid(3)],
    basis: "They give different years.",
  },
  Argument: {
    ...base,
    type: "Argument",
    targetPropositionId: ulid(2),
    components: [{ type: "Proposition", id: ulid(3) }],
  },
  Counterargument: {
    ...base,
    type: "Counterargument",
    attackTarget: { type: "Argument", id: ulid(2) },
    components: [{ type: "Inference", id: ulid(3) }],
  },
  ReasoningRun: {
    id: ulid(1),
    createdAt: at,
    type: "ReasoningRun",
    workspaceId: WS_A,
    inquiryId: ulid(2),
    questionId: ulid(3),
    questionVersionId: ulid(4),
    principal: USER,
    mode: { kind: "STANDARD" },
    pipeline: { id: "tarka.reasoning-run", version: "1" },
    rules: [],
    selectedInputs: [],
    consultedRecords: [],
    activeInputs: [],
    groundingClassifications: [],
    acceptancesReliedOn: [],
    excludedInputs: [],
    sources: [],
    outputs: {
      stageRecordIds: Array.from({ length: 13 }, (_, i) => ulid(100 + i)),
      conclusionId: ulid(5),
      uncertaintyAssessmentIds: [],
    },
    limitations: [],
  },
  StageRecord: {
    id: ulid(1),
    createdAt: at,
    type: "StageRecord",
    runId: ulid(2),
    stage: "QUESTION",
    stageVersion: "1",
    sequence: 1,
    consumed: [],
    produced: [],
    dispositions: [],
    checks: [],
    limitations: [],
  },
  Conclusion: {
    id: ulid(1),
    createdAt: at,
    type: "Conclusion",
    runId: ulid(2),
    propositionId: ulid(3),
    propositionSelection: "REQUESTED_BY_PRINCIPAL",
    status: "UNVERIFIED",
    statusReason: "r",
    limitations: [],
  },
  UncertaintyAssessment: {
    id: ulid(1),
    createdAt: at,
    type: "UncertaintyAssessment",
    runId: ulid(2),
    target: { type: "Conclusion", id: ulid(3) },
    statement: "s",
    openRecords: [],
    rule: { id: "r", version: "1" },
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
  Acceptance,
  AnchorReference,
  EvidenceRelationship,
  Inference,
  Contradiction,
  Argument,
  Counterargument,
  ReasoningRun,
  StageRecord,
  Conclusion: ConclusionSchema,
  UncertaintyAssessment,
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

  it("lists every record type in RECORD_TYPES, and nothing else", () => {
    expect([...RECORD_TYPES].sort()).toEqual(
      TarkaRecord.options.map((o) => o.shape.type.value).sort(),
    );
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
    for (const type of ["ClaimRoleWithdrawal", "DefinitionApplication", "Approval"]) {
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

describe("acceptance schema", () => {
  const event = VALID_RECORDS.Acceptance;

  it("lists exactly the seven approved uses, and only KIND_ASSIGNMENT is recordable in this slice", () => {
    expect(AcceptanceUse.options).toEqual([
      "PREMISE",
      "ASSUMPTION",
      "EVIDENCE_RELATIONSHIP",
      "INFERENCE",
      "CONTRADICTION",
      "KIND_ASSIGNMENT",
      "PARAPHRASE_FAITHFULNESS",
    ]);
    for (const use of AcceptanceUse.options.filter((u) => u !== "KIND_ASSIGNMENT")) {
      expect(Acceptance.safeParse({ ...event, scope: { ...event.scope, use } }).success, use).toBe(
        false,
      );
    }
    for (const use of ["DEFINITION", "CLAIM_ROLE", "ARGUMENT", "COUNTERARGUMENT", "TARGET_LAYER"]) {
      expect(AcceptanceUse.safeParse(use).success, use).toBe(false);
    }
  });

  it("requires a USER principal; an LLM can never be a principal", () => {
    const llm = {
      actorType: "LLM",
      agentId: ulid(9),
      provider: "p",
      model: "m",
      modelVersion: "1",
      promptVersion: "1",
    };
    expect(Acceptance.safeParse({ ...event, principal: llm }).success).toBe(false);
    expect(
      Acceptance.safeParse({ ...event, principal: { actorType: "RULE", agentId: ulid(9) } })
        .success,
    ).toBe(false);
  });

  it("requires every structured scope field, including the question version", () => {
    for (const field of ["inquiryId", "questionId", "questionVersionId", "use", "target"]) {
      const scope: Record<string, unknown> = { ...event.scope };
      delete scope[field];
      expect(Acceptance.safeParse({ ...event, scope }).success, field).toBe(false);
    }
    expect(Acceptance.safeParse({ ...event, scope: "the kind in this inquiry" }).success).toBe(
      false,
    );
    expect(
      Acceptance.safeParse({
        ...event,
        scope: { ...event.scope, target: { type: "Proposition", id: ulid(5) } },
      }).success,
    ).toBe(false);
    expect(
      Acceptance.safeParse({ ...event, scope: { ...event.scope, operation: ulid(6) } }).success,
    ).toBe(false);
  });

  it("requires WITHDRAW to reference an ACCEPT, and forbids a reference on ACCEPT or REJECT", () => {
    expect(Acceptance.safeParse({ ...event, decision: "WITHDRAW" }).success).toBe(false);
    expect(
      Acceptance.safeParse({ ...event, decision: "WITHDRAW", withdraws: ulid(7) }).success,
    ).toBe(true);
    expect(Acceptance.safeParse({ ...event, decision: "ACCEPT", withdraws: ulid(7) }).success).toBe(
      false,
    );
    expect(Acceptance.safeParse({ ...event, decision: "REJECT", withdraws: ulid(7) }).success).toBe(
      false,
    );
    expect(Acceptance.safeParse({ ...event, decision: "VERIFY" }).success).toBe(false);
  });

  it("records advisory material shown as empty, since no advisory record exists yet", () => {
    expect(
      Acceptance.safeParse({
        ...event,
        advisoryMaterialShown: [{ type: "Assessment", id: ulid(8) }],
      }).success,
    ).toBe(false);
    const { advisoryMaterialShown: _a, ...noAdvisory } = event;
    expect(Acceptance.safeParse(noAdvisory).success).toBe(false);
  });

  it("allows a display note but keeps it outside the scope", () => {
    expect(Acceptance.safeParse({ ...event, note: "looks right" }).success).toBe(true);
    expect(Acceptance.safeParse({ ...event, scope: { ...event.scope, note: "x" } }).success).toBe(
      false,
    );
  });
});
