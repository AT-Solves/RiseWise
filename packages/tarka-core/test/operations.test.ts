import { describe, expect, it } from "vitest";
import {
  activeClaimRoles,
  addQuestion,
  assignClaimRole,
  assignKind,
  createDefinition,
  createInquiry,
  createProposition,
  definitionsForInquiry,
  kindAssignmentsOf,
  latestQuestionVersion,
  questionVersions,
  reviseProposition,
  reviseQuestion,
  revisionsOf,
  TarkaRuleViolation,
  type TarkaViolationCode,
  withdrawClaimRole,
} from "../src/index.js";
import { HUMAN, MODEL, RULE, testDeps, ulid, WS_A, WS_B } from "./helpers.js";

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
    origin: HUMAN,
  });
  return { deps, inquiry };
}

describe("Inquiry and Question", () => {
  it("creates a question with version 1 and keeps inquiry, question and version identities distinct", () => {
    const { deps, inquiry } = setup();
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When was it ratified?",
      origin: HUMAN,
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
      origin: HUMAN,
    });
    const v2 = reviseQuestion(deps, {
      questionId: question.id,
      text: "When exactly?",
      origin: HUMAN,
    });
    const v3 = reviseQuestion(deps, {
      questionId: question.id,
      text: "On what date?",
      origin: MODEL,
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
    const first = addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: HUMAN });
    reviseQuestion(deps, { questionId: first.question.id, text: "When exactly?", origin: HUMAN });
    const followUp = addQuestion(deps, { inquiryId: inquiry.id, text: "By whom?", origin: HUMAN });
    expect(followUp.question.id).not.toBe(first.question.id);
    expect(followUp.version.version).toBe(1);
    expect(questionVersions(deps, first.question.id)).toHaveLength(2);
  });

  it("rejects questions for unknown inquiries and revisions of unknown questions, recording nothing", () => {
    const { deps } = setup();
    const before = deps.store.size;
    expectViolation(
      () => addQuestion(deps, { inquiryId: ulid(777), text: "q", origin: HUMAN }),
      "NOT_FOUND",
    );
    expectViolation(
      () => reviseQuestion(deps, { questionId: ulid(777), text: "q", origin: HUMAN }),
      "NOT_FOUND",
    );
    expect(deps.store.size).toBe(before);
  });

  it("rejects empty question text without recording a partial question", () => {
    const { deps, inquiry } = setup();
    const before = deps.store.size;
    expect(() => addQuestion(deps, { inquiryId: inquiry.id, text: "", origin: HUMAN })).toThrow();
    expect(deps.store.size).toBe(before);
    expect(deps.store.list("Question")).toHaveLength(0);
  });
});

describe("Proposition and revision", () => {
  it("creates a workspace-scoped proposition independent of any inquiry", () => {
    const deps = testDeps();
    const p = createProposition(deps, {
      workspaceId: WS_A,
      text: "The treaty was ratified in 1648.",
      origin: MODEL,
    });
    expect(p).toMatchObject({ workspaceId: WS_A, origin: MODEL });
    expect(p).not.toHaveProperty("inquiryId");
  });

  it("gives a revision a new identity referencing its predecessor; the predecessor is unchanged", () => {
    const { deps } = setup();
    const p1 = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: MODEL,
    });
    const p2 = reviseProposition(deps, {
      revises: p1.id,
      text: "Ratified in October 1648.",
      origin: HUMAN,
    });
    expect(p2.id).not.toBe(p1.id);
    expect(p2).toMatchObject({ revises: p1.id, workspaceId: WS_A, origin: HUMAN });
    expect(deps.store.get("Proposition", p1.id)).toEqual(p1);
    expect(revisionsOf(deps, p1.id).map((p) => p.id)).toEqual([p2.id]);
  });

  it("transfers nothing to a revision: no claim role and no kind assignment", () => {
    const { deps, inquiry } = setup();
    const p1 = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: MODEL,
    });
    assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p1.id, origin: HUMAN });
    assignKind(deps, { propositionId: p1.id, inquiryId: inquiry.id, kind: "FACT", origin: MODEL });
    const p2 = reviseProposition(deps, {
      revises: p1.id,
      text: "Ratified in October 1648.",
      origin: HUMAN,
    });
    expect(kindAssignmentsOf(deps, p2.id)).toEqual([]);
    expect(activeClaimRoles(deps, inquiry.id).map((r) => r.propositionId)).toEqual([p1.id]);
  });

  it("rejects a revision of an unknown proposition and a revision with unchanged text", () => {
    const deps = testDeps();
    const p1 = createProposition(deps, { workspaceId: WS_A, text: "Same.", origin: HUMAN });
    expectViolation(
      () => reviseProposition(deps, { revises: ulid(777), text: "x", origin: HUMAN }),
      "NOT_FOUND",
    );
    expectViolation(
      () => reviseProposition(deps, { revises: p1.id, text: "Same.", origin: HUMAN }),
      "INVALID_REVISION",
    );
    expect(deps.store.list("Proposition")).toHaveLength(1);
  });
});

