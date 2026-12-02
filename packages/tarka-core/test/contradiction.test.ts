import type { Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  Contradiction,
  contradictionsInvolving,
  createContradiction,
  createInference,
  createInquiry,
  createProposition,
  type Proposition,
  type RecordType,
  reviseProposition,
  type TarkaDeps,
  TarkaRuleViolation,
  type TarkaStore,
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
  const p: Proposition[] = ["ratified in 1648", "ratified in 1650", "never ratified"].map((t) =>
    createProposition(deps, { workspaceId: WS_A, text: `The treaty was ${t}.`, origin: USER }),
  );
  return { deps, p };
}

function at(p: Proposition[], i: number): Proposition {
  const x = p[i];
  if (x === undefined) throw new Error(`no proposition ${i}`);
  return x;
}

const BASIS = "Both state a single ratification year, and the years differ.";

describe("recording a Contradiction (ADR-0038 §2.5; DR-091)", () => {
  it("records a USER proposal with exact endpoints, basis and origin", () => {
    const { deps, p } = setup();
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    expect(c).toMatchObject({
      type: "Contradiction",
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    expect(deps.store.get("Contradiction", c.id)).toEqual(c);
  });

  it("records an LLM proposal that stays identifiable by its full origin", () => {
    const { deps, p } = setup();
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 2).id],
      basis: BASIS,
      origin: LLM,
    });
    expect(c.origin).toEqual(LLM);
    expect(deps.store.get("Contradiction", c.id)?.origin).toEqual(LLM);
  });

  it("keeps the basis exactly: no trimming, normalisation or interpretation", () => {
    const { deps, p } = setup();
    const nfd = `  Cafe${String.fromCodePoint(0x301)} vs. 1648 \n`;
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: nfd,
      origin: USER,
    });
    expect(c.basis).toBe(nfd);
    expect(deps.store.get("Contradiction", c.id)?.basis).toBe(nfd);
  });

  it("requires a basis on every Contradiction record", () => {
    const { deps, p } = setup();
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    const { basis: _basis, ...noBasis } = c;
    expect(Contradiction.safeParse(noBasis).success).toBe(false);
    expect(() => deps.store.append({ ...noBasis, id: ulid(4242) } as never)).toThrow();
  });

  it("rejects an empty or ill-formed basis, writing nothing", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    for (const basis of ["", `bad ${String.fromCharCode(0xd800)}`]) {
      expect(() =>
        createContradiction(deps, {
          propositionIds: [at(p, 0).id, at(p, 1).id],
          basis,
          origin: USER,
        }),
      ).toThrow();
    }
    expect(deps.store.size).toBe(before);
  });

  it("has no inquiry, status, truth, verdict, activation, acceptance or resolution field", () => {
    const { deps, p } = setup();
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    expect(Object.keys(c).sort()).toEqual([
      "basis",
      "createdAt",
      "id",
      "origin",
      "propositionIds",
      "type",
    ]);
    for (const field of [
      "inquiryId",
      "status",
      "truth",
      "falseProposition",
      "winner",
      "active",
      "accepted",
      "resolved",
      "mutuallyExclusive",
      "score",
    ]) {
      expect(Contradiction.safeParse({ ...c, [field]: ulid(5) }).success, field).toBe(false);
    }
  });
});

