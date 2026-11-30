# ADR-0042: Contradiction — inactive recording before acceptance, basis and endpoints

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-091
- **Product owner decision:** four interpretations for M4B.3.4 approved for recording (2026-11-30): recording before acceptance (Reading A), basis representation, distinct endpoints, endpoint order and duplicates
- **Refines:** ADR-0038 §2.5 (Contradiction); clarifies the reading of two phrases in ADR-0033 §6 and §11. ADR-0033 and ADR-0038 are otherwise unchanged.
- **Related:** DR-024, DR-077, DR-085, DR-086, DR-087, DR-090; ADR-0033, ADR-0036, ADR-0037, ADR-0038, ADR-0041

## 1. Context
ADR-0038 §2.5 records a `Contradiction` as "two propositions as conflicting, preserving both endpoints, provenance and the basis", requiring acceptance (`CONTRADICTION`, ADR-0037) "to be active". ADR-0037 targets every acceptance at the exact identifier of an existing record. ADR-0033's authority matrix (§6) lists the human-acceptance column for Contradiction as "Required to record", and its pathway table (§11, row 7, "Fabricated contradiction") lists the control as "Acceptance before recording", with the residual "Controlled at activation". Read literally, those two phrases would forbid storing a contradiction before acceptance, which ADR-0037's record-targeted acceptance cannot satisfy. ADR-0038 also leaves the form of the basis, endpoint distinctness, order and duplicates unstated.

## 2. Decision

### 2.1 Recording before acceptance (Reading A)
In ADR-0033 §6 ("Required to record") and §11 row 7 ("Acceptance before recording"), *recording* means recording as an **active** contradiction. It does not prevent storing an **inactive proposal**.

Lifecycle:
1. A USER or an LLM proposes a Contradiction (ADR-0033 §6: "LLM may propose? Yes (flag)").
2. Tarka records the proposal with its origin and provenance (DR-077 P5-6).
3. The record is inactive (DR-077 P5-1).
4. An accountable human must accept it under the existing `CONTRADICTION` use (ADR-0037 §2.2) before it is active.
5. Acceptance authorizes activation; it does not establish truth, correctness, which side is true, or any status (ADR-0037 §2.2; ADR-0038 §2.5).

The control on fabricated contradictions therefore operates at activation, as ADR-0033 §11 row 7 already states ("Controlled at activation").

### 2.2 Basis
The basis is required. It is exact text with no predefined vocabulary: the supplied value is preserved exactly — never trimmed, normalised or interpreted. No supporting-record references or additional input model are part of the basis.

### 2.3 Endpoints
- The two endpoints must be **different** propositions; a Contradiction whose two endpoint identifiers are equal is rejected.
- Both endpoints exist and belong to the same workspace (DR-024). Propositions are inquiry-independent (ADR-0036 §2.1); the Contradiction has no inquiry field.

### 2.4 Order and duplicates
- Endpoints are preserved in the exact order supplied; they are never reordered or canonicalised. The order carries no meaning: queries find a proposition in either endpoint position.
- Duplicate Contradictions between the same pair, in either order, are not rejected; no deduplication rule is approved.

## 3. Consequences
- USER- and LLM-proposed contradictions are auditable as inactive proposals from the moment they are made; none is active without accountable acceptance.
- Recording a Contradiction changes nothing else: no proposition, kind, acceptance, eligibility or status.
- Contradiction is not an `Inference`; the acyclicity rule of ADR-0038 §2.4 does not apply.

## 4. Explicit non-decisions
Enabling or implementing `CONTRADICTION` acceptance and activation; the effect of an active contradiction on status (GAP-1b); trivial mechanical contradiction detection (OPEN, ADR-0033 §6); resolution of contradictions; whether the basis may later reference supporting records; deduplication; the relation between a `CONTRADICTS` EvidenceRelationship (R5) and a `Contradiction` (R7), which remain separate records (ADR-0038 §2.1); storage, API and UI representation.
