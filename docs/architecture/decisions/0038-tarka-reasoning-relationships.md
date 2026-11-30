# ADR-0038: Tarka reasoning relationships — AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument and Counterargument

- **Status:** Accepted (2026-11-30) · **Refined by** ADR-0041 (2026-11-30): how the `EVIDENCE` endpoint of an `EvidenceRelationship` is established — structural recording versus inquiry-specific reasoning use · **Refined by** ADR-0042 (2026-11-30): Contradiction recorded as an inactive proposal before acceptance; basis, distinct endpoints, order and duplicates · **Refined by** ADR-0043 (2026-11-30): Argument and Counterargument recording — origin as author, component and target types, cardinality, order and repeats
- **Decision Register:** DR-087
- **Product owner decision:** M4A dispositions T3, T4, T5, T9 (Argument and Counterargument), A2 (option a) and A4, approved for recording (2026-11-30)
- **Reference study:** [`../tarka-reasoning-architecture.md`](../tarka-reasoning-architecture.md) §4, §5, §9, §10
- **Related:** DR-022, DR-064, DR-067 … DR-071, DR-074, DR-075, DR-077, DR-078, DR-079, DR-085, DR-086, DR-088, DR-089; ADR-0022 … ADR-0027, ADR-0030, ADR-0031, ADR-0033 … ADR-0037; PR-040, PR-041, PR-050, PR-070 … PR-073

## 1. Context
DR-074 established one evidence-to-claim relationship concept, with polarity on the relationship, and left its representation open (GAP-1). DR-075 left the inference representation open. DR-078 requires four interpretation-related concepts to stay distinct. DR-079 (P6) defines grounding bases and per-operation eligibility. ADR-0022 §5 / DR-064 require evidence spans not to split a grapheme cluster, with the segmentation library still open (OQ-E13).

## 2. Decision

### 2.1 Relationship taxonomy (T3)
The taxonomy **describes** relationships. It adds **no** eligibility or status rule; DR-079 and DR-077 govern those, and status rules remain open.

| # | Relationship | Layer | Role with respect to P6, as P6 states it |
|---|---|---|---|
| R1 | Source-layer `Relation` (`ATTRIBUTED_TO`, `COMMENTARY_ON`, `TRANSLATION_OF`, `ALIGNS_WITH`, `DERIVED_FROM`, `CORRECTS`, `REVISION_OF`, …) | Source | Not a basis; describes source records |
| R2 | `AnchorReference` (§2.2) | Reasoning → source | The "grounded in an anchored passage" part of P6-1's first direct-source basis |
| R3 | Attribution proposition ("W is by X") | Reasoning | An ordinary proposition (DR-078 §5, §11) |
| R4 | Source `Interpretation` record → passage | Source | Not a basis; a route to the passage (DR-078) |
| R5 | `EvidenceRelationship` `SUPPORTS` / `CONTRADICTS` (§2.3) | Reasoning | An accepted `SUPPORTS` relationship to anchored material is P6-1's second direct-source basis |
| R6 | `Inference` (§2.4) | Reasoning | An explicit reasoning relationship from stated premises (P6-1 derivation basis) |
| R7 | `Contradiction` (§2.5) | Reasoning | Not a basis |
| R8 | `INTERPRETATION`-kind proposition reached through R5 | Reasoning | As R5 (DR-078 §6) |
| R9 | Definition scope (ADR-0036) | Reasoning | Not a basis |
| R10 | Argument composition (§2.6) | Reasoning | Not a basis; components keep their own roles |
| R11 | Counterargument attack (§2.6) | Reasoning | Not a basis |
| R12 | Proposition revision (ADR-0036) | Reasoning | Not a basis; nothing transfers |

The P7 concepts stay separate: attributed source interpretation (R4), evidence that an author expressed a reading (R2 on an `EVIDENCE` proposition), attribution (R3), and a claim about meaning (R8). The evidential material is the anchored passage (DR-078 §6); no relationship is itself evidence.

### 2.2 AnchorReference (A4)
- A durable relationship between a `Proposition` and an `EvidenceAnchor`, with mode **`VERBATIM`** or **`PARAPHRASE`** and its own origin.
- Concerns kept distinct, each established separately:

