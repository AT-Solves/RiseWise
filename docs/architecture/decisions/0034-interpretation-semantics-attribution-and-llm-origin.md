# ADR-0034: Interpretation semantics, attribution and LLM origin

- **Status:** Accepted (2026-11-28)
- **Decision Register:** DR-078
- **Product owner decision:** P7 positions D1–D9 approved, including the Focused Clarification and the Final Attribution Clarification
- **Related:** ADR-0003, ADR-0008, ADR-0009, ADR-0019, ADR-0020, ADR-0029 … ADR-0033; DR-016, DR-017, DR-020, DR-022, DR-047, DR-048, DR-049, DR-056, DR-065, DR-067, DR-070, DR-073 … DR-077; PR-053, PR-054, PR-071, PR-080, PR-151; source-model.md §2, §3, §4, §6, §8, §11f

## 1. Context
The Source Model defines an `Interpretation` entity:
- It is "an attributed reading of a locus ('commentator X reads Y as Z'), anchored to the passage where that author says it".
- Its origin is `SOURCE_EXTRACTED`, `HUMAN_CURATED` or `LLM_PROPOSED`.
- The Source Model states that "only anchored, non-LLM interpretations may serve as evidence" (§3).

That Source Model wording is retained unchanged. This ADR defines how the rule is to be understood:
- the anchored source passage is the evidential material;
- the structured Interpretation record is never itself evidence;
- a non-LLM Interpretation record may serve as a route to the underlying passage;
- the `EVIDENCE` proposition is grounded in the actual source passage (§6).

The Source Model separates commentary, which is text, from interpretation (§3; ADR-0003; PR-054).

Tarka has an `INTERPRETATION` epistemic kind (DR-003, PR-080). Its relationship to the entity was left open by DR-073, DR-074, DR-076 and DR-077.

LLM interpretations are excluded as evidence (ADR-0009; PR-053; §2 P7). ADR-0019 makes LLM *annotations* "proposals unless independently verified", and ADR-0033 §8 deferred the question of verified LLM interpretations to this decision.

`ATTRIBUTED_TO` records attribution, with "traditional attribution flagged as such" (§4). Verification concerns "source fidelity and integrity, not truth" (§8).

## 2. Problem
Without a defined model:
- the entity and the kind can be conflated;
- a commentator's reading can be presented as what the root text says;
- a structured record or LLM output can stand in for source text;
- verification can be misread as acceptance, or as re-attributing LLM work;
- traditional attribution can be presented as established authorship.

## 3. Decision
Adopt positions D1–D6 and D8, defer D7 and record D9, as set out in DR-078 and detailed below.

## 4. Source Interpretation entity versus the INTERPRETATION kind (D1)
- **The entity** is a source-layer record of an attributed reading, anchored to the source passage in which the reading is stated. The attribution of that reading to an author is recorded separately and retains its own provenance and verification basis (§11).
- **The kind** classifies a reasoning proposition whose content is a reading or meaning.
- **They are distinct and do not map one-to-one:**
  - an entity may ground `EVIDENCE` propositions about what its passage states, and may be relevant to an `INTERPRETATION`-kind proposition;
  - an `INTERPRETATION`-kind proposition may exist with no entity (for example, Tarka-generated readings).

## 5. Attribution versus interpreted content (D2)
A statement such as "Source W, traditionally attributed to X, states that Y means Z" comprises:
- **(a) the source-text observation** "Source W states that Y means Z", which reports what a source contains and may be classified `EVIDENCE` (DR-074);
- **(b) the attribution of W to X**, a separate proposition with its own provenance and basis, visibly flagged where it is traditional rather than independently verified;
- **(c) the reading** "Y means Z", which may be classified `INTERPRETATION`;
- **(d) the passage** in which the reading is stated: source material, reached through an EvidenceAnchor.

Because these are separate propositions, kind exclusivity is not triggered; it remains undecided. This ADR does not determine the kind of classification propositions (see §13, D7).

