# ADR-0046: Recognised text as derived source content

- **Status:** Accepted (2026-12-27)
- **Decision Register:** DR-098 (with DR-097, DR-099, DR-100)
- **Product owner decision:** M8.0 OCR governance package, revision 2, approved with conditions and the DR-099 exact-artifact clarification (2026-12-27)
- **Adds to (no accepted ADR is edited):** ADR-0021 (a second, distinct text category), ADR-0004 (derived-snapshot origins), source-model.md §6 (two provenance activities)
- **Related:** DR-014, DR-055, DR-072, DR-081, DR-084, DR-093; ADR-0005, ADR-0008, ADR-0010, ADR-0018, ADR-0028, ADR-0045, ADR-0047

## 1. Context
ADR-0021 defines a Passage's `original` as the faithful **decoded** Unicode representation of acquired bytes; that definition is unchanged. Scanned documents contain no decodable text. OCR produces **recognised** text: an engine's reading of page images, which can be wrong in ways decoding cannot. The approved source model already provides derived snapshots and the `DERIVED_FROM` and `CORRECTS` relations (source-model.md §4, §9; ADR-0004), but `SourceSnapshot.producedBy` supports only `ACQUISITION` (DR-081 D4), and the provenance activities (source-model.md §6) include no rasterisation or recognition activity.

## 2. Decision

### 2.1 Two text categories
Passage text is either **decoded** (ADR-0021, unchanged) or **recognised** (this ADR). Recognised text is never stored, labelled or displayed as decoded text. ADR-0005 applies to it: it is kept exactly as the engine emitted it, accents and other marks are text, and nothing is normalised. Invalid output (for example unpaired surrogates) is quarantined, never replaced (ADR-0021).

### 2.2 Derived snapshots
- Recognised text exists only in a SourceSnapshot with `producedBy {kind: "RECOGNITION", recognitionRunId}`, linked by `DERIVED_FROM` to the acquisition snapshot.
- A human correction creates a SourceSnapshot with `producedBy {kind: "CORRECTION", basisSnapshotId}`, linked by `CORRECTS` to its basis, with the source-model.md §9 correction list (Passage, span, earlier text hash, new text, justification, page-image reference, agent). Earlier snapshots remain retrievable and are never edited.
- Snapshot content identity is exactly that of ADR-0028; origin and processing data are provenance only.
- Multiple recognition and correction snapshots may coexist; none is preferred or activated automatically, and none enters a CorpusState during M8.

### 2.3 Provenance activities `rasterise` and `recognise`
`parse` keeps its existing meaning (decoding acquired bytes, ADR-0021) and is not used for OCR.

| | `rasterise` | `recognise` |
|---|---|---|
| Records | conversion of one PDF page into one page image | one engine reading of one page image |
| `entityRef` (output) | `{type: "PageImage", id, contentHash: <page-image SHA-256>}` | `{type: "RecognitionPageResult", id, contentHash: <raw-output SHA-256>}` |
| `used` (inputs) | `{type: "Acquisition", id, contentHash: <PDF SHA-256>}` | the PageImage `{…, contentHash}`; each model file `{type: "OcrModel", id, contentHash}`; the profile `{type: "OcrProfile", id, contentHash: <profile hash>}` |
| `agent` | rasteriser `tool@version` | engine `tool@version` |
| `parameters` | PDF page index; resolution; colour mode; preprocessing chain id and hash | recognition run id; requested language and script tags; recognised-text hash (ADR-0027); isolation level (DR-101) |
| times | `startedAt`, `endedAt` | `startedAt`, `endedAt` |

- **Immutability:** the Acquisition appears only as an input (`used`); neither activity writes to it.
- **Hash preservation:** page-image and raw-output hashes are the `contentHash` of their records; the recognised-text hash is recorded as a parameter and as each derived Passage's `contentHash`.
- **Distinguishable runs:** every activity has its own record and identity, and its inputs carry hashes; different settings produce different images and records, and recognitions differ by run identity and by model or profile hash.
- **Chain:** PDF bytes (Acquisition) → `rasterise` → PageImage → `recognise` → RecognitionPageResult (raw output) → `RECOGNITION` snapshot (`DERIVED_FROM`) → optional `CORRECTION` snapshot (`correct`, `CORRECTS`) → VerificationRecord (target: exact text artifact and content hash; `evidenceRef`: page-image hash).

### 2.4 Schema changes required later (not made by this ADR)
1. `ProvenanceActivity`: add `"rasterise"` and `"recognise"`.
2. `SourceSnapshot.producedBy`: add `{kind: "RECOGNITION", recognitionRunId}` and `{kind: "CORRECTION", basisSnapshotId}` — only together with the DR-098 item 10 fail-closed protection and its tests, in the same change.
3. New record schemas in the OCR package: PageImage, RecognitionRun, RecognitionPageResult.

`EntityRef`, the other `ProvenanceRecord` fields, `VerificationRecord` and `Relation` need no change.

### 2.5 Verification scope
Verification follows DR-099: a derived state applies only to the exact text artifact identified by a VerificationRecord's target and content hash. A PASS for one Passage never implies verification of another Passage or of the SourceSnapshot, and snapshot-level verification is never inferred from Passage-level reviews; verification never transfers to a corrected version. A VerificationRecord yields a derived state for recognised or corrected text only when its target is a single Passage and carries that Passage's content hash; a record without a content hash, or one targeting a SourceSnapshot or a sample, yields no derived state for any Passage it does not identify exactly, until a snapshot-level criterion is approved (OQ-E27).

### 2.6 No substitution, no automatic use
ADR-0010 is unchanged: unverified recognised text never substitutes for source text. During M8, no AnchorReference may be created against, and no reasoning run may use, a `RECOGNITION` or `CORRECTION` snapshot (DR-098 item 10, DR-100).

## 3. Consequences
- Every quotation of recognised text is traceable to its page image, engine, model and profile; originals stay immutable.
- Two values are added to an approved vocabulary (source-model.md §6).
- Tarka safety for recognised text depends on the fail-closed protection shipping with the schema change.

## 4. Explicit non-decisions
SourceSnapshot hash serialisation (ADR-0028 §6); loci and citation schemes for recognised text (OQ-E14); preference between snapshots; Tarka use (OQ-E26); holding transitions and snapshot-level verification coverage (OQ-E27); official-corpus OCR.
