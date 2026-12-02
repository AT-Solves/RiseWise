import type { Ulid } from "@risewise/core";
import type { Origin, RecordOf, RecordType } from "./records.js";
import { type TarkaDeps, TarkaRuleViolation } from "./store.js";

// Internal guards shared by the operation modules. Not exported from the package.

/**
 * A human owns the research objective and its questions (ADR-0033 §13: the
 * user asks the question; ADR-0036 §2.7: revision versus follow-up is a
 * recorded human decision). Only a USER origin may create an inquiry, pose a
 * question or revise one; an LLM cannot. LLM suggestions stay outside the
 * record store until a user poses them. A USER origin is not acceptance.
 */
export function requireHumanDecision(origin: Origin, decision: string): void {
  if (origin.actorType !== "USER") {
    throw new TarkaRuleViolation(
      "HUMAN_DECISION_REQUIRED",
      `${decision} is a recorded human decision and needs a USER origin`,
    );
  }
}

export function must<T extends RecordType>(deps: TarkaDeps, type: T, id: Ulid): RecordOf<T> {
  const record = deps.store.get(type, id);
  if (record === undefined)
    throw new TarkaRuleViolation("NOT_FOUND", `${type} ${id} does not exist`);
  return record;
}
