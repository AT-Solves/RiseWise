import { checkSnapshotPassages, Passage, verifyPassageIntegrity } from "@risewise/core";
import { describe, expect, it } from "vitest";
import { checkPdfPageSnapshot, type PdfPageSnapshot } from "../src/model.js";
import { segmentPdfByPage } from "../src/segment.js";
import { tracePassage, verifyPassageOrigin } from "../src/trace.js";
import {
  ANUDATTA,
  ASTRAL,
  AVAGRAHA,
  acquire,
  DANDA,
  DOUBLE_DANDA,
  GA,
  id,
  KA,
  KHA,
  NFC_E,
  NFD_E,
  newId,
  now,
  SOURCE,
  snapshotOf,
  UDATTA,
  VIRAMA,
  WORKSPACE_A,
  ZWJ,
  ZWNJ,
} from "./helpers.js";

const textOf = (bundle: PdfPageSnapshot, i: number) => {
  const p = bundle.passages[i];
  return p?.text.contentState === "STORED" ? p.text.original : undefined;
};

describe("pdf.page@1 passage creation (DR-083 P4, P5)", () => {
  it("creates one Passage per text page whose original is the exact run concatenation", async () => {
    const { bundle } = await snapshotOf([
      {
        lines: [
          [KA, ANUDATTA, KHA, UDATTA],
          [GA, VIRAMA, ZWJ, KA],
          [KA, VIRAMA, ZWNJ, KHA, DANDA],
        ],
      },
      { lines: [[NFC_E, NFD_E, ASTRAL, AVAGRAHA, DOUBLE_DANDA]] },
    ]);
    expect(bundle.passages).toHaveLength(2);
    expect(textOf(bundle, 0)).toBe(
      KA + ANUDATTA + KHA + UDATTA + GA + VIRAMA + ZWJ + KA + KA + VIRAMA + ZWNJ + KHA + DANDA,
    );
    expect(textOf(bundle, 1)).toBe(NFC_E + NFD_E + ASTRAL + AVAGRAHA + DOUBLE_DANDA);
  });

  it("inserts no characters between runs and keeps run boundaries as layout offsets", async () => {
    const { bundle } = await snapshotOf([{ lines: [[KA, UDATTA], [ASTRAL, KHA], [GA]] }]);
    expect(textOf(bundle, 0)).toBe(KA + UDATTA + ASTRAL + KHA + GA);
    expect(bundle.layouts[0]?.runs).toEqual([
      { start: 0, end: 2, positioning: ["beginText", "moveText"] },
      { start: 2, end: 4, positioning: ["nextLine"] },
      { start: 4, end: 5, positioning: ["nextLine"] },
    ]);
  });

  it("maps every PDF page: only text pages become Passages; blank, image-only and invisible-text pages do not", async () => {
    const { bundle } = await snapshotOf([
      { lines: [[KA]] },
      {},
      { image: true },
      { lines: [[KHA]], invisibleText: true },
      { lines: [[GA]] },
    ]);
    expect(
      bundle.pages.map((p) => [p.pdfPageIndex, p.outcome === "PASSAGE" ? "PASSAGE" : p.reason]),
    ).toEqual([
      [1, "PASSAGE"],
      [2, "NO_CONTENT"],
      [3, "IMAGE_ONLY"],
      [4, "INVISIBLE_TEXT_LAYER"],
      [5, "PASSAGE"],
    ]);
    expect(bundle.passages.map((_, i) => textOf(bundle, i))).toEqual([KA, GA]);
    expect(bundle.pageRefs.map((r) => r.pdfPageIndex)).toEqual([1, 5]);
  });

  it("creates no empty Passage for a blank page, and keeps its page index and extraction outcome (DR-084 D1)", async () => {
    const { bundle } = await snapshotOf([{ lines: [[KA]] }, {}]);
    expect(bundle.passages).toHaveLength(1);
    expect(bundle.passages.some((_, i) => textOf(bundle, i) === "")).toBe(false);
    expect(bundle.pages[1]).toEqual({
      pdfPageIndex: 2,
      outcome: "NOT_REPRESENTED",
      reason: "NO_CONTENT",
      extractionStatus: "NO_CONTENT",
      extractionWarnings: [],
    });
    expect(bundle.segmentation.extractionId).toBeDefined();
  });

  it("creates no Passage for invisible (OCR-layer) text, and keeps the page outcome and warning (DR-084 D2)", async () => {
    const { bundle } = await snapshotOf([
      { lines: [[KA, UDATTA]], invisibleText: true },
      { lines: [[KHA]] },
    ]);
    expect(bundle.passages.map((_, i) => textOf(bundle, i))).toEqual([KHA]);
    expect(bundle.pages[0]).toEqual({
      pdfPageIndex: 1,
      outcome: "NOT_REPRESENTED",
      reason: "INVISIBLE_TEXT_LAYER",
      extractionStatus: "TEXT_LAYER",
      extractionWarnings: ["INVISIBLE_TEXT"],
    });
  });

  it("produces a snapshot with no Passages when every page is blank", async () => {
    const { bundle } = await snapshotOf([{}, {}]);
    expect(bundle.passages).toEqual([]);
    expect(bundle.snapshot.passageOrder).toEqual([]);
    expect(bundle.pages.map((p) => p.outcome === "NOT_REPRESENTED" && p.reason)).toEqual([
      "NO_CONTENT",
      "NO_CONTENT",
    ]);
  });

  it("reuses the M1 SourceSnapshot and Passage models, produced by the acquisition", async () => {
    const { bundle, outcome } = await snapshotOf([{ lines: [[KA]] }, { lines: [[KHA]] }]);
    expect(bundle.snapshot.producedBy).toEqual({
      kind: "ACQUISITION",
      acquisitionId: outcome.acquisition.id,
    });
    expect(bundle.snapshot.sourceId).toBe(SOURCE);
    expect(bundle.snapshot.passageOrder).toEqual(bundle.passages.map((p) => p.id));
    expect(checkSnapshotPassages(bundle.snapshot, bundle.passages)).toEqual({ ok: true });
    for (const p of bundle.passages) expect(verifyPassageIntegrity(p)).toEqual({ ok: true });
    expect("contentHash" in bundle.snapshot).toBe(false); // ADR-0028 §6 still open
  });

  it("records the segmentation profile, extractor and inputs in parse provenance", async () => {
    const { bundle, outcome } = await snapshotOf([{ lines: [[KA]] }]);
    expect(bundle.segmentation).toMatchObject({
      profileId: "pdf.page",
      profileVersion: "1",
      extractionId: outcome.extraction.id,
    });
    expect(bundle.provenance).toMatchObject({
      activity: "parse",
      entityRef: { type: "SourceSnapshot", id: bundle.snapshot.id },
      agent: { agentId: id(5), version: "pdf.page@1" },
      used: [
        { type: "PdfExtraction", id: outcome.extraction.id },
        {
          type: "Acquisition",
          id: outcome.acquisition.id,
          contentHash: outcome.extraction.pdfSha256,
        },
      ],
      parameters: {
        segmentationProfile: "pdf.page",
        segmentationProfileVersion: "1",
        segmentationKind: "physical-page",
        extractor: "pdfjs-dist@6.5.438",
        extractionMethod: "operator-list-glyph-unicode",
        runJoin: "exact-concatenation",
      },
    });
  });

  it("records the PDF page index as physical provenance only, never as a Locus or printed page", async () => {
    const { bundle } = await snapshotOf([{ lines: [[KA]] }]);
    expect(bundle.pageRefs[0]).toEqual({
      passageId: bundle.passages[0]?.id,
      snapshotId: bundle.snapshot.id,
      sourceId: SOURCE,
      acquisitionId: bundle.snapshot.producedBy.acquisitionId,
      pdfSha256: bundle.segmentation.pdfSha256,
      pdfPageIndex: 1,
    });
    expect(Object.keys(bundle).some((k) => /locus|loci|citation/i.test(k))).toBe(false);
  });

  it("carries extraction warnings forward for disclosure", async () => {
    const { bundle } = await snapshotOf([{ lines: [[KA]], image: true }]);
    expect(bundle.pages[0]).toMatchObject({
      outcome: "PASSAGE",
      extractionWarnings: ["IMAGES_WITH_TEXT"],
    });
  });
});

