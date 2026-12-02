import type { VerificationRecord } from "@risewise/core";
import { describe, expect, it } from "vitest";
import { memoryPassageIndex } from "../src/adapters/memory-index.js";
import { findOccurrences, searchPassages } from "../src/search.js";
import {
  ANUDATTA,
  ASTRAL,
  cp,
  DANDA,
  GA,
  id,
  KA,
  KHA,
  NFC_E,
  NFD_E,
  SOURCE,
  snapshotOf,
  UDATTA,
  VIRAMA,
  WORKSPACE_A,
  WORKSPACE_B,
  ZWJ,
  ZWNJ,
} from "./helpers.js";

async function indexed(pages: Parameters<typeof snapshotOf>[0], workspace = WORKSPACE_A) {
  const index = memoryPassageIndex();
  const { bundle } = await snapshotOf(pages, workspace);
  index.add(bundle);
  return { index, bundle };
}

const collation = (targetType: string, targetId: string, result: string): VerificationRecord =>
  ({
    id: id(600),
    target: { type: targetType, id: targetId },
    checkType: "EDITION_COLLATION",
    method: "HUMAN_COLLATION",
    ruleId: "collation",
    ruleVersion: "1",
    result,
    verifierAgentId: id(7),
    timestamp: "2026-11-30T12:00:00Z",
  }) as VerificationRecord;

