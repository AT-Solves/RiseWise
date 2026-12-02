# ADR-0045: Grapheme-boundary validation within a Passage

- **Status:** Accepted (2026-12-01)
- **Decision Register:** DR-095
- **Product owner decision:** D1 (OQ-E13) approved for recording (2026-12-01)
- **Resolves:** OQ-E13 · **Implements:** ADR-0022 §5 · **Adds provenance fields to:** the ADR-0039 §2.1 run record (additive; ADR-0039 unchanged) · **Satisfies:** the OQ-E13 condition of ADR-0038 §2.7 (ADR-0038 unchanged)
- **Related:** DR-026, DR-042, DR-052, DR-064, DR-083, DR-084, DR-087, DR-088, DR-094; ADR-0015, ADR-0021, ADR-0028, ADR-0044

## 1. Context
ADR-0022 §5 requires that an evidence span not split an extended grapheme cluster, validated against a pinned, recorded Unicode segmentation version. No implementation or version was chosen (OQ-E13), so the grapheme check was never evaluated and no anchor could be fully valid (ADR-0038 §2.7). Grapheme rules differ between Unicode versions: UAX #29 revision 49 (Unicode 18.0.0) changes rule GB9c. One Passage per PDF page (DR-083 P4) lets a Passage begin or end inside a cluster.

## 2. Decision

### 2.1 Rule and coordinates
Boundaries are those of UAX #29 revision 47 (Unicode 17.0.0) extended grapheme clusters under the default, untailored rules, computed over the whole stored `original` of the segment's Passage, never over the quoted substring. Spans remain DR-052 code-point offsets; segmentation results are mapped to code points by summing cluster code-point lengths and are never compared as UTF-16 indices. Text is never normalised.

### 2.2 Established, split and context-dependent boundaries
Each span boundary is classified using the Passage alone and the nine probes (§2.3): *established boundary* (a break under all), *established split* (a break under none), *context-dependent* (otherwise). Under revision 47 this equals the closed form: offset 0 is an established boundary only if its first character has Grapheme_Cluster_Break Control or CR, otherwise context-dependent; offset n only if its last character is Control or LF, otherwise context-dependent; an internal offset k is context-dependent only if (i) the character at k is InCB=Consonant and every earlier character is InCB Extend or Linker, (ii) the character at k is Extended_Pictographic, the character at k−1 is ZWJ and every earlier character is Grapheme_Cluster_Break Extend, or (iii) the characters before k and at k are all Regional_Indicator; otherwise the Passage-alone verdict is established. Only internal offsets can be established splits.

