import {
  checkSnapshotPassages,
  codePointLength,
  type IntegrityResult,
  NonEmptyString,
  Passage,
  ProvenanceRecord,
  Sha256Hex,
  SourceSnapshot,
  Ulid,
  verifyPassageIntegrity,
} from "@risewise/core";
import { PageStatus, PageWarning, RightsAttestation } from "@risewise/ingestion";
import { z } from "zod";

/*
 * M3 passage records (DR-083). The M1 SourceSnapshot and Passage entities are
 * reused unchanged; everything M3 adds sits beside them as separate records:
 * - the segmentation declaration (profile `pdf.page@1`, physical, not scholarly);
 * - physical page provenance (a PDF page index is NOT a Locus — DR-083 P3);
 * - layout metadata (run boundaries as offsets, never characters in `original` — P5).
 */

/** The only approved segmentation profile: one Passage per PDF page (DR-083 P4). */
export const PDF_PAGE_PROFILE = { id: "pdf.page", version: "1" } as const;

/** One extracted text run's place in a Passage's `original`, in DR-052 code points. */
export const LayoutRun = z
  .strictObject({
    start: z.int().nonnegative(),
    end: z.int().nonnegative(),
    /** Text-positioning operators that preceded the run (from the PdfExtraction). */
    positioning: z.array(NonEmptyString),
  })
  .refine((r) => r.start <= r.end, { message: "run start must not exceed end" });
export type LayoutRun = z.infer<typeof LayoutRun>;

/** Derived layout metadata for one Passage. Separate from, and never part of, `original`. */
export const PassageLayout = z.strictObject({
  passageId: Ulid,
  profileId: z.literal(PDF_PAGE_PROFILE.id),
  profileVersion: z.literal(PDF_PAGE_PROFILE.version),
  runs: z.array(LayoutRun),
});
export type PassageLayout = z.infer<typeof PassageLayout>;

/** Physical acquisition provenance of a Passage: which PDF, and which page of it. Not a citation. */
export const PhysicalPageRef = z.strictObject({
  passageId: Ulid,
  snapshotId: Ulid,
  sourceId: Ulid,
  acquisitionId: Ulid,
  pdfSha256: Sha256Hex,
  /** 1-based page index in the PDF file. Never a printed page number (DR-083 P3). */
  pdfPageIndex: z.int().positive(),
});
export type PhysicalPageRef = z.infer<typeof PhysicalPageRef>;

/** Why a PDF page has no Passage. Its material is not held as text, so it is not searchable. */
export const NotRepresentedReason = z.enum([
  /** No text and no images: no empty Passage is created (DR-084 D1). */
  "NO_CONTENT",
  "IMAGE_ONLY",
  "FAILED",
  "QUARANTINED",
  /** Invisible text, as used by OCR layers: unverified OCR is not accepted as source text (ADR-0010). */
  "INVISIBLE_TEXT_LAYER",
]);
export type NotRepresentedReason = z.infer<typeof NotRepresentedReason>;

export const PageMapping = z.discriminatedUnion("outcome", [
  z.strictObject({
    pdfPageIndex: z.int().positive(),
    outcome: z.literal("PASSAGE"),
    passageId: Ulid,
    /** Extraction warnings carried forward for disclosure (e.g. UNMAPPED_GLYPHS). */
    extractionWarnings: z.array(PageWarning),
  }),
  z.strictObject({
    pdfPageIndex: z.int().positive(),
    outcome: z.literal("NOT_REPRESENTED"),
    reason: NotRepresentedReason,
    /** The page outcome and warnings from the PdfExtraction, preserved (DR-084 D1, D2). */
    extractionStatus: PageStatus,
    extractionWarnings: z.array(PageWarning),
  }),
]);
export type PageMapping = z.infer<typeof PageMapping>;