describe("exact search over original text (DR-083 P6)", () => {
  it("returns the matching Passage with its exact original text, identity and provenance", async () => {
    const { index, bundle } = await indexed([
      { lines: [[KA]] },
      { lines: [[ASTRAL, KA, ANUDATTA, KHA, DANDA]] },
    ]);
    const response = searchPassages(index, WORKSPACE_A, KA + ANUDATTA + KHA);
    if (response.outcome !== "MATCHES") throw new Error(response.outcome);
    expect(response.ordering).toBe("SOURCE_ORDER");
    expect(response.matches).toHaveLength(1);
    const [match] = response.matches;
    expect(match).toMatchObject({
      passageId: bundle.passages[1]?.id,
      snapshotId: bundle.snapshot.id,
      sourceId: SOURCE,
      acquisitionId: bundle.segmentation.acquisitionId,
      pdfSha256: bundle.segmentation.pdfSha256,
      pdfPageIndex: 2,
      original: ASTRAL + KA + ANUDATTA + KHA + DANDA,
      // code points: the astral character counts once
      occurrences: [
        { start: 1, end: 4, startsWithCombiningMark: false, followedByCombiningMark: false },
      ],
      segmentation: { profileId: "pdf.page", profileVersion: "1" },
      extraction: {
        extractionId: bundle.segmentation.extractionId,
        extractor: "pdfjs-dist@6.5.438",
        method: "operator-list-glyph-unicode",
      },
      verification: {
        collationRecords: [],
        collationResults: { PASS: 0, FAIL: 0, PARTIAL: 0, NOT_APPLICABLE: 0 },
        derivedState: "UNVERIFIED",
      },
      rights: {
        pathway: "USER_SUPPLIED",
        workspaceId: WORKSPACE_A,
        accessInWorkspace: "INTERNAL_USE_ONLY",
        licence: "USER_ATTESTED_UNVERIFIED",
        sharedOrPublicUse: "NOT_PERMITTED",
      },
      evidence: "NOT_EVALUATED",
      graphemeBoundaries: "NOT_EVALUATED",
    });
  });

  it("matches exact code points only: no normalisation, accent folding or reordering", async () => {
    const { index } = await indexed([{ lines: [[NFD_E, KA, UDATTA, ANUDATTA]] }]);
    const hit = (q: string) => searchPassages(index, WORKSPACE_A, q).outcome;
    expect(hit(NFD_E)).toBe("MATCHES");
    expect(hit(NFC_E)).toBe("NO_MATCH");
    expect(hit(KA + UDATTA + ANUDATTA)).toBe("MATCHES");
    expect(hit(KA + ANUDATTA + UDATTA)).toBe("NO_MATCH");
    expect(hit(KA + ANUDATTA)).toBe("NO_MATCH");
    // An unaccented query is an exact code-point prefix of the accented text; the grapheme check is undecided (OQ-E13).
    expect(hit(KA)).toBe("MATCHES");
  });

  it("distinguishes ZWJ, ZWNJ and their absence", async () => {
    const { index } = await indexed([{ lines: [[KA, VIRAMA, ZWJ, KHA]] }]);
    const hit = (q: string) => searchPassages(index, WORKSPACE_A, q).outcome;
    expect(hit(VIRAMA + ZWJ + KHA)).toBe("MATCHES");
    expect(hit(VIRAMA + ZWNJ + KHA)).toBe("NO_MATCH");
    expect(hit(VIRAMA + KHA)).toBe("NO_MATCH");
  });

  it("reports every occurrence, including overlapping ones, in code points", () => {
    expect(findOccurrences(KA + KA + KA, KA + KA)).toEqual([
      { start: 0, end: 2 },
      { start: 1, end: 3 },
    ]);
    expect(findOccurrences(ASTRAL + ASTRAL + KA, KA)).toEqual([{ start: 2, end: 3 }]);
  });

  it("does not match across a page boundary, because each page is a separate Passage", async () => {
    const { index } = await indexed([{ lines: [[KA]] }, { lines: [[KHA]] }]);
    expect(searchPassages(index, WORKSPACE_A, KA + KHA).outcome).toBe("NO_MATCH");
  });

  it("returns NO_MATCH, and discloses pages that could not be searched", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA]] }, { image: true }, {}]);
    const response = searchPassages(index, WORKSPACE_A, GA);
    expect(response).toMatchObject({
      outcome: "NO_MATCH",
      matches: [],
      notSearched: [
        {
          sourceId: SOURCE,
          snapshotId: bundle.snapshot.id,
          pdfPageIndex: 2,
          reason: "IMAGE_ONLY",
          extractionStatus: "IMAGE_ONLY",
          extractionWarnings: [],
        },
        {
          sourceId: SOURCE,
          snapshotId: bundle.snapshot.id,
          pdfPageIndex: 3,
          reason: "NO_CONTENT",
          extractionStatus: "NO_CONTENT",
          extractionWarnings: [],
        },
      ],
    });
  });

  it("reports blank and invisible-text pages as not searchable, with their warnings (DR-084 D1, D2)", async () => {
    const { index } = await indexed([{}, { lines: [[KA]], invisibleText: true }]);
    const response = searchPassages(index, WORKSPACE_A, KA);
    expect(response).toMatchObject({
      outcome: "NO_MATCH",
      notSearched: [
        { pdfPageIndex: 1, reason: "NO_CONTENT", extractionStatus: "NO_CONTENT" },
        {
          pdfPageIndex: 2,
          reason: "INVISIBLE_TEXT_LAYER",
          extractionStatus: "TEXT_LAYER",
          extractionWarnings: ["INVISIBLE_TEXT"],
        },
      ],
    });
  });

  it("discloses when a match is part of a longer combining sequence; grapheme boundaries stay NOT_EVALUATED (DR-084 D4)", async () => {
    const { index } = await indexed([{ lines: [[KA, UDATTA, KHA, ANUDATTA, GA]] }]);
    const occurrencesOf = (q: string) => {
      const r = searchPassages(index, WORKSPACE_A, q);
      if (r.outcome !== "MATCHES") throw new Error(r.outcome);
      expect(r.matches[0]?.graphemeBoundaries).toBe("NOT_EVALUATED");
      expect(r.combiningMarkCheck.property).toBe("General_Category=Mark");
      expect(r.combiningMarkCheck.unicodeVersion).toMatch(/^\d+\.\d+/);
      return r.matches[0]?.occurrences;
    };
    // An unaccented query matches only part of an accented sequence: disclosed, not presented as complete.
    expect(occurrencesOf(KA)).toEqual([
      { start: 0, end: 1, startsWithCombiningMark: false, followedByCombiningMark: true },
    ]);
    expect(occurrencesOf(KA + UDATTA)).toEqual([
      { start: 0, end: 2, startsWithCombiningMark: false, followedByCombiningMark: false },
    ]);
    expect(occurrencesOf(UDATTA + KHA)).toEqual([
      { start: 1, end: 3, startsWithCombiningMark: true, followedByCombiningMark: true },
    ]);
    expect(occurrencesOf(GA)).toEqual([
      { start: 4, end: 5, startsWithCombiningMark: false, followedByCombiningMark: false },
    ]);
  });

  it("returns NO_MATCH in an empty workspace and rejects empty or ill-formed queries", async () => {
    const index = memoryPassageIndex();
    expect(searchPassages(index, WORKSPACE_A, KA)).toMatchObject({
      outcome: "NO_MATCH",
      matches: [],
      notSearched: [],
    });
    expect(searchPassages(index, WORKSPACE_A, "").outcome).toBe("INVALID_QUERY");
    expect(searchPassages(index, WORKSPACE_A, String.fromCharCode(0xd800)).outcome).toBe(
      "INVALID_QUERY",
    );
  });
});

