import type { Sha256Hex, Ulid } from "@risewise/core";
import type { StoreResult } from "./model.js";

/*
 * Ports: the ingestion use case depends only on these interfaces, so the PDF
 * library, storage and ID generation can be replaced without changing the
 * domain rules.
 */

/** One text-showing operation as read from a PDF content stream. */
export interface RawRun {
  readonly text: string;
  readonly positioning: readonly string[];
  readonly invisible: boolean;
  readonly unmappedGlyphCount: number;
}

export type RawPage =
  | {
      readonly pageNumber: number;
      readonly ok: true;
      readonly runs: readonly RawRun[];
      readonly imageCount: number;
    }
  | { readonly pageNumber: number; readonly ok: false; readonly message: string };

export type ExtractorResult =
  | { readonly ok: true; readonly pages: readonly RawPage[] }
  | {
      readonly ok: false;
      readonly code: "INVALID_PDF" | "ENCRYPTED" | "EXTRACTOR_ERROR";
      readonly message: string;
    };

/** Reads the text layer of a PDF. Must not normalise, trim, reorder or substitute characters, and must not perform OCR. */
export interface PdfTextExtractor {
  readonly name: string;
  readonly version: string;
  readonly method: string;
  extract(bytes: Uint8Array): Promise<ExtractorResult>;
}

/** Content-addressed, write-once storage for original bytes. Never overwrites. */
export interface BlobStore {
  /** Stores bytes under their SHA-256. Must reject bytes that do not match the hash. */
  put(sha256: Sha256Hex, bytes: Uint8Array): Promise<StoreResult>;
  get(sha256: Sha256Hex): Promise<Uint8Array | undefined>;
}

export interface IngestionDeps {
  readonly extractor: PdfTextExtractor;
  readonly blobStore: BlobStore;
  /** Generates new ULIDs. */
  readonly newId: () => Ulid;
  /** Current time as an ISO 8601 timestamp with offset. */
  readonly now: () => string;
  /** The registered Agent (kind TOOL) representing the extractor. */
  readonly extractorAgentId: Ulid;
  /** Upper bound on accepted file size in bytes (safe import, source-model.md §19). No default is assumed. */
  readonly maxBytes: number;
}
