import { describe, expect, it } from "vitest";
import {
  Argument,
  accept,
  addQuestion,
  argumentsFor,
  assignKind,
  Counterargument,
  counterargumentsAgainst,
  createArgument,
  createContradiction,
  createCounterargument,
  createEvidenceRelationship,
  createInference,
  createInquiry,
  createProposition,
  type GroupingComponent,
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

function at(p: Proposition[], i: number): Proposition {
  const x = p[i];
  if (x === undefined) throw new Error(`no proposition ${i}`);
  return x;
}

/** WS_A: propositions p0…p3, an evidence relationship p0 → p2, an inference p1 → p2, an argument for p2. */
function setup() {
  const deps = testDeps();
  const p = ["Record says 1648", "Signed in 1648", "Ratified in 1648", "Ratified in 1650"].map(
    (t) => createProposition(deps, { workspaceId: WS_A, text: `${t}.`, origin: USER }),
  );
  const rel = createEvidenceRelationship(deps, {
    sourcePropositionId: at(p, 0).id,
    targetPropositionId: at(p, 2).id,
    polarity: "SUPPORTS",
    origin: LLM,
  });
  const inf = createInference(deps, {
    premisePropositionIds: [at(p, 1).id],
    derivedPropositionId: at(p, 2).id,
    method: "m",
    origin: USER,
  });
  const components: GroupingComponent[] = [
    { type: "EvidenceRelationship", id: rel.id },
    { type: "Inference", id: inf.id },
    { type: "Proposition", id: at(p, 1).id },
  ];
  const arg = createArgument(deps, { targetPropositionId: at(p, 2).id, components, origin: USER });
  // A foreign-workspace set of records of every component and target type.
  const f = ["F0", "F1", "F2"].map((t) =>
    createProposition(deps, { workspaceId: WS_B, text: `${t}.`, origin: USER }),
  );
  const fRel = createEvidenceRelationship(deps, {
    sourcePropositionId: at(f, 0).id,
    targetPropositionId: at(f, 1).id,
    polarity: "CONTRADICTS",
    origin: USER,
  });
  const fInf = createInference(deps, {
    premisePropositionIds: [at(f, 0).id],
    derivedPropositionId: at(f, 2).id,
    method: "m",
    origin: USER,
  });
  const fArg = createArgument(deps, {
    targetPropositionId: at(f, 1).id,
    components: [{ type: "Proposition", id: at(f, 0).id }],
    origin: USER,
  });
  return { deps, p, rel, inf, arg, components, f, fRel, fInf, fArg };
}

describe("Argument", () => {
  it("records a target proposition and components of every permitted type, in order, with origin", () => {
    const { deps, p, arg, components } = setup();
    expect(arg).toMatchObject({
      type: "Argument",
      targetPropositionId: at(p, 2).id,
      components,
      origin: USER,
    });
    expect(deps.store.get("Argument", arg.id)).toEqual(arg);
    expect(argumentsFor(deps, at(p, 2).id)).toEqual([arg]);
    expect(argumentsFor(deps, at(p, 3).id)).toEqual([]);
  });

  it("records an LLM-originated Argument with its full origin and no separate author", () => {
    const { deps, p } = setup();
    const a = createArgument(deps, {
      targetPropositionId: at(p, 3).id,
      components: [{ type: "Proposition", id: at(p, 0).id }],
      origin: LLM,
    });
    expect(a.origin).toEqual(LLM);
    expect(Object.keys(a).sort()).toEqual([
      "components",
      "createdAt",
      "id",
      "origin",
      "targetPropositionId",
      "type",
    ]);
    expect(Argument.safeParse({ ...a, author: ulid(5) }).success).toBe(false);
  });

  it("keeps exact order and multiplicity, including repeats", () => {
    const { deps, p, rel, inf } = setup();
    const components: GroupingComponent[] = [
      { type: "Inference", id: inf.id },
      { type: "Proposition", id: at(p, 0).id },
      { type: "Inference", id: inf.id },
      { type: "EvidenceRelationship", id: rel.id },
      { type: "Proposition", id: at(p, 0).id },
    ];
    const a = createArgument(deps, { targetPropositionId: at(p, 3).id, components, origin: USER });
    expect(a.components).toEqual(components);
    expect(deps.store.get("Argument", a.id)?.components).toEqual(components);
  });

  it("requires at least one component, writing nothing", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    expect(() =>
      createArgument(deps, { targetPropositionId: at(p, 2).id, components: [], origin: USER }),
    ).toThrow();
    expect(deps.store.size).toBe(before);
  });

  it("rejects unsupported component types, including other groupings", () => {
    const { deps, p, arg } = setup();
    const contradiction = createContradiction(deps, {
      propositionIds: [at(p, 2).id, at(p, 3).id],
      basis: "b",
      origin: USER,
    });
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const before = deps.store.size;
    for (const component of [
      { type: "Argument", id: arg.id },
      { type: "Counterargument", id: ulid(5) },
      { type: "Contradiction", id: contradiction.id },
      { type: "Inquiry", id: inquiry.id },
      { type: "KindAssignment", id: ulid(6) },
    ]) {
      expect(
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [component as GroupingComponent],
            origin: USER,
          }),
        component.type,
      ).toThrow();
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects a missing target or component, or a reference whose declared type does not match, writing nothing", () => {
    const { deps, p, rel, inf } = setup();
    const before = deps.store.size;
    const cases: [string, () => unknown][] = [
      [
        "missing target",
        () =>
          createArgument(deps, {
            targetPropositionId: ulid(777),
            components: [{ type: "Proposition", id: at(p, 0).id }],
            origin: USER,
          }),
      ],
      [
        "target not a Proposition",
        () =>
          createArgument(deps, {
            targetPropositionId: inf.id,
            components: [{ type: "Proposition", id: at(p, 0).id }],
            origin: USER,
          }),
      ],
      [
        "missing Proposition",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type: "Proposition", id: ulid(777) }],
            origin: USER,
          }),
      ],
      [
        "missing Inference",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type: "Inference", id: ulid(778) }],
            origin: USER,
          }),
      ],
      [
        "missing EvidenceRelationship",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type: "EvidenceRelationship", id: ulid(779) }],
            origin: USER,
          }),
      ],
      [
        "mislabelled Inference",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type: "Inference", id: rel.id }],
            origin: USER,
          }),
      ],
      [
        "mislabelled Proposition",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type: "Proposition", id: inf.id }],
            origin: USER,
          }),
      ],
      [
        "later missing component",
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [
              { type: "Proposition", id: at(p, 0).id },
              { type: "Inference", id: ulid(780) },
            ],
            origin: USER,
          }),
      ],
    ];
    for (const [name, fn] of cases) {
      try {
        fn();
        throw new Error(`${name}: expected NOT_FOUND`);
      } catch (e) {
        expect((e as TarkaRuleViolation).code, name).toBe("NOT_FOUND");
      }
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects a Proposition ID declared as an EvidenceRelationship, Inference or Argument", () => {
    const { deps, p } = setup();
    const before = deps.store.size;
    for (const type of ["EvidenceRelationship", "Inference"] as const) {
      expectViolation(
        () =>
          createArgument(deps, {
            targetPropositionId: at(p, 2).id,
            components: [{ type, id: at(p, 0).id }],
            origin: USER,
          }),
        "NOT_FOUND",
      );
    }
    for (const type of ["Argument", "Inference", "EvidenceRelationship"] as const) {
      expectViolation(
        () =>
          createCounterargument(deps, {
            attackTarget: { type, id: at(p, 2).id },
            components: [{ type: "Proposition", id: at(p, 0).id }],
            origin: USER,
          }),
        "NOT_FOUND",
      );
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects a component of every type from another workspace, in any position (DR-024)", () => {
    const { deps, p, f, fRel, fInf } = setup();
    const before = deps.store.size;
    for (const foreign of [
      { type: "Proposition", id: at(f, 0).id },
      { type: "EvidenceRelationship", id: fRel.id },
      { type: "Inference", id: fInf.id },
    ] as GroupingComponent[]) {
      for (const components of [
        [foreign],
        [{ type: "Proposition", id: at(p, 0).id }, foreign],
      ] as GroupingComponent[][]) {
        expectViolation(
          () =>
            createArgument(deps, { targetPropositionId: at(p, 2).id, components, origin: USER }),
          "WORKSPACE_MISMATCH",
        );
      }
    }
    expect(deps.store.size).toBe(before);
  });

  it("performs no semantic validation: components need not derive or support the target", () => {
    const { deps, p, rel } = setup();
    // The relationship supports p2; the Argument targets p3, which nothing derives or supports.
    const a = createArgument(deps, {
      targetPropositionId: at(p, 3).id,
      components: [
        { type: "EvidenceRelationship", id: rel.id },
        { type: "Proposition", id: at(p, 3).id },
      ],
      origin: USER,
    });
    expect(a.targetPropositionId).toBe(at(p, 3).id);
  });

  it("has no acceptance, activation, strength, sufficiency, truth, status, inquiry, revises or description field", () => {
    const { arg } = setup();
    for (const field of [
      "accepted",
      "active",
      "strength",
      "score",
      "sufficient",
      "truth",
      "status",
      "inquiryId",
      "revises",
      "description",
    ]) {
      expect(Argument.safeParse({ ...arg, [field]: ulid(5) }).success, field).toBe(false);
    }
  });
});