/** A `pdf.page@1` snapshot of one acquired PDF: M1 records plus M3 side records. Immutable once built. */
export const PdfPageSnapshot = z.strictObject({
  sourceId: Ulid,
  /** Private research pathway only (DR-028, DR-024); official-corpus acquisition is blocked (DR-082). */
  workspaceId: Ulid,
  rightsAttestation: RightsAttestation,
  segmentation: z.strictObject({
    profileId: z.literal(PDF_PAGE_PROFILE.id),
    profileVersion: z.literal(PDF_PAGE_PROFILE.version),
    extractionId: Ulid,
    acquisitionId: Ulid,
    pdfSha256: Sha256Hex,
    extractor: z.strictObject({
      name: NonEmptyString,
      version: NonEmptyString,
      method: NonEmptyString,
    }),
  }),
  snapshot: SourceSnapshot,
  passages: z.array(Passage),
  layouts: z.array(PassageLayout),
  pageRefs: z.array(PhysicalPageRef),
  pages: z.array(PageMapping).min(1),
  provenance: ProvenanceRecord,
});
export type PdfPageSnapshot = z.infer<typeof PdfPageSnapshot>;

function fail(reason: string): IntegrityResult {
  return { ok: false, reason };
}

/** Checks every structural invariant of a `pdf.page@1` snapshot. */
export function checkPdfPageSnapshot(bundle: PdfPageSnapshot): IntegrityResult {
  const { snapshot, passages, layouts, pageRefs, pages, segmentation } = bundle;
  if (snapshot.sourceId !== bundle.sourceId) return fail("snapshot belongs to another Source");
  if (snapshot.producedBy.acquisitionId !== segmentation.acquisitionId) {
    return fail("snapshot was not produced by the segmented acquisition");
  }
  const m1 = checkSnapshotPassages(snapshot, passages);
  if (!m1.ok) return m1;

  if (!pages.every((p, i) => p.pdfPageIndex === i + 1))
    return fail("pages must be PDF page indexes 1..n in order");
  const mapped = pages.flatMap((p) => (p.outcome === "PASSAGE" ? [p.passageId] : []));
  if (new Set(mapped).size !== mapped.length)
    return fail("one Passage is mapped to more than one page");
  if (
    mapped.length !== snapshot.passageOrder.length ||
    mapped.some((id, i) => snapshot.passageOrder[i] !== id)
  ) {
    return fail("Passage order must follow PDF page order, one Passage per represented page");
  }

  const byId = new Map(passages.map((p) => [p.id, p]));
  for (const page of pages) {
    if (page.outcome !== "PASSAGE") continue;
    const passage = byId.get(page.passageId);
    if (passage === undefined) return fail(`page ${page.pdfPageIndex} maps to an unknown Passage`);
    if (passage.text.contentState !== "STORED")
      return fail("pdf.page@1 Passages hold their extracted text");
    const integrity = verifyPassageIntegrity(passage);
    if (!integrity.ok) return integrity;

    const refs = pageRefs.filter((r) => r.passageId === passage.id);
    const ref = refs[0];
    if (refs.length !== 1 || ref === undefined)
      return fail(`Passage ${passage.id} needs exactly one physical page reference`);
    if (
      ref.pdfPageIndex !== page.pdfPageIndex ||
      ref.snapshotId !== snapshot.id ||
      ref.sourceId !== bundle.sourceId ||
      ref.acquisitionId !== segmentation.acquisitionId ||
      ref.pdfSha256 !== segmentation.pdfSha256
    ) {
      return fail(`physical page reference of Passage ${passage.id} is inconsistent`);
    }

    const ls = layouts.filter((l) => l.passageId === passage.id);
    const layout = ls[0];
    if (ls.length !== 1 || layout === undefined)
      return fail(`Passage ${passage.id} needs exactly one layout`);
    let cursor = 0;
    for (const run of layout.runs) {
      if (run.start !== cursor) return fail(`layout of Passage ${passage.id} has a gap or overlap`);
      cursor = run.end;
    }
    if (cursor !== codePointLength(passage.text.original))
      return fail(`layout of Passage ${passage.id} does not cover its text`);
  }
  if (pageRefs.length !== passages.length || layouts.length !== passages.length) {
    return fail("every Passage, and only Passages, have one page reference and one layout");
  }
  return { ok: true };
}
