import type { GraphemeRuntime, Ulid } from "@risewise/core";
import type { RecordOf, RecordType, TarkaRecord } from "./records.js";

/**
 * Append-only record store port. Implementations must never update or delete
 * a record, and must reject a second record with an existing ID. Every
 * implementation must pass the shared contract suite
 * (`packages/tarka-core/test/store-contract.ts`), including batch atomicity.
 */
export interface TarkaStore {
  append(record: TarkaRecord): void;
  /**
   * Appends several records as one unit: every record is validated and every
   * ID checked (including against each other) before any is written. On
   * failure nothing is written.
   */
  appendAll(records: readonly TarkaRecord[]): void;
  get<T extends RecordType>(type: T, id: Ulid): RecordOf<T> | undefined;
  /** All records of a type, in append order. */
  list<T extends RecordType>(type: T): readonly RecordOf<T>[];
}

/** Injected sources of identity, time and grapheme segmentation, so the core stays deterministic. */
export interface TarkaDeps {
  readonly store: TarkaStore;
  readonly newId: () => Ulid;
  readonly now: () => string;
  /**
   * The grapheme segmentation runtime (DR-095 / ADR-0045). Production passes
   * `intlGraphemeRuntime()`; its environment is determined, and fails closed,
   * before any grapheme evaluation.
   */
  readonly grapheme: GraphemeRuntime;
}

export type TarkaViolationCode =
  | "NOT_FOUND"
  | "WORKSPACE_MISMATCH"
  | "DUPLICATE_CLAIM_ROLE"
  | "INVALID_REVISION"
  | "HUMAN_DECISION_REQUIRED"
  | "USE_NOT_ENABLED"
  | "SCOPE_MISMATCH"
  | "INVALID_TRANSITION"
  | "PRINCIPAL_MISMATCH"
  | "INFERENCE_CYCLE"
  | "IDENTICAL_ENDPOINTS";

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
