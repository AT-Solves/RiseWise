import type { Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  type AcceptanceDecisionInput,
  type AcceptanceUse,
  accept,
  acceptanceHistory,
  acceptedKindAssignments,
  addQuestion,
  assignKind,
  createInquiry,
  createProposition,
  currentAcceptance,
  kindAssignmentDecisions,
  kindAssignmentScope,
  type Origin,
  reject,
  reviseQuestion,
  type TarkaDeps,
  TarkaRuleViolation,
  type TarkaViolationCode,
  withdrawAcceptance,
} from "../src/index.js";
import { LLM, testDeps, USER, ulid, WS_A, WS_B } from "./helpers.js";

const OTHER_USER: Origin = { actorType: "USER", agentId: ulid(800003) };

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

/** An inquiry with one question (two versions) and an LLM-proposed FACT kind on a proposition. */
function setup() {
  const deps = testDeps();
  const inquiry = createInquiry(deps, {
    workspaceId: WS_A,
    objective: "Treaty dating",
    origin: USER,
  });
  const { question, version: v1 } = addQuestion(deps, {
    inquiryId: inquiry.id,
    text: "When was it ratified?",
    origin: USER,
  });
  const v2 = reviseQuestion(deps, {
    questionId: question.id,
    text: "On what date was it ratified?",
    origin: USER,
  });
  const proposition = createProposition(deps, {
    workspaceId: WS_A,
    text: "The treaty was ratified in 1648.",
    origin: LLM,
  });
  const kind = assignKind(deps, {
    propositionId: proposition.id,
    inquiryId: inquiry.id,
    kind: "FACT",
    origin: LLM,
  });
  const input = (over: Partial<AcceptanceDecisionInput> = {}): AcceptanceDecisionInput => ({
    inquiryId: inquiry.id,
    questionId: question.id,
    questionVersionId: v2.id,
    use: "KIND_ASSIGNMENT",
    target: { type: "KindAssignment", id: kind.id },
    principal: USER,
    ...over,
  });
  const scope = (over: { questionVersionId?: Ulid; kindAssignmentId?: Ulid } = {}) =>
    kindAssignmentScope({
      kindAssignmentId: over.kindAssignmentId ?? kind.id,
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: over.questionVersionId ?? v2.id,
    });
  return { deps, inquiry, question, v1, v2, proposition, kind, input, scope };
}

describe("principal", () => {
  it("records an ACCEPT by an accountable USER with the exact structured scope", () => {
    const { deps, inquiry, question, v2, kind, input } = setup();
    const event = accept(deps, input({ note: "reviewed against the passage" }));
    expect(event).toMatchObject({
      decision: "ACCEPT",
      principal: USER,
      advisoryMaterialShown: [],
      note: "reviewed against the passage",
      scope: {
        inquiryId: inquiry.id,
        questionId: question.id,
        questionVersionId: v2.id,
        use: "KIND_ASSIGNMENT",
        target: { type: "KindAssignment", id: kind.id },
      },
    });
    expect(event).not.toHaveProperty("withdraws");
  });

  it("rejects an LLM principal for ACCEPT, REJECT and WITHDRAW, writing nothing", () => {
    const { deps, input } = setup();
    const before = deps.store.size;
    expectViolation(() => accept(deps, input({ principal: LLM })), "HUMAN_DECISION_REQUIRED");
    expectViolation(() => reject(deps, input({ principal: LLM })), "HUMAN_DECISION_REQUIRED");
    const granted = accept(deps, input());
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: granted.id, principal: LLM }),
      "HUMAN_DECISION_REQUIRED",
    );
    expect(deps.store.size).toBe(before + 1);
  });

  it("an LLM cannot accept its own proposal, but a USER can accept an LLM-proposed kind", () => {
    const { deps, kind, input, scope } = setup();
    expect(kind.origin).toEqual(LLM);
    expectViolation(
      () => accept(deps, input({ principal: kind.origin })),
      "HUMAN_DECISION_REQUIRED",
    );
    accept(deps, input());
    expect(currentAcceptance(deps, scope(), USER.agentId).accepted).toBe(true);
  });

  it("does not reuse one principal's acceptance for another principal", () => {
    const { deps, input, scope } = setup();
    accept(deps, input());
    expect(currentAcceptance(deps, scope(), OTHER_USER.agentId)).toEqual({
      accepted: false,
      latest: undefined,
    });
  });

  it("only the granting principal can withdraw an acceptance", () => {
    const { deps, input } = setup();
    const granted = accept(deps, input());
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: granted.id, principal: OTHER_USER }),
      "PRINCIPAL_MISMATCH",
    );
  });
});