describe("workspace isolation and rights (DR-024, DR-028)", () => {
  it("the index adapter returns only the requested workspace's snapshots", async () => {
    const index = memoryPassageIndex();
    index.add((await snapshotOf([{ lines: [[KA]] }], WORKSPACE_A)).bundle);
    index.add((await snapshotOf([{ lines: [[KHA]] }], WORKSPACE_B)).bundle);
    expect(index.snapshotsIn(WORKSPACE_A).map((s) => s.bundle.workspaceId)).toEqual([WORKSPACE_A]);
    expect(index.snapshotsIn(WORKSPACE_B).map((s) => s.bundle.workspaceId)).toEqual([WORKSPACE_B]);
  });

  it("search drops another workspace's material even if an index wrongly returns it", async () => {
    const foreign = (await snapshotOf([{ lines: [[KA]] }, { image: true }], WORKSPACE_B)).bundle;
    const leakyIndex = { snapshotsIn: () => [{ bundle: foreign, verificationRecords: [] }] };
    expect(searchPassages(leakyIndex, WORKSPACE_A, KA)).toMatchObject({
      outcome: "NO_MATCH",
      matches: [],
      notSearched: [],
    });
  });

  it("never returns or discloses another workspace's material", async () => {
    const index = memoryPassageIndex();
    index.add((await snapshotOf([{ lines: [[KA]] }, { image: true }], WORKSPACE_A)).bundle);
    index.add((await snapshotOf([{ lines: [[KA, GA]] }], WORKSPACE_B)).bundle);
    const a = searchPassages(index, WORKSPACE_A, KA);
    const b = searchPassages(index, WORKSPACE_B, KA);
    expect(
      a.outcome === "MATCHES" && a.matches.every((m) => m.rights.workspaceId === WORKSPACE_A),
    ).toBe(true);
    expect(b.outcome === "MATCHES" && b.matches.map((m) => m.original)).toEqual([KA + GA]);
    expect(b.outcome === "MATCHES" && b.notSearched).toEqual([]); // A's image-only page is not disclosed to B
    expect(searchPassages(index, WORKSPACE_B, GA + GA).outcome).toBe("NO_MATCH");
    expect(searchPassages(index, id(43), KA)).toMatchObject({
      outcome: "NO_MATCH",
      matches: [],
      notSearched: [],
    });
  });

  it("never presents a result as evidence or as shareable", async () => {
    const { index } = await indexed([{ lines: [[KA]] }]);
    const response = searchPassages(index, WORKSPACE_A, KA);
    if (response.outcome !== "MATCHES") throw new Error(response.outcome);
    for (const m of response.matches) {
      expect(m.evidence).toBe("NOT_EVALUATED");
      expect(m.rights.sharedOrPublicUse).toBe("NOT_PERMITTED");
      expect(m.rights.licence).toBe("USER_ATTESTED_UNVERIFIED");
    }
  });
});

