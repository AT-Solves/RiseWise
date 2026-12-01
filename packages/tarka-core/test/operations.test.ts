import { intlGraphemeRuntime, type Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  addQuestion,
  assignClaimRole,
  assignKind,
  createDefinition,
  createInquiry,
  createProposition,
  currentClaimRoles,
  definitionsForInquiry,
  kindAssignmentsOf,
  latestQuestionVersion,
  memoryTarkaStore,
  questionVersions,
  reviseProposition,
  reviseQuestion,
  revisionsOf,
  type TarkaDeps,
  TarkaRuleViolation,
  type TarkaViolationCode,
} from "../src/index.js";
import { LLM, testDeps, USER, ulid, WS_A, WS_B } from "./helpers.js";

function expectViolation(fn: () => unknown, code: TarkaViolationCode) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(TarkaRuleViolation);
    expect((e as TarkaRuleViolation).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

function setup() {
  const deps = testDeps();
  const inquiry = createInquiry(deps, {
    workspaceId: WS_A,
    objective: "Was the treaty ratified in 1648?",
    origin: USER,
  });
  return { deps, inquiry };
}

describe("Inquiry and Question", () => {
  it("creates a question with version 1 and keeps inquiry, question and version identities distinct", () => {
    const { deps, inquiry } = setup();
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When was it ratified?",
      origin: USER,
    });
    expect(question.inquiryId).toBe(inquiry.id);
    expect(version).toMatchObject({
      questionId: question.id,
      version: 1,
      text: "When was it ratified?",
    });
    expect(new Set([inquiry.id, question.id, version.id]).size).toBe(3);
  });

  it("revises a question as a new immutable version, leaving earlier versions intact", () => {
    const { deps, inquiry } = setup();
    const { question, version: v1 } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const v2 = reviseQuestion(deps, {
      questionId: question.id,
      text: "When exactly?",
      origin: USER,
    });
    const v3 = reviseQuestion(deps, {
      questionId: question.id,
      text: "On what date?",
      origin: USER,
    });
    expect([v2.version, v3.version]).toEqual([2, 3]);
    expect(questionVersions(deps, question.id).map((v) => v.text)).toEqual([
      "When?",
      "When exactly?",
      "On what date?",
    ]);
    expect(deps.store.get("QuestionVersion", v1.id)).toEqual(v1);
    expect(latestQuestionVersion(deps, question.id)?.id).toBe(v3.id);
  });

  it("records a follow-up as a new Question in the same inquiry with its own version sequence", () => {
    const { deps, inquiry } = setup();
    const first = addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: USER });
    reviseQuestion(deps, { questionId: first.question.id, text: "When exactly?", origin: USER });
    const followUp = addQuestion(deps, { inquiryId: inquiry.id, text: "By whom?", origin: USER });
    expect(followUp.question.id).not.toBe(first.question.id);
    expect(followUp.version.version).toBe(1);
    expect(questionVersions(deps, first.question.id)).toHaveLength(2);
  });

  it("rejects an LLM-originated question revision: revising is a human decision", () => {
    const { deps, inquiry } = setup();
    const { question } = addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: USER });
    const before = deps.store.size;
    expectViolation(
      () => reviseQuestion(deps, { questionId: question.id, text: "When exactly?", origin: LLM }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(deps.store.size).toBe(before);
    expect(questionVersions(deps, question.id)).toHaveLength(1);
  });

  it("rejects an LLM-originated follow-up question: choosing a follow-up is a human decision", () => {
    const { deps, inquiry } = setup();
    addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: USER });
    const before = deps.store.size;
    expectViolation(
      () => addQuestion(deps, { inquiryId: inquiry.id, text: "By whom?", origin: LLM }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(deps.store.size).toBe(before);
    expect(deps.store.list("Question")).toHaveLength(1);
  });

  it("rejects an LLM-originated first question: posing a question is a human decision", () => {
    const { deps, inquiry } = setup();
    const before = deps.store.size;
    expectViolation(
      () => addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: LLM }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(deps.store.size).toBe(before);
    expect(deps.store.list("Question")).toEqual([]);
    expect(deps.store.list("QuestionVersion")).toEqual([]);
  });

  it("rejects an LLM-originated inquiry: setting the research objective is a human decision", () => {
    const deps = testDeps();
    expectViolation(
      () =>
        createInquiry(deps, { workspaceId: WS_A, objective: "Suggested objective", origin: LLM }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(deps.store.size).toBe(0);
  });

  it("records the USER origin on inquiries, questions and question versions", () => {
    const { deps, inquiry } = setup();
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const v2 = reviseQuestion(deps, {
      questionId: question.id,
      text: "When exactly?",
      origin: USER,
    });
    for (const r of [inquiry, question, version, v2]) expect(r.origin).toEqual(USER);
  });

  it("rejects questions for unknown inquiries and revisions of unknown questions, recording nothing", () => {
    const { deps } = setup();
    const before = deps.store.size;
    expectViolation(
      () => addQuestion(deps, { inquiryId: ulid(777), text: "q", origin: USER }),
      "NOT_FOUND",
    );
    expectViolation(
      () => reviseQuestion(deps, { questionId: ulid(777), text: "q", origin: USER }),
      "NOT_FOUND",
    );
    expect(deps.store.size).toBe(before);
  });

  it("rejects empty question text without recording a partial question", () => {
    const { deps, inquiry } = setup();
    const before = deps.store.size;
    expect(() => addQuestion(deps, { inquiryId: inquiry.id, text: "", origin: USER })).toThrow();
    expect(deps.store.size).toBe(before);
    expect(deps.store.list("Question")).toHaveLength(0);
  });
});