describe("Counterargument", () => {
  it("records each permitted attack target type with ordered components and origin", () => {
    const { deps, p, rel, inf, arg } = setup();
    const components: GroupingComponent[] = [
      { type: "Proposition", id: at(p, 3).id },
      { type: "Inference", id: inf.id },
      { type: "Proposition", id: at(p, 3).id },
    ];
    for (const attackTarget of [
      { type: "Argument", id: arg.id },
      { type: "Inference", id: inf.id },
      { type: "EvidenceRelationship", id: rel.id },
    ] as const) {
      const c = createCounterargument(deps, { attackTarget, components, origin: LLM });
      expect(c).toMatchObject({ type: "Counterargument", attackTarget, components, origin: LLM });
      expect(counterargumentsAgainst(deps, attackTarget)).toEqual([c]);
    }
    expect(Object.keys(deps.store.list("Counterargument")[0] ?? {}).sort()).toEqual([
      "attackTarget",
      "components",
      "createdAt",
      "id",
      "origin",
      "type",
    ]);
  });

  it("does not match a query whose target type differs, even with the same ID", () => {
    const { deps, inf } = setup();
    createCounterargument(deps, {
      attackTarget: { type: "Inference", id: inf.id },
      components: [{ type: "Inference", id: inf.id }],
      origin: USER,
    });
    expect(counterargumentsAgainst(deps, { type: "Argument", id: inf.id })).toEqual([]);
    expect(counterargumentsAgainst(deps, { type: "EvidenceRelationship", id: inf.id })).toEqual([]);
  });

  it("rejects deferred and unsupported attack target types", () => {
    const { deps, p, inf } = setup();
    const before = deps.store.size;
    const counter = createCounterargument(deps, {
      attackTarget: { type: "Inference", id: inf.id },
      components: [{ type: "Proposition", id: at(p, 0).id }],
      origin: USER,
    });
    for (const type of [
      "Acceptance",
      "Conclusion",
      "Counterargument",
      "Proposition",
      "Contradiction",
      "ClaimRole",
    ]) {
      expect(
        () =>
          createCounterargument(deps, {
            attackTarget: {
              type: type as "Argument",
              id: type === "Counterargument" ? counter.id : at(p, 2).id,
            },
            components: [{ type: "Proposition", id: at(p, 0).id }],
            origin: USER,
          }),
        type,
      ).toThrow();
    }
    expect(deps.store.size).toBe(before + 1);
  });

  it("requires at least one component and permitted component types", () => {
    const { deps, arg } = setup();
    const before = deps.store.size;
    expect(() =>
      createCounterargument(deps, {
        attackTarget: { type: "Argument", id: arg.id },
        components: [],
        origin: USER,
      }),
    ).toThrow();
    expect(() =>
      createCounterargument(deps, {
        attackTarget: { type: "Argument", id: arg.id },
        components: [{ type: "Argument", id: arg.id } as unknown as GroupingComponent],
        origin: USER,
      }),
    ).toThrow();
    expect(deps.store.size).toBe(before);
  });

  it("rejects a missing or mislabelled attack target or component, writing nothing", () => {
    const { deps, p, rel, inf } = setup();
    const before = deps.store.size;
    for (const [attackTarget, components] of [
      [{ type: "Argument", id: ulid(777) }, [{ type: "Proposition", id: at(p, 0).id }]],
      [{ type: "Inference", id: rel.id }, [{ type: "Proposition", id: at(p, 0).id }]],
      [{ type: "EvidenceRelationship", id: inf.id }, [{ type: "Proposition", id: at(p, 0).id }]],
      [{ type: "Inference", id: inf.id }, [{ type: "EvidenceRelationship", id: ulid(778) }]],
    ] as const) {
      expectViolation(
        () =>
          createCounterargument(deps, { attackTarget, components: [...components], origin: USER }),
        "NOT_FOUND",
      );
    }
    expect(deps.store.size).toBe(before);
  });

  it("rejects a target or component in another workspace (DR-024)", () => {
    const { deps, p, inf, fArg, fRel, fInf, f } = setup();
    const before = deps.store.size;
    for (const attackTarget of [
      { type: "Argument", id: fArg.id },
      { type: "EvidenceRelationship", id: fRel.id },
      { type: "Inference", id: fInf.id },
    ] as const) {
      expectViolation(
        () =>
          createCounterargument(deps, {
            attackTarget,
            components: [{ type: "Proposition", id: at(p, 0).id }],
            origin: USER,
          }),
        "WORKSPACE_MISMATCH",
      );
    }
    expectViolation(
      () =>
        createCounterargument(deps, {
          attackTarget: { type: "Inference", id: inf.id },
          components: [
            { type: "Proposition", id: at(p, 0).id },
            { type: "Proposition", id: at(f, 0).id },
          ],
          origin: USER,
        }),
      "WORKSPACE_MISMATCH",
    );
    expect(deps.store.size).toBe(before);
  });

  it("performs no semantic validation: components need not defeat or undermine the target", () => {
    const { deps, arg, components } = setup();
    // The very components the Argument relies on, offered against it.
    const c = createCounterargument(deps, {
      attackTarget: { type: "Argument", id: arg.id },
      components,
      origin: USER,
    });
    expect(c.components).toEqual(components);
  });

  it("has no acceptance, activation, outcome, strength, manufactured, truth, status or description field", () => {
    const { deps, arg } = setup();
    const c = createCounterargument(deps, {
      attackTarget: { type: "Argument", id: arg.id },
      components: [{ type: "Proposition", id: arg.targetPropositionId }],
      origin: USER,
    });
    for (const field of [
      "accepted",
      "active",
      "outcome",
      "strength",
      "manufactured",
      "truth",
      "status",
      "inquiryId",
      "revises",
      "description",
      "author",
    ]) {
      expect(Counterargument.safeParse({ ...c, [field]: ulid(5) }).success, field).toBe(false);
    }
  });
});

