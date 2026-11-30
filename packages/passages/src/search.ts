import {
  type CodePointSpan,
  isWellFormedText,
  type Sha256Hex,
  type Ulid,
  type VerificationRecord,
} from "@risewise/core";
import type { PageStatus, PageWarning } from "@risewise/ingestion";
import type { NotRepresentedReason, PdfPageSnapshot } from "./model.js";

/*
 * Exact lexical search (DR-083 P6). A query matches only an identical
 * code-point sequence in a Passage's `original`; nothing is normalised,
 * folded, transliterated or stemmed. Results are scoped to one workspace,
 * listed in source order (there is no relevance ranking), and carry their
 * provenance, verification state and rights position. A search result is not
 * evidence: DR-077 acceptance and DR-079 eligibility are not evaluated here.
 */

/** Read access to indexed snapshots. Implementations must never return another workspace's material. */
export interface PassageIndex {
  snapshotsIn(workspaceId: Ulid): readonly IndexedSnapshot[];
}

export interface IndexedSnapshot {
  readonly bundle: PdfPageSnapshot;
  readonly verificationRecords: readonly VerificationRecord[];
}

/**
 * Textual verification of a matching Passage (DR-084 D3). Only EDITION_COLLATION
 * records count (source-model.md §8: the check comparing digital text with the
 * printed edition); integrity checks are not textual verification. Records on
 * the Passage or its snapshot are returned unmodified, and their results are
 * counted so that FAIL and PARTIAL stay distinguishable.
 *
 * The governed derived states (source-model.md §8) are reported only where no
 * mapping decision is needed: UNVERIFIED when no collation record exists. With
 * collation records present, no derived state is assigned, because no approved
 * rule maps records to HUMAN_VERIFIED, EXPERT_VERIFIED, FAILED or DISPUTED.
 */
export interface TextVerification {
  readonly collationRecords: readonly VerificationRecord[];
  readonly collationResults: Readonly<Record<VerificationRecord["result"], number>>;
  readonly derivedState: "UNVERIFIED" | null;
}

/** One exact occurrence, with facts about the code points around it (DR-084 D4). */
export interface Occurrence extends CodePointSpan {
  /** The first matched code point is a combining mark (General_Category M). */
  readonly startsWithCombiningMark: boolean;
  /** The code point after the match is a combining mark: the match is part of a longer combining sequence. */
  readonly followedByCombiningMark: boolean;
}

export interface SearchMatch {
  readonly passageId: Ulid;
  readonly snapshotId: Ulid;
  readonly sourceId: Ulid;
  readonly acquisitionId: Ulid;
  readonly pdfSha256: Sha256Hex;
  /** Physical page provenance; not a citation (DR-083 P3). */
  readonly pdfPageIndex: number;
  /** The exact stored original text of the Passage. */
  readonly original: string;
  /** Every occurrence, as DR-052 code-point spans over `original`. */
  readonly occurrences: readonly Occurrence[];
  readonly segmentation: { readonly profileId: string; readonly profileVersion: string };
  readonly extraction: {
    readonly extractionId: Ulid;
    readonly extractor: string;
    readonly method: string;
    readonly warnings: readonly PageWarning[];
  };
  readonly verification: TextVerification;
  readonly rights: {
    readonly pathway: "USER_SUPPLIED";
    readonly workspaceId: Ulid;
    readonly accessInWorkspace: "INTERNAL_USE_ONLY";
    readonly licence: "USER_ATTESTED_UNVERIFIED";
    readonly sharedOrPublicUse: "NOT_PERMITTED";
  };
  /** Search never establishes evidence, truth or authority. */
  readonly evidence: "NOT_EVALUATED";
  /**
   * Grapheme-cluster safety is not evaluated (OQ-E13). The combining-mark facts on
   * each occurrence are a disclosure, not a grapheme check: they do not cover, for
   * example, virama-joined consonant clusters.
   */
  readonly graphemeBoundaries: "NOT_EVALUATED";
}

export interface NotSearched {
  readonly sourceId: Ulid;
  readonly snapshotId: Ulid;
  readonly pdfPageIndex: number;
  readonly reason: NotRepresentedReason;
  readonly extractionStatus: PageStatus;
  readonly extractionWarnings: readonly PageWarning[];
}

export type SearchResponse =
  | { readonly outcome: "INVALID_QUERY"; readonly message: string }
  | {
      readonly outcome: "MATCHES" | "NO_MATCH";
      readonly workspaceId: Ulid;
      readonly query: string;
      /** Source order: snapshot order in the index, then Passage order. Not relevance. */
      readonly ordering: "SOURCE_ORDER";
      readonly matches: readonly SearchMatch[];
      /** Pages in this workspace whose text is not held, so they could not be searched. */
      readonly notSearched: readonly NotSearched[];
      /** The Unicode character data used for the combining-mark facts. */
      readonly combiningMarkCheck: {
        readonly property: "General_Category=Mark";
        readonly unicodeVersion: string;
      };
    };