describe("traceability and immutability", () => {
  it("traces a Passage to its snapshot, acquisition, page and original PDF bytes", async () => {
    const { bundle, outcome, blobStore } = await snapshotOf([
      { lines: [[KA]] },
      { lines: [[KHA]] },
    ]);
    const second = bundle.passages[1];
    if (second === undefined) throw new Error("missing");
    expect(tracePassage(bundle, second.id)).toMatchObject({
      snapshot: { id: bundle.snapshot.id },
      sourceId: SOURCE,
      acquisitionId: outcome.acquisition.id,
      pdfSha256: outcome.extraction.pdfSha256,
      pdfPageIndex: 2,
    });
    expect((await verifyPassageOrigin(bundle, second.id, blobStore)).ok).toBe(true);
    expect(await verifyPassageOrigin(bundle, second.id, { get: async () => undefined })).toEqual({
      ok: false,
      reason: "original bytes are not held",
    });
    expect(tracePassage(bundle, id(999))).toBeUndefined();
  });

  it("segmenting again creates a new snapshot with the same content; the first is unchanged", async () => {
    const { outcome } = await acquire([{ lines: [[KA, UDATTA]] }]);
    const deps = { newId, now, segmenterAgentId: id(5) };
    const first = segmentPdfByPage(outcome, SOURCE, deps);
    const copy = structuredClone(first);
    const second = segmentPdfByPage(outcome, SOURCE, deps);
    expect(second.snapshot.id).not.toBe(first.snapshot.id);
    expect(second.passages[0]?.id).not.toBe(first.passages[0]?.id);
    expect(second.passages[0]?.text.contentHash).toBe(first.passages[0]?.text.contentHash);
    expect(first).toEqual(copy);
  });

  it("refuses a Source that differs from the one recorded at acquisition, and official-corpus outcomes", async () => {
    const { outcome } = await acquire([{ lines: [[KA]] }]);
    const deps = { newId, now, segmenterAgentId: id(5) };
    expect(() => segmentPdfByPage(outcome, id(77), deps)).toThrow(/does not match/);
    const official = { ...outcome, context: { corpus: "OFFICIAL" as const } };
    expect(() => segmentPdfByPage(official, SOURCE, deps)).toThrow(
      /official-corpus acquisition is blocked/,
    );
  });
});