describe("endpoints", () => {
  it("rejects identical endpoints, writing nothing", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    expectViolation(
      () =>
        createContradiction(deps, {
          propositionIds: [at(p, 0).id, at(p, 0).id],
          basis: BASIS,
          origin: USER,
        }),
      "IDENTICAL_ENDPOINTS",
    );
    expect(
      Contradiction.safeParse({
        type: "Contradiction",
        id: ulid(1),
        propositionIds: [at(p, 0).id, at(p, 0).id],
        basis: BASIS,
        origin: USER,
        createdAt: "2026-11-30T09:00:00.000Z",
      }).success,
    ).toBe(false);
    expect(deps.store.size).toBe(before);
  });

  it("requires exactly two endpoints", () => {
    const { p } = setup();
    const base = {
      type: "Contradiction",
      id: ulid(1),
      basis: BASIS,
      origin: USER,
      createdAt: "2026-11-30T09:00:00.000Z",
    };
    expect(Contradiction.safeParse({ ...base, propositionIds: [at(p, 0).id] }).success).toBe(false);
    expect(
      Contradiction.safeParse({ ...base, propositionIds: [at(p, 0).id, at(p, 1).id, at(p, 2).id] })
        .success,
    ).toBe(false);
  });

  it("rejects a missing proposition in either position, writing nothing", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    for (const ids of [
      [ulid(777), at(p, 0).id],
      [at(p, 0).id, ulid(778)],
    ] as [Ulid, Ulid][]) {
      expectViolation(
        () => createContradiction(deps, { propositionIds: ids, basis: BASIS, origin: USER }),
        "NOT_FOUND",
      );
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects references to records that are not Propositions", () => {
    const { deps, p } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const inference = createInference(deps, {
      premisePropositionIds: [at(p, 0).id],
      derivedPropositionId: at(p, 1).id,
      method: "m",
      origin: USER,
    });
    for (const other of [inquiry.id, inference.id]) {
      expectViolation(
        () =>
          createContradiction(deps, {
            propositionIds: [at(p, 2).id, other],
            basis: BASIS,
            origin: USER,
          }),
        "NOT_FOUND",
      );
    }
  });

  it("rejects endpoints in different workspaces, in either order (DR-024)", () => {
    const { deps, p } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: "Other.", origin: USER });
    const before = deps.store.size;
    for (const ids of [
      [at(p, 0).id, foreign.id],
      [foreign.id, at(p, 0).id],
    ] as [Ulid, Ulid][]) {
      expectViolation(
        () => createContradiction(deps, { propositionIds: ids, basis: BASIS, origin: USER }),
        "WORKSPACE_MISMATCH",
      );
    }
    expect(deps.store.size).toBe(before);
  });

  it("keeps the supplied order without reordering, and records the reverse order as given", () => {
    const { deps, p } = setup();
    const [a, b] = [at(p, 0).id, at(p, 1).id].sort().reverse() as [Ulid, Ulid];
    const forward = createContradiction(deps, {
      propositionIds: [a, b],
      basis: BASIS,
      origin: USER,
    });
    const reverse = createContradiction(deps, {
      propositionIds: [b, a],
      basis: BASIS,
      origin: USER,
    });
    expect(forward.propositionIds).toEqual([a, b]);
    expect(reverse.propositionIds).toEqual([b, a]);
  });

  it("permits duplicate contradictions between the same pair (no deduplication rule)", () => {
    const { deps, p } = setup();
    const ids: [Ulid, Ulid] = [at(p, 0).id, at(p, 1).id];
    const c1 = createContradiction(deps, { propositionIds: ids, basis: BASIS, origin: USER });
    const c2 = createContradiction(deps, { propositionIds: ids, basis: BASIS, origin: LLM });
    const c3 = createContradiction(deps, {
      propositionIds: [ids[1], ids[0]],
      basis: BASIS,
      origin: USER,
    });
    expect(new Set([c1.id, c2.id, c3.id]).size).toBe(3);
    expect(deps.store.list("Contradiction")).toHaveLength(3);
  });

  it("finds a proposition in either endpoint position", () => {
    const { deps, p } = setup();
    const c1 = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    const c2 = createContradiction(deps, {
      propositionIds: [at(p, 2).id, at(p, 0).id],
      basis: BASIS,
      origin: USER,
    });
    const c3 = createContradiction(deps, {
      propositionIds: [at(p, 1).id, at(p, 2).id],
      basis: BASIS,
      origin: USER,
    });
    expect(contradictionsInvolving(deps, at(p, 0).id)).toEqual([c1, c2]);
    expect(contradictionsInvolving(deps, at(p, 1).id)).toEqual([c1, c3]);
    expect(contradictionsInvolving(deps, at(p, 2).id)).toEqual([c2, c3]);
    expect(contradictionsInvolving(deps, ulid(999))).toEqual([]);
  });
});

