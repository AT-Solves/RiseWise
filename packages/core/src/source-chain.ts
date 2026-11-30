import { z } from "zod";
import { passageContentHash } from "./hashing.js";
import { CodePointSpan, NonEmptyString, Sha256Hex, Timestamp, Ulid } from "./primitives.js";
import { isWellFormedText } from "./text.js";

/*
 * Source chain: Work → Edition → Source → SourceSnapshot → Passage (ADR-0001),
 * with Acquisition/Manifest, CitationScheme, Locus and PassageLocus.
 * Field sets follow source-model.md §3, §4 and §21. Extension-defined
 * vocabularies (work kinds, layers, citation schemes) are plain strings in
 * the core (ADR-0011); their values are provisional extension data.
 */

/**
 * Agent: a person, organisation, tool, model or user (source-model.md §3).
 * AgentKind and SourceKind are versioned, append-only core enumerations
 * (DR-081 D5): existing values are never removed or reused, new values need
 * an approved core change, and extension-namespaced values are not accepted.
 */
export const AgentKind = z.enum(["PERSON", "ORGANISATION", "TOOL", "MODEL", "USER"]);
export const Agent = z.strictObject({
  id: Ulid,
  agentKind: AgentKind,
  name: NonEmptyString,
  /** Tool or model version where applicable (provenance records `tool@version` / `model@version`). */
  version: NonEmptyString.optional(),
});
export type Agent = z.infer<typeof Agent>;

/** Core work kinds named by ADR-0003; other kinds are declared by extensions. */
export const CORE_WORK_KINDS = { TRANSLATION: "TRANSLATION", COMMENTARY: "COMMENTARY" } as const;

/**
 * Work titles and other Work metadata are deliberately not modelled yet:
 * multilingual, variant and attributed titles need a decision (DR-081).
 */
export const Work = z.strictObject({
  id: Ulid,
  /** Extension-declared work kind, e.g. TRANSLATION or COMMENTARY (ADR-0003, ADR-0011). */
  workKind: NonEmptyString,
  /** Extension fields, keyed by extension id (ADR-0011). Provisional data, not architecture. */
  extensionFields: z.record(z.string(), z.unknown()).optional(),
});
export type Work = z.infer<typeof Work>;

/** A specific published or scholarly realisation of a Work. Revisions are separate Editions (REVISION_OF). */
/**
 * Edition metadata (editors, publisher, dates, series …) is deliberately not
 * modelled yet: its field names and verification tags are undecided (DR-081 D1).
 */
export const Edition = z.strictObject({
  id: Ulid,
  workId: Ulid,
});
export type Edition = z.infer<typeof Edition>;

/** Versioned, append-only core enumeration (DR-081 D5). */
export const SourceKind = z.enum(["DIGITAL_TEXT", "SCAN", "PRINT_REFERENCE"]);

/**
 * A concrete representation of an Edition that RiseWise holds or references.
 * Born-digital works may have a Source without an Edition, so exactly one of
 * `editionId` or `workId` is given.
 *
 * The provider is recorded on the Acquisition and file formats on the
 * Manifest; Source carries neither (DR-081).
 */
export const Source = z
  .strictObject({
    id: Ulid,
    editionId: Ulid.optional(),
    workId: Ulid.optional(),
    kind: SourceKind,
    /** Extension-defined layer / artifact type, e.g. SAMHITA_PATHA (ADR-0020). ROOT_TEXT is not a layer. */
    layer: NonEmptyString,
  })
  .refine((s) => (s.editionId === undefined) !== (s.workId === undefined), {
    message: "a Source references exactly one of editionId (normal) or workId (born-digital)",
  })
  .refine((s) => s.layer !== "ROOT_TEXT", {
    message: "ROOT_TEXT is a reviewed designation, not a layer type (ADR-0020)",
  });
export type Source = z.infer<typeof Source>;

