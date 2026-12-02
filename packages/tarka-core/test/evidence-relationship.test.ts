import { describe, expect, it } from "vitest";
import {
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  createEvidenceRelationship,
  createInquiry,
  createProposition,
  type EvidencePolarity,
  EvidenceRelationship,
  evidenceRelationshipsFrom,
  evidenceRelationshipsTo,
  kindAssignmentDecisions,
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
  const source = createProposition(deps, {
    workspaceId: WS_A,
    text: "The ratification record states the treaty was ratified in 1648.",
    origin: LLM,
  });
  const target = createProposition(deps, {
    workspaceId: WS_A,
    text: "The treaty was ratified in 1648.",
    origin: USER,
  });
  return { deps, source, target };
}

describe("recording an EvidenceRelationship (DR-090 Stage 1)", () => {
  it("records SUPPORTS and CONTRADICTS between two propositions of one workspace", () => {
    const { deps, source, target } = setup();
    for (const polarity of ["SUPPORTS", "CONTRADICTS"] as const) {
      const r = createEvidenceRelationship(deps, {
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity,
        origin: LLM,
      });
      expect(r).toMatchObject({
        type: "EvidenceRelationship",
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity,
      });
    }
    expect(evidenceRelationshipsTo(deps, target.id).map((r) => r.polarity)).toEqual([
      "SUPPORTS",
      "CONTRADICTS",
    ]);
    expect(evidenceRelationshipsFrom(deps, source.id)).toHaveLength(2);
    expect(evidenceRelationshipsFrom(deps, target.id)).toEqual([]);
  });

  it("preserves origin and provenance exactly, for USER and LLM origins", () => {
    const { deps, source, target } = setup();
    const byLlm = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: LLM,
    });
    const byUser = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    expect(byLlm.origin).toEqual(LLM);
    expect(byUser.origin).toEqual(USER);
    expect(byLlm.createdAt).not.toBe(byUser.createdAt);
    expect(deps.store.get("EvidenceRelationship", byLlm.id)).toEqual(byLlm);
  });

  it("has no inquiry field and no acceptance, verification, eligibility, sufficiency or status field", () => {
    const { deps, source, target } = setup();
    const r = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    expect(Object.keys(r).sort()).toEqual([
      "createdAt",
      "id",
      "origin",
      "polarity",
      "sourcePropositionId",
      "targetPropositionId",
      "type",
    ]);
    for (const field of [
      "inquiryId",
      "questionId",
      "accepted",
      "verified",
      "eligible",
      "sufficient",
      "status",
      "strength",
    ]) {
      expect(EvidenceRelationship.safeParse({ ...r, [field]: ulid(5) }).success, field).toBe(false);
    }
  });

  it("rejects a missing source or target proposition, writing nothing", () => {
    const { deps, source, target } = setup();
    const before = deps.store.size;
    expectViolation(
      () =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: ulid(777),
          targetPropositionId: target.id,
          polarity: "SUPPORTS",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expectViolation(
      () =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: source.id,
          targetPropositionId: ulid(778),
          polarity: "SUPPORTS",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expect(deps.store.size).toBe(before);
  });

  it("rejects an endpoint that exists but is not a Proposition", () => {
    const { deps, target } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    expectViolation(
      () =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: inquiry.id,
          targetPropositionId: target.id,
          polarity: "SUPPORTS",
          origin: USER,
        }),
      "NOT_FOUND",
    );
  });

  it("rejects endpoints in different workspaces, in either direction (DR-024)", () => {
    const { deps, source, target } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: "Other.", origin: USER });
    const before = deps.store.size;
    expectViolation(
      () =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: source.id,
          targetPropositionId: foreign.id,
          polarity: "SUPPORTS",
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expectViolation(
      () =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: foreign.id,
          targetPropositionId: target.id,
          polarity: "CONTRADICTS",
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expect(deps.store.size).toBe(before);
  });

  it("rejects any polarity other than SUPPORTS or CONTRADICTS, writing nothing", () => {
    const { deps, source, target } = setup();
    const before = deps.store.size;
    for (const polarity of ["SUPPORTED", "QUALIFIES", "NEUTRAL", "supports", ""]) {
      expect(() =>
        createEvidenceRelationship(deps, {
          sourcePropositionId: source.id,
          targetPropositionId: target.id,
          polarity: polarity as EvidencePolarity,
          origin: USER,
        }),
      ).toThrow();
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects an incomplete origin, writing nothing", () => {
    const { deps, source, target } = setup();
    const before = deps.store.size;
    expect(() =>
      createEvidenceRelationship(deps, {
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity: "SUPPORTS",
        origin: { actorType: "LLM", agentId: ulid(9) } as never,
      }),
    ).toThrow();
    expect(deps.store.size).toBe(before);
  });
});

