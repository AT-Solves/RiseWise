import { getDocument, OPS, VerbosityLevel, version } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { ExtractorResult, PdfTextExtractor, RawPage, RawRun } from "../ports.js";

/*
 * PDF.js adapter. Text is taken from the operator list: the exact Unicode
 * that each glyph maps to (via the PDF's ToUnicode map or font encoding), in
 * content-stream order. PDF.js's getTextContent() is NOT used, because it
 * drops or rewrites characters even with normalisation disabled (ZWJ, ZWNJ,
 * zero-width space, soft hyphen and RLM are removed; U+FEFF, NBSP, tab and
 * U+2028 become spaces). Nothing here performs OCR, normalisation or network
 * access.
 */

const TEXT_SHOW = new Set<number>([
  OPS.showText,
  OPS.showSpacedText,
  OPS.nextLineShowText,
  OPS.nextLineSetSpacingShowText,
]);

const POSITIONING = new Map<number, string>([
  [OPS.beginText, "beginText"],
  [OPS.moveText, "moveText"],
  [OPS.setLeadingMoveText, "setLeadingMoveText"],
  [OPS.setTextMatrix, "setTextMatrix"],
  [OPS.nextLine, "nextLine"],
]);

const IMAGE_PAINT = new Set<number>([
  OPS.paintImageXObject,
  OPS.paintInlineImageXObject,
  OPS.paintInlineImageXObjectGroup,
  OPS.paintImageXObjectRepeat,
  OPS.paintImageMaskXObject,
  OPS.paintImageMaskXObjectGroup,
  OPS.paintImageMaskXObjectRepeat,
  OPS.paintSolidColorImageMask,
]);

/** Text rendering modes 3 and 7 draw nothing visible (PDF 32000-1 §9.3.6). */
const INVISIBLE_MODES = new Set([3, 7]);

interface Glyph {
  readonly unicode: string;
}

function isGlyph(value: unknown): value is Glyph {
  return (
    typeof value === "object" && value !== null && typeof (value as Glyph).unicode === "string"
  );
}

function glyphsOf(args: readonly unknown[]): Glyph[] {
  const list = args.find(Array.isArray) as unknown[] | undefined;
  return (list ?? []).filter(isGlyph);
}

export function readOperatorList(
  fnArray: readonly number[],
  argsArray: readonly unknown[],
): Omit<RawPage & { ok: true }, "pageNumber" | "ok"> {
  const runs: RawRun[] = [];
  let pending: string[] = [];
  let renderMode = 0;
  let imageCount = 0;
  fnArray.forEach((fn, i) => {
    const args = (argsArray[i] as unknown[] | null) ?? [];
    const positioning = POSITIONING.get(fn);
    if (positioning !== undefined) {
      pending.push(positioning);
    } else if (fn === OPS.setTextRenderingMode) {
      renderMode = typeof args[0] === "number" ? args[0] : renderMode;
    } else if (IMAGE_PAINT.has(fn)) {
      imageCount++;
    } else if (TEXT_SHOW.has(fn)) {
      if (fn === OPS.nextLineShowText || fn === OPS.nextLineSetSpacingShowText)
        pending.push("nextLine");
      const glyphs = glyphsOf(args);
      runs.push({
        text: glyphs.map((g) => g.unicode).join(""),
        positioning: pending,
        invisible: INVISIBLE_MODES.has(renderMode),
        unmappedGlyphCount: glyphs.filter((g) => g.unicode.length === 0).length,
      });
      pending = [];
    }
  });
  return { runs, imageCount };
}

function errorCode(error: unknown): "INVALID_PDF" | "ENCRYPTED" | "EXTRACTOR_ERROR" {
  const name = error instanceof Error ? error.name : "";
  if (name === "InvalidPDFException") return "INVALID_PDF";
  if (name === "PasswordException") return "ENCRYPTED";
  return "EXTRACTOR_ERROR";
}

export const pdfjsTextExtractor: PdfTextExtractor = {
  name: "pdfjs-dist",
  version,
  method: "operator-list-glyph-unicode",
  async extract(bytes: Uint8Array): Promise<ExtractorResult> {
    const task = getDocument({
      data: bytes,
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      isOffscreenCanvasSupported: false,
      isImageDecoderSupported: false,
      enableXfa: false,
      disableAutoFetch: true,
      stopAtErrors: true,
      verbosity: VerbosityLevel.ERRORS,
    });
    try {
      const doc = await task.promise;
      const pages: RawPage[] = [];
      for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
        try {
          const page = await doc.getPage(pageNumber);
          const ops = await page.getOperatorList();
          pages.push({ pageNumber, ok: true, ...readOperatorList(ops.fnArray, ops.argsArray) });
        } catch (error) {
          pages.push({
            pageNumber,
            ok: false,
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }
      return { ok: true, pages };
    } catch (error) {
      return {
        ok: false,
        code: errorCode(error),
        message: error instanceof Error ? error.message : String(error),
      };
    } finally {
      await task.destroy();
    }
  },
};
