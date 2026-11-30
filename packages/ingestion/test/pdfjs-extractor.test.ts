import { describe, expect, it } from "vitest";
import { pdfjsTextExtractor } from "../src/adapters/pdfjs-extractor.js";
import type { RawPage } from "../src/ports.js";
import { buildPdf, cp } from "./synthetic-pdf.js";

// Synthetic Devanagari and Vedic material; not quotations from any source.
const KA = cp(0x0915);
const KHA = cp(0x0916);
const GA = cp(0x0917);
const UDATTA = cp(0x0951);
const ANUDATTA = cp(0x0952);

async function pages(bytes: Uint8Array): Promise<RawPage[]> {
  const result = await pdfjsTextExtractor.extract(bytes);
  if (!result.ok) throw new Error(`${result.code}: ${result.message}`);
  return [...result.pages];
}

function runTexts(page: RawPage | undefined): string[] {
  if (page === undefined || !page.ok) throw new Error("page not extracted");
  return page.runs.map((r) => r.text);
}

describe("pdf.js text-layer extraction preserves text exactly", () => {
  it("keeps Devanagari letters, Vedic accents and their order", async () => {
    const [page] = await pages(
      buildPdf([
        {
          lines: [
            [KA, ANUDATTA, KHA, UDATTA, GA],
            [KA, UDATTA, ANUDATTA],
            [KA, ANUDATTA, UDATTA],
          ],
        },
      ]),
    );
    expect(runTexts(page)).toEqual([
      KA + ANUDATTA + KHA + UDATTA + GA,
      KA + UDATTA + ANUDATTA,
      KA + ANUDATTA + UDATTA,
    ]);
  });

  it("does not normalise: precomposed and decomposed sequences stay distinct", async () => {
    const nfc = cp(0xe9);
    const nfd = cp(0x65, 0x0301);
    const [page] = await pages(buildPdf([{ lines: [[nfc], [nfd], [cp(0xfb01)]] }]));
    expect(runTexts(page)).toEqual([nfc, nfd, cp(0xfb01)]);
  });

  it("keeps characters that pdf.js getTextContent() drops or turns into spaces", async () => {
    const specials = [0xfeff, 0x200d, 0x200c, 0x200b, 0x00a0, 0x00ad, 0x0009, 0x2028, 0x200f].map(
      (c) => cp(c),
    );
    const [page] = await pages(buildPdf([{ lines: specials.map((s) => [KA, s, KHA]) }]));
    expect(runTexts(page)).toEqual(specials.map((s) => KA + s + KHA));
  });

  it("keeps a virama + ZWJ sequence, astral characters and Sanskrit punctuation", async () => {
    const units = [
      cp(0x094d, 0x200d),
      cp(0x1d538),
      cp(0x0964),
      cp(0x0965),
      cp(0x093d),
      cp(0x0950),
      ",",
      "(",
      "'",
    ];
    const [page] = await pages(buildPdf([{ lines: [units] }]));
    expect(runTexts(page)).toEqual([units.join("")]);
  });

  it("records line structure as positioning operators, without inserting newlines", async () => {
    const [page] = await pages(buildPdf([{ lines: [[KA], [KHA], [GA]] }]));
    if (page === undefined || !page.ok) throw new Error("page not extracted");
    expect(page.runs.map((r) => r.positioning)).toEqual([
      ["beginText", "moveText"],
      ["nextLine"],
      ["nextLine"],
    ]);
    expect(page.runs.map((r) => r.text).join("")).toBe(KA + KHA + GA);
  });

  it("reports pages in order, including empty and image-only pages", async () => {
    const result = await pages(
      buildPdf([{ lines: [[KA]] }, {}, { image: true }, { lines: [[KHA]] }]),
    );
    expect(result.map((p) => p.pageNumber)).toEqual([1, 2, 3, 4]);
    expect(result.map((p) => (p.ok ? [p.runs.length, p.imageCount] : "failed"))).toEqual([
      [1, 0],
      [0, 0],
      [0, 1],
      [1, 0],
    ]);
  });

  it("marks invisible text (rendering mode 3), as used by OCR layers", async () => {
    const [page] = await pages(buildPdf([{ lines: [[KA]], invisibleText: true }]));
    expect(page?.ok && page.runs[0]?.invisible).toBe(true);
  });

  // KNOWN LIMITATION (pinned so that a library change is noticed): a malformed
  // ToUnicode entry mapping to an unpaired surrogate is turned by pdf.js into a
  // different, valid character (U+10000). The substitution happens inside the
  // library and cannot be detected from its output. Quarantine of unpaired
  // surrogates is therefore enforced only for text that reaches RiseWise.
  it("LIMITATION: pdf.js rewrites a ToUnicode entry for U+D800 as U+10000", async () => {
    const [page] = await pages(buildPdf([{ lines: [[cp(0xd800)]] }]));
    expect(runTexts(page)).toEqual([cp(0x10000)]);
  });
});

describe("pdf.js extraction failures are explicit", () => {
  it("reports a corrupt file with a PDF header as INVALID_PDF", async () => {
    const corrupt = new TextEncoder().encode("%PDF-1.7\nthis is not a PDF body\n");
    const result = await pdfjsTextExtractor.extract(corrupt);
    expect(result).toMatchObject({ ok: false, code: "INVALID_PDF" });
  });

  it("reports a truncated PDF as INVALID_PDF", async () => {
    const whole = buildPdf([{ lines: [[KA]] }]);
    const result = await pdfjsTextExtractor.extract(whole.slice(0, Math.floor(whole.length / 2)));
    expect(result).toMatchObject({ ok: false, code: "INVALID_PDF" });
  });

  it("identifies itself with the installed library version and method", () => {
    expect(pdfjsTextExtractor.name).toBe("pdfjs-dist");
    expect(pdfjsTextExtractor.version).toBe("6.5.438");
    expect(pdfjsTextExtractor.method).toBe("operator-list-glyph-unicode");
  });
});
