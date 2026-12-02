# ADR-0039: Tarka reasoning runs — ReasoningRun, StageRecord, Conclusion, uncertainty, what-if and challenge runs, interim status

- **Status:** Accepted (2026-11-30) · **Clarified by** ADR-0044 (2026-11-30): implementation interpretations (input selection, consulted records, candidate conclusion, principal, what-if, ChallengeRun, kinds stage) and P6 grounding-classification semantics
- **Decision Register:** DR-088
- **Product owner decision:** M4A dispositions T8, T9 (StageRecord and the two uncertainty concepts), T11, T12, T13 and A6 (deferred), approved for recording (2026-11-30)
- **Reference study:** [`../tarka-reasoning-architecture.md`](../tarka-reasoning-architecture.md) §6, §11, §12
- **Related:** DR-002, DR-003, DR-014, DR-075, DR-076, DR-077, DR-079, DR-084, DR-085 … DR-087, DR-089; ADR-0004, ADR-0027, ADR-0028, ADR-0031 … ADR-0033, ADR-0035 … ADR-0038; PR-041, PR-052, PR-070 … PR-074, PR-160 … PR-163

## 1. Context
DR-014 requires reproducible reasoning (passage identity, hash and CorpusState). ADR-0033 §9.7 requires status computation to record rule identity and version, the active inputs used and the corpus state. PR-070 … PR-073 require challenge of conclusions; PR-074's outcome vocabulary is provisional. No status algorithm is approved (PR-044, PR-093, GAP-1b).

## 2. Decision

### 2.1 ReasoningRun (T8)
- A `ReasoningRun` is created once and **never modified**. It evaluates the active inputs of one inquiry.
- Its manifest records, using **governed identifiers and hashes only**:
  - the inquiry and the **exact Question identity and version** evaluated;
  - every active input record and every acceptance and validation result relied on (identifiers; records are immutable);
  - excluded, rejected, withdrawn, superseded and inactive inputs, with reasons;
  - sources: SourceSnapshot identifiers; for each relied-on passage its identifier and `contentHash` (ADR-0027); anchor `quotedTextHash`es; acquisition file SHA-256 (ADR-0004);
  - rule and pipeline versions; configuration; output identifiers; provenance; uncertainty and limitations; timestamps.
- **No canonical serialisation or hashing method** is defined for reasoning records or runs. The SourceSnapshot content hash is not used; ADR-0028 §6 remains open.
- Any change of input, acceptance, source, rule or configuration produces a new run; earlier runs and conclusions remain immutable.

### 2.2 StageRecord and Conclusion
- **StageRecord:** a durable run output per pipeline stage (the DR-002 sequence, including Sources): stage and version, records consumed and produced, checks executed, exclusions and reasons, limitations, timestamps.
- **Conclusion:** a run output referencing the proposition that answers the question, its computed status and its limitations. Human-readable wording and "Why?" explanations are **derived views**, rendered from records and never stored as authority (PR-043 remains provisional).

### 2.3 Uncertainty (T9; A6 deferred)
| | A. `UNCERTAINTY`-kind Proposition | B. `UncertaintyAssessment` |
|---|---|---|
| Created by | A person or model (asserted) | A ReasoningRun (rule id and version) |
| Identity | Its own Proposition identity | Its own identity, owned by the run |
| Target | Its own content | One record: claim, Inference, EvidenceRelationship, Argument, Counterargument or Conclusion |
| Content | Proposition text with a `KindAssignment` | A statement plus references to the records that show what remains open |
| Authority | An assertion, not true because asserted | Reports facts about the run; asserts nothing about the world |
| Acceptance | As any proposition | None |

- Neither is P6 grounding. No confidence scores, bands, thresholds or reason taxonomy are introduced (PR-163 provisional; A6 **DEFERRED**).

### 2.4 What-if runs (T12)
A separate immutable run with an explicit modification and exclusion manifest. The original run is never mutated.

### 2.5 ChallengeRun (T11)
- References an **exact conclusion version** (run and conclusion identifiers); preserves the original run and conclusion.
- Records the challenger, the challenge inputs (each following ADR-0037) and separately disclosed counter-evidence and contradiction searches (DR-077 P5-8, Safeguard C).
- Runs a new evaluation and **reports the differences** and why.
- **No outcome — `UPHELD`, `STRENGTHENED`, `WEAKENED` or `OVERTURNED` — is assigned** until the challenge outcome rules under PR-074 are approved.

### 2.6 Interim status (T13)
- Until a status algorithm is governed, claim status evaluation **cannot produce** `SUPPORTED`, `PARTIALLY_SUPPORTED`, `CONTRADICTED`, `CONTESTED`, `INSUFFICIENT_EVIDENCE` or `INFERRED`. Claims remain **`UNVERIFIED`** where evaluation has not been completed (DR-076), with the reason recorded.
- P6 grounding classification and eligibility, acceptance, validation and provenance are still evaluated and recorded.
- No human or model can assign a status directly (DR-003).
- Status-rule approval is **not** a prerequisite for this architecture; it is a separate governance track.

## 3. Consequences
- Every result can be traced, reproduced from recorded identifiers and challenged without altering history.
- Tarka can explain and trace before it can conclude; statuses beyond `UNVERIFIED` wait for a status decision.

## 4. Explicit non-decisions
The status algorithm, thresholds, coexistence, persistence and propagation (PR-044, PR-093, GAP-1b); PR-074 outcome rules; how an asserted uncertainty is linked to its subject and whether run assessments must reference such propositions; an uncertainty reason vocabulary (deferred); confidence (PR-163); OQ-E21; ADR-0028 §6; storage, API and UI representation.
