import type { Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  accept,
  addQuestion,
  assignKind,
  createEvidenceRelationship,
  createInference,
  createInquiry,
  createProposition,
  Inference,
  inferencesDeriving,
  inferencesUsingPremise,
  type Proposition,
  type RecordType,
  reviseProposition,
  type TarkaDeps,
  TarkaRuleViolation,
  type TarkaStore,
  type TarkaViolationCode,
  wouldCreateInferenceCycle,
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

/** Five propositions p[0] … p[4] in WS_A. */
function setup() {
  const deps = testDeps();
  const p: Proposition[] = ["A", "B", "C", "D", "E"].map((t) =>
    createProposition(deps, { workspaceId: WS_A, text: `Proposition ${t}.`, origin: USER }),
  );
  const infer = (premises: Proposition[], derived: Proposition, origin = USER) =>
    createInference(deps, {
      premisePropositionIds: premises.map((x) => x.id),
      derivedPropositionId: derived.id,
      method: "natural-language step",
      origin,
    });
  return { deps, p, infer };
}

function at(p: Proposition[], i: number): Proposition {
  const x = p[i];
  if (x === undefined) throw new Error(`no proposition ${i}`);
  return x;
}

describe("recording an Inference (ADR-0038 §2.4)", () => {
  it("records ordered premises, one derived proposition, method and origin exactly", () => {
    const { deps, p } = setup();
    const inference = createInference(deps, {
      premisePropositionIds: [at(p, 2).id, at(p, 0).id, at(p, 1).id],
      derivedPropositionId: at(p, 3).id,
      method: "If the treaty was signed and ratified, it entered into force.",
      origin: LLM,
    });
    expect(inference).toMatchObject({
      type: "Inference",
      premisePropositionIds: [at(p, 2).id, at(p, 0).id, at(p, 1).id],
      derivedPropositionId: at(p, 3).id,
      method: "If the treaty was signed and ratified, it entered into force.",
      origin: LLM,
    });
    expect(deps.store.get("Inference", inference.id)).toEqual(inference);
    expect(inferencesDeriving(deps, at(p, 3).id)).toEqual([inference]);
    expect(inferencesUsingPremise(deps, at(p, 0).id)).toEqual([inference]);
    expect(inferencesUsingPremise(deps, at(p, 3).id)).toEqual([]);
  });

  it("keeps the method text exactly and requires it", () => {
    const { deps, p } = setup();
    const i = createInference(deps, {
      premisePropositionIds: [at(p, 0).id],
      derivedPropositionId: at(p, 1).id,
      method: "  spaced  ",
      origin: USER,
    });
    expect(i.method).toBe("  spaced  ");
    expect(() =>
      createInference(deps, {
        premisePropositionIds: [at(p, 0).id],
        derivedPropositionId: at(p, 2).id,
        method: "",
        origin: USER,
      }),
    ).toThrow();
  });

  it("requires at least one premise", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    expect(() =>
      createInference(deps, {
        premisePropositionIds: [],
        derivedPropositionId: at(p, 0).id,
        method: "m",
        origin: USER,
      }),
    ).toThrow();
    expect(deps.store.size).toBe(before);
  });

  it("allows several inferences deriving the same proposition and one premise in several inferences", () => {
    const { deps, p, infer } = setup();
    infer([at(p, 0)], at(p, 2));
    infer([at(p, 1)], at(p, 2));
    infer([at(p, 0)], at(p, 3));
    expect(inferencesDeriving(deps, at(p, 2).id)).toHaveLength(2);
    expect(inferencesUsingPremise(deps, at(p, 0).id)).toHaveLength(2);
  });

  it("has no truth, status, INFERRED, confidence, acceptance or inquiry field", () => {
    const { p, infer } = setup();
    const i = infer([at(p, 0)], at(p, 1));
    expect(Object.keys(i).sort()).toEqual([
      "createdAt",
      "derivedPropositionId",
      "id",
      "method",
      "origin",
      "premisePropositionIds",
      "type",
    ]);
    for (const field of [
      "status",
      "inferred",
      "truth",
      "valid",
      "confidence",
      "probability",
      "strength",
      "accepted",
      "inquiryId",
    ]) {
      expect(Inference.safeParse({ ...i, [field]: ulid(5) }).success, field).toBe(false);
    }
  });
});