describe("verification disclosure (DR-084 D3)", () => {
  const verificationOf = (index: ReturnType<typeof memoryPassageIndex>, q: string) => {
    const r = searchPassages(index, WORKSPACE_A, q);
    if (r.outcome !== "MATCHES") throw new Error(r.outcome);
    return r.matches[0]?.verification;
  };

  it("derives UNVERIFIED only when there is no collation record; integrity checks are not textual verification", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA]] }]);
    const p1 = bundle.passages[0];
    if (p1 === undefined) throw new Error("setup");
    index.addVerificationRecord({
      ...collation("Passage", p1.id, "PASS"),
      checkType: "INTEGRITY_HASH",
      method: "AUTOMATED_RULE",
    });
    expect(verificationOf(index, KA)).toEqual({
      collationRecords: [],
      collationResults: { PASS: 0, FAIL: 0, PARTIAL: 0, NOT_APPLICABLE: 0 },
      derivedState: "UNVERIFIED",
    });
  });

  it("returns passing collation records unmodified and assigns no derived state without an approved mapping", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA]] }]);
    const p1 = bundle.passages[0];
    if (p1 === undefined) throw new Error("setup");
    const pass = collation("Passage", p1.id, "PASS");
    index.addVerificationRecord(pass);
    expect(verificationOf(index, KA)).toEqual({
      collationRecords: [pass],
      collationResults: { PASS: 1, FAIL: 0, PARTIAL: 0, NOT_APPLICABLE: 0 },
      derivedState: null,
    });
  });

  it("keeps FAIL and PARTIAL distinguishable, including records on the snapshot", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA]] }]);
    const p1 = bundle.passages[0];
    if (p1 === undefined) throw new Error("setup");
    index.addVerificationRecord(collation("Passage", p1.id, "PARTIAL"));
    index.addVerificationRecord(collation("SourceSnapshot", bundle.snapshot.id, "FAIL"));
    const v = verificationOf(index, KA);
    expect(v?.collationResults).toEqual({ PASS: 0, FAIL: 1, PARTIAL: 1, NOT_APPLICABLE: 0 });
    expect(v?.collationRecords.map((r) => [r.target.type, r.result])).toEqual([
      ["Passage", "PARTIAL"],
      ["SourceSnapshot", "FAIL"],
    ]);
    expect(v?.derivedState).toBeNull();
  });

  it("introduces no verification status of its own", async () => {
    const { index } = await indexed([{ lines: [[KA]] }]);
    const v = verificationOf(index, KA);
    expect(Object.keys(v ?? {}).sort()).toEqual([
      "collationRecords",
      "collationResults",
      "derivedState",
    ]);
  });
});

describe("index immutability", () => {
  it("rejects re-indexing a snapshot or a Passage, and records for unknown targets", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA]] }]);
    expect(() => index.add(bundle)).toThrow(/immutable/);
    const reused = {
      ...bundle,
      snapshot: { ...bundle.snapshot, id: id(901) },
      passages: bundle.passages.map((p) => ({ ...p, snapshotId: id(901) })),
    };
    expect(() =>
      index.add({
        ...reused,
        pageRefs: bundle.pageRefs.map((r) => ({ ...r, snapshotId: id(901) })),
      }),
    ).toThrow(/already indexed/);
    expect(() => index.addVerificationRecord(collation("Passage", id(999), "PASS"))).toThrow(
      /no indexed/,
    );
  });

  it("rejects an invalid snapshot", async () => {
    const index = memoryPassageIndex();
    const { bundle } = await snapshotOf([{ lines: [[KA]] }]);
    const p = bundle.passages[0];
    if (p?.text.contentState !== "STORED") throw new Error("setup");
    const tampered = { ...bundle, passages: [{ ...p, text: { ...p.text, original: KHA } }] };
    expect(() => index.add(tampered)).toThrow(/cannot index/);
  });

  it("is unaffected by later changes to the caller's objects or to returned results", async () => {
    const { index, bundle } = await indexed([{ lines: [[KA, UDATTA]] }]);
    const p = bundle.passages[0];
    if (p?.text.contentState === "STORED") (p.text as { original: string }).original = cp(0x0041);
    const first = searchPassages(index, WORKSPACE_A, KA + UDATTA);
    if (first.outcome !== "MATCHES") throw new Error(first.outcome);
    (first.matches[0] as { original: string }).original = "changed";
    const again = searchPassages(index, WORKSPACE_A, KA + UDATTA);
    expect(again.outcome === "MATCHES" && again.matches[0]?.original).toBe(KA + UDATTA);
  });
});