## 6. Evidential grounding and provenance (D3)
- **The passage is the evidential material.** It is the anchored source passage in which the reading is stated, reached through an EvidenceAnchor that satisfies DR-022. An `EVIDENCE` proposition reports what that passage contains and is grounded in it.
- **An anchor does not establish authorship.** An EvidenceAnchor establishes what text an identified source contains at a locus. It does not establish who authored the source.
- **A record is never evidence.** An Interpretation record is a structured, attributed, provenance-bearing representation of information grounded in that passage. It is never itself evidence and never a substitute for the passage. A non-LLM record may serve as a route to ground `EVIDENCE` propositions reporting what that passage states.
- **What the passage governs.** Where the structured Interpretation record differs from the underlying passage in its representation of the passage's content, the passage governs. Attribution to an author remains a separate proposition governed by its own provenance and verification basis.
- **Bearing on meaning.** The bearing of a reading on the meaning of the interpreted text is represented only through an evidence-to-claim relationship accepted by an accountable human (DR-077). Anchoring does not establish sufficiency (DR-070).
- **Commentary is not root-text meaning.** A commentator's reading is never presented as what the interpreted text itself says.
- **Semantic chain (not a schema):** Source → SourceSnapshot → Passage → EvidenceAnchor → `EVIDENCE` proposition (grounded by the anchor; derivation via any Interpretation record kept as provenance) → evidence-to-claim relationship (accepted, DR-077) → `INTERPRETATION` proposition → status computed by rules.
- **Four provenance kinds**, kept separate and never merged into one verification result (DR-016, DR-077):
  - *source*: source, snapshot, passage and exact text;
  - *attribution*: who the work or reading is attributed to, on what basis and with what flag;
  - *interpretation*: origin and method of extraction;
  - *acceptance*: the accountable human's authorisation for a context.

## 7. Tarka-generated interpretations and human acceptance (D4)
- A Tarka- or LLM-generated interpretation is an `INTERPRETATION`-kind proposal with LLM origin.
- It is inactive until an accountable human accepts it for a stated reasoning context (DR-077 P5-1, P5-2, P5-10, Safeguard A).
- Acceptance does not:
  - change its origin;
  - make it source evidence;
  - attribute it to any source or human author;
  - declare it `FACT` or assign any status.
- Its status remains computed by rules from eligible, active inputs.

## 8. LLM-authored readings and LLM-extracted source statements (D5)
- **LLM-authored readings** never become evidence, whether verified, defended or accepted. At most, one can be an accepted reasoning input.
- **LLM extraction of an attributed-reading statement from source text** follows this sequence:
  1. The LLM proposes extraction of a statement representing what the source passage says.
  2. A human checks the extraction's fidelity against the anchored passage.
  3. The resulting `EVIDENCE` proposition is grounded in the actual source passage, which is the evidential material.
  4. Accountable human acceptance under DR-077 separately governs its semantic use in each reasoning context (DR-077 P5-7, Safeguard A).
  5. The record retains origin `LLM_PROPOSED` throughout.
- **This sequence concerns only what the source passage says.** It does not establish historical authorship of the source or independently verify an attribution of the work to an author. Any proposition about who historically authored the work stays separate, with its own attribution provenance and verification basis (§11).
- **Verification and acceptance are separate recorded events.** Verification is not acceptance for any reasoning context. Neither re-originates the extraction (for example as `HUMAN_CURATED`) nor re-attributes it.
- The annotation side of ADR-0009 vs ADR-0019 / DR-056 is not resolved here; it stays with DR-065.

## 9. Commentary, translations, scholarship and second-hand attribution (D6)
- **Recording condition:** a source Interpretation is recorded where the source passage containing the reading is held and anchored, rather than relying solely on a second-hand report.
- **Attribution:** attribution to an author remains a separate proposition with its own provenance and basis.

