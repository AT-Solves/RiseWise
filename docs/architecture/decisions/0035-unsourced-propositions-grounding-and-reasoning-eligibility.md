# ADR-0035: Unsourced propositions, grounding and reasoning eligibility

- **Status:** Accepted (2026-11-28)
- **Decision Register:** DR-079
- **Product owner decision:** P6 positions P6-1 … P6-8 approved, including the final wording of P6-1 and P6-7
- **Related:** ADR-0009, ADR-0010, ADR-0029 … ADR-0034; DR-003, DR-017, DR-019, DR-022, DR-061, DR-067, DR-070, DR-071, DR-073 … DR-078; PR-034, PR-035, PR-040, PR-041, PR-044, PR-093, PR-115, PR-122, PR-152, PR-160 … PR-162, PR-210

## 1. Context
Approved governance already fixes the evidential position of model knowledge:
- **Never a source.** LLM output never becomes source content, and LLM recollection is never a substitute source (DR-017, ADR-0009, PR-210; DR-019, ADR-0010, PR-152).
- **Never supported evidence in GENERAL.** GENERAL "is not … a general-knowledge model" and model knowledge "never becomes supported evidence" (DR-061, PR-122).
- **Honest limitation.** Missing sources are represented explicitly and "we don't have this source" is reported honestly (PR-035, PR-160 … PR-162).

The P1–P5 and P7 decisions (DR-073 … DR-078) each listed "unsourced GENERAL (model) knowledge" (P6) as not decided. Two of those decisions leave specific openings:
- DR-077 P5-10 requires active premises to be "accepted … and otherwise eligible" but did not define eligibility for unsourced propositions.
- DR-074 makes `EVIDENCE` an asserted kind whose assignment does not require an anchor, so an unanchored recalled citation could look like evidence.

## 2. Problem
Without a defined rule, five failure modes remain open:
- model knowledge could enter status-affecting reasoning through human acceptance;
- an unanchored recalled citation could be presented as a citation;
- re-typing or paraphrasing model output could bypass origin-based controls;
- a conclusion with one source relationship could hide a reasoning path that depends on an unsourced premise;
- a conservative rule could accidentally exclude legitimate reasoning derived from eligible premises.

## 3. Decision
Adopt P6-1 … P6-8, as set out in DR-079 and reproduced here:

**(P6-1)** Every proposition has a grounding classification, independent of its epistemic kind, origin and status. A proposition may have direct-source bases and/or derivation bases. A direct-source basis is an `EVIDENCE` proposition grounded in an identified, held, anchored passage satisfying DR-022, or an accepted supporting evidence-to-claim relationship to such material. A derivation basis is an explicit reasoning relationship from stated premises; it is eligible only if every premise it relies on has an eligible basis and the step is accepted as DR-077 requires. A proposition is DIRECTLY SOURCED if it has at least one eligible direct-source basis, and DERIVED if it has at least one eligible derivation basis. A proposition with no eligible direct-source or derivation basis is classified as UNSOURCED. A proposition may have several bases, including ineligible ones, which remain recorded and visible. Grounding is not status and establishes neither sufficiency nor truth.

**(P6-2)** Reasoning eligibility is determined per reasoning operation, not per proposition. Under O1, a derivation step, a use of a proposition as a premise, or the consumption of an input by status computation is status-affecting only if every input it actually relies on has an eligible basis and has been accepted as DR-077 requires. An operation relying on any unsourced input is not status-affecting; it may be recorded and shown as conditional, with its unsourced dependency visible. A source relationship supports eligibility only through its own path and never makes eligible a different path that relies on an unsourced dependency. When a proposition is later used as a premise, only its eligible bases may be relied on, and no contribution from an ineligible basis is carried forward. Reasoning derived from eligible premises remains eligible although no source passage states its conclusion. This defines "otherwise eligible" in DR-077 P5-10; P5-10 is unchanged.

**(P6-3)** Unsourced propositions may be recorded, displayed with a label, used as discovery leads or candidate claims, and declared as explicit assumptions whose dependencies are visible (PR-040, PR-041). They are not status-affecting inputs. Whether accepted assumptions may affect status is deferred until status rules are decided (PR-044, PR-093).

**(P6-4)** An LLM statement that a source says something, made without a located and anchored passage, may carry the asserted `EVIDENCE` kind (DR-074) but is unsourced: it is never grounded evidence, never shown as a verified citation, and is a discovery lead only. Before it can take part in an evidential relationship, the source must be held and eligible (DR-022), a passage located and anchored (DR-067, DR-070, DR-071), fidelity checked against that passage (DR-077 P5-7; DR-078 D5), and use in context accepted (DR-077). Attribution of the work to an author remains a separate proposition (DR-078). Discrepancies between the recalled statement and the source are recorded, not silently corrected.

**(P6-5)** This decision defines no status transition, threshold or computation. `UNVERIFIED` and `INSUFFICIENT_EVIDENCE` keep their DR-076 meanings; status rules remain governed by PR-044 / PR-093. P6-2 governs only which inputs status computation may consume.

**(P6-6)** Eligibility follows grounding, not declared origin. An ungrounded proposition remains ineligible whether LLM-authored, copied or paraphrased by a human, repeated by another model or accepted by a human. Known origin is preserved; unknown origin is recorded as unknown and never invented. Acceptance does not change grounding, origin or evidential standing. Grounding changes only through anchoring with accepted relationships (P6-4) or valid derivation (P6-1).

