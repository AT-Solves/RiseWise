# ADR-0040: Claim target layer for evidence gate G4 — TargetLayerAssignment

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-089
- **Product owner decision:** M4A G4 target-layer representation (refined alternative G4-2), approved for recording (2026-11-30)
- **Reference study:** [`../tarka-reasoning-architecture.md`](../tarka-reasoning-architecture.md) §7
- **Related:** DR-019, DR-020, DR-022, DR-045, DR-057, DR-066, DR-077, DR-079, DR-085 … DR-088; ADR-0010, ADR-0011, ADR-0020, ADR-0033, ADR-0035 … ADR-0039; PR-113, PR-150 … PR-152

## 1. Context
Evidence gate G4 (DR-022, source-model.md §22) requires that "the passage comes from a Source whose layer matches what is being claimed (no-substitution rule; VR-101/102/104/105)". The source side exists (`Source.layer`, extension-defined; ROOT_TEXT is a designation, not a layer — ADR-0020). ADR-0033's authority matrix treats a claim's target layer as something an LLM may propose, that requires human acceptance if LLM-proposed, and whose equality with a layer is checked deterministically. No claim-side representation existed.

## 2. Decision
- A **`TargetLayerAssignment`** record states that a proposition, **in its claim role in an inquiry**, concerns a target layer. Fields: inquiry; proposition (exact identifier); one target-layer value from the vocabulary of the extension defining the relevant Source layers; origin; provenance.
- A proposition may have **several assignments** in one inquiry, one per target layer, each with its own origin and acceptance history.
- **An LLM-proposed target-layer assignment requires accountable human acceptance before use**, preserving ADR-0033's requirement. A proposed assignment is never treated as accepted. **The acceptance use that records this remains OPEN** (it is not one of the uses in ADR-0037).
- **G4 comparison:** for a passage used for a claim, G4 compares the passage's existing `Source.layer` with the claim's active target layer(s) by **layer equality**. Domain verification rules (VR-101 … VR-105) remain extension rules as the source model defines them.
- Because G4 depends on the claim, **DR-022 eligibility of a passage is relative to the claim it is used for**. Where no active assignment exists, G4 is pending and DR-022 is **not currently satisfied** for that use. This follows from DR-022 requiring all gates; it is not permanent ineligibility and adds no rule.
- **No domain-specific assumptions:** layer values come only from extension vocabularies, which are provisional data (ADR-0011, DR-020, DR-045). The core holds no default layer and no Vedic-specific mapping.

## 3. Consequences
- G4 becomes evaluable for claims with active target-layer assignments.
- Evidence for claims without one is not currently eligible; the dependency is visible.
- DR-022 (G1–G5), ADR-0020 and the extension model are unchanged.

## 4. Explicit non-decisions
The acceptance use for target-layer assignments; how G4 is evaluated when a claim has several target layers; DR-066 (layer type for non-Vedic base texts); extension layer vocabularies; storage, API and UI representation.
