import type { Passage, Sha256Hex, SourceSnapshot, Ulid } from "@risewise/core";
import { type BlobStore, verifyStoredOriginal } from "@risewise/ingestion";
import type { PdfPageSnapshot } from "./model.js";

export interface PassageTrace {
  readonly passage: Passage;
  readonly snapshot: SourceSnapshot;
  readonly sourceId: Ulid;
  readonly acquisitionId: Ulid;
  readonly pdfSha256: Sha256Hex;
  /** Physical provenance only; not a citation or printed page (DR-083 P3). */
  readonly pdfPageIndex: number;
  readonly segmentation: { readonly profileId: string; readonly profileVersion: string };
}

/** Passage → SourceSnapshot → Acquisition → original PDF (SHA-256) and page index. */
export function tracePassage(bundle: PdfPageSnapshot, passageId: Ulid): PassageTrace | undefined {
  const passage = bundle.passages.find((p) => p.id === passageId);
  const ref = bundle.pageRefs.find((r) => r.passageId === passageId);
  if (passage === undefined || ref === undefined) return undefined;
  return {
    passage,
    snapshot: bundle.snapshot,
    sourceId: bundle.sourceId,
    acquisitionId: bundle.snapshot.producedBy.acquisitionId,
    pdfSha256: ref.pdfSha256,
    pdfPageIndex: ref.pdfPageIndex,
    segmentation: {
      profileId: bundle.segmentation.profileId,
      profileVersion: bundle.segmentation.profileVersion,
    },
  };
}

/** Follows the trace to the stored original PDF and confirms its bytes still match the recorded SHA-256. */
export async function verifyPassageOrigin(
  bundle: PdfPageSnapshot,
  passageId: Ulid,
  blobs: Pick<BlobStore, "get">,
): Promise<{ ok: true; trace: PassageTrace } | { ok: false; reason: string }> {
  const trace = tracePassage(bundle, passageId);
  if (trace === undefined) return { ok: false, reason: "Passage is not part of this snapshot" };
  const stored = await verifyStoredOriginal((sha) => blobs.get(sha), trace.pdfSha256);
  return stored.ok ? { ok: true, trace } : stored;
}
