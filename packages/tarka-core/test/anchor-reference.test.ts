import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type CodePointSpan,
  type EvidenceAnchor,
  type EvidenceAnchorSegment,
  Passage,
  passageContentHash,
  quotedTextHash,
  type SnapshotContext,
  SourceSnapshot,
  type Ulid,
} from "@risewise/core";
import { describe, expect, it } from "vitest";
import {
  ANCHOR_CONCERNS,
  type AnchorConcern,
  type AnchorConcernResult,
  type AnchorReferenceCheck,
  anchorReferencesOf,
  checkAnchorReference,
  createAnchorReference,
  createProposition,
  ISSUE_CONCERN,
  reviseProposition,
  type SourceSnapshotReader,
  summariseAnchorChecks,
  TarkaRuleViolation,
  type TarkaViolationCode,
} from "../src/index.js";
import { LLM, testDeps, USER, ulid, WS_A, WS_B } from "./helpers.js";

// --- source-layer fixtures -------------------------------------------------

const SNAP = ulid(700001);
const OTHER_SNAP = ulid(700002);
const P1 = ulid(710001);
const P2 = ulid(710002);
const P_OTHER = ulid(710003);
const TEXT_1 = "The treaty was ratified in 1648.";
const TEXT_2 = " It ended the war.";

function stored(id: Ulid, snapshotId: Ulid, original: string): Passage {
  return Passage.parse({
    id,
    snapshotId,
    text: { contentState: "STORED", original, contentHash: passageContentHash(original) },
  });
}

function context(snapshotId: Ulid, passages: readonly Passage[]): SnapshotContext {
  const snapshot = SourceSnapshot.parse({
    id: snapshotId,
    sourceId: ulid(720001),
    producedBy: { kind: "ACQUISITION", acquisitionId: ulid(720002) },
    passageOrder: passages.map((p) => p.id),
  });
  return { snapshot, passages: new Map(passages.map((p) => [p.id, p])) };
}

function seg(passage: Passage, span: CodePointSpan): EvidenceAnchorSegment {
  if (passage.text.contentState !== "STORED") throw new Error("needs stored text");
  return {
    passageId: passage.id,
    contentHash: passage.text.contentHash,
    span,
    quotedTextHash: quotedTextHash(passage.text.original, span),
  };
}

const passage1 = stored(P1, SNAP, TEXT_1);
const passage2 = stored(P2, SNAP, TEXT_2);
const otherPassage = stored(P_OTHER, OTHER_SNAP, "Elsewhere.");
const hashOnly = Passage.parse({
  id: ulid(710004),
  snapshotId: ulid(700003),
  text: { contentState: "HASH_ONLY", contentHash: passageContentHash("withheld") },
});

/** Workspace-scoped reader: WS_A sees SNAP and OTHER_SNAP and the hash-only snapshot; WS_B sees nothing. */
function reader(overrides: Partial<Record<string, SnapshotContext>> = {}): SourceSnapshotReader {
  const visible: Record<string, SnapshotContext> = {
    [SNAP]: context(SNAP, [passage1, passage2]),
    [OTHER_SNAP]: context(OTHER_SNAP, [otherPassage]),
    [ulid(700003)]: context(ulid(700003), [hashOnly]),
    ...overrides,
  } as Record<string, SnapshotContext>;
  return {
    snapshotContext: (workspaceId, snapshotId) =>
      workspaceId === WS_A ? visible[snapshotId] : undefined,
  };
}

const whole1: EvidenceAnchor = {
  snapshotId: SNAP,
  segments: [seg(passage1, { start: 0, end: [...TEXT_1].length })],
  joins: [],
};

// --- helpers ---------------------------------------------------------------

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

function result(check: AnchorReferenceCheck, concern: AnchorConcern): AnchorConcernResult {
  const r = check.results.find((x) => x.concern === concern);
  if (r === undefined) throw new Error(`no result for ${concern}`);
  return r;
}

function outcomes(check: AnchorReferenceCheck): Record<string, string> {
  return Object.fromEntries(check.results.map((r) => [r.concern, r.outcome]));
}

function setup(text = TEXT_1) {
  const deps = testDeps();
  const sources = reader();
  const proposition = createProposition(deps, { workspaceId: WS_A, text, origin: LLM });
  const check = (
    anchor: EvidenceAnchor,
    mode: "VERBATIM" | "PARAPHRASE" = "VERBATIM",
    src = sources,
  ) => {
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor,
      mode,
      origin: LLM,
    });
    return checkAnchorReference(deps, src, ref.id);
  };
  return { deps, sources, proposition, check };
}