describe("scope validation", () => {
  it("enables only KIND_ASSIGNMENT; the other six uses are not silently activated", () => {
    const { deps, input } = setup();
    const others: AcceptanceUse[] = [
      "PREMISE",
      "ASSUMPTION",
      "EVIDENCE_RELATIONSHIP",
      "INFERENCE",
      "CONTRADICTION",
      "PARAPHRASE_FAITHFULNESS",
    ];
    for (const use of others) {
      expectViolation(() => accept(deps, input({ use })), "USE_NOT_ENABLED");
      expectViolation(() => reject(deps, input({ use })), "USE_NOT_ENABLED");
    }
    expect(deps.store.list("Acceptance")).toEqual([]);
  });

  it("requires the target to be a KindAssignment that exists", () => {
    const { deps, input, proposition } = setup();
    expectViolation(
      () => accept(deps, input({ target: { type: "Proposition", id: proposition.id } })),
      "SCOPE_MISMATCH",
    );
    expectViolation(
      () => accept(deps, input({ target: { type: "KindAssignment", id: proposition.id } })),
      "NOT_FOUND",
    );
    expectViolation(
      () => accept(deps, input({ target: { type: "KindAssignment", id: ulid(777) } })),
      "NOT_FOUND",
    );
  });

  it("requires the question to belong to the inquiry and the version to the question", () => {
    const { deps, input, v1 } = setup();
    const otherInquiry = createInquiry(deps, {
      workspaceId: WS_A,
      objective: "Other",
      origin: USER,
    });
    const other = addQuestion(deps, { inquiryId: otherInquiry.id, text: "Other?", origin: USER });
    expectViolation(
      () =>
        accept(deps, input({ questionId: other.question.id, questionVersionId: other.version.id })),
      "SCOPE_MISMATCH",
    );
    expectViolation(
      () => accept(deps, input({ questionVersionId: other.version.id })),
      "SCOPE_MISMATCH",
    );
    expectViolation(() => accept(deps, input({ questionVersionId: ulid(777) })), "NOT_FOUND");
    expectViolation(() => accept(deps, input({ questionId: ulid(777) })), "NOT_FOUND");
    expectViolation(() => accept(deps, input({ inquiryId: ulid(777) })), "NOT_FOUND");
    expect(accept(deps, input({ questionVersionId: v1.id })).scope.questionVersionId).toBe(v1.id);
  });

  it("rejects a kind assignment recorded in another inquiry, including another workspace's", () => {
    const { deps, input } = setup();
    const foreignInquiry = createInquiry(deps, { workspaceId: WS_B, objective: "B", origin: USER });
    const foreignProp = createProposition(deps, { workspaceId: WS_B, text: "B.", origin: USER });
    const foreignKind = assignKind(deps, {
      propositionId: foreignProp.id,
      inquiryId: foreignInquiry.id,
      kind: "EVIDENCE",
      origin: USER,
    });
    expectViolation(
      () => accept(deps, input({ target: { type: "KindAssignment", id: foreignKind.id } })),
      "SCOPE_MISMATCH",
    );
    expect(deps.store.list("Acceptance")).toEqual([]);
  });
});