| Material | Source material | Source-text observation (`EVIDENCE`) | Interpretation record | Reasoning use |
|---|---|---|---|---|
| Original commentary | Commentary Work and passages | "W states that …"; attribution of W per `ATTRIBUTED_TO`, flagged where traditional | Recorded where the source passage containing the reading is held and anchored; attribution to an author recorded separately with its own provenance and basis | After accountable human acceptance |
| Translation | Translation Work; never the original (PR-151) | "Translation T renders Y as …", attributed to the translator | Attributed to the translator, if recorded | Through accepted relationships only |
| Modern scholarship | Scholarly Work and passages | "Work S argues …", attributed to its recorded author | Anchored in that Work's text | After acceptance |
| Second-hand report (C reports E) | C's Work and passages | "C reports that E reads Y as Z", attributed to C as reporter | None for E's reading unless the source passage containing that reading is held and anchored | Through accepted relationships, second-hand character visible |
| LLM-extracted attribution | The source Work and passages | Proposal; grounded after human fidelity check (§8) | `LLM_PROPOSED`, never re-originated | After acceptance (§8 step 4) |

Notes on the table:
- Author names in it denote recorded attributions (§11), not verified historical identities.
- Commentary text is source material, not an Interpretation record.
- Not every interpretation is commentary.

## 10. LLM origin terminology (D8)
- "LLM interpretation" in PR-053, ADR-0009 and source-model.md §2 P7 covers two things: an LLM-authored reading, and an LLM-proposed extraction of an attributed reading. Neither is evidence in itself.
- `LLM_PROPOSED` (§3) is the Interpretation-specific expression of `origin: LLM`.
- Nothing is renamed.

## 11. Traditional attribution and authorship uncertainty
- **Two separate propositions.** "Source W states that Y means Z" is a source-text observation. "W is by X" is a separate attribution proposition.
- **No proof of authorship from the source side.** Neither an EvidenceAnchor, nor a source passage, nor source verification (§8, including `METADATA_CONFIRMED`) establishes historical authorship.
- **Traditional attribution stays visibly flagged** (`ATTRIBUTED_TO`, "traditional attribution flagged as such", §4).
- **Upstream statements of authorship** follow §6: they are claims with their own source, not accepted as true by default.
- **Author names in records.** Where an Interpretation record names an author, the name reflects the recorded attribution, not a verified historical identity. §3's "that author" is read as the attributed author.
- **No overstatement.** Unverified authorship is never presented as established.
- **Not governed.** Authorship-verification states and processes are not governed. DR-048 (expert reviewer availability) is OPEN.

## 12. Consequences
- The `INTERPRETATION` kind has a defined relationship to the source layer.
- Commentary and scholarly readings bear on meaning only through accepted, attributed evidence relationships.
- LLM involvement stays visible at every stage. Verification and acceptance stay distinct, and verification of an extraction never establishes authorship.
- Attribution uncertainty is visible and never silently upgraded.
- Implementation must later:
  - represent the four provenance kinds separately;
  - keep records subordinate to their passages for content;
  - keep authorship governed by its own attribution basis;
  - show attribution flags.
- P1–P5 (DR-073 … DR-077), ADR-0003, ADR-0009 and ADR-0019 are unchanged. This ADR clarifies how they are read.

## 13. Explicit non-decisions
- **D7 (deferred):** `SUTRA_TYPE` and the epistemic kind of classification propositions. No classification, annotation or interpretation architecture is approved. `INTERPRETATION` is not broadened. §11f remains provisional (DR-020).
- **D9 (recorded only):** the P6/P7 label inconsistency, and the §11f heading inconsistency.
- **Kinds:** kind exclusivity.
- **Representation:** the reasoning record and relationships, including any form for reported attributions.
- **Authorship:** verification states and processes; how disputed attributions are represented beyond the traditional flag.
- **Weight and status:**
  - authority and its effect on evidential weight (DR-049);
  - evidence sufficiency;
  - status algorithms, thresholds, propagation, persistence and coexistence (PR-044, PR-093).
- **Other open decisions:** DR-047, DR-048, DR-065 (including the annotation side of ADR-0009 vs ADR-0019 / DR-056).
- **Other open questions:** P6 (unsourced GENERAL model knowledge); OQ-E21; E17; E18.
- **Out of scope:** ingestion and segmentation; UI, API and storage; any renaming.