describe("append-only and atomic", () => {
  it("never edits a recorded relationship: a different polarity is a new record", () => {
    const { deps, source, target } = setup();
    const r1 = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: LLM,
    });
    expect(() => deps.store.append({ ...r1, polarity: "CONTRADICTS" })).toThrow(/append-only/);
    const r2 = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "CONTRADICTS",
      origin: USER,
    });
    expect(r2.id).not.toBe(r1.id);
    expect(deps.store.get("EvidenceRelationship", r1.id)).toEqual(r1);
    expect(evidenceRelationshipsTo(deps, target.id)).toEqual([r1, r2]);
  });

  it("writes nothing when the injected ID already exists", () => {
    const { deps, source, target } = setup();
    const clash: TarkaDeps = { ...deps, newId: () => source.id };
    const before = deps.store.size;
    expect(() =>
      createEvidenceRelationship(clash, {
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity: "SUPPORTS",
        origin: USER,
      }),
    ).toThrow(/append-only/);
    expect(deps.store.size).toBe(before);
    expect(deps.store.list("EvidenceRelationship")).toEqual([]);
  });

  it("does not alter either endpoint, and is not carried to a revised proposition (ADR-0036 §2.3)", () => {
    const { deps, source, target } = setup();
    createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    expect(deps.store.get("Proposition", source.id)).toEqual(source);
    expect(deps.store.get("Proposition", target.id)).toEqual(target);
    const revised = reviseProposition(deps, {
      revises: target.id,
      text: "The treaty was ratified in October 1648.",
      origin: USER,
    });
    expect(evidenceRelationshipsTo(deps, revised.id)).toEqual([]);
  });

  it("is deterministic with injected IDs and clock", () => {
    const run = () => {
      const { deps, source, target } = setup();
      return createEvidenceRelationship(deps, {
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity: "CONTRADICTS",
        origin: LLM,
      });
    };
    expect(run()).toEqual(run());
  });
});

describe("independence from inquiry-specific records (ADR-0036 §2.1; ADR-0041 §2.1)", () => {
  /** Wraps a store and records every record type read through it. */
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

  it("records a relationship between propositions with roles and kinds in different inquiries", () => {
    const { deps, source, target } = setup();
    const inquiryA = createInquiry(deps, { workspaceId: WS_A, objective: "A", origin: USER });
    const inquiryB = createInquiry(deps, { workspaceId: WS_A, objective: "B", origin: USER });
    assignKind(deps, {
      propositionId: source.id,
      inquiryId: inquiryA.id,
      kind: "EVIDENCE",
      origin: LLM,
    });
    assignKind(deps, {
      propositionId: target.id,
      inquiryId: inquiryB.id,
      kind: "FACT",
      origin: USER,
    });
    assignClaimRole(deps, { inquiryId: inquiryB.id, propositionId: target.id, origin: USER });
    const r = createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    expect(r.polarity).toBe("SUPPORTS");
  });

  it("does not require an EVIDENCE KindAssignment: a source with no kind, or only a FACT kind, is recordable", () => {
    const { deps, source, target } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "A", origin: USER });
    createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    assignKind(deps, {
      propositionId: source.id,
      inquiryId: inquiry.id,
      kind: "FACT",
      origin: USER,
    });
    createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "CONTRADICTS",
      origin: USER,
    });
    expect(evidenceRelationshipsFrom(deps, source.id)).toHaveLength(2);
  });

  it("reads only the two propositions: no KindAssignment, ClaimRole or Acceptance is read or evaluated", () => {
    const { deps, source, target } = setup();
    const spy = spying(deps.store);
    createEvidenceRelationship(
      { ...deps, store: spy.store },
      {
        sourcePropositionId: source.id,
        targetPropositionId: target.id,
        polarity: "SUPPORTS",
        origin: USER,
      },
    );
    expect(spy.reads).toEqual(["Proposition", "Proposition"]);
  });

  it("copies, transfers or creates no acceptance, kind or role, and leaves existing acceptances unchanged", () => {
    const { deps, source, target } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "A", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const kind = assignKind(deps, {
      propositionId: source.id,
      inquiryId: inquiry.id,
      kind: "EVIDENCE",
      origin: LLM,
    });
    accept(deps, {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: version.id,
      use: "KIND_ASSIGNMENT",
      target: { type: "KindAssignment", id: kind.id },
      principal: USER,
    });
    const snapshot = {
      acceptances: deps.store.list("Acceptance"),
      kinds: deps.store.list("KindAssignment"),
      roles: deps.store.list("ClaimRole"),
    };
    createEvidenceRelationship(deps, {
      sourcePropositionId: source.id,
      targetPropositionId: target.id,
      polarity: "SUPPORTS",
      origin: USER,
    });
    expect(deps.store.list("Acceptance")).toEqual(snapshot.acceptances);
    expect(deps.store.list("KindAssignment")).toEqual(snapshot.kinds);
    expect(deps.store.list("ClaimRole")).toEqual(snapshot.roles);
    const q = {
      inquiryId: inquiry.id,
      questionId: question.id,
      questionVersionId: version.id,
      principalAgentId: USER.agentId,
    };
    expect(kindAssignmentDecisions(deps, q).map((d) => d.state)).toEqual(["ACCEPT"]);
  });
});