describe("lifecycle and latest-event semantics", () => {
  it("has no acceptance before any event: a record can exist without being accepted", () => {
    const { deps, scope } = setup();
    expect(currentAcceptance(deps, scope(), USER.agentId)).toEqual({
      accepted: false,
      latest: undefined,
    });
  });

  it("ACCEPT then REJECT: the latest event decides and the scope is not accepted", () => {
    const { deps, input, scope } = setup();
    const a = accept(deps, input());
    const r = reject(deps, input());
    expect(currentAcceptance(deps, scope(), USER.agentId)).toEqual({ accepted: false, latest: r });
    expect(acceptanceHistory(deps, scope(), USER.agentId).map((e) => e.id)).toEqual([a.id, r.id]);
  });

  it("REJECT then ACCEPT: a new ACCEPT authorizes the use", () => {
    const { deps, input, scope } = setup();
    reject(deps, input());
    const a = accept(deps, input());
    expect(currentAcceptance(deps, scope(), USER.agentId)).toEqual({ accepted: true, latest: a });
  });

  it("ACCEPT then WITHDRAW: not accepted; the WITHDRAW references the ACCEPT and copies its scope", () => {
    const { deps, input, scope } = setup();
    const a = accept(deps, input());
    const w = withdrawAcceptance(deps, {
      acceptanceId: a.id,
      principal: USER,
      note: "changed my mind",
    });
    expect(w).toMatchObject({
      decision: "WITHDRAW",
      withdraws: a.id,
      scope: a.scope,
      principal: USER,
    });
    expect(currentAcceptance(deps, scope(), USER.agentId)).toEqual({ accepted: false, latest: w });
  });

  it("never revives a withdrawn acceptance from an older ACCEPT; reactivation needs a new ACCEPT", () => {
    const { deps, input, scope } = setup();
    const a1 = accept(deps, input());
    withdrawAcceptance(deps, { acceptanceId: a1.id, principal: USER });
    expect(currentAcceptance(deps, scope(), USER.agentId).accepted).toBe(false);
    expect(acceptanceHistory(deps, scope(), USER.agentId).some((e) => e.id === a1.id)).toBe(true);
    const a2 = accept(deps, input());
    expect(currentAcceptance(deps, scope(), USER.agentId)).toEqual({ accepted: true, latest: a2 });
  });

  it("rejects a duplicate withdrawal", () => {
    const { deps, input } = setup();
    const a = accept(deps, input());
    withdrawAcceptance(deps, { acceptanceId: a.id, principal: USER });
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: a.id, principal: USER }),
      "INVALID_TRANSITION",
    );
  });

  it("rejects withdrawing a REJECT, a WITHDRAW or an unknown event", () => {
    const { deps, input } = setup();
    const r = reject(deps, input());
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: r.id, principal: USER }),
      "INVALID_TRANSITION",
    );
    const a = accept(deps, input());
    const w = withdrawAcceptance(deps, { acceptanceId: a.id, principal: USER });
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: w.id, principal: USER }),
      "INVALID_TRANSITION",
    );
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: ulid(777), principal: USER }),
      "NOT_FOUND",
    );
  });

  it("rejects withdrawing an ACCEPT that is no longer in force (superseded by a REJECT or a later ACCEPT)", () => {
    const { deps, input, scope } = setup();
    const a1 = accept(deps, input());
    reject(deps, input());
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: a1.id, principal: USER }),
      "INVALID_TRANSITION",
    );
    const a2 = accept(deps, input());
    const a3 = accept(deps, input());
    expectViolation(
      () => withdrawAcceptance(deps, { acceptanceId: a2.id, principal: USER }),
      "INVALID_TRANSITION",
    );
    withdrawAcceptance(deps, { acceptanceId: a3.id, principal: USER });
    expect(currentAcceptance(deps, scope(), USER.agentId).accepted).toBe(false);
  });
});

