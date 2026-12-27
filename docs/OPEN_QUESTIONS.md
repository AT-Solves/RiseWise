# Open questions

Cross-project index: [`DECISION_REGISTER.md`](DECISION_REGISTER.md) — new conflicts and questions must also be considered for the register.

Unresolved items from the RiseWise Knowledge Source Model v0.1. **Nothing here is architectural truth.** Facts tagged [S] (search summary of an official page) or [K] (background knowledge) must be confirmed against primary sources or by an expert before they are used in implementation, fixtures or UI copy.

Categories: **L** licensing/legal · **V** Vedic/Sanskrit facts and conventions · **E** engineering/model · **P** product/people.

**Before schema design (Step 2):** OQ-E01, OQ-E02, OQ-E04, OQ-E05 and OQ-E08 were resolved on 2026-10-27. OQ-E03, OQ-E07 and OQ-E10 remain open; OQ-E11 and OQ-E12 must be answered during schema design.

---

## L — Licensing and legal

| ID | Question | Owner | Source |
|---|---|---|---|
| OQ-L01 | How do NC, share-alike and scholarly-only licences map to each use context (local personal, hosted free, hosted paid, enterprise)? Conservative default until decided: NC/scholarly-only ⇒ `USER_IMPORT_ONLY` in hosted or paid contexts. | Product owner + legal | §7, §20.1 |
| OQ-L02 | May text from non-open sources be sent to cloud LLM / embedding services? Proposed default: only `REDISTRIBUTABLE` content unless the licence explicitly allows it. | Product owner + legal | §19, §20.2 |
| OQ-L03 | Maximum excerpt length for displaying non-redistributable text. | Product owner + legal | §20.3 |
| OQ-L04 | Who may set `CURATOR_VERIFIED` / `LEGAL_REVIEWED` on a licence, and what evidence is required? | Product owner | §20.4 |
| OQ-L05 | Licence for RiseWise's first-party corpus and annotations (e.g. CC BY 4.0 or CC BY-SA 4.0). | Product owner | §18, §20.7 |
| ~~OQ-L06~~ | **Resolved 2026-11-28** — RiseWise application code is licensed under Apache-2.0 (DR-042). *(Was: "Licence for RiseWise code (pending since the architecture proposal: Apache-2.0 recommended).")* | — | §20.7a |
| OQ-L07 | GRETIL: confirm collection licence (reported CC BY-NC-SA 4.0 [S]) and per-file headers for each file of interest. | Curator | research |
| OQ-L08 | Which public-domain printed editions are legally free to transcribe, given possible protection of scholarly/critical editions in some jurisdictions (e.g. German law [K])? | Legal | §18 |
| OQ-L09 | Confirm public-domain status of the underlying works behind VedaWeb translations (e.g. Griffith 1890 [K]) and the rights status of the Geldner HOS 2003 layer (C-004). | Curator + legal | ex. 01 |
| OQ-L10 | Sanskrit Library / TITUS: written confirmation of TS redistribution terms (C-006); TITUS terms for any other Vedic text [S]. | Product owner (correspondence) | ex. 02, 04 |
| OQ-L11 | ashtadhyayi.com: written permission (commercial use, redistribution) and the source edition for each commentary file (C-008). | Product owner (correspondence) | ex. 03 |
| ~~OQ-L12~~ | **Resolved 2026-10-26** — silent upstream terms are `UNKNOWN` and pending review (ADR-0012; RiseWise conservative product policy, not legal advice). | — | C-009 |
| OQ-L14 | Clarification requests to VedaWeb (per layer: vnh, aufrecht, padapāṭha, Lubotsky, Zurich, translations) on upstream rights, needed before any VedaWeb layer can be shared evidence (ADR-0012). | Product owner (correspondence) | §22.6 |
| OQ-L15 | Required uses per use context (which of STORE / DISPLAY / REDISTRIBUTE / DERIVE / COMMERCIAL_USE / EXTERNAL_PROCESSING each context needs) — policy configuration, part of OQ-L01. | Product owner + legal | §7.1 |
| OQ-L13 | DCS: confirm licence version (3.0 vs 4.0, C-005). Vidyut: confirm the data-bundle licence (code is MIT [V]). Sanskrit Heritage: confirm LGPLLR terms [S]. Cologne dictionaries: confirm per-dictionary terms under the repository's CC BY-SA 4.0 [V]. | Curator | research |
| OQ-L16 | Wording and legal sufficiency of the user's derivation (`DERIVE`) statement before OCR; rights in ground-truth transcriptions used as test fixtures, and whether they may be committed. | Legal | DR-097 |

