import type { Ulid, VerificationRecord } from "@risewise/core";
import { checkPdfPageSnapshot, PdfPageSnapshot } from "../model.js";
import type { IndexedSnapshot, PassageIndex } from "../search.js";

/**
 * In-memory passage index. Snapshots are immutable once indexed: a snapshot
 * ID or Passage ID can be indexed only once, so nothing is merged or
 * rewritten. Verification records are append-only. Stored data is a deep
 * copy, so later changes by callers cannot alter indexed text.
 */
export function memoryPassageIndex(): PassageIndex & {
  add(bundle: PdfPageSnapshot): void;
  addVerificationRecord(record: VerificationRecord): void;
} {
  const snapshots = new Map<string, { bundle: PdfPageSnapshot; records: VerificationRecord[] }>();
  const passageOwners = new Map<string, string>();

  return {
    add(input) {
      const bundle = PdfPageSnapshot.parse(structuredClone(input));
      const check = checkPdfPageSnapshot(bundle);
      if (!check.ok) throw new Error(`cannot index snapshot: ${check.reason}`);
      if (snapshots.has(bundle.snapshot.id))
        throw new Error("snapshot is already indexed and is immutable");
      for (const passage of bundle.passages) {
        if (passageOwners.has(passage.id))
          throw new Error(`Passage ${passage.id} is already indexed`);
      }
      snapshots.set(bundle.snapshot.id, { bundle, records: [] });
      for (const passage of bundle.passages) passageOwners.set(passage.id, bundle.snapshot.id);
    },
    addVerificationRecord(record) {
      const ownerSnapshot =
        record.target.type === "Passage"
          ? passageOwners.get(record.target.id)
          : record.target.type === "SourceSnapshot"
            ? record.target.id
            : undefined;
      const entry = ownerSnapshot === undefined ? undefined : snapshots.get(ownerSnapshot);
      if (entry === undefined)
        throw new Error("verification record targets no indexed Passage or snapshot");
      entry.records.push(structuredClone(record));
    },
    snapshotsIn(workspaceId: Ulid): readonly IndexedSnapshot[] {
      return [...snapshots.values()]
        .filter((s) => s.bundle.workspaceId === workspaceId)
        .map((s) => structuredClone({ bundle: s.bundle, verificationRecords: s.records }));
    },
  };
}
