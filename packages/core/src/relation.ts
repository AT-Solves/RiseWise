import { z } from "zod";
import { EntityRef, Ulid } from "./primitives.js";

/*
 * Typed relations between entities, each carrying its own provenance
 * (source-model.md §4). The two constrained predicates are deferred:
 * - LOCUS_MAPS_TO needs a mapping-type vocabulary that ADR-0016 leaves to
 *   schema design ("e.g. …"), and a basis/verification contract;
 * - DESIGNATED_ROOT_TEXT_FOR needs the review contract of ADR-0020.
 * Neither can be expressed through this generic schema.
 */

/** Allowed endpoint entity types per predicate (source-model.md §4 table). */
export const RELATION_ENDPOINTS = {
  PART_OF: { from: ["Work"], to: ["Work"] },
  RECENSION_OF: { from: ["Work"], to: ["Work"] },
  TRANSLATION_OF: { from: ["Work"], to: ["Work"] },
  COMMENTARY_ON: { from: ["Work"], to: ["Work"] },
  REARRANGEMENT_OF: { from: ["Work"], to: ["Work"] },
  REVISION_OF: { from: ["Edition"], to: ["Edition"] },
  DERIVED_FROM: { from: ["Source", "SourceSnapshot"], to: ["Source", "SourceSnapshot", "Edition"] },
  CORRECTS: { from: ["SourceSnapshot"], to: ["SourceSnapshot"] },
  ATTRIBUTED_TO: { from: ["Work", "Interpretation"], to: ["Agent"] },
  ALIGNS_WITH: { from: ["Passage"], to: ["Passage"] },
} as const satisfies Record<string, { from: readonly string[]; to: readonly string[] }>;

export type RelationPredicate = keyof typeof RELATION_ENDPOINTS;
export const RelationPredicate = z.enum(
  Object.keys(RELATION_ENDPOINTS) as [RelationPredicate, ...RelationPredicate[]],
);

export const Relation = z
  .strictObject({
    id: Ulid,
    predicate: RelationPredicate,
    from: EntityRef,
    to: EntityRef,
    /** The ProvenanceRecord that asserted this relation. */
    provenanceRecordId: Ulid,
  })
  .superRefine((r, ctx) => {
    const allowed = RELATION_ENDPOINTS[r.predicate];
    if (!(allowed.from as readonly string[]).includes(r.from.type)) {
      ctx.addIssue({ code: "custom", message: `${r.predicate} cannot start at ${r.from.type}` });
    }
    if (!(allowed.to as readonly string[]).includes(r.to.type)) {
      ctx.addIssue({ code: "custom", message: `${r.predicate} cannot point to ${r.to.type}` });
    }
    if (r.from.type === r.to.type && r.from.id === r.to.id) {
      ctx.addIssue({ code: "custom", message: "a relation cannot link an entity to itself" });
    }
  });
export type Relation = z.infer<typeof Relation>;