describe("addQuestion atomicity", () => {
  /** Deps whose ID generator returns the given IDs in order. */
  function depsWithIds(ids: Ulid[]): TarkaDeps & { store: ReturnType<typeof memoryTarkaStore> } {
    const queue = [...ids];
    return {
      store: memoryTarkaStore(),
      newId: () => {
        const id = queue.shift();
        if (id === undefined) throw new Error("no more ids");
        return id;
      },
      now: () => "2026-11-30T09:00:00.000Z",
      grapheme: intlGraphemeRuntime(),
    };
  }

  it("writes nothing when the version's ID duplicates the question's ID", () => {
    const deps = depsWithIds([ulid(1), ulid(2), ulid(2)]);
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    expect(() => addQuestion(deps, { inquiryId: inquiry.id, text: "q", origin: USER })).toThrow(
      /append-only/,
    );
    expect(deps.store.list("Question")).toEqual([]);
    expect(deps.store.list("QuestionVersion")).toEqual([]);
  });

  it("writes nothing when the version's ID already exists in the store", () => {
    const deps = depsWithIds([ulid(1), ulid(2), ulid(1)]);
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    expect(() => addQuestion(deps, { inquiryId: inquiry.id, text: "q", origin: USER })).toThrow(
      /append-only/,
    );
    expect(deps.store.size).toBe(1);
    expect(deps.store.list("Question")).toEqual([]);
  });

  it("writes nothing when an ID is invalid", () => {
    const deps = depsWithIds([ulid(1), ulid(2), "not-a-ulid" as Ulid]);
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    expect(() => addQuestion(deps, { inquiryId: inquiry.id, text: "q", origin: USER })).toThrow();
    expect(deps.store.size).toBe(1);
  });

  it("appendAll rejects a batch atomically when any record is invalid", () => {
    const { deps, inquiry } = setup();
    const before = deps.store.size;
    const good = { ...inquiry, id: ulid(5000) };
    expect(() =>
      deps.store.appendAll([good, { ...inquiry, id: ulid(5001), objective: "" }]),
    ).toThrow();
    expect(deps.store.size).toBe(before);
    expect(deps.store.get("Inquiry", ulid(5000))).toBeUndefined();
  });
});

