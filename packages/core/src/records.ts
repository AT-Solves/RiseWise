import { z } from "zod";
import { EntityRef, NonEmptyString, Sha256Hex, Timestamp, Ulid } from "./primitives.js";
import { AcquisitionMethod } from "./source-chain.js";

/*
 * Provenance, verification, licence and availability are separate record
 * types with their own histories (ADR-0008). Authority assessment is
 * deferred (source-model.md §21).
 */

/** Captured evidence: where something was stated, with a hash and capture date. */
export const CapturedEvidence = z.strictObject({
  /** URL, file path, TEI header element, email reference, etc. */
  reference: NonEmptyString,
  capturedHash: Sha256Hex,
  capturedAt: Timestamp,
});
export type CapturedEvidence = z.infer<typeof CapturedEvidence>;

// ---------------------------------------------------------------- Provenance

export const ProvenanceActivity = z.enum([
  "acquire",
  "parse",
  "normalise",
  "align",
  "annotate",
  "correct",
  "verify",
  "upstream-claim",
]);

/**
 * ProvenanceRecord (source-model.md §6), W3C PROV style. Two kinds are kept
 * apart: RiseWise activities, and upstream claims — what a source says about
 * its own origin, stored as a claim with captured evidence and never
 * accepted as true by default.
 */
export const ProvenanceRecord = z
  .strictObject({
    id: Ulid,
    entityRef: EntityRef,
    activity: ProvenanceActivity,
    agent: z.strictObject({
      agentId: Ulid,
      /** `tool@version` / `model@version`. */
      version: NonEmptyString.optional(),
      /** For model agents: the prompt version used. */
      promptVersion: NonEmptyString.optional(),
    }),
    used: z.array(EntityRef).default([]),
    startedAt: Timestamp,
    endedAt: Timestamp.optional(),
    /** e.g. normalisation profile id@version, decoder and version (ADR-0021). */
    parameters: z.record(z.string(), z.string()).default({}),
    recordedBy: Ulid,
    /** Required for upstream claims: where the claim was read. */
    evidenceRef: CapturedEvidence.optional(),
  })
  .refine((p) => p.activity !== "upstream-claim" || p.evidenceRef !== undefined, {
    message: "an upstream claim must record where it was stated (evidenceRef)",
  });
export type ProvenanceRecord = z.infer<typeof ProvenanceRecord>;

// -------------------------------------------------------------- Verification

/** Starter check types (source-model.md §8). Verification concerns fidelity and integrity, not truth. */
export const CheckType = z.enum([
  "INTEGRITY_HASH",
  "MANIFEST_MATCH",
  "STRUCTURE_VALID",
  "ENCODING_ROUNDTRIP",
  "ACCENT_PRESERVED",
  "EDITION_COLLATION",
  "METADATA_CONFIRMED",
  "LICENCE_CONFIRMED",
  "ALIGNMENT_CONFIRMED",
  "ANNOTATION_SPOT_CHECK",
]);

export const VerificationRecord = z.strictObject({
  id: Ulid,
  target: EntityRef,
  checkType: CheckType,
  method: z.enum(["AUTOMATED_RULE", "HUMAN_COLLATION", "EXPERT_REVIEW"]),
  ruleId: NonEmptyString,
  ruleVersion: NonEmptyString,
  result: z.enum(["PASS", "FAIL", "PARTIAL", "NOT_APPLICABLE"]),
  details: z.string().optional(),
  verifierAgentId: Ulid,
  timestamp: Timestamp,
  /** e.g. the scan page compared against. */
  evidenceRef: CapturedEvidence.optional(),
});
export type VerificationRecord = z.infer<typeof VerificationRecord>;

// ------------------------------------------------------------------- Licence

/** Uses evaluated per term (ADR-0012). */
export const RightsUse = z.enum([
  "STORE",
  "DISPLAY_FULL",
  "DISPLAY_EXCERPT",
  "REDISTRIBUTE",
  "DERIVE",
  "COMMERCIAL_USE",
  "EXTERNAL_PROCESSING",
]);
export type RightsUse = z.infer<typeof RightsUse>;

export const TermValue = z.enum(["PERMITTED", "PROHIBITED", "UNKNOWN"]);
export type TermValue = z.infer<typeof TermValue>;