describe("exact scope matching", () => {
  it("matches the question identity as well as the version: an inconsistent scope matches nothing", () => {
    const { deps, inquiry, input, kind, v2 } = setup();
    accept(deps, input());
    const followUp = addQuestion(deps, { inquiryId: inquiry.id, text: "By whom?", origin: USER });
    const inconsistent = kindAssignmentScope({
      kindAssignmentId: kind.id,
      inquiryId: inquiry.id,
      questionId: followUp.question.id,
      questionVersionId: v2.id,
    });
    expect(currentAcceptance(deps, inconsistent, USER.agentId)).toEqual({
      accepted: false,
      latest: undefined,
    });
  });

  it("does not share acceptance across question versions", () => {
    const { deps, input, scope, v1 } = setup();
    accept(deps, input());
    expect(currentAcceptance(deps, scope(), USER.agentId).accepted).toBe(true);
    expect(
      currentAcceptance(deps, scope({ questionVersionId: v1.id }), USER.agentId).accepted,
    ).toBe(false);
  });

  it("does not share acceptance across questions in the same inquiry", () => {
    const { deps, inquiry, input, kind } = setup();
    accept(deps, input());
    const followUp = addQuestion(deps, { inquiryId: inquiry.id, text: "By whom?", origin: USER });
    const other = kindAssignmentScope({
      kindAssignmentId: kind.id,
      inquiryId: inquiry.id,
      questionId: followUp.question.id,
      questionVersionId: followUp.version.id,
    });
    expect(currentAcceptance(deps, other, USER.agentId).accepted).toBe(false);
  });

  it("does not share acceptance across records, and a WITHDRAW affects only its own scope", () => {
    const { deps, inquiry, proposition, input, scope } = setup();
    const second = assignKind(deps, {
      propositionId: proposition.id,
      inquiryId: inquiry.id,
      kind: "INTERPRETATION",
      origin: LLM,
    });
    const a1 = accept(deps, input());
    accept(deps, input({ target: { type: "KindAssignment", id: second.id } }));
    withdrawAcceptance(deps, { acceptanceId: a1.id, principal: USER });
    expect(currentAcceptance(deps, scope(), USER.agentId).accepted).toBe(false);
    expect(
      currentAcceptance(deps, scope({ kindAssignmentId: second.id }), USER.agentId).accepted,
    ).toBe(true);
  });

  it("ignores the display note when matching scope", () => {
    const { deps, input, scope } = setup();
    accept(deps, input({ note: "first" }));
    reject(deps, input({ note: "second" }));
    expect(acceptanceHistory(deps, scope(), USER.agentId)).toHaveLength(2);
  });
});