describe("Claim role", () => {
  it("assigns a claim role without accepting or giving the proposition a status", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, {
      workspaceId: WS_A,
      text: "Ratified in 1648.",
      origin: MODEL,
    });
    const role = assignClaimRole(deps, {
      inquiryId: inquiry.id,
      propositionId: p.id,
      origin: HUMAN,
    });
    expect(Object.keys(role).sort()).toEqual([
      "createdAt",
      "id",
      "inquiryId",
      "origin",
      "propositionId",
      "type",
    ]);
    expect(activeClaimRoles(deps, inquiry.id)).toEqual([role]);
  });

  it("lets one proposition be a claim in several inquiries of its workspace", () => {
    const { deps, inquiry } = setup();
    const other = createInquiry(deps, {
      workspaceId: WS_A,
      objective: "Second objective",
      origin: HUMAN,
    });
    const p = createProposition(deps, { workspaceId: WS_A, text: "Shared.", origin: HUMAN });
    assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: HUMAN });
    assignClaimRole(deps, { inquiryId: other.id, propositionId: p.id, origin: HUMAN });
    expect(activeClaimRoles(deps, inquiry.id)).toHaveLength(1);
    expect(activeClaimRoles(deps, other.id)).toHaveLength(1);
  });

  it("rejects a duplicate active role, and permits a new role only after withdrawal", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, { workspaceId: WS_A, text: "Claim.", origin: HUMAN });
    const role = assignClaimRole(deps, {
      inquiryId: inquiry.id,
      propositionId: p.id,
      origin: HUMAN,
    });
    expectViolation(
      () => assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: HUMAN }),
      "DUPLICATE_ACTIVE_CLAIM_ROLE",
    );
    withdrawClaimRole(deps, { claimRoleId: role.id, origin: HUMAN });
    expect(activeClaimRoles(deps, inquiry.id)).toEqual([]);
    expect(deps.store.get("ClaimRole", role.id)).toEqual(role);
    const again = assignClaimRole(deps, {
      inquiryId: inquiry.id,
      propositionId: p.id,
      origin: HUMAN,
    });
    expect(again.id).not.toBe(role.id);
    expect(activeClaimRoles(deps, inquiry.id)).toEqual([again]);
  });

  it("rejects withdrawing twice or withdrawing an unknown role", () => {
    const { deps, inquiry } = setup();
    const p = createProposition(deps, { workspaceId: WS_A, text: "Claim.", origin: HUMAN });
    const role = assignClaimRole(deps, {
      inquiryId: inquiry.id,
      propositionId: p.id,
      origin: HUMAN,
    });
    withdrawClaimRole(deps, { claimRoleId: role.id, origin: HUMAN });
    expectViolation(
      () => withdrawClaimRole(deps, { claimRoleId: role.id, origin: HUMAN }),
      "CLAIM_ROLE_NOT_ACTIVE",
    );
    expectViolation(
      () => withdrawClaimRole(deps, { claimRoleId: ulid(777), origin: HUMAN }),
      "NOT_FOUND",
    );
    expect(deps.store.list("ClaimRoleWithdrawal")).toHaveLength(1);
  });

  it("rejects a claim role across workspaces and for unknown records", () => {
    const { deps, inquiry } = setup();
    const foreign = createProposition(deps, {
      workspaceId: WS_B,
      text: "Other workspace.",
      origin: HUMAN,
    });
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: foreign.id, origin: HUMAN }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: ulid(777), origin: HUMAN }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        assignClaimRole(deps, { inquiryId: ulid(777), propositionId: foreign.id, origin: HUMAN }),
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
      origin: MODEL,
    });
    const a = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: MODEL,
    });
    const b = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "INTERPRETATION",
      origin: HUMAN,
    });
    const c = assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: RULE,
    });
    expect(kindAssignmentsOf(deps, p.id).map((k) => [k.kind, k.origin.actorType])).toEqual([
      ["FACT", "MODEL"],
      ["INTERPRETATION", "HUMAN"],
      ["FACT", "RULE"],
    ]);
    expect(new Set([a.id, b.id, c.id]).size).toBe(3);
  });

  it("filters kind assignments by inquiry context", () => {
    const { deps, inquiry } = setup();
    const other = createInquiry(deps, { workspaceId: WS_A, objective: "Other", origin: HUMAN });
    const p = createProposition(deps, { workspaceId: WS_A, text: "P.", origin: HUMAN });
    assignKind(deps, {
      propositionId: p.id,
      inquiryId: inquiry.id,
      kind: "ASSUMPTION",
      origin: HUMAN,
    });
    assignKind(deps, { propositionId: p.id, inquiryId: other.id, kind: "EVIDENCE", origin: HUMAN });
    expect(kindAssignmentsOf(deps, p.id, other.id).map((k) => k.kind)).toEqual(["EVIDENCE"]);
  });

  it("rejects cross-workspace, unknown targets and unapproved kinds", () => {
    const { deps, inquiry } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: "Other.", origin: HUMAN });
    expectViolation(
      () =>
        assignKind(deps, {
          propositionId: foreign.id,
          inquiryId: inquiry.id,
          kind: "FACT",
          origin: HUMAN,
        }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        assignKind(deps, {
          propositionId: ulid(777),
          inquiryId: inquiry.id,
          kind: "FACT",
          origin: HUMAN,
        }),
      "NOT_FOUND",
    );
    const p = createProposition(deps, { workspaceId: WS_A, text: "P.", origin: HUMAN });
    expect(() =>
      assignKind(deps, {
        propositionId: p.id,
        inquiryId: inquiry.id,
        kind: "SUPPORTED" as unknown as "FACT",
        origin: HUMAN,
      }),
    ).toThrow();
    expect(deps.store.list("KindAssignment")).toEqual([]);
  });
});