export const AcquisitionMethod = z.enum([
  "PUBLIC_DOWNLOAD",
  "API",
  "GIT_REPOSITORY",
  "WRITTEN_PERMISSION",
  "PURCHASED_LICENCE",
  "USER_UPLOAD",
  "FIRST_PARTY_TRANSCRIPTION",
  "PRINT_REFERENCE",
]);

export const ManifestFile = z.strictObject({
  path: NonEmptyString,
  sizeBytes: z.int().nonnegative(),
  /** SHA-256 of the exact acquired bytes (ADR-0021). */
  sha256: Sha256Hex,
  format: NonEmptyString.optional(),
  encoding: NonEmptyString.optional(),
});

/** Immutable description of what an Acquisition obtained (source-model.md §3). */
export const Manifest = z.strictObject({
  files: z.array(ManifestFile).min(1),
  providerVersion: NonEmptyString.optional(),
  /** Hashes of captured licence texts, kept as licence evidence. */
  capturedLicenceTextHashes: z.array(Sha256Hex).optional(),
});

export const Acquisition = z.strictObject({
  id: Ulid,
  method: AcquisitionMethod,
  acquiredAt: Timestamp,
  agentId: Ulid,
  providerAgentId: Ulid.optional(),
  manifest: Manifest,
});
export type Acquisition = z.infer<typeof Acquisition>;

/**
 * One immutable version of a Source's content (ADR-0004, ADR-0018).
 * `passageOrder` is the declared, immutable logical reading order of the
 * snapshot's Passages (ADR-0024 / DR-068); it is never inferred from IDs,
 * locus numbers or storage order.
 *
 * `contentHash` is intentionally absent: its identity inputs are approved
 * (ADR-0028) but the exact serialisation is not (ADR-0028 §6).
 *
 * Only snapshots produced by an Acquisition are supported. Derived snapshots
 * (corrections, CORRECTS) wait for the deferred correction workflow (DR-081 D4).
 */
export const SourceSnapshot = z
  .strictObject({
    id: Ulid,
    sourceId: Ulid,
    producedBy: z.strictObject({ kind: z.literal("ACQUISITION"), acquisitionId: Ulid }),
    passageOrder: z.array(Ulid),
  })
  .refine((s) => new Set(s.passageOrder).size === s.passageOrder.length, {
    message: "passageOrder must not repeat a Passage",
  });
export type SourceSnapshot = z.infer<typeof SourceSnapshot>;

/** A versioned, derived form of the text (search key, display transliteration). Never replaces `original`. */
export const Normalisation = z.strictObject({
  profileId: NonEmptyString,
  profileVersion: NonEmptyString,
  text: z.string(),
});

const StoredText = z.strictObject({
  contentState: z.literal("STORED"),
  /** Faithful decoded Unicode text of the acquired bytes, unaltered (ADR-0021). */
  original: z.string().refine(isWellFormedText, {
    message: "original must contain only Unicode scalar values (ADR-0021)",
  }),
  contentHash: Sha256Hex,
});
const HashOnlyText = z.strictObject({
  contentState: z.literal("HASH_ONLY"),
  contentHash: Sha256Hex,
});
const WithheldText = z.strictObject({
  contentState: z.literal("WITHHELD"),
  contentHash: Sha256Hex,
});

/** Passage text content (source-model.md §3, ADR-0005). Text is absent where the licence forbids storage. */
export const PassageText = z.discriminatedUnion("contentState", [
  StoredText,
  HashOnlyText,
  WithheldText,
]);
export type PassageText = z.infer<typeof PassageText>;

/** Accent profile (source-model.md §11d). Accents are part of the text, never an annotation. */
export const AccentProfile = z.strictObject({
  accented: z.union([z.boolean(), z.literal("unknown")]),
  accentSystem: NonEmptyString.optional(),
  verified: z.boolean(),
});