## V — Vedic/Sanskrit facts and conventions (provisional in the `vedic-sanskrit` extension)

| ID | Item | Tag | Where used |
|---|---|---|---|
| OQ-V01 | Recension of the extant Ṛgveda text recorded as Śākala. | [S] | ex. 01 |
| OQ-V02 | Alternative RV division aṣṭaka.adhyāya.varga.ṛc (`rv.aas`) and its mapping to `rv.msr`. | [K] | §11b |
| OQ-V03 | TS citation convention (`ts.kpa`): levels below anuvāka, their names, and which edition's segmentation to follow. | [K] | §11b, ex. 02 |
| OQ-V04 | Siddhānta Kaumudī sūtra numbering differs between editions (`sk.num` edition-specific); which editions/numberings to support. | [K] | §11b, ex. 03 |
| OQ-V05 | Is `REARRANGEMENT_OF` the right relation between Siddhānta Kaumudī and Aṣṭādhyāyī (rearranged sūtras plus explanation)? | [K] | §4, ex. 03 |
| OQ-V06 | Authority rubric tiers for the Vedic domain, and which purposes they apply to. | design | §11g |
| OQ-V07 | Which VedaWeb RV versions carry accents, and how they are encoded. | [K] | ex. 01 |
| OQ-V08 | Sanskrit Library TS: encoding (SLP1?) and whether accents are encoded (Weber's edition is accented). | [K] | ex. 02 |
| OQ-V09 | How to model Kṛṣṇa Yajurveda grouping and śākhā relations (`PART_OF` / `RECENSION_OF`). | design | ex. 02 |
| OQ-V10 | Bibliographic details: Müller RV with Sāyaṇa (1849–74 [S]); Weber TS (1871–72 [S]); van Nooten & Holland (HOS, 1994 [S]); Fushimi → TITUS → Sanskrit Library chain [S]; Mysore TS with Bhaṭṭa Bhāskara (1894–98 [S]) and its gaps (kāṇḍa 4 commentary; vols 6–7 not published [S]); Ānandāśrama TS with Sāyaṇa (1900–08 [S]). | [S] | ex. 01, 02 |
| OQ-V11 | Keith's TS translation (HOS, 1914): edition details, public-domain status, scan availability. | [K] | ex. 02 |
| OQ-V12 | Does the Sanskrit Library TS file include a padapāṭha? | unknown | ex. 02 |
| OQ-V13 | Böhtlingk's Aṣṭādhyāyī (1887) as a public-domain collation print. | [K] | ex. 03 |
| OQ-V14 | Vedic coverage and accent handling in DCS (believed unaccented [K]); Vedic and grammar coverage in Ambuda. | [K] | research |
| OQ-V15 | List of dictionaries in the Cologne collection (Monier-Williams, Böhtlingk–Roth, Grassmann, Apte). | [K] | research |
| OQ-V16 | Criteria for an accent review of recognised text: which accent systems are in scope and what counts as a PASS. | — (open) | DR-099, §8 |

## E — Engineering and model

| ID | Question | Notes |
|---|---|---|
| ~~OQ-E01~~ | **Resolved 2026-10-27** — opaque ULID primary IDs; readable keys are aliases only (DR-054, [ADR-0017](architecture/decisions/0017-identifier-scheme.md)). | §20.9 |
| ~~OQ-E02~~ | **Resolved 2026-10-27** — Unicode scalar-value offsets, zero-based half-open, over the stored decoded `original` (DR-052, [ADR-0015](architecture/decisions/0015-evidence-span-offsets.md), [ADR-0021](architecture/decisions/0021-acquired-bytes-and-decoded-passage-text.md)). Passage granularity stays open as OQ-E08. | pre-schema |
| OQ-E03 | Unicode policy for the working copy of Vedic text (NFC vs none) given canonical reordering of combining accent marks; raw original remains the reference. *(Still open. Since 2026-10-27 offsets no longer depend on it — DR-052.)* | §11d, §19 |
| ~~OQ-E04~~ | **Resolved 2026-10-27** — every CitationScheme declares scope `WORK` or `EDITION` (DR-053, [ADR-0016](architecture/decisions/0016-citation-scheme-scope-and-locus-mappings.md)). | ADR-0002 |
| ~~OQ-E05~~ | **Resolved 2026-10-27** — a constrained Relation `LOCUS_MAPS_TO` with type, basis and provenance, only where established (DR-053, [ADR-0016](architecture/decisions/0016-citation-scheme-scope-and-locus-mappings.md)). | ADR-0002 |
| ~~OQ-E06~~ | **Resolved 2026-10-27** — every annotation is bound to a specific SourceSnapshot and Passage; no silent migration (DR-056, [ADR-0019](architecture/decisions/0019-annotation-alignment.md)). Which snapshot the Zurich data actually aligns to is a fact to establish at import. | ex. 01 |
| OQ-E07 | Layer type for non-Vedic base texts (e.g. sūtra texts). *(Partly resolved 2026-10-27: `ROOT_TEXT` is a reviewed designation, not a layer — DR-057, [ADR-0020](architecture/decisions/0020-root-text-designation.md). The layer-type question remains open as DR-066.)* | ex. 03 |
| ~~OQ-E08~~ | **Resolved 2026-10-27** — flat non-overlapping Passages, one segmentation per snapshot; structure via Locus/PassageLocus; ordered multi-segment EvidenceAnchors within one snapshot; spans must not split an extended grapheme cluster (DR-064, [ADR-0022](architecture/decisions/0022-passage-granularity-and-cross-passage-evidence-spans.md)). Follow-ups: OQ-E11 … OQ-E14. | pre-schema |
| ~~OQ-E09~~ | **Resolved 2026-10-27** — SourceSnapshot is the immutable version boundary per Source; metadata-only changes create no new snapshot (DR-055, [ADR-0018](architecture/decisions/0018-sourcesnapshot-granularity.md)). | §4 |
| OQ-E10 | Evidence eligibility of human-curated annotation datasets (e.g. Zurich morphology): eligible after `ANNOTATION_SPOT_CHECK`, or immediately with origin `DATASET`? *(Still open — DR-065.)* | ex. 01 |
| ~~OQ-E11~~ | **Resolved 2026-10-27 (semantics)** — EvidenceAnchor is a value object: one cited textual selection of ordered, passage-local segments in exactly one SourceSnapshot, verifiable per segment and as an ordered whole (DR-067, [ADR-0023](architecture/decisions/0023-evidenceanchor-semantics.md)). Composite hash construction moved to OQ-E18; join/omission semantics remain OQ-E12; field-level representation is implementation design. *(Was: "Schema representation of a multi-segment EvidenceAnchor, and its composite hash / join encoding (DR-064).")* | schema design |
| ~~OQ-E12~~ | **Resolved 2026-11-03** — consecutive segments are joined by a declared relation, `CONTINUOUS` or `DISCONTINUOUS`, verified against the mechanically derived relationship in DR-068 order; the relation is a structural fact and implies no intent; a presentation ellipsis is never stored as source or quoted text (DR-069, [ADR-0025](architecture/decisions/0025-join-relations-between-evidenceanchor-segments.md)). Reverse order, repeats, overlap and merging remain OQ-E20. *(Was: "May multi-segment evidence omit text between segments (gaps, ellipsis), and if so how is that shown and verified? What join/omission semantics and vocabulary apply between segments? (DR-064; DR-067 requires the representation to stay extensible for these)")* | schema design |
| ~~OQ-E13~~ | **Resolved 2026-12-01** — grapheme-boundary validation uses `Intl.Segmenter` (granularity `grapheme`, locale tag `en` resolving to `en`) under UAX #29 revision 47 / Unicode 17.0.0 / ICU 78.3 on Node.js 24.23.0, with nine governed context probes, a self-test (locale check, conjunct canary and two revision-49 GB9c discriminators), fail-closed outcomes and run-scoped provenance; the version is recorded once per reasoning run rather than on each anchor, because anchors store no check results (DR-095, [ADR-0045](architecture/decisions/0045-grapheme-boundary-validation-within-a-passage.md)). Neighbouring-Passage context moves to OQ-E22. *(Was: "Which Unicode segmentation library and version is pinned for extended-grapheme-cluster validation, and how is the version recorded with each anchor? (DR-064)")* | implementation |
| OQ-E14 | Domain-specific Passage segmentation rules: which granularity each extension or source declares (e.g. ṛc, sūtra, paragraph). (DR-064) | per extension |
| ~~OQ-E15~~ | **Resolved 2026-10-27** — a SourceSnapshot has a declared, deterministic, immutable, provenance-bearing logical reading order over its Passages, independent of physical, citation and display order and never inferred from numbering (DR-068, [ADR-0024](architecture/decisions/0024-passage-order-within-a-sourcesnapshot.md)). Representation is implementation design. *(Was: "Passage order within a SourceSnapshot: is a snapshot's declared segmentation totally ordered, and how is that order defined and recorded? (DR-055, DR-064, DR-067)")* | schema design |
| ~~OQ-E16~~ | **Resolved 2026-11-03** — a single source text value hashed independently is encoded from its exact stored Unicode scalar-value sequence as standard, well-formed UTF-8, without transformation, and hashed per ADR-0004 (DR-071, [ADR-0027](architecture/decisions/0027-canonical-byte-encoding-for-source-text-hashes.md)). Composite constructions remain OQ-E17 / OQ-E18. *(Was: "Canonical byte encoding for source text hashes: how a text value such as the exact stored `original` is deterministically converted into bytes before hashing — for `contentHash`, `quotedTextHash` and other text-derived hashes. No encoding has been chosen. (ADR-0004, ADR-0015, ADR-0021)")* | schema design |
| ~~OQ-E17~~ | **Resolved 2026-11-03 (identity inputs and serialisation requirements)** — the SourceSnapshot content hash is derived from the ordered (DR-068) sequence of Passage `contentHash` values only, with PassageLocus, IDs, metadata, storage state and derived data excluded; the serialisation must be deterministic, preserve order and boundaries, distinguish empty from absent Passages, and have a distinct, identifiable domain and format/version (DR-072, [ADR-0028](architecture/decisions/0028-sourcesnapshot-content-identity-for-hashing.md)). Still open: exact serialisation framing, count/length encoding, domain tag value, version representation, structured serialisation format, storage representation. *(Was: "Canonical serialisation of the SourceSnapshot content hash: how the structured SourceSnapshot representation is deterministically serialised before its content hash is calculated. Distinct from OQ-E16 (text-to-bytes encoding). (DR-055, ADR-0018)")* | schema design |
| OQ-E18 | Exact composite hash construction for an EvidenceAnchor, satisfying DR-067's whole-anchor verification requirement. (DR-067; depends on OQ-E16) | schema design |
| OQ-E19 | Carrying EvidenceAnchors to a new SourceSnapshot: must it always be explicit and recorded, never automatic? (DR-055, DR-056, DR-067) | schema design |
| ~~OQ-E20~~ | **Resolved 2026-11-03** — segments are non-empty; every consecutive pair must have a mechanically derived DR-069 relation (`CONTINUOUS` or `DISCONTINUOUS`), so reverse order, overlap and identical repeated spans are not well-formed; a Passage may repeat only in consecutive segments joined `DISCONTINUOUS`; same-Passage `CONTINUOUS` neighbours must be expressed as one segment; structural only, not evidential sufficiency (DR-070, [ADR-0026](architecture/decisions/0026-evidenceanchor-structural-well-formedness.md)). Normalisation behaviour and violation reporting remain open. *(Was: "Segment well-formedness: may segments overlap, may a Passage appear more than once, may segments be in reverse text order, must adjacent segments in one Passage be merged? (DR-067; source order defined by DR-068; join relations defined by DR-069, which defines no relation for these configurations)")* | schema design |
| OQ-E21 | Source-layer verification state vs Tarka's treatment and display of unavailable or unverifiable evidence (e.g. withheld, hash-only or tombstoned text). (DR-067, DR-022; partly reasoning layer) | Tarka design |
| OQ-E22 | May neighbouring Passages supply grapheme context for span boundaries that the Passage alone cannot settle (DR-095), for example across `pdf.page@1` page breaks? If so: which neighbour counts (DR-068 order, physical page adjacency); how pages without a Passage, unavailable, WITHHELD or HASH_ONLY neighbours and the first and last Passage of a snapshot are treated; how CONTINUOUS cross-passage joins are handled; and what integrity or verification the neighbour needs. (DR-095, DR-083 P4, DR-068) | Tarka / source design |
| OQ-E23 | Which page rasteriser should OCR use: PDF.js decoding of embedded page images without a canvas; PDF.js with `@napi-rs/canvas` (would amend DR-082's exclusion); Poppler (GPL, external process); or MuPDF (AGPL)? Selection by measured fidelity and licence. (DR-101) | Engineering + legal; before M8.2 |
| OQ-E24 | Where are OCR processing profiles stored (generic examples in the repository vs per workspace), and how are profile versions retired? (ADR-0047) | Product owner; provisional answer for M8.1 |
| OQ-E25 | Should search offer an optional, disclosed query-side way to match Unicode variants that OCR engines emit (e.g. precomposed vs decomposed nukta) without normalising stored text? (OQ-E03, DR-100) | Engineering + Sanskrit expert |
| OQ-E26 | May AnchorReferences and reasoning runs use OCR recognition or correction snapshots, and under which recorded disclosure (text origin in run provenance; DR-022 gates; P6)? Until decided, all such paths fail closed (DR-098, DR-100). | Product owner; separate governance after M8 |
| OQ-E27 | Snapshot-level coverage for recognised text: by what separately defined criterion, if any, may Passage-level verification records support a snapshot-level verification statement, and when does verified recognised text change a Source's holding from `IMAGE_ONLY` to `PARTIAL_TEXT` or `FULL_TEXT`? Until decided, no snapshot-level verification is inferred and holding stays `IMAGE_ONLY` (DR-099, DR-100; DR-021). | Product owner |

## P — Product and people

| ID | Question |
|---|---|
| OQ-P01 | Is a Sanskritist available for collation, scheme confirmation (OQ-V*) and Vedic verification? |
| OQ-P02 | Commercial intent and tier timeline (drives OQ-L01). |
| OQ-P03 | Who sends permission requests to providers (OQ-L10, OQ-L11)? Drafts can be prepared on request. |
| OQ-P04 | Who reviews OCR output, how much review effort is accepted, and may a person verify their own correction (DR-099)? |