describe("append-only, atomic and deterministic", () => {
  it("never edits a recorded grouping", () => {
    const { deps, p, arg } = setup();
    expect(() => deps.store.append({ ...arg, targetPropositionId: at(p, 3).id })).toThrow(
      /append-only/,
    );
    expect(deps.store.get("Argument", arg.id)).toEqual(arg);
  });

  it("writes nothing when the injected ID already exists", () => {
    const { deps, p, arg } = setup();
    const clash: TarkaDeps = { ...deps, newId: () => at(p, 0).id };
    const before = deps.store.size;
    expect(() =>
      createArgument(clash, {
        targetPropositionId: at(p, 2).id,
        components: [{ type: "Proposition", id: at(p, 1).id }],
        origin: USER,
      }),
    ).toThrow(/append-only/);
    expect(() =>
      createCounterargument(clash, {
        attackTarget: { type: "Argument", id: arg.id },
        components: [{ type: "Proposition", id: at(p, 1).id }],
        origin: USER,
      }),
    ).toThrow(/append-only/);
    expect(deps.store.size).toBe(before);
  });

  it("does not let the caller change components or target after recording", () => {
    const { deps, p, arg } = setup();
    const components: GroupingComponent[] = [{ type: "Proposition", id: at(p, 0).id }];
    const attackTarget = { type: "Argument" as const, id: arg.id };
    const a = createArgument(deps, { targetPropositionId: at(p, 2).id, components, origin: USER });
    const c = createCounterargument(deps, { attackTarget, components, origin: USER });
    components.push({ type: "Proposition", id: at(p, 1).id });
    (components[0] as { id: string }).id = at(p, 3).id;
    attackTarget.id = at(p, 3).id;
    expect(deps.store.get("Argument", a.id)?.components).toEqual([
      { type: "Proposition", id: at(p, 0).id },
    ]);
    expect(deps.store.get("Counterargument", c.id)?.attackTarget).toEqual({
      type: "Argument",
      id: arg.id,
    });
  });

  it("is deterministic with injected IDs and clock", () => {
    const run = () => {
      const { deps, arg, components } = setup();
      return createCounterargument(deps, {
        attackTarget: { type: "Argument", id: arg.id },
        components,
        origin: LLM,
      });
    };
    expect(run()).toEqual(run());
  });

  it("does not carry to a revised target proposition (ADR-0036 §2.3)", () => {
    const { deps, p, arg } = setup();
    const revised = reviseProposition(deps, {
      revises: at(p, 2).id,
      text: "Ratified in October 1648.",
      origin: USER,
    });
    expect(argumentsFor(deps, revised.id)).toEqual([]);
    expect(argumentsFor(deps, at(p, 2).id)).toEqual([arg]);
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

  it("reads only the referenced records: no kind, role or acceptance is read or evaluated", () => {
    const { deps, p, arg, components } = setup();
    const spy = spying(deps.store);
    createArgument(
      { ...deps, store: spy.store },
      { targetPropositionId: at(p, 3).id, components, origin: USER },
    );
    createCounterargument(
      { ...deps, store: spy.store },
      { attackTarget: { type: "Argument", id: arg.id }, components, origin: USER },
    );
    expect(new Set(spy.reads)).toEqual(
      new Set(["Proposition", "EvidenceRelationship", "Inference", "Argument"]),
    );
  });

  it("never accepts, activates or changes any component, kind, role or acceptance", () => {
    const { deps, p, arg, components } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    const kind = assignKind(deps, {
      propositionId: at(p, 0).id,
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
    const snapshot = () => ({
      propositions: deps.store.list("Proposition"),
      relationships: deps.store.list("EvidenceRelationship"),
      inferences: deps.store.list("Inference"),
      kinds: deps.store.list("KindAssignment"),
      roles: deps.store.list("ClaimRole"),
      acceptances: deps.store.list("Acceptance"),
    });
    const before = snapshot();
    createArgument(deps, { targetPropositionId: at(p, 3).id, components, origin: LLM });
    createCounterargument(deps, {
      attackTarget: { type: "Argument", id: arg.id },
      components,
      origin: LLM,
    });
    expect(snapshot()).toEqual(before);
  });

  it("cannot be accepted, and no acceptance can reach its components through it", () => {
    const { deps, arg } = setup();
    const inquiry = createInquiry(deps, { workspaceId: WS_A, objective: "o", origin: USER });
    const { question, version } = addQuestion(deps, {
      inquiryId: inquiry.id,
      text: "When?",
      origin: USER,
    });
    for (const use of [
      "KIND_ASSIGNMENT",
      "PREMISE",
      "INFERENCE",
      "EVIDENCE_RELATIONSHIP",
    ] as const) {
      expect(() =>
        accept(deps, {
          inquiryId: inquiry.id,
          questionId: question.id,
          questionVersionId: version.id,
          use,
          target: { type: "Argument", id: arg.id },
          principal: USER,
        }),
      ).toThrow(TarkaRuleViolation);
    }
    expect(deps.store.list("Acceptance")).toEqual([]);
  });
});