describe("append-only and atomic", () => {
  it("never edits a recorded contradiction", () => {
    const { deps, p } = setup();
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    expect(() => deps.store.append({ ...c, basis: "rewritten" })).toThrow(/append-only/);
    expect(deps.store.get("Contradiction", c.id)).toEqual(c);
  });

  it("writes nothing when the injected ID already exists", () => {
    const { deps, p } = setup();
    const clash: TarkaDeps = { ...deps, newId: () => at(p, 0).id };
    const before = deps.store.size;
    expect(() =>
      createContradiction(clash, {
        propositionIds: [at(p, 0).id, at(p, 1).id],
        basis: BASIS,
        origin: USER,
      }),
    ).toThrow(/append-only/);
    expect(deps.store.size).toBe(before);
  });

  it("does not let the caller change the recorded endpoints afterwards", () => {
    const { deps, p } = setup();
    const ids: [Ulid, Ulid] = [at(p, 0).id, at(p, 1).id];
    const c = createContradiction(deps, { propositionIds: ids, basis: BASIS, origin: USER });
    ids[0] = at(p, 2).id;
    expect(deps.store.get("Contradiction", c.id)?.propositionIds).toEqual([
      at(p, 0).id,
      at(p, 1).id,
    ]);
  });

  it("is deterministic with injected IDs and clock", () => {
    const run = () => {
      const { deps, p } = setup();
      return createContradiction(deps, {
        propositionIds: [at(p, 0).id, at(p, 1).id],
        basis: BASIS,
        origin: LLM,
      });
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

  it("reads only the two propositions: no kind, role, acceptance or inference is read or evaluated", () => {
    const { deps, p } = setup();
    const spy = spying(deps.store);
    createContradiction(
      { ...deps, store: spy.store },
      { propositionIds: [at(p, 0).id, at(p, 1).id], basis: BASIS, origin: LLM },
    );
    expect(spy.reads).toEqual(["Proposition", "Proposition"]);
  });

  it("changes no proposition, kind, role or acceptance: nothing becomes false, rejected or re-classified", () => {
    const { deps, p } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const kind = assignKind(deps, {
      propositionId: at(p, 0).id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: USER,
    });
    assignKind(deps, {
      propositionId: at(p, 1).id,
      inquiryId: inquiry.id,
      kind: "EVIDENCE",
      origin: LLM,
    });
    assignClaimRole(deps, { inquiryId: inquiry.id, propositionId: at(p, 0).id, origin: USER });
    accept(deps, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: version.id,
      use: "KIND_ASSIGNMENT",
      target: { type: "KindAssignment", id: kind.id },
      principal: USER,
    });
    const before = {
      propositions: deps.store.list("Proposition"),
      kinds: deps.store.list("KindAssignment"),
      roles: deps.store.list("ClaimRole"),
      acceptances: deps.store.list("Acceptance"),
    };
    createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: LLM,
    });
    expect(deps.store.list("Proposition")).toEqual(before.propositions);
    expect(deps.store.list("KindAssignment")).toEqual(before.kinds);
    expect(deps.store.list("ClaimRole")).toEqual(before.roles);
    expect(deps.store.list("Acceptance")).toEqual(before.acceptances);
  });

  it("is never activated: CONTRADICTION acceptance is not enabled, so even a USER cannot accept it", () => {
    const { deps, p } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const c = createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: LLM,
    });
    expectViolation(
      () =>
        accept(deps, {
          inquiryId: inquiry.id,
          questionId: question.id,
          questionVersionId: version.id,
          use: "CONTRADICTION",
          target: { type: "Contradiction", id: c.id },
          principal: USER,
        }),
      "USE_NOT_ENABLED",
    );
    expect(deps.store.list("Acceptance")).toEqual([]);
  });

  it("detects nothing: propositions with conflicting text create no contradiction unless one is recorded", () => {
    const { deps } = setup();
    expect(deps.store.list("Contradiction")).toEqual([]);
  });

  it("applies no Inference acyclicity: contradictions may form cycles and never block inferences", () => {
    const { deps, p } = setup();
    createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    createContradiction(deps, {
      propositionIds: [at(p, 1).id, at(p, 2).id],
      basis: BASIS,
      origin: USER,
    });
    createContradiction(deps, {
      propositionIds: [at(p, 2).id, at(p, 0).id],
      basis: BASIS,
      origin: USER,
    });
    createInference(deps, {
      premisePropositionIds: [at(p, 0).id],
      derivedPropositionId: at(p, 1).id,
      method: "m",
      origin: USER,
    });
    createContradiction(deps, {
      propositionIds: [at(p, 1).id, at(p, 0).id],
      basis: BASIS,
      origin: USER,
    });
    expect(deps.store.list("Contradiction")).toHaveLength(4);
  });

  it("does not carry to a revised proposition (ADR-0036 §2.3)", () => {
    const { deps, p } = setup();
    createContradiction(deps, {
      propositionIds: [at(p, 0).id, at(p, 1).id],
      basis: BASIS,
      origin: USER,
    });
    const revised = reviseProposition(deps, {
      revises: at(p, 1).id,
      text: "The treaty was ratified in 1651.",
      origin: USER,
    });
    expect(contradictionsInvolving(deps, revised.id)).toEqual([]);
  });
});
