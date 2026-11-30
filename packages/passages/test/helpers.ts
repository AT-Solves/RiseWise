import { Ulid } from "@risewise/core";
import {
  type IngestionOutcome,
  ingestPdf,
  memoryBlobStore,
  pdfjsTextExtractor,
} from "@risewise/ingestion";
import { buildPdf, cp, type SyntheticPage } from "../../ingestion/test/synthetic-pdf.js";
import { segmentPdfByPage } from "../src/segment.js";

export { buildPdf, cp };

export const id = (n: number) => Ulid.parse(`01JD${String(n).padStart(22, "0")}`);

let counter = 1000;
export const newId = () => id(counter++);
export const now = () => "2026-11-30T12:00:00Z";

export const WORKSPACE_A = id(41);
export const WORKSPACE_B = id(42);
export const SOURCE = id(3);

export type Acquired = Extract<IngestionOutcome, { result: "ACQUIRED" }>;

export async function acquire(
  pages: readonly SyntheticPage[],
  workspaceId: Ulid = WORKSPACE_A,
  sourceId: Ulid = SOURCE,
) {
  const blobStore = memoryBlobStore();
  const outcome = await ingestPdf(
    {
      bytes: buildPdf(pages),
      fileName: "synthetic.pdf",
      sourceId,
      context: { corpus: "PRIVATE_RESEARCH", workspaceId },
      submittedBy: id(1),
      rightsAttestation: {
        statement: "My own legitimately obtained copy.",
        attestedBy: id(1),
        attestedAt: now(),
      },
    },
    {
      extractor: pdfjsTextExtractor,
      blobStore,
      newId,
      now,
      extractorAgentId: id(2),
      maxBytes: 1_000_000,
    },
  );
  if (outcome.result !== "ACQUIRED") throw new Error(`expected ACQUIRED, got ${outcome.result}`);
  return { outcome, blobStore };
}

export async function snapshotOf(
  pages: readonly SyntheticPage[],
  workspaceId: Ulid = WORKSPACE_A,
  sourceId: Ulid = SOURCE,
) {
  const { outcome, blobStore } = await acquire(pages, workspaceId, sourceId);
  return {
    bundle: segmentPdfByPage(outcome, sourceId, { newId, now, segmenterAgentId: id(5) }),
    outcome,
    blobStore,
  };
}

// Synthetic Devanagari and Vedic material; not quotations from any source.
export const KA = cp(0x0915);
export const KHA = cp(0x0916);
export const GA = cp(0x0917);
export const UDATTA = cp(0x0951);
export const ANUDATTA = cp(0x0952);
export const VIRAMA = cp(0x094d);
export const ZWJ = cp(0x200d);
export const ZWNJ = cp(0x200c);
export const DANDA = cp(0x0964);
export const DOUBLE_DANDA = cp(0x0965);
export const AVAGRAHA = cp(0x093d);
export const NFC_E = cp(0xe9);
export const NFD_E = cp(0x65, 0x0301);
export const ASTRAL = cp(0x1d538);
