# ADR-0041: EvidenceRelationship — structural recording and inquiry-specific reasoning use

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-090
- **Product owner decision:** two-stage EvidenceRelationship policy (structural recording; inquiry-specific reasoning use) approved for recording (2026-11-30), resolving the gap reported after the M4B.3.1 AnchorReference increment
- **Refines:** ADR-0038 §2.3 (how the `EVIDENCE` endpoint is established); ADR-0038 is otherwise unchanged
- **Related:** DR-022, DR-024, DR-074, DR-077, DR-079, DR-085 … DR-088; ADR-0030, ADR-0033, ADR-0035 … ADR-0039

## 1. Context
ADR-0038 §2.3 defines an `EvidenceRelationship` as "one `EVIDENCE` proposition → one target proposition, with polarity `SUPPORTS` or `CONTRADICTS` only", inactive until accepted. It does not say how or when the source endpoint is established as an `EVIDENCE` proposition.

Epistemic kinds are not properties of a proposition. They are attached by separate `KindAssignment` records in an inquiry context, with no exclusivity (ADR-0036 §2.4), and assigning `EVIDENCE` is asserted, not gated (DR-074). ADR-0038 gives the relationship no inquiry context. Requiring an `EVIDENCE` KindAssignment when a relationship is recorded would therefore have to choose an inquiry the relationship does not have, and would gate the record on a classification that DR-074 says is independent of grounding and eligibility.

## 2. Decision
An `EvidenceRelationship` is handled in two stages. Recording a relationship and relying on it in reasoning are separate events with separate requirements.

### 2.1 Stage 1 — structural recording
An `EvidenceRelationship` may be recorded when:
1. both proposition endpoints exist;
2. both endpoints belong to the same workspace (DR-024);
3. its polarity is `SUPPORTS` or `CONTRADICTS` (ADR-0038 §2.3);
4. its origin and provenance are recorded (DR-077 P5-6).

The record is immutable; a change of endpoint or polarity is a new record (ADR-0038 §2.3; DR-077 P5-4). ADR-0038 gives the relationship no inquiry context and this decision adds none; inquiry and question context enter at Stage 2 through the acceptance scope (ADR-0037 §2.1) and the KindAssignment context (ADR-0036 §2.4).

Recording does **not** require an `EVIDENCE` KindAssignment for the source proposition.

A recorded relationship is an inactive record (DR-077 P5-1, P5-4). Recording does **not** imply acceptance, verification, evidence eligibility, truth or correctness, support sufficiency (DR-070), or any status change.

### 2.2 Stage 2 — inquiry-specific reasoning use
When a reasoning operation would rely on an `EvidenceRelationship` (DR-079 P6-2; evaluated in a reasoning run, DR-088 / ADR-0039), the relationship is an eligible reasoning basis for that operation only if **all** of the following are established for the operation's exact context:
1. **`EVIDENCE` classification.** The source proposition has an `EVIDENCE` KindAssignment in the operation's inquiry (ADR-0036 §2.4), and that kind may be consumed under the acceptance requirements for kinds (DR-077 P5-9; ADR-0037 `KIND_ASSIGNMENT`).
2. **Relationship acceptance.** The relationship is accepted for the use, as DR-077 and ADR-0033 require: an `EVIDENCE_RELATIONSHIP` acceptance covering its endpoints, its polarity and the use in context of its `EVIDENCE` endpoint (ADR-0037 §2.2; P5-4; P5-7(b)), with the exact-scope and latest-event rules of ADR-0037 §2.3–§2.4. A paraphrased endpoint additionally requires the faithfulness review of P5-7(c) (`PARAPHRASE_FAITHFULNESS`).
3. **P6 grounding and eligibility.** The P6 rules apply in full (DR-079 P6-1, P6-2, P6-4, P6-6; ADR-0035), including the source and passage requirements of DR-022 and the AnchorReference concerns of ADR-0038 §2.2. A basis whose grapheme check is pending under OQ-E13 is not currently eligible (ADR-0038 §2.7).

If any of these cannot be established, the relationship is not an eligible basis for that operation. It remains recorded and visible (DR-079 P6-1).

### 2.3 What each element contributes
| Element | Contributes | Does not establish |
|---|---|---|
| Recorded `EvidenceRelationship` | The proposed endpoints and polarity, with origin | Acceptance, verification, eligibility, truth, sufficiency, status |
| `EVIDENCE` KindAssignment (DR-074) | The classification of the source proposition in one inquiry | Truth of the source proposition; eligibility of any relationship; support |
| `EVIDENCE_RELATIONSHIP` acceptance (DR-077, ADR-0037) | Authorization of that use in that exact scope | Truth, support, sufficiency, status (ADR-0037 §2.2) |
| P6 grounding and eligibility (DR-079) | Whether the relationship may serve as a basis for that operation | Truth, sufficiency or status (P6-1, P6-5) |

- An `EVIDENCE` kind on the source proposition never makes a relationship eligible by itself, and never establishes that the source proposition is true (DR-074).
- `SUPPORTS` is not `SUPPORTED`; `CONTRADICTS` does not make the target false. Polarity describes the proposed relationship; claim status remains governed by the approved status rules (none yet; DR-003, DR-076).
- Eligibility is per operation and is computed in a reasoning run, never assigned or stored on the relationship (DR-079 P6-2 and its 2026-11-30 note on DR-088; ADR-0038 §2.2).

### 2.4 Distinguishable outcomes
Implementations and reasoning-run records keep these outcomes distinct:
1. **Structurally invalid** — fails a Stage 1 constraint; it is not recorded.
2. **Recorded, not eligible for an operation** — every Stage 1 constraint holds, but a Stage 2 condition is not established; the unmet conditions are named.
3. **Recorded, not currently eligible** — a required check is pending (OQ-E13); not permanently ineligible (ADR-0038 §2.7).
4. **Eligible for an operation** — every Stage 2 condition is established for that operation; this still establishes no truth, sufficiency or status.

### 2.5 Reading of existing decisions
- **ADR-0038 §2.3:** "one `EVIDENCE` proposition → one target proposition" is unchanged in cardinality and polarity. The source endpoint's `EVIDENCE` classification is established per inquiry at Stage 2, not at recording.
- **DR-079 P6-4:** "before it can take part in an evidential relationship" governs a relationship's use as a reasoning basis. Recording an inactive relationship remains permitted as DR-077 already allows ("LLM proposals of … relationships and polarity, … as inactive records"). Every P6-4 prerequisite applies in full at Stage 2.

## 3. Consequences
- Relationships proposed by a person or an LLM are auditable from the moment they are made, without any implied standing.
- The same relationship can be an eligible basis in one inquiry and not in another, because classification, acceptance and eligibility are inquiry- and operation-specific.
- "Why?" can show a relationship as recorded but not eligible, with the unmet conditions named.

## 4. Explicit non-decisions
Kind exclusivity, including whether a coexisting non-`EVIDENCE` kind affects Stage 2; structural constraints beyond §2.1 (for example whether the source and target may be the same proposition, or whether the target must hold a claim role); whether an unreviewed paraphrase counts as a P6 direct-source basis (OPEN, DR-087); the representation of Stage 2 results in reasoning runs (ADR-0039); status rules, thresholds and propagation (PR-044, PR-093); evidence sufficiency; independence; OQ-E13, OQ-E18, OQ-E19; polarity values beyond `SUPPORTS` / `CONTRADICTS`; storage, API and UI representation.