describe("structural checks reject invalid snapshots", () => {
  async function valid() {
    return (await snapshotOf([{ lines: [[KA], [KHA]] }, { lines: [[GA]] }])).bundle;
  }

  it("accepts a well-formed snapshot", async () => {
    expect(checkPdfPageSnapshot(await valid())).toEqual({ ok: true });
  });

  it("rejects two pages mapped to the same Passage (duplicate / overlap)", async () => {
    const b = await valid();
    const first = b.pages[0];
    if (first?.outcome !== "PASSAGE") throw new Error("setup");
    const pages = [first, { ...first, pdfPageIndex: 2 }];
    expect(checkPdfPageSnapshot({ ...b, pages }).ok).toBe(false);
  });

  it("rejects a duplicated Passage", async () => {
    const b = await valid();
    const p = b.passages[0];
    if (p === undefined) throw new Error("setup");
    expect(checkPdfPageSnapshot({ ...b, passages: [p, p] }).ok).toBe(false);
  });

  it("rejects altered original text, layout gaps and layouts that do not cover the text", async () => {
    const b = await valid();
    const p = b.passages[0];
    if (p?.text.contentState !== "STORED") throw new Error("setup");
    const altered = Passage.parse({ ...p, text: { ...p.text, original: `${p.text.original} ` } });
    expect(checkPdfPageSnapshot({ ...b, passages: [altered, ...b.passages.slice(1)] }).ok).toBe(
      false,
    );

    const layout = b.layouts[0];
    if (layout === undefined) throw new Error("setup");
    const gap = {
      ...layout,
      runs: [
        { start: 0, end: 1, positioning: [] },
        { start: 2, end: 2, positioning: [] },
      ],
    };
    expect(checkPdfPageSnapshot({ ...b, layouts: [gap, ...b.layouts.slice(1)] }).ok).toBe(false);
    const short = { ...layout, runs: [{ start: 0, end: 1, positioning: [] }] };
    expect(checkPdfPageSnapshot({ ...b, layouts: [short, ...b.layouts.slice(1)] }).ok).toBe(false);
  });

  it("rejects a wrong page reference, a reordered snapshot or a snapshot from another acquisition", async () => {
    const b = await valid();
    const ref = b.pageRefs[0];
    if (ref === undefined) throw new Error("setup");
    expect(
      checkPdfPageSnapshot({
        ...b,
        pageRefs: [{ ...ref, pdfPageIndex: 7 }, ...b.pageRefs.slice(1)],
      }).ok,
    ).toBe(false);
    const reversed = { ...b.snapshot, passageOrder: [...b.snapshot.passageOrder].reverse() };
    expect(checkPdfPageSnapshot({ ...b, snapshot: reversed }).ok).toBe(false);
    const other = {
      ...b.snapshot,
      producedBy: { kind: "ACQUISITION" as const, acquisitionId: id(888) },
    };
    expect(checkPdfPageSnapshot({ ...b, snapshot: other }).ok).toBe(false);
  });

  it("is bound to its workspace", async () => {
    const b = await valid();
    expect(b.workspaceId).toBe(WORKSPACE_A);
  });
});
