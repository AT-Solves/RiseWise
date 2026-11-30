import { z } from "zod";
import type { Holding, ReasonCode } from "./records.js";

/*
 * Derived availability display labels (ADR-0007, source-model.md §10).
 * The access class is an input: computing it per use context depends on
 * the undecided rights mapping (OQ-L01, OQ-L15). USER_SUPPLIED is an origin
 * badge shown next to any label, not a label itself.
 */

export const AccessClass = z.enum([
  "REDISTRIBUTABLE",
  "INTERNAL_USE_ONLY",
  "USER_IMPORT_ONLY",
  "UNAVAILABLE",
  "LICENCE_PENDING",
]);
export type AccessClass = z.infer<typeof AccessClass>;

export type DisplayLabel =
  | { label: "LICENCE_PENDING" }
  | { label: "NOT_AVAILABLE"; reasons: readonly ReasonCode[] }
  | { label: "REFERENCE_ONLY" }
  | { label: "IMPORT_REQUIRED" }
  | { label: "SCAN_ONLY" }
  | { label: "PARTIAL" }
  | { label: "AVAILABLE" };

export interface DisplayLabelInput {
  readonly accessClass: AccessClass;
  readonly holding: Holding;
  /** Whether the user has imported their own copy (relevant to USER_IMPORT_ONLY). */
  readonly userHasImported: boolean;
  readonly reasons?: readonly ReasonCode[];
}

/** First matching rule wins, in the order of the source-model.md §10 table. Labels never imply quality. */
export function deriveDisplayLabel(input: DisplayLabelInput): DisplayLabel {
  const { accessClass, holding } = input;
  if (accessClass === "LICENCE_PENDING") return { label: "LICENCE_PENDING" };
  if (holding === "NONE" || accessClass === "UNAVAILABLE") {
    return { label: "NOT_AVAILABLE", reasons: input.reasons ?? [] };
  }
  if (holding === "METADATA_ONLY") return { label: "REFERENCE_ONLY" };
  if (accessClass === "USER_IMPORT_ONLY" && !input.userHasImported)
    return { label: "IMPORT_REQUIRED" };
  if (holding === "IMAGE_ONLY") return { label: "SCAN_ONLY" };
  if (holding === "PARTIAL_TEXT") return { label: "PARTIAL" };
  return { label: "AVAILABLE" };
}