**(P6-7)** Tarka may display unsourced explanations, hypotheses, candidate claims, research leads and assumptions. Unsourced content must be clearly labelled with its grounding classification and known origin. Where the content is model-originated, its available model provenance must also be disclosed. Unknown origin must remain explicitly unknown. Unsourced content must not be presented as an evidence-backed answer or finding. Where eligible evidence is absent, Tarka discloses that limitation (PR-161, PR-162). Displaying unsourced content does not constitute acceptance and does not make it an accepted premise or a status-affecting input. A model's self-reported confidence is never presented as evidential uncertainty.

**(P6-8)** This policy is domain-neutral. Any stricter domain-specific constraints, where separately approved, remain unaffected.

## 4. Grounding classification versus reasoning eligibility
The two concepts are independent:
- **Grounding classification (P6-1)** describes which bases a proposition has.
- **Reasoning eligibility (P6-2)** decides whether a particular reasoning operation may rely on a particular basis.

Illustrative cases:

| Case | Grounding classification | Reasoning eligibility under O1 |
|---|---|---|
| "Book B (snapshot S) states P", anchored; or claim P with an accepted supporting relationship to an anchored passage | DIRECTLY SOURCED | Eligible as a status input once any acceptance required by DR-077 has been given; eligible as a premise once accepted as one (DR-077 P5-10) |
| X and W are directly sourced, and an accepted step derives Z1 | DERIVED | The step and later use of Z1 are eligible |
| Assumption A is declared and visible, and X + A gives Z2 | A and Z2: UNSOURCED (Z2 unless it has another eligible basis) | Recorded and shown as depending on A; not status-affecting |
| Source supports X, an LLM supplies unsourced Y, and Z is derived from X + Y | Z: UNSOURCED | The X + Y → Z operation is not status-affecting; X's own source does not make it eligible |
| As above, but Z also has an accepted supporting relationship to anchored passage Q | Z: DIRECTLY SOURCED (via Q); the X + Y path is a recorded, visible ineligible basis | Only the Q basis and other eligible inputs may be relied on; Y's contribution is never carried forward |

## 5. Safeguards
These safeguards are how P6-4, P6-6 and P6-7 apply. They rely on existing DR-077 rules and add no new rules.
- **Recalled citations (P6-4):** an unanchored statement that a source says something remains a discovery lead and is never displayed as a citation. Authorship by the named author remains a separate, unverified attribution (DR-078 D2, §11).
- **Disclosure (P6-7):**
  - the grounding classification and known origin are shown;
  - model provenance is shown where the content is model-originated;
  - unknown origin is shown as unknown;
  - model self-confidence is never shown as evidential uncertainty.
- **No upgrade (P6-6):** acceptance, repetition, model agreement (DR-077 P5-5), paraphrase or re-authoring never change grounding.
- **Sources found later (P6-4, P6-6):** a source located later grounds a proposition only through anchoring and accepted relationships. Earlier origin and history are preserved (DR-077 Safeguard B). Discovery disclosure, including whether counter-evidence was sought, follows DR-077 P5-8.

## 6. Alternatives considered

| Option | Outcome |
|---|---|
| **O1:** conservative eligibility. Unsourced inputs are excluded from status-affecting reasoning; derived reasoning from eligible premises is allowed; assumptions are visible but not status-affecting. | **Chosen** |
| **O2:** explicit-assumption route. Accepted assumptions may affect status conditionally. | Deferred: to be revisited once status rules (PR-044, PR-093) are decided (P6-3) |
| **O3:** origin-neutral accepted premise. Accepted unsourced content is an active premise. | Not chosen: in tension with DR-061 / PR-122 and with grounding-based eligibility |
| **O4:** no display of model knowledge | Not chosen: removes useful leads, hypotheses and explanations; P6-7 permits labelled display instead |

## 7. Consequences
- Model knowledge, recalled citations and re-authored model output cannot enter status-affecting reasoning.
- Legitimate reasoning from eligible premises remains possible.
- Assumptions remain visible (PR-040, PR-041) but carry no status effect in the MVP.
- Where no eligible evidence is available, Tarka discloses that limitation rather than presenting unsourced model knowledge as an evidence-backed answer. This is accepted knowingly, consistent with DR-061 and PR-161 / PR-162.
- No status transition, threshold or computation is defined (P6-5).
- P1–P5 and P7 (DR-073 … DR-078) are unchanged. DR-074's definition of `EVIDENCE` is unchanged.

## 8. Explicit non-decisions
This ADR does not decide:
- **Status:** definitions, thresholds, transitions and propagation, including whether partially supported premises propagate standing (PR-044, PR-093).
- **Assumptions:** whether accepted assumptions may affect status (the O2 revisit).
- **Kinds:** the meaning of `ASSUMPTION`; kind exclusivity.
- **Inference:** whether formal inference steps need acceptance.
- **Representation:**
  - reasoning-record, derivation and grounding representation;
  - the representation of bases, reasoning paths and dependencies (reasoning-record architecture study).
- **Providers and processing:**
  - provider, deployment and external processing (DR-009, PR-174, PR-193);
  - LLM tool use (PR-213).
- **Presentation and evaluation:**
  - confidence bands (PR-163);
  - evaluation thresholds (PR-201, PR-203).
- **Sources and corpora:** web capture and curated corpora (PR-214, DR-043).
- **Labels:** renaming the P6/P7 labels (DR-078 D9).
- **Prior decisions:** any change to P1–P5, P7 or DR-074.