// --- recording -------------------------------------------------------------

describe("recording an AnchorReference", () => {
  it("records the exact anchor, mode and origin without validating or activating anything", () => {
    const { deps, sources, proposition } = setup();
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: LLM,
    });
    expect(ref).toMatchObject({
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: LLM,
    });
    expect(Object.keys(ref).sort()).toEqual([
      "anchor",
      "createdAt",
      "id",
      "mode",
      "origin",
      "propositionId",
      "type",
    ]);
    expect(deps.store.list("Acceptance")).toEqual([]);
    expect(deps.store.list("KindAssignment")).toEqual([]);
    expect(deps.store.get("Proposition", proposition.id)).toEqual(proposition);
  });

  it("records an anchor reference that later fails its checks: recording is not validation", () => {
    const { deps, sources, proposition } = setup("Not the anchored text.");
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: USER,
    });
    expect(checkAnchorReference(deps, sources, ref.id).anchorValidity).toBe("INVALID");
    expect(anchorReferencesOf(deps, proposition.id)).toEqual([ref]);
  });

  it("requires an existing proposition", () => {
    const { deps, sources } = setup();
    expectViolation(
      () =>
        createAnchorReference(deps, sources, {
          propositionId: ulid(777),
          anchor: whole1,
          mode: "VERBATIM",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expect(deps.store.list("AnchorReference")).toEqual([]);
  });

  it("requires the snapshot to be visible in the proposition's workspace (DR-024)", () => {
    const { deps, sources } = setup();
    const foreign = createProposition(deps, { workspaceId: WS_B, text: TEXT_1, origin: USER });
    expectViolation(
      () =>
        createAnchorReference(deps, sources, {
          propositionId: foreign.id,
          anchor: whole1,
          mode: "VERBATIM",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    const { proposition } = setup();
    expectViolation(
      () =>
        createAnchorReference(deps, sources, {
          propositionId: proposition.id,
          anchor: { ...whole1, snapshotId: ulid(799999) },
          mode: "VERBATIM",
          origin: USER,
        }),
      "NOT_FOUND",
    );
    expect(deps.store.list("AnchorReference")).toEqual([]);
  });

  it("rejects a malformed anchor or an unknown mode, writing nothing", () => {
    const { deps, sources, proposition } = setup();
    const before = deps.store.size;
    expect(() =>
      createAnchorReference(deps, sources, {
        propositionId: proposition.id,
        anchor: { ...whole1, joins: ["CONTINUOUS"] },
        mode: "VERBATIM",
        origin: USER,
      }),
    ).toThrow();
    expect(() =>
      createAnchorReference(deps, sources, {
        propositionId: proposition.id,
        anchor: { ...whole1, segments: [] },
        mode: "VERBATIM",
        origin: USER,
      }),
    ).toThrow();
    expect(() =>
      createAnchorReference(deps, sources, {
        propositionId: proposition.id,
        anchor: whole1,
        mode: "SUMMARY" as "VERBATIM",
        origin: USER,
      }),
    ).toThrow();
    expect(deps.store.size).toBe(before);
  });

  it("is append-only and not carried to a revised proposition (ADR-0036 §2.3)", () => {
    const { deps, sources, proposition } = setup();
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: USER,
    });
    expect(() => deps.store.append({ ...ref, mode: "PARAPHRASE" })).toThrow(/append-only/);
    const revised = reviseProposition(deps, {
      revises: proposition.id,
      text: "Ratified in 1648.",
      origin: USER,
    });
    expect(anchorReferencesOf(deps, revised.id)).toEqual([]);
    expect(anchorReferencesOf(deps, proposition.id)).toEqual([ref]);
  });
});

// --- the ten concerns ------------------------------------------------------

describe("checking an AnchorReference: the ten concerns", () => {
  it("reports all ten ADR-0038 concerns, separately and in order, with how each is established", () => {
    const { check } = setup();
    const c = check(whole1);
    expect(c.results.map((r) => r.concern)).toEqual([...ANCHOR_CONCERNS]);
    expect(c.results.map((r) => r.establishedBy)).toEqual([
      "DETERMINISTIC_CHECK",
      "DETERMINISTIC_CHECK",
      "DETERMINISTIC_CHECK",
      "DETERMINISTIC_CHECK",
      "DETERMINISTIC_CHECK",
      "DETERMINISTIC_CHECK",
      "HUMAN_REVIEW",
      "ACCEPTANCE",
      "REASONING_RUN",
      "REASONING_RUN",
    ]);
    for (const r of c.results.filter(
      (x) => x.establishedBy === "DETERMINISTIC_CHECK" && x.outcome !== "NOT_EVALUATED",
    )) {
      expect(r.rule).toEqual({
        id: `tarka.anchor-reference.${r.concern.toLowerCase()}`,
        version: "1",
      });
    }
  });

  it("a correct VERBATIM whole-Passage anchor passes every evaluable deterministic check but stays PENDING: its Passage-edge boundaries are context-dependent (DR-095)", () => {
    const { check } = setup();
    const c = check(whole1);
    expect(outcomes(c)).toEqual({
      STRUCTURAL_VALIDATION: "PASS",
      SOURCE_SNAPSHOT_IDENTITY: "PASS",
      PASSAGE_BOUNDARIES: "PASS",
      HASH_INTEGRITY: "PASS",
      GRAPHEME_BOUNDARIES: "NOT_EVALUATED",
      VERBATIM_TEXT_FIDELITY: "PASS",
      PARAPHRASE_FAITHFULNESS: "NOT_APPLICABLE",
      CONTEXTUAL_USE_ACCEPTANCE: "NOT_EVALUATED",
      P6_GROUNDING: "NOT_EVALUATED",
      P6_ELIGIBILITY: "NOT_EVALUATED",
    });
    expect(result(c, "GRAPHEME_BOUNDARIES").reason).toMatch(/DR-095/);
    expect(result(c, "GRAPHEME_BOUNDARIES").graphemeReason).toBe("PASSAGE_CONTEXT_REQUIRED");
    expect(c.anchorValidity).toBe("PENDING");
    expect(c.pending).toEqual(["GRAPHEME_BOUNDARIES"]);
    expect(c.fullyValid).toBe(false);
  });

  it("VERBATIM fidelity: exact code points only, with no normalisation or trimming", () => {
    expect(
      result(setup("The treaty was ratified in 1648").check(whole1), "VERBATIM_TEXT_FIDELITY")
        .outcome,
    ).toBe("FAIL");
    expect(result(setup(` ${TEXT_1}`).check(whole1), "VERBATIM_TEXT_FIDELITY").outcome).toBe(
      "FAIL",
    );
    const nfd = `Cafe${String.fromCodePoint(0x301)}.`;
    const nfc = `Caf${String.fromCodePoint(0xe9)}.`;
    const deps = testDeps();
    const p = stored(ulid(710010), ulid(700010), nfc);
    const sources = reader({ [ulid(700010)]: context(ulid(700010), [p]) });
    const prop = createProposition(deps, { workspaceId: WS_A, text: nfd, origin: USER });
    const ref = createAnchorReference(deps, sources, {
      propositionId: prop.id,
      anchor: {
        snapshotId: ulid(700010),
        segments: [seg(p, { start: 0, end: [...nfc].length })],
        joins: [],
      },
      mode: "VERBATIM",
      origin: USER,
    });
    const c = checkAnchorReference(deps, sources, ref.id);
    expect(result(c, "VERBATIM_TEXT_FIDELITY").outcome).toBe("FAIL");
    expect(result(c, "VERBATIM_TEXT_FIDELITY").issues[0]?.code).toBe("VERBATIM_TEXT_MISMATCH");
    expect(c.anchorValidity).toBe("INVALID");
  });

  it("VERBATIM fidelity across passages: a continuous anchor is the exact concatenation", () => {
    const { check } = setup(TEXT_1 + TEXT_2);
    const c = check({
      snapshotId: SNAP,
      segments: [
        seg(passage1, { start: 0, end: [...TEXT_1].length }),
        seg(passage2, { start: 0, end: [...TEXT_2].length }),
      ],
      joins: ["CONTINUOUS"],
    });
    expect(result(c, "VERBATIM_TEXT_FIDELITY").outcome).toBe("PASS");
    expect(c.anchorValidity).toBe("PENDING");
  });

  it("VERBATIM fidelity is not evaluated for a discontinuous anchor: no approved rule defines its verbatim text", () => {
    const { check } = setup("The treaty ended the war.");
    const c = check({
      snapshotId: SNAP,
      segments: [
        seg(passage1, { start: 0, end: 10 }),
        seg(passage2, { start: 3, end: [...TEXT_2].length }),
      ],
      joins: ["DISCONTINUOUS"],
    });
    expect(result(c, "STRUCTURAL_VALIDATION").outcome).toBe("PASS");
    expect(result(c, "VERBATIM_TEXT_FIDELITY")).toMatchObject({ outcome: "NOT_EVALUATED" });
    expect(result(c, "VERBATIM_TEXT_FIDELITY").reason).toMatch(/discontinuous/);
    expect(c.pending).toEqual(["GRAPHEME_BOUNDARIES", "VERBATIM_TEXT_FIDELITY"]);
  });

  it("PARAPHRASE: verbatim fidelity is not applicable and faithfulness needs human review, which is not enabled", () => {
    const { check } = setup("The treaty was confirmed in the mid-seventeenth century.");
    const c = check(whole1, "PARAPHRASE");
    expect(result(c, "VERBATIM_TEXT_FIDELITY").outcome).toBe("NOT_APPLICABLE");
    expect(result(c, "PARAPHRASE_FAITHFULNESS")).toMatchObject({
      outcome: "NOT_EVALUATED",
      establishedBy: "HUMAN_REVIEW",
    });
    expect(c.anchorValidity).toBe("PENDING");
    expect(c.pending).toEqual(["GRAPHEME_BOUNDARIES"]);
    expect(c.fullyValid).toBe(false);
  });

  it("SOURCE_SNAPSHOT_IDENTITY fails for a passage outside the snapshot; dependent checks are not evaluated", () => {
    const { check } = setup();
    const c = check({
      snapshotId: SNAP,
      segments: [seg(otherPassage, { start: 0, end: 3 })],
      joins: [],
    });
    expect(result(c, "SOURCE_SNAPSHOT_IDENTITY").outcome).toBe("FAIL");
    expect(result(c, "SOURCE_SNAPSHOT_IDENTITY").issues.map((i) => i.code)).toEqual([
      "PASSAGE_NOT_IN_SNAPSHOT",
    ]);
    expect(result(c, "PASSAGE_BOUNDARIES").outcome).toBe("NOT_EVALUATED");
    expect(result(c, "HASH_INTEGRITY").outcome).toBe("NOT_EVALUATED");
    expect(result(c, "VERBATIM_TEXT_FIDELITY").outcome).toBe("NOT_EVALUATED");
    expect(c.anchorValidity).toBe("INVALID");
  });

  it("SOURCE_SNAPSHOT_IDENTITY fails when the snapshot is no longer visible in the workspace", () => {
    const { deps, sources, proposition } = setup();
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: USER,
    });
    const none: SourceSnapshotReader = { snapshotContext: () => undefined };
    const c = checkAnchorReference(deps, none, ref.id);
    expect(result(c, "SOURCE_SNAPSHOT_IDENTITY").issues.map((i) => i.code)).toEqual([
      "SNAPSHOT_NOT_AVAILABLE",
    ]);
    expect(result(c, "STRUCTURAL_VALIDATION").outcome).toBe("NOT_EVALUATED");
    expect(c.anchorValidity).toBe("INVALID");
  });

  it("PASSAGE_BOUNDARIES fails for a span beyond the passage; hash integrity is then not evaluated", () => {
    const { check } = setup();
    const bad = seg(passage1, { start: 0, end: 5 });
    const c = check({
      snapshotId: SNAP,
      segments: [{ ...bad, span: { start: 0, end: 500 } }],
      joins: [],
    });
    expect(result(c, "SOURCE_SNAPSHOT_IDENTITY").outcome).toBe("PASS");
    expect(result(c, "PASSAGE_BOUNDARIES").issues.map((i) => i.code)).toEqual([
      "SPAN_OUT_OF_RANGE",
    ]);
    expect(result(c, "HASH_INTEGRITY").outcome).toBe("NOT_EVALUATED");
    expect(c.anchorValidity).toBe("INVALID");
  });

  it("PASSAGE_BOUNDARIES fails when the passage text is not held", () => {
    const { check } = setup();
    const c = check({
      snapshotId: ulid(700003),
      segments: [
        {
          passageId: hashOnly.id,
          contentHash: hashOnly.text.contentHash,
          span: { start: 0, end: 2 },
          quotedTextHash: "c".repeat(64),
        },
      ],
      joins: [],
    } as unknown as EvidenceAnchor);
    expect(result(c, "PASSAGE_BOUNDARIES").issues.map((i) => i.code)).toEqual(["TEXT_NOT_HELD"]);
    expect(c.anchorValidity).toBe("INVALID");
  });

  it("HASH_INTEGRITY fails for a wrong quoted-text hash or content hash, with boundaries and identity passing", () => {
    const { check } = setup();
    const good = seg(passage1, { start: 0, end: 10 });
    const c1 = check({
      snapshotId: SNAP,
      segments: [{ ...good, quotedTextHash: "d".repeat(64) }],
      joins: [],
    } as unknown as EvidenceAnchor);
    expect(result(c1, "HASH_INTEGRITY").issues.map((i) => i.code)).toEqual([
      "QUOTED_TEXT_MISMATCH",
    ]);
    expect(result(c1, "PASSAGE_BOUNDARIES").outcome).toBe("PASS");
    expect(result(c1, "SOURCE_SNAPSHOT_IDENTITY").outcome).toBe("PASS");
    const c2 = check({
      snapshotId: SNAP,
      segments: [{ ...good, contentHash: "e".repeat(64) }],
      joins: [],
    } as unknown as EvidenceAnchor);
    expect(result(c2, "HASH_INTEGRITY").issues.map((i) => i.code)).toContain(
      "CONTENT_HASH_MISMATCH",
    );
    expect(c2.anchorValidity).toBe("INVALID");
  });

  it("STRUCTURAL_VALIDATION fails for an empty segment and for a declared join that differs from the derived one", () => {
    const { check } = setup();
    const empty = check({
      snapshotId: SNAP,
      segments: [seg(passage1, { start: 3, end: 3 })],
      joins: [],
    });
    expect(result(empty, "STRUCTURAL_VALIDATION").issues.map((i) => i.code)).toEqual([
      "EMPTY_SEGMENT",
    ]);
    const wrongJoin = check({
      snapshotId: SNAP,
      segments: [
        seg(passage1, { start: 0, end: [...TEXT_1].length }),
        seg(passage2, { start: 0, end: 3 }),
      ],
      joins: ["DISCONTINUOUS"],
    });
    expect(result(wrongJoin, "STRUCTURAL_VALIDATION").issues.map((i) => i.code)).toEqual([
      "JOIN_MISMATCH",
    ]);
    expect(result(wrongJoin, "HASH_INTEGRITY").outcome).toBe("PASS");
    expect(wrongJoin.anchorValidity).toBe("INVALID");
  });

  it("never reports VALID or fully valid for a whole-Passage anchor: its edges are context-dependent (DR-095)", () => {
    const cases: AnchorReferenceCheck[] = [
      setup().check(whole1),
      setup("x").check(whole1, "PARAPHRASE"),
    ];
    for (const c of cases) {
      expect(c.anchorValidity).not.toBe("VALID");
      expect(c.fullyValid).toBe(false);
    }
  });

  it("is deterministic and read-only: checking writes nothing and repeats exactly", () => {
    const { deps, sources, proposition } = setup();
    const ref = createAnchorReference(deps, sources, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: USER,
    });
    const before = deps.store.size;
    const a = checkAnchorReference(deps, sources, ref.id);
    const b = checkAnchorReference(deps, sources, ref.id);
    expect(a).toEqual(b);
    expect(deps.store.size).toBe(before);
  });

  it("reads the snapshot in the proposition's own workspace, both when recording and when checking", () => {
    const { deps, sources, proposition } = setup();
    const asked: Ulid[] = [];
    const spy: SourceSnapshotReader = {
      snapshotContext: (workspaceId, snapshotId) => {
        asked.push(workspaceId);
        return sources.snapshotContext(workspaceId, snapshotId);
      },
    };
    const ref = createAnchorReference(deps, spy, {
      propositionId: proposition.id,
      anchor: whole1,
      mode: "VERBATIM",
      origin: USER,
    });
    checkAnchorReference(deps, spy, ref.id);
    expect(asked).toEqual([WS_A, WS_A]);
  });

  it("rejects checking an unknown anchor reference", () => {
    const { deps, sources } = setup();
    expectViolation(() => checkAnchorReference(deps, sources, ulid(777)), "NOT_FOUND");
  });

  it("classifies every issue code the M1 anchor check can produce", () => {
    const src = readFileSync(
      join(import.meta.dirname, "..", "..", "core", "src", "evidence-anchor.ts"),
      "utf8",
    );
    const codes = [...src.matchAll(/code: "([A-Z_]+)"/g)].map((m) => m[1]);
    expect(codes.length).toBeGreaterThan(0);
    for (const code of codes) expect(ISSUE_CONCERN, String(code)).toHaveProperty(String(code));
  });
});