describe("Proposition and revision", () => {
  it("creates a workspace-scoped proposition independent of any inquiry", () => {
    const deps = testDeps();
    const p = createProposition(deps, {
      workspaceId: WS_A,
      text: "The treaty was ratified in 1648.",
      origin: LLM,
    });
    expect(p).toMatchObject({ workspaceId: WS_A, origin: LLM });
    expect(p).not.toHaveProperty("inquiryId");
  });

  it("gives a revision a new identity referencing its predecessor; the predecessor is unchanged", () => {
    const { deps } = setup();
    const p1 = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: LLM,
    });
    const p2 = reviseProposition(deps, {
      revises: p1.id,
      text: "Ratified in October 1648.",
      origin: USER,
    });
    expect(p2.id).not.toBe(p1.id);
    expect(p2).toMatchObject({ revises: p1.id, workspaceId: WS_A, origin: USER });
    expect(deps.store.get("Proposition", p1.id)).toEqual(p1);
    expect(revisionsOf(deps, p1.id).map((p) => p.id)).toEqual([p2.id]);
  });

  it("transfers nothing to a revision: no claim role and no kind assignment", () => {
    const { deps, inquiry } = setup();
    const p1 = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: LLM,
    });
    assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p1.id, origin: USER });
    assignKind(deps, { propositionId: p1.id, inquiryId: inquiry.id, kind: "FACT", origin: LLM });
    const p2 = reviseProposition(deps, {
      revises: p1.id,
      text: "Ratified in October 1648.",
      origin: USER,
    });
    expect(kindAssignmentsOf(deps, p2.id)).toEqual([]);
    expect(currentClaimRoles(deps, inquiry.id).map((r) => r.propositionId)).toEqual([p1.id]);
    expect(Object.keys(p2).sort()).toEqual([
      "createdAt",
      "id",
      "origin",
      "revises",
      "text",
      "type",
      "workspaceId",
    ]);
  });

  it("rejects a revision of an unknown proposition and a revision with unchanged text", () => {
    const deps = testDeps();
    const p1 = createProposition(deps, { workspaceId: WS_A, text: "Same.", origin: USER });
    expectViolation(
      () => reviseProposition(deps, { revises: ulid(777), text: "x", origin: USER }),
      "NOT_FOUND",
    );
    expectViolation(
      () => reviseProposition(deps, { revises: p1.id, text: "Same.", origin: USER }),
      "INVALID_REVISION",
    );
    expect(deps.store.list("Proposition")).toHaveLength(1);
  });
});

describe("Claim role", () => {
  it("assigns a claim role without accepting, activating or giving the proposition a status", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: LLM,
    });
    const role = assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: LLM });
    expect(Object.keys(role).sort()).toEqual([
      "createdAt",
      "id",
      "inquiryId",
      "origin",
      "propositionId",
      "type",
    ]);
    expect(role.origin).toEqual(LLM);
    expect(currentClaimRoles(deps, inquiry.id)).toEqual([role]);
  });

  it("lets one proposition be a claim in several inquiries of its workspace", () => {
    const { deps, inquiry } = setup();
    const other = createInquiry(deps, {
      workspaceId: WS_A,
      objective: "Second objective",
      origin: USER,
    });
    const p = createProposition(deps, { workspaceId: WS_A, text: "Shared.", origin: USER });
    assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: USER });
    assignClaimRole(deps, { inquiryId: other.id, propositionId: p.id, origin: USER });
    expect(currentClaimRoles(deps, inquiry.id)).toHaveLength(1);
    expect(currentClaimRoles(deps, other.id)).toHaveLength(1);
  });

  it("rejects a duplicate claim role for the same proposition and inquiry", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, { workspaceId: WS_A, text: "Claim.", origin: USER });
    const role = assignClaimRole(deps, {
      inquiryId: inquiry.id,
      propositionId: p.id,
      origin: USER,
    });
    expectViolation(
      () => assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: USER }),
      "DUPLICATE_CLAIM_ROLE",
    );
    expect(currentClaimRoles(deps, inquiry.id)).toEqual([role]);
  });

  it("rejects a claim role across workspaces and for unknown records", () => {
    const { deps, inquiry } = setup();
    const foreign = createProposition(deps, {
      workspaceId: WS_B,
      text: "Other workspace.",
      origin: USER,
    });
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: foreign.id, origin: USER }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: ulid(777), origin: USER }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: ulid(777), propositionId: foreign.id, origin: USER }),
      "NOT_FOUND",
    );
    expect(deps.store.list("ClaimRole")).toEqual([]);
  });
});

