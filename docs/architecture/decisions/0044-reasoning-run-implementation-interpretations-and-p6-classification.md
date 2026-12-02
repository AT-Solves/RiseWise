# ADR-0044: Reasoning runs — implementation interpretations and P6 grounding classification

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-093
- **Product owner decision:** M4B.4 implementation interpretations and the P6 grounding-classification semantics approved for recording (2026-11-30)
- **Clarifies:** ADR-0039 (reasoning runs) in implementation; ADR-0039 and ADR-0035 / DR-079 are unchanged
- **Related:** DR-024, DR-077, DR-079, DR-085 … DR-092; ADR-0033, ADR-0035 … ADR-0043; PR-192

## 1. Context
ADR-0039 defines what a `ReasoningRun` records, but not how its inputs are chosen, how the conclusion proposition is identified, how a ChallengeRun is represented, where kind assignments are reported, or how P6 grounding classification (DR-079 P6-1, required by DR-088) is computed from the run's records. The M4B.4 implementation needed these answers; the product owner approved them.

## 2. Decision

### 2.1 Input selection
- A run's inputs are the principal's **explicit selection** and the records that selection **explicitly references** (DEPENDENCY: an Argument's components; a Counterargument's attack target and components, recursively). No relevance is inferred and no other record becomes an input.
- Selectable record types: ClaimRole, KindAssignment, Definition, AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument, Counterargument. Each must exist in the inquiry's workspace (DR-024); inquiry-scoped records (ClaimRole, KindAssignment, an inquiry-scoped Definition) must belong to the run's exact inquiry.
- The selection is recorded in the run manifest in the order given.

### 2.2 Consulted records
Records read only because a governed rule requires them are **CONSULTED**: an `EVIDENCE` KindAssignment in the run's inquiry and the AnchorReferences of a proposition whose grounding is evaluated (DR-090 §2.2; DR-079 P6-1). They are recorded separately with the record that required them and are **never** active inputs, never acceptances relied on and never status-affecting.

### 2.3 Candidate conclusion
The Conclusion's proposition is a **candidate supplied by the principal**, recorded as such. The run does not derive or verify it; it remains `UNVERIFIED` (ADR-0039 §2.6). No claim role or acceptance is implied.

### 2.4 Principal
The single-user MVP uses the USER principal supplied by the caller. Its identity is **unauthenticated** in the domain layer until PR-192 is decided; authentication is outside tarka-core.

### 2.5 What-if runs
What-if runs support **exclusions only**. Other modifications are not governed.

### 2.6 ChallengeRun representation
A ChallengeRun is a `ReasoningRun` with `mode.kind = "CHALLENGE"`, recording the exact challenged run and Conclusion identifiers, the challenger, the challenge inputs (evaluated with the challenged run's selection), the discovery searches and the differences. No PR-074 outcome is assigned.

### 2.7 Kind assignments
Kind assignments are reported in the **Claims** stage (DR-002 has no separate kinds stage).

### 2.8 P6 grounding classification
For each proposition in the **classification scope** (the candidate conclusion and every proposition referenced by a run input), the run records its DR-079 P6-1 classification and every basis considered:

| Basis type | What it is (DR-079 P6-1) | Governed conditions |
|---|---|---|
| `OWN_ANCHORED_GROUNDING` | The proposition's own grounding as an `EVIDENCE` proposition in anchored text (first clause of the direct-source definition) | Accepted `EVIDENCE` KindAssignment in the exact scope (DR-077 P5-9; DR-086); paraphrase faithfulness for a paraphrase (P5-7(c)); AnchorReference checks (ADR-0038 §2.2; pending under OQ-E13); DR-022 gates |
| `EVIDENCE_RELATIONSHIP` | An incoming `SUPPORTS` relationship among the run's inputs (second clause) | DR-090 Stage 2: source `EVIDENCE` classification, `EVIDENCE_RELATIONSHIP` acceptance, source grounding |
| `INFERENCE` | An input Inference deriving the proposition (derivation basis) | Step acceptance (`INFERENCE`), premise acceptance (`PREMISE`), and each premise having an eligible basis |

- An AnchorReference grounds only its own proposition; it is never treated as supporting a different proposition.
- Bases are drawn only from the run's inputs and the records consulted under §2.2; no workspace-wide scan.
- A basis is eligible only when every condition is met; PENDING, UNMET and NOT_EVALUATED are reported and never counted as eligible. A premise's grounding is MET only when the premise has an eligible basis, PENDING when its best basis awaits a check, NOT_EVALUATED when only unevaluated, otherwise UNMET.
- **Classification** follows from eligible bases only: P6-1's labels are kept as `eligibleBasisKinds` (a proposition may be both directly sourced and derived); the single presented `classification` is DIRECTLY_SOURCED when a direct-source basis is eligible, otherwise DERIVED when a derivation basis is eligible, otherwise UNSOURCED. This presentation order does not alter P6-1, whose labels are both preserved.
- Classification, basis eligibility, claim status, truth or verification, and evidential sufficiency remain separate outputs.
- In the current governance state (only `KIND_ASSIGNMENT` acceptance enabled), no relationship or inference basis can be eligible, so classifications are UNSOURCED with their bases and pending checks visible.

## 3. Consequences
- Every run input is traceable to an explicit selection or a recorded reference; rule-required reads are visible and cannot activate anything.
- "Why?" can show, for each proposition, the bases considered and exactly which condition is pending or unmet.

## 4. Explicit non-decisions
Additional acceptance uses; the DR-022 gate and G4 evaluation; status rules (PR-044, PR-093); what-if modifications beyond exclusions; authentication and workspace membership (PR-192); whether an EvidenceRelationship target must hold a ClaimRole; persistence and concurrency; storage, API and UI representation.
