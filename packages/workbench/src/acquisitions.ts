import { Acquisition, type Ulid } from "@risewise/core";
import type { IngestionOutcome } from "@risewise/ingestion";
import { WorkbenchError } from "./errors.js";

type Recorded = Extract<IngestionOutcome, { result: "ACQUIRED" | "PARSE_FAILED" }>;

/** Read access to M2 Acquisition records, scoped to a workspace (DR-024). */
export interface AcquisitionRecords {
  get(workspaceId: Ulid, acquisitionId: Ulid): Acquisition | undefined;
}

/**
 * Holds the Acquisition records M2 ingestion returned, with the workspace of
 * their private upload. The M3 PassageIndex keeps only the acquisition
 * identity and PDF SHA-256, so the recorded Acquisition (file path, size and
 * SHA-256) is registered here rather than reconstructed. Records are copied in
 * and out and never changed; a second, different record under one identity is
 * refused.
 */
export function memoryAcquisitionRecords(): AcquisitionRecords & {
  register(outcome: Recorded): void;
} {
  const byId = new Map<string, { workspaceId: Ulid; acquisition: Acquisition }>();
  return {
    register(outcome) {
      if (outcome.context.corpus !== "PRIVATE_RESEARCH") {
        throw new WorkbenchError(
          "NOT_PRIVATE_RESEARCH",
          "only private research uploads are supported (DR-028; official corpus blocked, DR-082)",
        );
      }
      const acquisition = Acquisition.parse(structuredClone(outcome.acquisition));
      const existing = byId.get(acquisition.id);
      if (existing !== undefined) {
        if (
          existing.workspaceId !== outcome.context.workspaceId ||
          JSON.stringify(existing.acquisition) !== JSON.stringify(acquisition)
        ) {
          throw new WorkbenchError(
            "CONFLICTING_RECORD",
            `acquisition ${acquisition.id} is already registered differently`,
          );
        }
        return;
      }
      byId.set(acquisition.id, { workspaceId: outcome.context.workspaceId, acquisition });
    },
    get(workspaceId, acquisitionId) {
      const entry = byId.get(acquisitionId);
      return entry?.workspaceId === workspaceId ? structuredClone(entry.acquisition) : undefined;
    },
  };
}