/** The concrete text unit inside exactly one SourceSnapshot (ADR-0001, ADR-0022). */
export const Passage = z.strictObject({
  id: Ulid,
  snapshotId: Ulid,
  text: PassageText,
  script: NonEmptyString.optional(),
  encoding: NonEmptyString.optional(),
  transliterationScheme: NonEmptyString.optional(),
  normalisations: z.array(Normalisation).default([]),
  accentProfile: AccentProfile.optional(),
});
export type Passage = z.infer<typeof Passage>;

export type IntegrityResult = { ok: true } | { ok: false; reason: string };

/**
 * INTEGRITY_HASH for a Passage: stored text re-hashes to the recorded
 * contentHash. HASH_ONLY and WITHHELD passages hold no text to re-hash.
 */
export function verifyPassageIntegrity(passage: Passage): IntegrityResult {
  if (passage.text.contentState !== "STORED") {
    return {
      ok: false,
      reason: `no stored text to verify (contentState ${passage.text.contentState})`,
    };
  }
  return passageContentHash(passage.text.original) === passage.text.contentHash
    ? { ok: true }
    : { ok: false, reason: "stored original does not match contentHash" };
}

/**
 * Checks that a snapshot's declared Passage order and its Passages agree:
 * every Passage belongs to the snapshot and appears exactly once in the order.
 */
export function checkSnapshotPassages(
  snapshot: SourceSnapshot,
  passages: readonly Passage[],
): IntegrityResult {
  const ids = new Set<string>();
  for (const p of passages) {
    if (p.snapshotId !== snapshot.id)
      return { ok: false, reason: `Passage ${p.id} belongs to another snapshot` };
    if (ids.has(p.id)) return { ok: false, reason: `Passage ${p.id} is duplicated` };
    ids.add(p.id);
  }
  if (
    ids.size !== snapshot.passageOrder.length ||
    snapshot.passageOrder.some((id) => !ids.has(id))
  ) {
    return { ok: false, reason: "passageOrder does not list exactly the snapshot's Passages" };
  }
  return { ok: true };
}

/** A named, versioned addressing scheme declared by an extension (ADR-0002, ADR-0016). */
export const CitationScheme = z.strictObject({
  id: Ulid,
  /** Human-readable key such as `ts.kpa`; an alias, not identity (ADR-0017). */
  key: NonEmptyString,
  version: NonEmptyString,
  extensionId: NonEmptyString,
  scope: z.enum(["WORK", "EDITION"]),
});
export type CitationScheme = z.infer<typeof CitationScheme>;

/** One address under a CitationScheme. A Locus holds no text (ADR-0002). */
export const Locus = z.strictObject({
  id: Ulid,
  schemeId: Ulid,
  /** The Work or Edition the address belongs to; must match the scheme's scope (ADR-0016, DR-081 D3). */
  scopeTarget: z.strictObject({ type: z.enum(["Work", "Edition"]), id: Ulid }),
  /** The address within the scheme (e.g. `1.1.1`), without the scheme prefix; format validation belongs to the extension. */
  address: NonEmptyString,
});
export type Locus = z.infer<typeof Locus>;

const SCOPE_TARGET_TYPE = { WORK: "Work", EDITION: "Edition" } as const;

/** Checks a Locus against its CitationScheme: same scheme, and a target of the type the scheme's scope requires. */
export function checkLocusScope(locus: Locus, scheme: CitationScheme): IntegrityResult {
  if (locus.schemeId !== scheme.id) {
    return { ok: false, reason: "Locus does not belong to this CitationScheme" };
  }
  const expected = SCOPE_TARGET_TYPE[scheme.scope];
  return locus.scopeTarget.type === expected
    ? { ok: true }
    : { ok: false, reason: `a ${scheme.scope}-scoped scheme requires a ${expected} target` };
}

/** Maps a Passage to a Locus (ADR-0002); an optional span says which characters belong to the Locus. */
export const PassageLocus = z.strictObject({
  passageId: Ulid,
  locusId: Ulid,
  mappingType: z.enum(["EXACT", "PARTIAL", "SPLIT", "MERGED"]),
  span: CodePointSpan.optional(),
});
export type PassageLocus = z.infer<typeof PassageLocus>;