### 2.3 Context probes (`risewise.grapheme.context-probes@1`) and completeness
Prefix probes: start of text; U+0600; U+000D; U+0915 U+094D; U+00A9; U+1F1E6. Suffix probes, at offset n only: end of text; U+0300; U+000A. Revision 47 refers only to Grapheme_Cluster_Break, Indic_Conjunct_Break and Extended_Pictographic. At internal offsets, pairwise rules (GB3–GB9b) depend only on characters inside the Passage, and following text cannot affect them (every rule's right side is a single character or end of text). The multi-character rules depend on preceding text only through finite states: GB9c (a preceding Consonant with or without a Linker), GB11 (preceding Extended_Pictographic Extend*) and GB12/13 (parity of preceding regional indicators), witnessed respectively by U+0915 U+094D, U+00A9 and U+1F1E6. At offset 0, GB9b (witness U+0600) and GB3 (witness U+000D) cover every first character other than Control and CR; at offset n, GB9 (witness U+0300) and GB3 (witness U+000A) cover every last character other than Control and LF. Under the Unicode 17.0.0 data, InCB Consonant and Extended_Pictographic have Grapheme_Cluster_Break Other, Linkers have Extend, InCB Extend has Extend or ZWJ, and InCB Consonant, Extended_Pictographic and Regional_Indicator are pairwise disjoint, so no earlier rule pre-empts these cases and at most one multi-character rule applies at any offset. Every probe is a possible real context, so no false dependence arises. The proof holds for revisions 43, 45 and 47 only.

### 2.4 Environment, self-test and outcomes
`Intl.Segmenter` with granularity `grapheme` and requested locale tag `en`, required to resolve to `en`; ICU 78.3 applies no locale tailoring to grapheme segmentation (results identical for en, hi, sa, ta, th, ja, ar, zh); the tag is a technical parameter only. Once per run, before evaluating any anchor and independently of prerequisites, the environment is determined in this order: SEGMENTER_UNAVAILABLE (the segmenter is absent or cannot be constructed); VERSION_NOT_REPORTED (ICU or Unicode version absent); VERSION_MISMATCH (Node.js ≠ v24.23.0, ICU ≠ 78.3 or Unicode ≠ 17.0); SELF_TEST_FAILED (any check of `risewise.grapheme.self-test@1` fails); otherwise MATCHED.

**Self-test `risewise.grapheme.self-test@1`** (all four must hold):

| ID | Purpose | Input | Required result (revision 47) | Revision 49 result |
|---|---|---|---|---|
| L0 | Locale resolution | `resolvedOptions().locale` | `en` | — |
| S1′ | Conjunct-rule canary | U+0915 U+094D U+0924 | **no break** at offset 2 | no break |
| S2 | Revision-49 GB9c discriminator (start of text) | U+094D U+0915 | **break** at offset 1 | no break |
| S3 | Revision-49 GB9c discriminator (after a non-consonant) | U+0061 U+094D U+0924 | **break** at offset 2 | no break |

S1′ fails an implementation that splits Indic conjuncts. S2 and S3 fail an implementation applying revision-49 GB9c, with either Unicode 17 or Unicode 18 property data. The self-test is a **targeted safeguard against these specific behaviours**; it does not detect every possible divergence from the pinned rules or data (for example a data-only change affecting other characters, or a future rule change unrelated to GB9c). Full conformance is established separately by §2.6, and every pin change is governed (DR-095).

| Situation (applied in order) | Concern outcome | Run outcome | Anchor validity |
|---|---|---|---|
| A prerequisite concern did not pass | NOT_EVALUATED (`PREREQUISITE_NOT_PASSED`) | NOT_EVALUATED | INVALID through that concern |
| Environment not MATCHED | NOT_EVALUATED (the environment status) | PENDING | at most PENDING |
| MATCHED; any established split | FAIL | FAIL | INVALID |
| MATCHED; every boundary of every segment established | PASS | PASS | VALID if every other deterministic concern passes |
| MATCHED; otherwise | NOT_EVALUATED (`PASSAGE_CONTEXT_REQUIRED`) | PENDING | at most PENDING |

PASS requires positive verdicts; the absence of issues is never PASS.

### 2.5 Provenance (additive, optional run-record fields; no serialisation, hash or identity)
`ReasoningRun.segmentation`, present if and only if the run evaluates at least one AnchorReference, whatever the environment status and prerequisite outcomes: `standard` "UAX29_EXTENDED_GRAPHEME_CLUSTERS"; `standardRevision` "47"; `implementation` "ECMASCRIPT_INTL_SEGMENTER"; `requestedLocale` "en"; `resolvedLocale` (ReportedValue); `pinned` {nodeVersion "v24.23.0", icuVersion "78.3", unicodeVersion "17.0", probeSet, selfTest, differentialCorpus (rule references)}; `observed` {nodeVersion; icuVersion, unicodeVersion, v8Version (ReportedValue)}; `selfTest` PASSED | FAILED | NOT_RUN (NOT_RUN for SEGMENTER_UNAVAILABLE, VERSION_NOT_REPORTED and VERSION_MISMATCH); `selfTestFailures` (the failing check IDs among L0, S1′, S2, S3; present if and only if `selfTest` is FAILED); `conformanceDataSha256`; `environment` MATCHED | SEGMENTER_UNAVAILABLE | VERSION_NOT_REPORTED | VERSION_MISMATCH | SELF_TEST_FAILED. ReportedValue is `{status: "REPORTED", value}` or `{status: "NOT_REPORTED"}`.

`CheckResult`, only for `GRAPHEME_BOUNDARIES` (target: the exact AnchorReference): `graphemeReason`, present if and only if the outcome is NOT_EVALUATED (precedence PREREQUISITE_NOT_PASSED, then the environment status, then PASSAGE_CONTEXT_REQUIRED); `graphemeSegments`, present if and only if the environment is MATCHED and every prerequisite passed, with exactly one entry per anchor segment in order: `segmentIndex`, `passageId`, `passageContentHash`, `span` {start, end} in code points, `start` and `end` verdicts (ESTABLISHED_BOUNDARY | ESTABLISHED_SPLIT | CONTEXT_DEPENDENT). Invariants: PASS ⇒ segments present, all established boundaries, no reason; FAIL ⇒ segments present, at least one split, no reason; PASSAGE_CONTEXT_REQUIRED ⇒ segments present, at least one context-dependent, no split; environment or prerequisite reason ⇒ no segments. The "Why?" trace displays these fields as a deterministic derived view and stores nothing.

### 2.6 Conformance and differential corpus (`risewise.grapheme.differential-corpus@1`)
The configuration passes 100% of GraphemeBreakTest 17.0.0. Closed form (§2.2), probes (§2.3) and brute force agree with zero disagreements over a deterministic corpus (no randomness, no seeds) derived only from the data in §2.7: representatives are the lowest code point (surrogates excluded) of each of the 18 (Grapheme_Cluster_Break, InCB, Extended_Pictographic) combinations present in the data (U+0000, U+000A, U+000D, U+0020, U+00A9, U+0300, U+0600, U+0903, U+0915, U+094D, U+1100, U+1160, U+11A8, U+200C, U+200D, U+AC00, U+AC01, U+1F1E6); Passages are the 766 GraphemeBreakTest strings, all 18 single and 324 pair strings over the representatives, and, for m from 1 to 5, 0300^m 0915; 094D 0300^m 0915; (0300 094D)^m 0915; 0300^m 200D 00A9; 1F1E6^m; 1F1E6^m 0061; 0915 094D^m 0915; 0600^m 0915 (1,148 Passages; every offset; 3,989 positions). Preceding contexts: empty, the 18 representatives, the 324 pairs, and for m from 1 to 5: 1F1E6^m; 0915 0300^m; 0915 094D 0300^m; 0915 0300^m 094D; 00A9 0300^m; 00A9 0300^m 200D; (094D 0300)^m (378). Following contexts: empty, representatives and pairs (343), applied at every offset. Expected verdict counts: 1,074 established boundaries, 793 established splits, 2,122 context-dependent. Brute force is evidence over this finite space only; completeness rests on §2.3.

### 2.7 Unicode data (tests only; unmodified)
Unicode 17.0.0 `auxiliary/GraphemeBreakTest.txt` (SHA-256 `e2d134d2c52919bace503ebb6a551c1855fe1a1faec18478c78fff254a1793ec`), `auxiliary/GraphemeBreakProperty.txt` (`d6b51d1d2ae5c33b451b7ed994b48f1f4dc62b2272a5831e7fd418514a6bae89`), `DerivedCoreProperties.txt` (`24c7fed1195c482faaefd5c1e7eb821c5ee1fb6de07ecdbaa64b56a99da22c08`) and `emoji/emoji-data.txt` (`2cb2bb9455cda83e8481541ecf5b6dfda66a3bb89efa3fa7c5297eccf607b72b`), from `https://www.unicode.org/Public/17.0.0/ucd/`, vendored under the Unicode License V3 with its copyright and permission notice, recorded source URLs and hashes. The runtime needs no tables. Unicode 18 data is not vendored.

### 2.8 Evidence for the GB9c discriminators
- UAX #29 revision 47 (https://www.unicode.org/reports/tr29/tr29-47.html), GB9c: `\p{InCB=Consonant} [ \p{InCB=Extend} \p{InCB=Linker} ]* \p{InCB=Linker} [ \p{InCB=Extend} \p{InCB=Linker} ]* × \p{InCB=Consonant}`.
- UAX #29 revision 49 (https://www.unicode.org/reports/tr29/tr29-49.html), GB9c: `\p{InCB=Linker} \p{InCB=Extend}* × \p{InCB=Consonant}`; its modification note: "Rule GB9c: Change Rule GB9c in UAX #29 to \p{InCB=Linker} \p{InCB=Extend}* × \p{InCB=Consonant}. [187-C47]".
- Official conformance lines. GraphemeBreakTest-17.0.0 (`https://www.unicode.org/Public/17.0.0/ucd/auxiliary/GraphemeBreakTest.txt`, SHA-256 `e2d134d2c52919bace503ebb6a551c1855fe1a1faec18478c78fff254a1793ec`): S1′ `÷ 0915 × 094D × 0924 ÷`; S2 `÷ 094D ÷ 0915 ÷`; S3 `÷ 0061 × 094D ÷ 0924 ÷`. GraphemeBreakTest-18.0.0 (dated 2026-06-12, SHA-256 `b0cf047ee94485bbdc846de2b902f5f8a815f6b674f9d04223cddadd91c9df31`, obtained from the Unicode Consortium's repository `unicode-org/unicodetools`, path `unicodetools/data/ucd/18.0.0/auxiliary/GraphemeBreakTest.txt`; its unicode.org location was not accessible from the development environment): S1′ `÷ 0915 × 094D × 0924 ÷`; S2 `÷ 094D × 0915 ÷`; S3 `÷ 0061 × 094D × 0924 ÷`.
- Rule-by-rule reference implementations passed 766 of 766 GraphemeBreakTest-17.0.0 lines (revision 47, Unicode 17 data) and 853 of 853 GraphemeBreakTest-18.0.0 lines (revision 49, Unicode 18 data); applying the revision-49 GB9c to Unicode 17 data also reverses S2 and S3. ICU 78.3 fails exactly 10 of the 853 GraphemeBreakTest-18.0.0 lines, all caused by the GB9c change, and passes S1′, S2 and S3.

## 3. Consequences
- Anchors can be fully valid for the first time, but only for boundaries the Passage itself settles; page-edge quotations stay PENDING until OQ-E22 is decided.
- Verdicts are reproducible and tied to a recorded environment; drift appears as PENDING, never as a changed verdict.
- Core and tarka-core anchor results gain PASS and FAIL grapheme outcomes; nothing becomes eligible or active, and no status changes.

## 4. Explicit non-decisions
Neighbouring-Passage context (OQ-E22); adoption of UAX #29 revision 49; grapheme-safe search; normalisation (OQ-E03); OQ-E18, OQ-E19; ADR-0028 §6; evidence activation, P6 eligibility, claim status, acceptance and paraphrase (M6.4 and later); storage, API and UI.
