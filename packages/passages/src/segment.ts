import {
  codePointLength,
  Passage,
  ProvenanceRecord,
  passageContentHash,
  SourceSnapshot,
  type Ulid,
} from "@risewise/core";
import type { IngestionOutcome, PageExtraction } from "@risewise/ingestion";
import {
  checkPdfPageSnapshot,
  type LayoutRun,
  type NotRepresentedReason,
  type PageMapping,
  type PassageLayout,
  PDF_PAGE_PROFILE,
  PdfPageSnapshot,
  type PhysicalPageRef,
} from "./model.js";

export interface SegmentationDeps {
  readonly newId: () => Ulid;
  readonly now: () => string;
  /** The registered Agent (kind TOOL) that applies the segmentation profile. */
  readonly segmenterAgentId: Ulid;
}

type Acquired = Extract<IngestionOutcome, { result: "ACQUIRED" }>;

/** Which pages cannot become a Passage under `pdf.page@1`, and why. */
function notRepresented(page: PageExtraction): NotRepresentedReason | undefined {
  if (
    page.status === "NO_CONTENT" ||
    page.status === "IMAGE_ONLY" ||
    page.status === "FAILED" ||
    page.status === "QUARANTINED"
  )
    return page.status;
  if (page.warnings.includes("INVISIBLE_TEXT")) return "INVISIBLE_TEXT_LAYER";
  return undefined;
}

/**
 * Applies the `pdf.page@1` profile (DR-083 P4, P5) to an acquired PDF: one
 * Passage per page whose text layer is held, `original` = the page's text runs
 * concatenated exactly in content-stream order, with nothing inserted. Run
 * boundaries go to separate layout metadata. The result is a new, immutable
 * snapshot; nothing existing is changed. It establishes no verification,
 * scholarly structure or citation.
 */
export function segmentPdfByPage(
  acquired: Acquired,
  sourceId: Ulid,
  deps: SegmentationDeps,
): PdfPageSnapshot {
  if (acquired.result !== "ACQUIRED")
    throw new Error("only an ACQUIRED ingestion outcome can be segmented");
  if (acquired.context.corpus !== "PRIVATE_RESEARCH") {
    throw new Error(
      "only private research uploads can be segmented; official-corpus acquisition is blocked (DR-082)",
    );
  }
  if (acquired.rightsAttestation === undefined)
    throw new Error("a private upload carries a rights attestation (DR-028)");
  const acquire = acquired.provenance.find((p) => p.activity === "acquire");
  if (acquire?.parameters["sourceId"] !== sourceId) {
    throw new Error("the Source does not match the Source recorded when the PDF was acquired");
  }

  const { extraction, acquisition } = acquired;
  const snapshotId = deps.newId();
  const passages: Passage[] = [];
  const layouts: PassageLayout[] = [];
  const pageRefs: PhysicalPageRef[] = [];
  const pages: PageMapping[] = [];

  for (const page of extraction.pages) {
    const reason = notRepresented(page);
    if (reason !== undefined) {
      pages.push({
        pdfPageIndex: page.pageNumber,
        outcome: "NOT_REPRESENTED",
        reason,
        extractionStatus: page.status,
        extractionWarnings: [...page.warnings],
      });
      continue;
    }
    const original = page.runs.map((r) => r.text).join("");
    const runs: LayoutRun[] = [];
    let cursor = 0;
    for (const run of page.runs) {
      const end = cursor + codePointLength(run.text);
      runs.push({ start: cursor, end, positioning: [...run.positioning] });
      cursor = end;
    }
    const passageId = deps.newId();
    passages.push(
      Passage.parse({
        id: passageId,
        snapshotId,
        text: { contentState: "STORED", original, contentHash: passageContentHash(original) },
      }),
    );
    layouts.push({
      passageId,
      profileId: PDF_PAGE_PROFILE.id,
      profileVersion: PDF_PAGE_PROFILE.version,
      runs,
    });
    pageRefs.push({
      passageId,
      snapshotId,
      sourceId,
      acquisitionId: acquisition.id,
      pdfSha256: extraction.pdfSha256,
      pdfPageIndex: page.pageNumber,
    });
    pages.push({
      pdfPageIndex: page.pageNumber,
      outcome: "PASSAGE",
      passageId,
      extractionWarnings: [...page.warnings],
    });
  }

  const snapshot = SourceSnapshot.parse({
    id: snapshotId,
    sourceId,
    producedBy: { kind: "ACQUISITION", acquisitionId: acquisition.id },
    passageOrder: passages.map((p) => p.id),
  });
  const extractor = extraction.extractor;
  const provenance = ProvenanceRecord.parse({
    id: deps.newId(),
    entityRef: { type: "SourceSnapshot", id: snapshotId },
    activity: "parse",
    agent: {
      agentId: deps.segmenterAgentId,
      version: `${PDF_PAGE_PROFILE.id}@${PDF_PAGE_PROFILE.version}`,
    },
    used: [
      { type: "PdfExtraction", id: extraction.id },
      { type: "Acquisition", id: acquisition.id, contentHash: extraction.pdfSha256 },
    ],
    startedAt: deps.now(),
    parameters: {
      segmentationProfile: PDF_PAGE_PROFILE.id,
      segmentationProfileVersion: PDF_PAGE_PROFILE.version,
      segmentationKind: "physical-page",
      extractor: `${extractor.name}@${extractor.version}`,
      extractionMethod: extractor.method,
      runJoin: "exact-concatenation",
    },
    recordedBy: acquired.acquisition.agentId,
  });

  const bundle = PdfPageSnapshot.parse({
    sourceId,
    workspaceId: acquired.context.workspaceId,
    rightsAttestation: acquired.rightsAttestation,
    segmentation: {
      profileId: PDF_PAGE_PROFILE.id,
      profileVersion: PDF_PAGE_PROFILE.version,
      extractionId: extraction.id,
      acquisitionId: acquisition.id,
      pdfSha256: extraction.pdfSha256,
      extractor,
    },
    snapshot,
    passages,
    layouts,
    pageRefs,
    pages,
    provenance,
  });
  const check = checkPdfPageSnapshot(bundle);
  if (!check.ok) throw new Error(`invalid pdf.page@1 snapshot: ${check.reason}`);
  return bundle;
}
