import {
  type Acquisition,
  NonEmptyString,
  type ProvenanceRecord,
  Sha256Hex,
  Timestamp,
  Ulid,
} from "@risewise/core";
import { z } from "zod";

/*
 * M2 ingestion model. It records what was acquired and what an extractor read
 * from a PDF's text layer. It deliberately creates no SourceSnapshot, Passage,
 * VerificationRecord or LicenceRecord:
 * - Passage segmentation for a source is undecided (OQ-E14), so extracted text
 *   is not yet citable source content;
 * - extraction is not verification (source-model.md §8);
 * - the licence scope for a user-attested licence is undecided (DR-081 D2).
 */

/**
 * Where an upload is ingested. The private research pathway is the approved
 * USER_SUPPLIED route (DR-028, DR-024): scoped to one workspace, never shared.
 * The official corpus requires rights review and approval before acquisition
 * (source-model.md §5); that process is not yet governed, so it is blocked.
 */
export const IngestionContext = z.discriminatedUnion("corpus", [
  z.strictObject({ corpus: z.literal("PRIVATE_RESEARCH"), workspaceId: Ulid }),
  z.strictObject({ corpus: z.literal("OFFICIAL") }),
]);
export type IngestionContext = z.infer<typeof IngestionContext>;

/** The uploader's own rights statement (DR-028: licence UNVERIFIED, user attestation). Not a verified licence. */
export const RightsAttestation = z.strictObject({
  statement: NonEmptyString,
  attestedBy: Ulid,
  attestedAt: Timestamp,
});
export type RightsAttestation = z.infer<typeof RightsAttestation>;

export const IngestPdfRequest = z
  .strictObject({
    bytes: z.custom<Uint8Array>((v) => v instanceof Uint8Array, {
      message: "bytes must be a Uint8Array",
    }),
    fileName: NonEmptyString,
    /** The already-registered Source this upload is a representation of. */
    sourceId: Ulid,
    context: IngestionContext,
    submittedBy: Ulid,
    rightsAttestation: RightsAttestation.optional(),
  })
  .refine((r) => r.context.corpus !== "PRIVATE_RESEARCH" || r.rightsAttestation !== undefined, {
    message: "a private upload requires the user's rights attestation (DR-028)",
  });
export type IngestPdfRequest = z.infer<typeof IngestPdfRequest>;

/** One run of text as drawn by one text-showing operator, in content-stream order. */
export const TextRun = z.strictObject({
  index: z.int().nonnegative(),
  /** The exact Unicode mapped for each glyph, concatenated. Never normalised or trimmed. */
  text: z.string(),
  /** SHA-256 of `text` per ADR-0027. */
  textHash: Sha256Hex,
  /** Text-positioning operators between the previous run and this one (structural facts; no newline is inserted). */
  positioning: z.array(NonEmptyString),
  /** Drawn in an invisible rendering mode (3 or 7), as OCR text layers usually are. */
  invisible: z.boolean(),
  /** Glyphs with no Unicode mapping; their text is absent, not guessed. */
  unmappedGlyphCount: z.int().nonnegative(),
});
export type TextRun = z.infer<typeof TextRun>;

export const PageStatus = z.enum([
  /** A text layer was read. Its accuracy against the page image is unverified. */
  "TEXT_LAYER",
  /** No text and no images. */
  "NO_CONTENT",
  /** Images but no text layer. No OCR is performed. */
  "IMAGE_ONLY",
  /** The extractor failed on this page. */
  "FAILED",
  /** The text layer contains unpaired surrogates; withheld rather than repaired (ADR-0021). */
  "QUARANTINED",
]);
export type PageStatus = z.infer<typeof PageStatus>;

export const PageWarning = z.enum([
  "UNMAPPED_GLYPHS",
  "INVISIBLE_TEXT",
  "REPLACEMENT_CHARACTER",
  "IMAGES_WITH_TEXT",
]);
export type PageWarning = z.infer<typeof PageWarning>;

export const PageExtraction = z.strictObject({
  pageNumber: z.int().positive(),
  status: PageStatus,
  runs: z.array(TextRun),
  imageCount: z.int().nonnegative(),
  warnings: z.array(PageWarning),
  error: z.string().optional(),
});
export type PageExtraction = z.infer<typeof PageExtraction>;

/** The output of the `parse` activity for one acquired PDF: an intermediate, non-citable record. */
export const PdfExtraction = z
  .strictObject({
    id: Ulid,
    acquisitionId: Ulid,
    /** SHA-256 of the original PDF bytes this was extracted from. */
    pdfSha256: Sha256Hex,
    extractor: z.strictObject({
      name: NonEmptyString,
      version: NonEmptyString,
      method: NonEmptyString,
    }),
    extractedAt: Timestamp,
    pages: z.array(PageExtraction).min(1),
  })
  .refine((e) => e.pages.every((p, i) => p.pageNumber === i + 1), {
    message: "pages must be numbered 1..n in document order",
  });
export type PdfExtraction = z.infer<typeof PdfExtraction>;

export const RejectionReason = z.enum(["EMPTY_FILE", "TOO_LARGE", "NOT_PDF"]);
export const ParseFailureReason = z.enum([
  "INVALID_PDF",
  "ENCRYPTED",
  "NO_PAGES",
  "EXTRACTOR_ERROR",
]);

/** What ingestion establishes. Extraction never verifies, approves or activates a source. */
export interface NotEstablished {
  readonly textVerified: false;
  readonly sourceVerified: false;
  readonly rightsVerified: false;
  readonly activated: false;
}

export const NOT_ESTABLISHED: NotEstablished = {
  textVerified: false,
  sourceVerified: false,
  rightsVerified: false,
  activated: false,
};

export type IngestionOutcome =
  | {
      readonly result: "REJECTED";
      readonly reason: z.infer<typeof RejectionReason>;
      readonly message: string;
    }
  | { readonly result: "BLOCKED"; readonly blockers: readonly string[] }
  | {
      readonly result: "ACQUIRED";
      /** Existing lifecycle state (source-model.md §5). Not PARSED: no Passages are created in M2. */
      readonly lifecycleState: "ACQUIRED";
      readonly context: IngestionContext;
      readonly rightsAttestation: RightsAttestation | undefined;
      readonly acquisition: Acquisition;
      readonly extraction: PdfExtraction;
      readonly provenance: readonly ProvenanceRecord[];
      readonly storage: StoreResult;
      readonly established: NotEstablished;
    }
  | {
      readonly result: "PARSE_FAILED";
      /** Existing lifecycle state (source-model.md §5). The original bytes are kept. */
      readonly lifecycleState: "PARSE_FAILED";
      readonly context: IngestionContext;
      readonly rightsAttestation: RightsAttestation | undefined;
      readonly acquisition: Acquisition;
      readonly provenance: readonly ProvenanceRecord[];
      readonly storage: StoreResult;
      readonly reason: z.infer<typeof ParseFailureReason>;
      readonly message: string;
      readonly established: NotEstablished;
    };

export type StoreResult = "CREATED" | "ALREADY_PRESENT";