describe("Definition", () => {
  it("records inquiry-scoped and domain-scoped definitions", () => {
    const { deps, inquiry } = setup();
    const scoped = createDefinition(deps, {
      workspaceId: WS_A,
      term: "ratified",
      content: "formally confirmed by the signatory states",
      scope: { kind: "INQUIRY", inquiryId: inquiry.id },
      origin: HUMAN,
    });
    createDefinition(deps, {
      workspaceId: WS_A,
      term: "ratified",
      content: "a different, domain-level sense",
      scope: { kind: "DOMAIN", extensionId: "law" },
      origin: MODEL,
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
          origin: HUMAN,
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
          origin: HUMAN,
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
    const p = createProposition(deps, { workspaceId: WS_A, text: "Original.", origin: HUMAN });
    (p as { text: string }).text = "Mutated after append.";
    const fetched = deps.store.get("Proposition", p.id);
    if (fetched === undefined) throw new Error("missing");
    (fetched as { text: string }).text = "Mutated after get.";
    const listed = deps.store.list("Proposition")[0];
    expect(listed?.text).toBe("Original.");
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
      const q = addQuestion(deps, { inquiryId: inquiry.id, text: "When?", origin: HUMAN });
      const p = createProposition(deps, { workspaceId: WS_A, text: "1648.", origin: MODEL });
      assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: p.id, origin: HUMAN });
      return [deps.store.list("Inquiry"), q, deps.store.list("ClaimRole")];
    };
    expect(run()).toEqual(run());
  });
});
