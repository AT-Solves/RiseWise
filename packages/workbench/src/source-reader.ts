import type { SnapshotContext, Ulid } from "@risewise/core";
import type { PassageIndex, PdfPageSnapshot } from "@risewise/passages";
import type { RunSourceReader } from "@risewise/tarka-core";
import type { AcquisitionRecords } from "./acquisitions.js";
import { WorkbenchError } from "./errors.js";

/** Source identity and rights of an indexed snapshot, exactly as M2/M3 recorded them. */
export interface IndexedSourceContext {
  readonly workspaceId: Ulid;
  readonly sourceId: Ulid;
  readonly snapshotId: Ulid;
  readonly rightsAttestation: PdfPageSnapshot["rightsAttestation"];
  readonly segmentation: PdfPageSnapshot["segmentation"];
}

/**
 * Tarka's RunSourceReader over the M3 PassageIndex and the M2 Acquisition
 * records (M5). Every lookup is scoped to the requested workspace; another
 * workspace's material is never returned. Text, hashes and records are passed
 * through exactly as recorded, never normalised, recomputed or reconstructed.
 * A recorded Acquisition that does not contain the PDF SHA-256 an indexed
 * snapshot records is a provenance mismatch and is refused.
 */
export function passageIndexSourceReader(
  index: PassageIndex,
  acquisitions: AcquisitionRecords,
): RunSourceReader & {
  sourceContext(workspaceId: Ulid, snapshotId: Ulid): IndexedSourceContext | undefined;
} {
  const bundleOf = (workspaceId: Ulid, snapshotId: Ulid): PdfPageSnapshot | undefined =>
    index
      .snapshotsIn(workspaceId)
      .map((s) => s.bundle)
      .find((b) => b.workspaceId === workspaceId && b.snapshot.id === snapshotId);

  return {
    snapshotContext(workspaceId, snapshotId): SnapshotContext | undefined {
      const bundle = bundleOf(workspaceId, snapshotId);
      if (bundle === undefined) return undefined;
      const copy = structuredClone(bundle);
      return {
        snapshot: copy.snapshot,
        passages: new Map(copy.passages.map((p) => [p.id, p])),
      };
    },
    acquisition(workspaceId, acquisitionId) {
      const acquisition = acquisitions.get(workspaceId, acquisitionId);
      if (acquisition === undefined) return undefined;
      const recorded = new Set(acquisition.manifest.files.map((f) => f.sha256));
      for (const { bundle } of index.snapshotsIn(workspaceId)) {
        if (
          bundle.workspaceId === workspaceId &&
          bundle.segmentation.acquisitionId === acquisitionId &&
          !recorded.has(bundle.segmentation.pdfSha256)
        ) {
          throw new WorkbenchError(
            "PROVENANCE_MISMATCH",
            `acquisition ${acquisitionId} does not record the PDF SHA-256 of snapshot ${bundle.snapshot.id}`,
          );
        }
      }
      return acquisition;
    },
    sourceContext(workspaceId, snapshotId) {
      const bundle = bundleOf(workspaceId, snapshotId);
      if (bundle === undefined) return undefined;
      return structuredClone({
        workspaceId: bundle.workspaceId,
        sourceId: bundle.sourceId,
        snapshotId: bundle.snapshot.id,
        rightsAttestation: bundle.rightsAttestation,
        segmentation: bundle.segmentation,
      });
    },
  };
}