/** A term for one use. PERMITTED and PROHIBITED must be backed by evidence; UNKNOWN may rest on silence. */
export const LicenceTerm = z
  .strictObject({ value: TermValue, evidence: z.array(CapturedEvidence).default([]) })
  .refine((t) => t.value === "UNKNOWN" || t.evidence.length > 0, {
    message: "PERMITTED and PROHIBITED terms must be backed by evidence",
  });
export type LicenceTerm = z.infer<typeof LicenceTerm>;

/** Terms keyed by use. A use that is not mentioned is UNKNOWN, never PERMITTED. */
export const LicenceTerms = z.partialRecord(RightsUse, LicenceTerm);
export type LicenceTerms = z.infer<typeof LicenceTerms>;

/** Known conditions (source-model.md §7); the list is open-ended, so other names are accepted. */
export const KNOWN_CONDITIONS = [
  "ATTRIBUTION",
  "SHARE_ALIKE",
  "NON_COMMERCIAL",
  "SCHOLARLY_ONLY",
  "MEMBERS_ONLY",
  "NO_DERIVATIVES",
] as const;

/** Terms inherited from one disclosed upstream link in the rights chain. No documented terms ⇒ UNKNOWN for every use. */
export const UpstreamConstraint = z.strictObject({
  link: NonEmptyString,
  linkRef: EntityRef.optional(),
  terms: LicenceTerms.default({}),
  conditions: z.array(NonEmptyString).default([]),
});
export type UpstreamConstraint = z.infer<typeof UpstreamConstraint>;

/** LicenceRecord (source-model.md §7, ADR-0006): append-only revisions, every term evidence-backed. */
export const LicenceRecord = z.strictObject({
  id: Ulid,
  /** Work, Edition, Source or annotation dataset. */
  attachedTo: EntityRef,
  /** SPDX-style identifier, or CUSTOM, PUBLIC_DOMAIN, ALL_RIGHTS_RESERVED, UNKNOWN. */
  licenceId: NonEmptyString,
  licenceUrl: NonEmptyString.optional(),
  licenceText: CapturedEvidence.optional(),
  rightsHolder: NonEmptyString,
  /**
   * What the licence covers (source-model.md §7, DR-081 D2). Independent of the
   * attachment level: no one-to-one mapping to `attachedTo.type` is enforced.
   */
  scope: z.enum([
    "UNDERLYING_WORK",
    "EDITION_APPARATUS",
    "DIGITAL_REPRESENTATION",
    "ANNOTATION_LAYER",
  ]),
  terms: LicenceTerms,
  conditions: z.array(NonEmptyString).default([]),
  upstreamConstraints: z.array(UpstreamConstraint).default([]),
  acquisitionMethod: AcquisitionMethod,
  verificationStatus: z.enum([
    "UNVERIFIED",
    "PROVIDER_STATED",
    "CURATOR_VERIFIED",
    "LEGAL_REVIEWED",
    "DISPUTED",
  ]),
  effectiveFrom: Timestamp,
  supersedes: Ulid.optional(),
  checksumRef: Sha256Hex.optional(),
});
export type LicenceRecord = z.infer<typeof LicenceRecord>;

// -------------------------------------------------------------- Availability

export const Holding = z.enum(["FULL_TEXT", "PARTIAL_TEXT", "IMAGE_ONLY", "METADATA_ONLY", "NONE"]);
export type Holding = z.infer<typeof Holding>;

export const AvailabilityOrigin = z.enum(["CURATED_IMPORT", "FIRST_PARTY", "USER_SUPPLIED"]);

export const ReasonCode = z.enum([
  "NOT_ACQUIRED",
  "LICENCE_RESTRICTED",
  "NO_DIGITAL_TEXT",
  "NOT_EXTANT",
  "NOT_PUBLISHED",
  "UNKNOWN",
]);
export type ReasonCode = z.infer<typeof ReasonCode>;

/** What RiseWise actually holds (ADR-0007). Availability never implies reliability. */
export const AvailabilityRecord = z.strictObject({
  id: Ulid,
  /** Work, Edition or Source. */
  subject: EntityRef,
  /** Optional layer when the subject is a Work (e.g. PADAPATHA). */
  layer: NonEmptyString.optional(),
  holding: Holding,
  origin: AvailabilityOrigin.optional(),
  coverage: z
    .strictObject({
      covered: z.array(NonEmptyString).default([]),
      missing: z.array(z.strictObject({ range: NonEmptyString, reason: ReasonCode })).default([]),
    })
    .optional(),
  reasons: z.array(ReasonCode).default([]),
});
export type AvailabilityRecord = z.infer<typeof AvailabilityRecord>;