describe("summariseAnchorChecks", () => {
  const BY: Record<AnchorConcern, AnchorConcernResult["establishedBy"]> = {
    STRUCTURAL_VALIDATION: "DETERMINISTIC_CHECK",
    SOURCE_SNAPSHOT_IDENTITY: "DETERMINISTIC_CHECK",
    PASSAGE_BOUNDARIES: "DETERMINISTIC_CHECK",
    HASH_INTEGRITY: "DETERMINISTIC_CHECK",
    GRAPHEME_BOUNDARIES: "DETERMINISTIC_CHECK",
    VERBATIM_TEXT_FIDELITY: "DETERMINISTIC_CHECK",
    PARAPHRASE_FAITHFULNESS: "HUMAN_REVIEW",
    CONTEXTUAL_USE_ACCEPTANCE: "ACCEPTANCE",
    P6_GROUNDING: "REASONING_RUN",
    P6_ELIGIBILITY: "REASONING_RUN",
  };
  const r = (
    concern: AnchorConcern,
    outcome: AnchorConcernResult["outcome"],
  ): AnchorConcernResult => ({
    concern,
    establishedBy: BY[concern],
    outcome,
    issues: [],
  });
  const all = (overrides: Partial<Record<AnchorConcern, AnchorConcernResult["outcome"]>>) =>
    ANCHOR_CONCERNS.map((c) => r(c, overrides[c] ?? "PASS"));

  it("is VALID and fully valid only when every applicable concern passes", () => {
    expect(summariseAnchorChecks(all({}))).toEqual({
      anchorValidity: "VALID",
      pending: [],
      fullyValid: true,
    });
    expect(summariseAnchorChecks(all({ PARAPHRASE_FAITHFULNESS: "NOT_APPLICABLE" }))).toEqual({
      anchorValidity: "VALID",
      pending: [],
      fullyValid: true,
    });
  });

  it("keeps anchor validity separate from the human, acceptance and run concerns", () => {
    expect(
      summariseAnchorChecks(
        all({ CONTEXTUAL_USE_ACCEPTANCE: "NOT_EVALUATED", P6_GROUNDING: "NOT_EVALUATED" }),
      ),
    ).toEqual({
      anchorValidity: "VALID",
      pending: [],
      fullyValid: false,
    });
  });

  it("is PENDING, naming each pending deterministic concern, when one is not evaluated", () => {
    expect(summariseAnchorChecks(all({ GRAPHEME_BOUNDARIES: "NOT_EVALUATED" }))).toEqual({
      anchorValidity: "PENDING",
      pending: ["GRAPHEME_BOUNDARIES"],
      fullyValid: false,
    });
  });

  it("is INVALID when any deterministic concern fails, even if others are pending", () => {
    expect(
      summariseAnchorChecks(all({ GRAPHEME_BOUNDARIES: "NOT_EVALUATED", HASH_INTEGRITY: "FAIL" })),
    ).toEqual({ anchorValidity: "INVALID", pending: [], fullyValid: false });
  });

  it("is VALID when a deterministic concern is NOT_APPLICABLE and the rest pass", () => {
    expect(summariseAnchorChecks(all({ VERBATIM_TEXT_FIDELITY: "NOT_APPLICABLE" }))).toEqual({
      anchorValidity: "VALID",
      pending: [],
      fullyValid: true,
    });
  });

  it("treats NOT_APPLICABLE as neither passed nor pending", () => {
    expect(
      summariseAnchorChecks(
        all({ VERBATIM_TEXT_FIDELITY: "NOT_APPLICABLE", GRAPHEME_BOUNDARIES: "NOT_EVALUATED" }),
      ).pending,
    ).toEqual(["GRAPHEME_BOUNDARIES"]);
  });
});
