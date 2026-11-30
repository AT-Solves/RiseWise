import type { Ulid } from "@risewise/core";
import type { RecordOf, RecordType, TarkaRecord } from "./records.js";

/**
 * Append-only record store port. Implementations must never update or delete
 * a record, and must reject a second record with an existing ID.
 */
export interface TarkaStore {
  append(record: TarkaRecord): void;
  get<T extends RecordType>(type: T, id: Ulid): RecordOf<T> | undefined;
  /** All records of a type, in append order. */
  list<T extends RecordType>(type: T): readonly RecordOf<T>[];
}

/** Injected sources of identity and time, so the core stays deterministic. */
export interface TarkaDeps {
  readonly store: TarkaStore;
  readonly newId: () => Ulid;
  readonly now: () => string;
}

export type TarkaViolationCode =
  | "NOT_FOUND"
  | "WORKSPACE_MISMATCH"
  | "DUPLICATE_ACTIVE_CLAIM_ROLE"
  | "CLAIM_ROLE_NOT_ACTIVE"
  | "INVALID_REVISION";

/** A governance or integrity rule was violated. Nothing was recorded. */
export class TarkaRuleViolation extends Error {
  constructor(
    readonly code: TarkaViolationCode,
    message: string,
  ) {
    super(message);
    this.name = "TarkaRuleViolation";
  }
}
