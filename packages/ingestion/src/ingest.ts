import { Acquisition, hashSourceText, isWellFormedText, ProvenanceRecord } from "@risewise/core";
import { hashBytes, hasPdfHeader } from "./bytes.js";
import {
  type IngestionOutcome,
  IngestPdfRequest,
  NOT_ESTABLISHED,
  type PageExtraction,
  type PageWarning,
  PdfExtraction,
  type TextRun,
} from "./model.js";
import type { IngestionDeps, RawPage } from "./ports.js";

/** Why the official corpus cannot accept uploads yet. Each item is an open governance decision. */
export const OFFICIAL_CORPUS_BLOCKERS = [
  "source-model.md §5: official sources are acquired only after rights review approves acquisition; no approval record or process is defined",
  "DR-032 / OQ-L04: who may verify licences is undecided",
  "OQ-L01 / OQ-L15: rights per use context and the resulting access class are undecided",
  "DR-043 / OQ-L05: first-party corpus strategy and licence are undecided",
] as const;

const REPLACEMENT_CHARACTER = String.fromCharCode(0xfffd);

/** Turns an extractor's raw page into a page record, applying the fidelity rules. Never alters text. */
export function classifyPage(raw: RawPage): PageExtraction {
  if (!raw.ok) {
    return {
      pageNumber: raw.pageNumber,
      status: "FAILED",
      runs: [],
      imageCount: 0,
      warnings: [],
      error: raw.message,
    };
  }
  if (raw.runs.some((r) => !isWellFormedText(r.text))) {
    return {
      pageNumber: raw.pageNumber,
      status: "QUARANTINED",
      runs: [],
      imageCount: raw.imageCount,
      warnings: [],
      error: "text layer contains unpaired surrogates; withheld, not repaired (ADR-0021)",
    };
  }
  const runs: TextRun[] = raw.runs.map((r, index) => ({
    index,
    text: r.text,
    textHash: hashSourceText(r.text),
    positioning: [...r.positioning],
    invisible: r.invisible,
    unmappedGlyphCount: r.unmappedGlyphCount,
  }));
  const hasText = runs.some((r) => r.text.length > 0 || r.unmappedGlyphCount > 0);
  const warnings: PageWarning[] = [];
  if (runs.some((r) => r.unmappedGlyphCount > 0)) warnings.push("UNMAPPED_GLYPHS");
  if (runs.some((r) => r.invisible && r.text.length > 0)) warnings.push("INVISIBLE_TEXT");
  if (runs.some((r) => r.text.includes(REPLACEMENT_CHARACTER)))
    warnings.push("REPLACEMENT_CHARACTER");
  if (hasText && raw.imageCount > 0) warnings.push("IMAGES_WITH_TEXT");
  const status = hasText ? "TEXT_LAYER" : raw.imageCount > 0 ? "IMAGE_ONLY" : "NO_CONTENT";
  return { pageNumber: raw.pageNumber, status, runs, imageCount: raw.imageCount, warnings };
}

/**
 * Ingests one PDF upload: checks it, keeps the original bytes, and records the
 * extractor's reading of its text layer with provenance. Nothing is verified,
 * approved, segmented into Passages or activated.
 */
export async function ingestPdf(
  input: IngestPdfRequest,
  deps: IngestionDeps,
): Promise<IngestionOutcome> {
  const request = IngestPdfRequest.parse(input);

  if (request.context.corpus === "OFFICIAL") {
    return { result: "BLOCKED", blockers: OFFICIAL_CORPUS_BLOCKERS };
  }
  const bytes = request.bytes;
  if (bytes.length === 0)
    return { result: "REJECTED", reason: "EMPTY_FILE", message: "the file is empty" };
  if (bytes.length > deps.maxBytes) {
    return {
      result: "REJECTED",
      reason: "TOO_LARGE",
      message: `the file exceeds ${deps.maxBytes} bytes`,
    };
  }
  if (!hasPdfHeader(bytes)) {
    return {
      result: "REJECTED",
      reason: "NOT_PDF",
      message: "no %PDF- header in the first 1024 bytes",
    };
  }

  // Identity is taken from the exact bytes received; storage and extraction get their own copies.
  const pdfSha256 = hashBytes(bytes);
  const storage = await deps.blobStore.put(pdfSha256, bytes.slice());

  const acquisition = Acquisition.parse({
    id: deps.newId(),
    method: "USER_UPLOAD",
    acquiredAt: deps.now(),
    agentId: request.submittedBy,
    manifest: {
      files: [
        {
          path: request.fileName,
          sizeBytes: bytes.length,
          sha256: pdfSha256,
          format: "application/pdf",
        },
      ],
    },
  });
  const acquire = ProvenanceRecord.parse({
    id: deps.newId(),
    entityRef: { type: "Acquisition", id: acquisition.id, contentHash: pdfSha256 },
    activity: "acquire",
    agent: { agentId: request.submittedBy },
    startedAt: acquisition.acquiredAt,
    parameters: {
      sourceId: request.sourceId,
      fileName: request.fileName,
      corpus: request.context.corpus,
      workspaceId: request.context.workspaceId,
    },
    recordedBy: request.submittedBy,
  });
  const common = {
    context: request.context,
    rightsAttestation: request.rightsAttestation,
    acquisition,
    storage,
    established: NOT_ESTABLISHED,
  } as const;

  const startedAt = deps.now();
  let result: Awaited<ReturnType<typeof deps.extractor.extract>>;
  try {
    result = await deps.extractor.extract(bytes.slice());
  } catch (error) {
    result = {
      ok: false,
      code: "EXTRACTOR_ERROR",
      message: error instanceof Error ? error.message : String(error),
    };
  }
  if (!result.ok) {
    return {
      result: "PARSE_FAILED",
      lifecycleState: "PARSE_FAILED",
      provenance: [acquire],
      reason: result.code,
      message: result.message,
      ...common,
    };
  }
  if (result.pages.length === 0) {
    return {
      result: "PARSE_FAILED",
      lifecycleState: "PARSE_FAILED",
      provenance: [acquire],
      reason: "NO_PAGES",
      message: "the PDF has no pages",
      ...common,
    };
  }

  const extraction = PdfExtraction.parse({
    id: deps.newId(),
    acquisitionId: acquisition.id,
    pdfSha256,
    extractor: {
      name: deps.extractor.name,
      version: deps.extractor.version,
      method: deps.extractor.method,
    },
    extractedAt: deps.now(),
    pages: result.pages.map(classifyPage),
  });
  const parse = ProvenanceRecord.parse({
    id: deps.newId(),
    entityRef: { type: "PdfExtraction", id: extraction.id },
    activity: "parse",
    agent: {
      agentId: deps.extractorAgentId,
      version: `${deps.extractor.name}@${deps.extractor.version}`,
    },
    used: [{ type: "Acquisition", id: acquisition.id, contentHash: pdfSha256 }],
    startedAt,
    endedAt: extraction.extractedAt,
    parameters: { method: deps.extractor.method, normalisation: "none", ocr: "none" },
    recordedBy: request.submittedBy,
  });
  return {
    result: "ACQUIRED",
    lifecycleState: "ACQUIRED",
    extraction,
    provenance: [acquire, parse],
    ...common,
  };
}