| Concern | Established by |
|---|---|
| Structural validation (ADR-0023, ADR-0025, ADR-0026) | Deterministic check |
| Source and snapshot identity | Deterministic check |
| Passage boundaries (ADR-0022, DR-052) | Deterministic check |
| Hash integrity (ADR-0027; G1) | Deterministic check |
| Grapheme-boundary validation (ADR-0022 §5, DR-064) | Deterministic check with a pinned library — **pending OQ-E13** |
| Verbatim text fidelity (`VERBATIM` only) | Deterministic check (P5-7(a)) |
| Paraphrase semantic faithfulness (`PARAPHRASE` only) | Human review, recorded as `PARAPHRASE_FAITHFULNESS` (ADR-0037; P5-7(c)) |
| Human acceptance for contextual use | Acceptance of the EvidenceRelationship (P5-7(b)) |
| P6 grounding classification | Computed in a run (ADR-0039) |
| P6 eligibility | Computed per operation in a run |

- **Full validity requires every applicable check to pass**, including the grapheme-boundary check. Until OQ-E13 is decided, an anchor is at most valid pending the grapheme check.
- An AnchorReference does **not** establish truth, support, evidential sufficiency (DR-070) or eligibility.

### 2.3 EvidenceRelationship
- One `EVIDENCE` proposition → one target proposition, with polarity **`SUPPORTS`** or **`CONTRADICTS`** only (DR-074 leaves other values undecided).
- Inactive until accepted (`EVIDENCE_RELATIONSHIP`, ADR-0037). A change of endpoint or polarity is a new record (P5-4, Safeguard A).

### 2.4 Inference (T4)
- `Inference` is the **canonical structured representation of explicit derivation relationships**: ordered premise propositions (exact versions) → one derived proposition, with origin, method and the inputs used.
- **Inference dependencies must be acyclic.** No acyclicity constraint applies to other relationships.
- **P6 remains broader than this entity:** P6-1's derivation basis is "an explicit reasoning relationship from stated premises". P6 eligibility is not restricted to any relationship type unless approved governance explicitly requires it.

### 2.5 Contradiction (T5)
- Records two propositions as conflicting, preserving both endpoints, provenance and the basis.
- Requires acceptance to be active (`CONTRADICTION`). It **never changes claim status automatically**; status remains governed by the approved status rules (none yet).

### 2.6 Argument and Counterargument (T9; model M-c)
- Durable **structured groupings of existing records**, without independent inference logic:
  - **Argument:** a target proposition and an ordered list of component references (EvidenceRelationships, Inferences, premise propositions), with author and origin.
  - **Counterargument:** one attack target (an Argument, Inference, EvidenceRelationship, premise acceptance or Conclusion) and component references, with author and origin.
- They **reference** constituent records rather than copying them, and preserve ordering, target and provenance. Their identity allows citation, comparison, revision and challenge.
- **Accepting a composite record never authorizes its components** (DR-077 Safeguard A).
- A Counterargument may be recorded as an **inactive proposal** before its components are accepted (DR-077 P5-1). Manufactured counterarguments are not permitted (PR-073).
- **Acceptance policy for Arguments and Counterarguments is DEFERRED.**

### 2.7 Evidence activation dependency (A2, option a)
- OQ-E13 is resolved before EvidenceAnchors that require grapheme-boundary validation can be fully validated and activated. ADR-0022 §5 and DR-064 are unchanged.
- Structural, identity, passage-boundary and hash checks proceed independently; the grapheme check stays explicitly unevaluated.
- A direct-source basis whose grapheme check is pending is **not currently eligible** for the relevant operation; it is not permanently ineligible.
- Never evidence by themselves: a discovered passage, a search result (DR-083), an EvidenceAnchor, extracted text, an Interpretation record, or an unanchored recalled citation (P6-4).

## 3. Consequences
- GAP-1's evidence-relationship representation and DR-075's open inference representation are addressed without changing DR-074, DR-075 or DR-079.
- P6 is applied, not narrowed.
- Evidence relationships cannot become active until OQ-E13 is decided.

## 4. Explicit non-decisions
Whether an unreviewed paraphrase counts as a P6 direct-source basis; trivial mechanical contradiction detection; the independence calculus; acceptance of formal inference steps; Argument and Counterargument acceptance (deferred); whether arguments as units ever affect status; OQ-E13, OQ-E18, OQ-E19; polarity values beyond `SUPPORTS` / `CONTRADICTS`; storage, API and UI representation.