describe("references and workspace", () => {
  it("rejects a missing derived proposition or a missing premise, writing nothing", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    expectViolation(
      () =>
        createInference(deps, {
          premisePropositionIds: [at(p, 0).id],
          derivedPropositionId: ulid(777),
          method: "m",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        createInference(deps, {
          premisePropositionIds: [at(p, 0).id, ulid(778)],
          derivedPropositionId: at(p, 1).id,
          method: "m",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expect(deps.store.size).toBe(before);
  });

  it("rejects references to records that are not Propositions", () => {
    const { deps, p, infer } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const earlier = infer([at(p, 0)], at(p, 1));
    expectViolation(
      () =>
        createInference(deps, {
          premisePropositionIds: [inquiry.id],
          derivedPropositionId: at(p, 2).id,
          method: "m",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        createInference(deps, {
          premisePropositionIds: [at(p, 0).id],
          derivedPropositionId: earlier.id,
          method: "m",
          origin: USER,
        }),
      "NOT_FOUND",
    );
  });

  it("rejects a premise from another workspace, in any position (DR-024)", () => {
    const { deps, p } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: "Other.", origin: USER });
    const before = deps.store.size;
    for (const premises of [[foreign.id], [at(p, 0).id, foreign.id], [foreign.id, at(p, 0).id]]) {
      expectViolation(
        () =>
          createInference(deps, {
            premisePropositionIds: premises,
            derivedPropositionId: at(p, 1).id,
            method: "m",
            origin: USER,
          }),
        "WORKSPACE_MISMATCH",
      );
    }
    expectViolation(
      () =>
        createInference(deps, {
          premisePropositionIds: [at(p, 0).id],
          derivedPropositionId: foreign.id,
          method: "m",
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expect(deps.store.size).toBe(before);
  });
});

describe("acyclic inference dependencies", () => {
  it("rejects a self-referential inference (the derived proposition is a premise)", () => {
    const { deps, p, infer } = setup();
    expectViolation(() => infer([at(p, 0)], at(p, 0)), "INFERENCE_CYCLE");
    expectViolation(() => infer([at(p, 1), at(p, 0)], at(p, 0)), "INFERENCE_CYCLE");
    expect(deps.store.list("Inference")).toEqual([]);
  });

  it("rejects a direct cycle: A → B then B → A", () => {
    const { deps, p, infer } = setup();
    infer([at(p, 0)], at(p, 1));
    expectViolation(() => infer([at(p, 1)], at(p, 0)), "INFERENCE_CYCLE");
    expect(deps.store.list("Inference")).toHaveLength(1);
  });

  it("rejects an indirect cycle: A → B → C → D, then D → A", () => {
    const { deps, p, infer } = setup();
    infer([at(p, 0)], at(p, 1));
    infer([at(p, 1)], at(p, 2));
    infer([at(p, 2)], at(p, 3));
    expectViolation(() => infer([at(p, 3)], at(p, 0)), "INFERENCE_CYCLE");
    expectViolation(() => infer([at(p, 4), at(p, 2)], at(p, 1)), "INFERENCE_CYCLE");
    expect(deps.store.list("Inference")).toHaveLength(3);
  });

  it("detects a cycle through a branch with several premises", () => {
    const { p, infer } = setup();
    infer([at(p, 0), at(p, 1)], at(p, 2));
    infer([at(p, 4), at(p, 2)], at(p, 3));
    expectViolation(() => infer([at(p, 3)], at(p, 1)), "INFERENCE_CYCLE");
  });

  it("accepts valid acyclic chains and diamonds", () => {
    const { deps, p, infer } = setup();
    infer([at(p, 0)], at(p, 1));
    infer([at(p, 0)], at(p, 2));
    infer([at(p, 1), at(p, 2)], at(p, 3));
    infer([at(p, 3)], at(p, 4));
    infer([at(p, 0), at(p, 3)], at(p, 4));
    expect(deps.store.list("Inference")).toHaveLength(5);
    expect(wouldCreateInferenceCycle(deps, [at(p, 4).id], at(p, 0).id)).toBe(true);
    expect(wouldCreateInferenceCycle(deps, [at(p, 0).id], at(p, 4).id)).toBe(false);
  });

  it("does not apply acyclicity to other relationships: an EvidenceRelationship never blocks an Inference", () => {
    const { deps, p, infer } = setup();
    createEvidenceRelationship(deps, {
      sourcePropositionId: at(p, 1).id,
      targetPropositionId: at(p, 0).id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    infer([at(p, 0)], at(p, 1));
    createEvidenceRelationship(deps, {
      sourcePropositionId: at(p, 1).id,
      targetPropositionId: at(p, 0).id,
      polarity: "CONTRADICTS",
      origin: USER,
    });
    expect(deps.store.list("Inference")).toHaveLength(1);
  });

  it("treats a revision as a new proposition: no inference dependency transfers (ADR-0036 §2.3)", () => {
    const { deps, p, infer } = setup();
    infer([at(p, 0)], at(p, 1));
    const revised = reviseProposition(deps, {
      revises: at(p, 1).id,
      text: "Proposition B, revised.",
      origin: USER,
    });
    expect(inferencesDeriving(deps, revised.id)).toEqual([]);
    infer([revised], at(p, 0));
    expect(deps.store.list("Inference")).toHaveLength(2);
  });
});

describe("append-only and atomic", () => {
  it("never edits a recorded inference", () => {
    const { deps, p, infer } = setup();
    const i = infer([at(p, 0)], at(p, 1));
    expect(() => deps.store.append({ ...i, method: "rewritten" })).toThrow(/append-only/);
    expect(deps.store.get("Inference", i.id)).toEqual(i);
  });

  it("writes nothing when the injected ID already exists", () => {
    const { deps, p } = setup();
    const clash: TarkaDeps = { ...deps, newId: () => at(p, 0).id };
    const before = deps.store.size;
    expect(() =>
      createInference(clash, {
        premisePropositionIds: [at(p, 0).id],
        derivedPropositionId: at(p, 1).id,
        method: "m",
        origin: USER,
      }),
    ).toThrow(/append-only/);
    expect(deps.store.size).toBe(before);
  });

  it("does not let the caller mutate the recorded premise order afterwards", () => {
    const { deps, p } = setup();
    const premises: Ulid[] = [at(p, 0).id, at(p, 1).id];
    const i = createInference(deps, {
      premisePropositionIds: premises,
      derivedPropositionId: at(p, 2).id,
      method: "m",
      origin: USER,
    });
    premises.reverse();
    expect(deps.store.get("Inference", i.id)?.premisePropositionIds).toEqual([
      at(p, 0).id,
      at(p, 1).id,
    ]);
  });

  it("is deterministic with injected IDs and clock", () => {
    const run = () => {
      const { p, infer } = setup();
      return infer([at(p, 0), at(p, 1)], at(p, 2), LLM);
    };
    expect(run()).toEqual(run());
  });
});

describe("governance boundaries", () => {
  function spying(store: TarkaStore): { store: TarkaStore; reads: RecordType[] } {
    const reads: RecordType[] = [];
    return {
      reads,
      store: {
        append: (r) => store.append(r),
        appendAll: (rs) => store.appendAll(rs),
        get: (type, id) => {
          reads.push(type);
          return store.get(type, id);
        },
        list: (type) => {
          reads.push(type);
          return store.list(type);
        },
      },
    };
  }

  it("reads only Propositions and Inferences: no kind, role or acceptance is read or evaluated", () => {
    const { deps, p } = setup();
    const spy = spying(deps.store);
    createInference(
      { ...deps, store: spy.store },
      {
        premisePropositionIds: [at(p, 0).id, at(p, 1).id],
        derivedPropositionId: at(p, 2).id,
        method: "m",
        origin: USER,
      },
    );
    expect(new Set(spy.reads)).toEqual(new Set(["Proposition", "Inference"]));
  });

  it("assigns no kind (no INFERENCE kind, nothing INFERRED) and creates no acceptance", () => {
    const { deps, p } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "q?",
      origin: USER,
    });
    const kind = assignKind(deps, {
      propositionId: at(p, 0).id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: USER,
    });
    accept(deps, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: version.id,
      use: "KIND_ASSIGNMENT",
      target: { type: "KindAssignment", id: kind.id },
      principal: USER,
    });
    const before = {
      kinds: deps.store.list("KindAssignment"),
      acceptances: deps.store.list("Acceptance"),
      roles: deps.store.list("ClaimRole"),
      propositions: deps.store.list("Proposition"),
    };
    createInference(deps, {
      premisePropositionIds: [at(p, 0).id],
      derivedPropositionId: at(p, 1).id,
      method: "m",
      origin: LLM,
    });
    expect(deps.store.list("KindAssignment")).toEqual(before.kinds);
    expect(deps.store.list("Acceptance")).toEqual(before.acceptances);
    expect(deps.store.list("ClaimRole")).toEqual(before.roles);
    expect(deps.store.list("Proposition")).toEqual(before.propositions);
  });

  it("an LLM-proposed inference cannot be accepted: the INFERENCE use is not enabled", () => {
    const { deps, p, infer } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "q?",
      origin: USER,
    });
    const i = infer([at(p, 0)], at(p, 1), LLM);
    expectViolation(
      () =>
        accept(deps, {
          inquiryId: inquiry.id,
          questionId: question.id,
          questionVersionId: version.id,
          use: "INFERENCE",
          target: { type: "Inference", id: i.id },
          principal: USER,
        }),
      "USE_NOT_ENABLED",
    );
    expect(deps.store.list("Acceptance")).toEqual([]);
  });
});