/** All occurrences of `query` in `text`, as code-point spans. Both strings must be well-formed. */
export function findOccurrences(text: string, query: string): CodePointSpan[] {
  const spans: CodePointSpan[] = [];
  const queryLength = [...query].length;
  // UTF-16 matching of well-formed strings cannot start or end inside a surrogate pair,
  // so each UTF-16 match is exactly a code-point match; offsets are converted for DR-052.
  let from = 0;
  for (let at = text.indexOf(query, from); at !== -1; at = text.indexOf(query, from)) {
    const start = [...text.slice(0, at)].length;
    spans.push({ start, end: start + queryLength });
    from = at + 1;
  }
  return spans;
}

const COMBINING_MARK = /^\p{M}$/u;

function isCombiningMark(codePoint: string | undefined): boolean {
  return codePoint !== undefined && COMBINING_MARK.test(codePoint);
}

function describe(original: string, span: CodePointSpan): Occurrence {
  const codePoints = [...original];
  return {
    ...span,
    startsWithCombiningMark: isCombiningMark(codePoints[span.start]),
    followedByCombiningMark: isCombiningMark(codePoints[span.end]),
  };
}

function verificationOf(
  records: readonly VerificationRecord[],
  passageId: Ulid,
  snapshotId: Ulid,
): TextVerification {
  const relevant = records.filter(
    (r) =>
      r.checkType === "EDITION_COLLATION" &&
      ((r.target.type === "Passage" && r.target.id === passageId) ||
        (r.target.type === "SourceSnapshot" && r.target.id === snapshotId)),
  );
  const count = (result: VerificationRecord["result"]) =>
    relevant.filter((r) => r.result === result).length;
  return {
    collationRecords: relevant,
    collationResults: {
      PASS: count("PASS"),
      FAIL: count("FAIL"),
      PARTIAL: count("PARTIAL"),
      NOT_APPLICABLE: count("NOT_APPLICABLE"),
    },
    derivedState: relevant.length === 0 ? "UNVERIFIED" : null,
  };
}

export function searchPassages(
  index: PassageIndex,
  workspaceId: Ulid,
  query: string,
): SearchResponse {
  if (query.length === 0) return { outcome: "INVALID_QUERY", message: "the query is empty" };
  if (!isWellFormedText(query)) {
    return { outcome: "INVALID_QUERY", message: "the query contains unpaired surrogates" };
  }
  const matches: SearchMatch[] = [];
  const notSearched: NotSearched[] = [];
  for (const { bundle, verificationRecords } of index.snapshotsIn(workspaceId)) {
    if (bundle.workspaceId !== workspaceId) continue; // defence in depth (DR-024)
    const snapshotId = bundle.snapshot.id;
    for (const page of bundle.pages) {
      if (page.outcome === "NOT_REPRESENTED") {
        notSearched.push({
          sourceId: bundle.sourceId,
          snapshotId,
          pdfPageIndex: page.pdfPageIndex,
          reason: page.reason,
          extractionStatus: page.extractionStatus,
          extractionWarnings: page.extractionWarnings,
        });
        continue;
      }
      const passage = bundle.passages.find((p) => p.id === page.passageId);
      const ref = bundle.pageRefs.find((r) => r.passageId === page.passageId);
      if (passage?.text.contentState !== "STORED" || ref === undefined) continue;
      const original = passage.text.original;
      const occurrences = findOccurrences(original, query).map((span) => describe(original, span));
      if (occurrences.length === 0) continue;
      matches.push({
        passageId: passage.id,
        snapshotId,
        sourceId: bundle.sourceId,
        acquisitionId: ref.acquisitionId,
        pdfSha256: ref.pdfSha256,
        pdfPageIndex: ref.pdfPageIndex,
        original: passage.text.original,
        occurrences,
        segmentation: {
          profileId: bundle.segmentation.profileId,
          profileVersion: bundle.segmentation.profileVersion,
        },
        extraction: {
          extractionId: bundle.segmentation.extractionId,
          extractor: `${bundle.segmentation.extractor.name}@${bundle.segmentation.extractor.version}`,
          method: bundle.segmentation.extractor.method,
          warnings: page.extractionWarnings,
        },
        verification: verificationOf(verificationRecords, passage.id, snapshotId),
        rights: {
          pathway: "USER_SUPPLIED",
          workspaceId,
          accessInWorkspace: "INTERNAL_USE_ONLY",
          licence: "USER_ATTESTED_UNVERIFIED",
          sharedOrPublicUse: "NOT_PERMITTED",
        },
        evidence: "NOT_EVALUATED",
        graphemeBoundaries: "NOT_EVALUATED",
      });
    }
  }
  return {
    outcome: matches.length > 0 ? "MATCHES" : "NO_MATCH",
    workspaceId,
    query,
    ordering: "SOURCE_ORDER",
    matches,
    notSearched,
    combiningMarkCheck: {
      property: "General_Category=Mark",
      unicodeVersion: process.versions["unicode"] ?? "unknown",
    },
  };
}