describe("KindAssignment integration", () => {
  it("lists decisions only for kind assignments recorded in the inquiry, excluding other inquiries and workspaces", () => {
    const { deps, inquiry, question, v2, kind } = setup();
    const otherInquiry = createInquiry(deps, {
      workspaceId: WS_A,
      objective: "Other",
      origin: USER,
    });
    const p = createProposition(deps, { workspaceId: WS_A, text: "P.", origin: USER });
    assignKind(deps, {
      propositionId: p.id,
      inquiryId: otherInquiry.id,
      kind: "FACT",
      origin: USER,
    });
    const foreignInquiry = createInquiry(deps, { workspaceId: WS_B, objective: "B", origin: USER });
    const fp = createProposition(deps, { workspaceId: WS_B, text: "B.", origin: USER });
    assignKind(deps, {
      propositionId: fp.id,
      inquiryId: foreignInquiry.id,
      kind: "FACT",
      origin: USER,
    });
    const q = {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: v2.id,
      principalAgentId: USER.agentId,
    };
    expect(kindAssignmentDecisions(deps, q).map((d) => d.kindAssignment.id)).toEqual([kind.id]);
  });

  it("requires the KindAssignment to exist before acceptance", () => {
    const { deps, input } = setup();
    expectViolation(
      () => accept(deps, input({ target: { type: "KindAssignment", id: ulid(888) } })),
      "NOT_FOUND",
    );
  });

  it("never modifies the KindAssignment, its origin or its kind", () => {
    const { deps, input, kind, proposition } = setup();
    const a = accept(deps, input());
    withdrawAcceptance(deps, { acceptanceId: a.id, principal: USER });
    accept(deps, input());
    expect(deps.store.get("KindAssignment", kind.id)).toEqual(kind);
    expect(deps.store.list("KindAssignment")).toEqual([kind]);
    expect(deps.store.get("Proposition", proposition.id)).toEqual(proposition);
  });

  it("traces several kind assignments independently, reporting accepted, rejected, withdrawn and undecided", () => {
    const { deps, inquiry, proposition, question, v2, kind, input } = setup();
    const k2 = assignKind(deps, {
      propositionId: proposition.id,
      inquiryId: inquiry.id,
      kind: "EVIDENCE",
      origin: USER,
    });
    const k3 = assignKind(deps, {
      propositionId: proposition.id,
      inquiryId: inquiry.id,
      kind: "INTERPRETATION",
      origin: LLM,
    });
    const k4 = assignKind(deps, {
      propositionId: proposition.id,
      inquiryId: inquiry.id,
      kind: "ASSUMPTION",
      origin: LLM,
    });
    accept(deps, input());
    reject(deps, input({ target: { type: "KindAssignment", id: k2.id } }));
    const a3 = accept(deps, input({ target: { type: "KindAssignment", id: k3.id } }));
    withdrawAcceptance(deps, { acceptanceId: a3.id, principal: USER });
    const q = {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: v2.id,
      principalAgentId: USER.agentId,
    };
    expect(kindAssignmentDecisions(deps, q).map((d) => [d.kindAssignment.id, d.state])).toEqual([
      [kind.id, "ACCEPT"],
      [k2.id, "REJECT"],
      [k3.id, "WITHDRAW"],
      [k4.id, "NONE"],
    ]);
    expect(acceptedKindAssignments(deps, q)).toEqual([kind]);
  });

  it("lists nothing as accepted for another question version, principal or inquiry", () => {
    const { deps, inquiry, question, v1, v2, input } = setup();
    accept(deps, input());
    const base = {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: v2.id,
      principalAgentId: USER.agentId,
    };
    expect(acceptedKindAssignments(deps, { ...base, questionVersionId: v1.id })).toEqual([]);
    expect(
      acceptedKindAssignments(deps, { ...base, principalAgentId: OTHER_USER.agentId }),
    ).toEqual([]);
    const other = createInquiry(deps, { workspaceId: WS_A, objective: "Other", origin: USER });
    expect(acceptedKindAssignments(deps, { ...base, inquiryId: other.id })).toEqual([]);
  });
});

describe("append-only history and atomicity", () => {
  it("never edits or deletes events; every decision stays in history in order", () => {
    const { deps, input, scope } = setup();
    const a1 = accept(deps, input());
    const r = reject(deps, input());
    const a2 = accept(deps, input());
    const w = withdrawAcceptance(deps, { acceptanceId: a2.id, principal: USER });
    expect(acceptanceHistory(deps, scope(), USER.agentId)).toEqual([a1, r, a2, w]);
    expect(deps.store.get("Acceptance", a1.id)).toEqual(a1);
    expect(() => deps.store.append({ ...a1, decision: "REJECT" })).toThrow(/append-only/);
  });

  it("writes nothing when a decision fails validation", () => {
    const { deps, input } = setup();
    const before = deps.store.size;
    expectViolation(() => accept(deps, input({ questionVersionId: ulid(777) })), "NOT_FOUND");
    expect(() => accept(deps, input({ note: "" }))).toThrow();
    expect(deps.store.size).toBe(before);
  });

  it("writes nothing when the injected ID already exists", () => {
    const base = setup();
    let calls = 0;
    const deps: TarkaDeps = {
      store: base.deps.store,
      newId: () => (calls++ === 0 ? base.kind.id : ulid(9999)),
      now: base.deps.now,
      grapheme: base.deps.grapheme,
    };
    const before = base.deps.store.size;
    expect(() => accept(deps, base.input())).toThrow(/append-only/);
    expect(base.deps.store.size).toBe(before);
    expect(base.deps.store.list("Acceptance")).toEqual([]);
  });

  it("is deterministic with injected IDs and clock", () => {
    const run = () => {
      const { deps, input } = setup();
      const a = accept(deps, input());
      reject(deps, input());
      return [a, deps.store.list("Acceptance")];
    };
    expect(run()).toEqual(run());
  });
});
