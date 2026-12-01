export type WorkbenchErrorCode =
  | "CROSS_WORKSPACE"
  | "STALE_MATCH"
  | "INVALID_OCCURRENCE"
  | "INVALID_ANCHOR"
  | "NOT_PRIVATE_RESEARCH"
  | "PROVENANCE_MISMATCH"
  | "CONFLICTING_RECORD";

/** A composition-layer refusal. Nothing was recorded. */
export class WorkbenchError extends Error {
  constructor(
    readonly code: WorkbenchErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "WorkbenchError";
  }
}