describe("KindAssignment", () => {
  it("records several kinds for one proposition with origin and inquiry context (no exclusivity)", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: LLM,
    });
    const a = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: LLM,
    });
    const b = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "INTERPRETATION",
      origin: USER,
    });
    const c = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: USER,
    });
    expect(kindAssignmentsOf(deps, p.id).map((k) => [k.kind, k.origin.actorType])).toEqual([
      ["FACT", "LLM"],
      ["INTERPRETATION", "USER"],
      ["FACT", "USER"],
    ]);
    expect(new Set([a.id, b.id, c.id]).size).toBe(3);
  });

  it("filters kind assignments by inquiry context", () => {
    const { deps, inquiry } = setup();
    const other = createInquiry(deps, { workspaceId: WS_A, objective: "Other", origin: USER });
    const p = createProposition(deps, { workspaceId: WS_A, text: "P.", origin: USER });
    assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "ASSUMPTION",
      origin: USER,
    });
    assignKind(deps, { propositionId: p.id, inquiryId: other.id, kind: "EVIDENCE", origin: USER });
    expect(kindAssignmentsOf(deps, p.id, other.id).map((k) => k.kind)).toEqual(["EVIDENCE"]);
  });

  it("rejects cross-workspace, unknown targets and unapproved kinds", () => {
    const { deps, inquiry } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: "Other.", origin: USER });
    expectViolation(
      () =>
        assignKind(deps, {
          propositionId: foreign.id,
          inquiryId: inquiry.id,
          kind: "FACT",
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        assignKind(deps, {
          propositionId: ulid(777),
          inquiryId: inquiry.id,
          kind: "FACT",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    const p = createProposition(deps, { workspaceId: WS_A, text: "P.", origin: USER });
    expect(() =>
      assignKind(deps, {
        propositionId: p.id,
        inquiryId: inquiry.id,
        kind: "SUPPORTED" as unknown as "FACT",
        origin: USER,
      }),
    ).toThrow();
    expect(deps.store.list("KindAssignment")).toEqual([]);
  });
});

describe("Definition", () => {
  it("records inquiry-scoped and domain-scoped definitions; only inquiry-scoped ones are listed for an inquiry", () => {
    const { deps, inquiry } = setup();
    const scoped = createDefinition(deps, {
      workspaceId: WS_A,
      term: "ratified",
      content: "formally confirmed by the signatory states",
      scope: { kind: "INQUIRY", inquiryId: inquiry.id },
      origin: USER,
    });
    createDefinition(deps, {
      workspaceId: WS_A,
      term: "ratified",
      content: "a different, domain-level sense",
      scope: { kind: "DOMAIN", extensionId: "law" },
      origin: LLM,
    });
    expect(definitionsForInquiry(deps, inquiry.id)).toEqual([scoped]);
  });

  it("rejects an inquiry scope in another workspace or naming an unknown inquiry", () => {
    const { deps, inquiry } = setup();
    expectViolation(
      () =>
        createDefinition(deps, {
          workspaceId: WS_B,
          term: "t",
          content: "c",
          scope: { kind: "INQUIRY", inquiryId: inquiry.id },
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        createDefinition(deps, {
          workspaceId: WS_A,
          term: "t",
          content: "c",
          scope: { kind: "INQUIRY", inquiryId: ulid(777) },
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expect(deps.store.list("Definition")).toEqual([]);
  });
});

describe("append-only store", () => {
  it("rejects a second record with an existing ID", () => {
    const { deps, inquiry } = setup();
    expect(() => deps.store.append({ ...inquiry, objective: "rewritten" })).toThrow(/append-only/);
    expect(deps.store.get("Inquiry", inquiry.id)?.objective).toBe(inquiry.objective);
  });

  it("returns copies, so mutating a returned or appended record cannot change history", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, { workspaceId: WS_A, text: "Original.", origin: USER });
    (p as { text: string }).text = "Mutated after append.";
    const fetched = deps.store.get("Proposition", p.id);
    if (fetched === undefined) throw new Error("missing");
    (fetched as { text: string }).text = "Mutated after get.";
    expect(deps.store.list("Proposition")[0]?.text).toBe("Original.");
    expect(deps.store.get("Inquiry", inquiry.id)).toEqual(inquiry);
  });

  it("does not return a record under the wrong type", () => {
    const { deps, inquiry } = setup();
    expect(deps.store.get("Proposition", inquiry.id)).toBeUndefined();
  });

  it("rejects invalid records at the store boundary", () => {
    const deps = testDeps();
    expect(() => deps.store.append({ type: "Inquiry", id: "not-a-ulid" } as never)).toThrow();
    expect(deps.store.size).toBe(0);
  });

  it("is deterministic: the same inputs and injected deps produce identical records", () => {
    const run = () => {
      const { deps, inquiry } = setup();
      const q = addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: USER });
      const p = createProposition(deps, { workspaceId: WS_A, text: "1648.", origin: LLM });
      assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: USER });
      return [deps.store.list("Inquiry"), q, deps.store.list("ClaimRole")];
    };
    expect(run()).toEqual(run());
  });
});
