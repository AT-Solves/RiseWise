# ADR-0033: LLM proposals, deterministic validation and non-LLM acceptance

- **Status:** Accepted (2026-11-28) · **Supplemented by** ADR-0036, ADR-0037 (2026-11-30): Claim vs Statement, the acceptance schema and the identification of the reasoning context; ADR-0040 (2026-11-30): claim target-layer representation; P5-1 … P5-11 unchanged · **Clarified by** ADR-0042 (2026-11-30): "Required to record" (§6) and "Acceptance before recording" (§11, row 7) mean recording an *active* contradiction
- **Decision Register:** DR-077
- **Product owner decision:** P5 Product-Owner Decision Proposal, revision 3, explicitly approved (2026-11-28)
- **Related:** DR-003, DR-014, DR-017 (ADR-0009), DR-019 (ADR-0010), DR-022, DR-023, DR-024, DR-056 (ADR-0019), DR-057 (ADR-0020), DR-060, DR-061, DR-067, DR-070, DR-071, DR-073 (ADR-0029), DR-074 (ADR-0030), DR-075 (ADR-0031), DR-076 (ADR-0032), PR-041, PR-043, PR-053, PR-055, PR-061, PR-070 … PR-074, PR-083, PR-170, PR-191, PR-210 … PR-213; source-model.md §6, §7, §8, §19, §22

## 1. Context
Approved governance already fixes these boundaries:
- LLMs may propose candidate claims, labelled `UNVERIFIED`. No model or person sets a status directly. Evidence and verification rules determine status; the LLM does not (DR-003).
- LLM output is never source content. LLM annotations and interpretations carry `origin: LLM` with model and prompt version and are excluded as evidence (DR-017, ADR-0009, PR-053, PR-210). LLM-generated annotations remain proposals unless independently verified (ADR-0019).
- Evidence eligibility is decided by gates G1–G5, and G5 requires that the passage or annotation `origin` is not `LLM`. Passing the gates makes a passage usable, not authoritative (DR-022, source-model.md §22).
- Source text is untrusted data for LLMs. The rights decision is checked at every exit. Audit is append-only (DR-023, source-model.md §19). Private content stays in its workspace (DR-024).
- `FACT` and `EVIDENCE` are asserted kinds, not verdicts. Polarity belongs to the evidence-to-claim relationship. `INFERRED` is set neither from the kind nor from LLM origin. `UNVERIFIED` means status evaluation has not been completed and is independent of origin (DR-073 to DR-076).

Governance did not yet say whether, or how, an LLM may propose evidence anchors, `EVIDENCE` propositions, evidence relationships and polarity, inferences, assumptions, contradictions or kinds. DR-074 records this as not decided.

## 2. Problem
An LLM could set claim status indirectly without ever assigning one. It could do so by proposing inputs that deterministic status rules would then consume: polarity, relationships, premises, assumptions, contradictions, or kinds. The P5 study identified fifteen such pathways (§11). Some can be closed by gating activation. Others (selection, framing, scheduling, laundering) can only be disclosed and mitigated.

## 3. Decision
Adopt **Model C + D**:
- **Activation gate (D):** LLM proposals are inactive until the validation and acceptance their type requires are complete.
- **Division of authority (C):** mechanical properties are established by deterministic validation. Semantic judgments become active inputs only after non-LLM acceptance by an accountable human.
- **Status:** computed only by rules, from eligible, active inputs.

> LLM output can never directly set a status, and can never become an active status input without the validation and non-LLM acceptance its type requires. Residual indirect influence through selection, framing and scheduling is disclosed and mitigated, not claimed to be eliminated.

### P5-1 — Proposal versus activation
An LLM-generated proposal is an inactive record. It may be stored, displayed, inspected, compared, edited, accepted or rejected, but it is not an active input to status computation until every validation and acceptance requirement applicable to its type is satisfied. This does not prevent an LLM-proposed candidate claim from existing as `UNVERIFIED` (DR-003, DR-076) or from being the subject of status evaluation; it governs which records status computation may consume as inputs.

### P5-2 — Authority division
Authority over a reasoning input is divided by property type. Mechanically verifiable properties are established by deterministic validation, recorded with rule identity and version. Semantic judgments may become active reasoning inputs only after non-LLM acceptance. For semantic judgments, non-LLM acceptance means an explicit action by an accountable human user or reviewer. Deterministic software, automated workflows, and other non-LLM systems cannot independently accept semantic judgments. Acceptance records an accountable review and authorization for use; it does not establish objective truth, guarantee correctness, or eliminate the possibility of human error. Mechanical validation establishes integrity and structure only; it never establishes semantic correctness. A deterministic check may read a recorded human or curator judgment (for example a recorded rights decision, verification state or designation) but does not make that judgment. An LLM acts as proposer and explainer and is never the authorizing actor for a status-affecting input.

### P5-3 — Compatibility with DR-003
Accepting or rejecting a reasoning input is not setting a claim status. A non-LLM acceptor authorizes or declines the use of a specific input — for example an evidence relationship with its endpoints and polarity, an inference, an assumption, a contradiction, or an `EVIDENCE` proposition in a stated use — as an active input. Acceptance is an authorization for use, not a verdict on truth (P5-2). Claim status continues to be computed only by evidence and verification rules (DR-003, PR-032, DR-076) from eligible, active inputs. No person or model directly assigns a claim status, and no acceptance action may name, select or override a status.

### P5-4 — Polarity proposals
An LLM may propose that an evidence item supports or contradicts a claim. Proposed polarity is inactive. Deterministic validation may confirm that the relationship's endpoints exist and are eligible, but cannot establish polarity. A proposed relationship becomes active only after non-LLM acceptance that explicitly covers its endpoints and its polarity. A change of polarity is a new proposal requiring new acceptance.

### P5-5 — LLM-as-judge
Review, agreement or scoring by an LLM — the same model, a different model or an ensemble — does not constitute acceptance of a status-affecting semantic judgment. LLM-generated assessments may be shown to the acceptor as advisory information, recorded with their own provenance, and never as acceptance.

Rationale:
- models make correlated errors;
- every model reads the same untrusted, possibly injected input (DR-023);
- agreement measures consistency, not correctness;
- there is no accountable actor;
- DR-003 says "the LLM does not" determine status.

### P5-6 — Origin preservation
Acceptance adds provenance; it never replaces it. For every accepted input the following remain recorded and retrievable: the original proposer and actor type; model, provider and version; prompt or instruction version; the original proposal as made; inputs referenced (question, claim, snapshot and passage identities and the CorpusState); each validation result with rule identity and version; the accepting identity and acceptance time; and every subsequent modification, rejection or reassessment. An accepted LLM proposal remains an LLM-originated input.

### P5-7 — Verbatim versus paraphrase
Deterministic validation establishes, for an `EVIDENCE` proposition and its anchor, exact text matching, anchor integrity, hash matching, and passage and snapshot resolution. It cannot establish that a selected quotation faithfully represents the source's meaning in context. Accordingly:
- (a) the text integrity of a verbatim `EVIDENCE` proposition is validated mechanically and is not re-checked by a human;
- (b) when a verbatim `EVIDENCE` proposition is used in a status-affecting relationship, non-LLM acceptance must cover its use in that context, including that the selection is not misleading for the stated use;
- (c) a paraphrased `EVIDENCE` proposition additionally requires non-LLM review of its semantic faithfulness to the anchored text before it is active;
- (d) acceptance is an authorization for use (P5-2), not proof of faithfulness;
- (e) accepting an `EVIDENCE` proposition does not make LLM output source evidence: the evidential material remains the anchored source passage (DR-017, DR-022 G5, PR-053).

### P5-8 — Evidence-discovery disclosure
For each evaluation, Tarka discloses the scope and limitations of evidence discovery: the sources or corpus searched; sources excluded and why; sources unavailable and why (including licence or availability labels and reasons passed on under DR-019); the search method or methods; known limitations; whether a separate counter-evidence search and a contradiction search were performed and with what scope; and whether any search was incomplete or interrupted. Disclosure describes what was searched; it does not guarantee that all relevant evidence was found. Disclosure is itself an exit subject to existing controls: it respects workspace isolation (DR-024, source-model.md §19), the rights decision at every exit (DR-023), licence restrictions (DR-022 G2, source-model.md §7), private-content handling (PR-191), tombstoned or withheld content, and external-processing restrictions (DR-024; PR-193 remains open). It never exposes restricted source content, or the existence or identity of private material, to a user not authorized to see it.

### P5-9 — Epistemic kinds
An LLM may propose an epistemic kind for a proposition. A proposed kind is not a truth verdict or a status (DR-073, DR-074, DR-075). An LLM-proposed kind is inactive for any rule that consumes kinds until it has been accepted by a non-LLM acceptor; and no kind, whoever assigned it, is by itself sufficient to set or change a status. This decision does not resolve PR-083 (human review before `FACT`), kind exclusivity, or the meaning of `INFERENCE`.

### P5-10 — Premises
Only claims that have been accepted for use as premises and are otherwise eligible may serve as active premises in reasoning. This requirement applies regardless of origin: a human-authored claim and an LLM-proposed claim must both satisfy the applicable premise-acceptance requirements; authorship is not acceptance. Acceptance of a claim for use as a premise:
- (a) does not declare it `FACT` (DR-073);
- (b) does not establish that it is true;
- (c) does not assign `SUPPORTED` or any other status;
- (d) does not directly or indirectly set the premise's own status, which remains computed by rules (DR-003, DR-076).

A candidate claim, including an `UNVERIFIED` claim, may exist and be evaluated without being an active premise. How a premise's status bears on the status of claims derived from it is not decided here (GAP-1b).

### P5-11 — GENERAL MVP boundary
For the GENERAL MVP the authority boundary in §13 applies. The individual Evidence-driven Researcher (DR-060) is the non-LLM acceptor within their own workspace (DR-024). Operation remains local-first (PR-170); sources remain legitimately supplied user sources (DR-061); discovery disclosure follows P5-8; no cloud provider dependency is introduced (PR-174 and PR-193 remain open).

## 4. Safeguards

### Safeguard A — Acceptance specificity
An acceptance identifies exactly what it accepts and covers nothing else. In particular:
- accepting an EvidenceAnchor accepts nothing about its interpretation;
- accepting an `EVIDENCE` proposition does not accept its relationship to any claim;
- accepting a status-affecting relationship covers its stated endpoints, its polarity and, where an `EVIDENCE` proposition is an endpoint, that proposition's use in that context (P5-7(b)); a paraphrased endpoint additionally requires the faithfulness review in P5-7(c);
- accepting an inference does not accept its premises; accepting a claim as a premise does not accept it as anything else (P5-10);
- acceptance of a claim as a premise records the specific intended reasoning context in which it is authorized for use. Acceptance in one context does not automatically authorize its use in a materially different reasoning context;
- changing any accepted property (endpoint, polarity, wording, context of use) creates a new proposal requiring new acceptance.

Mechanical properties that deterministic validation has already established are not re-accepted by a human. Implicit, inferred or blanket acceptance is not acceptance; bulk acceptance, if offered, records an itemised acceptance for each item. Every acceptance is an authorization for use, not proof of correctness (P5-2).

### Safeguard B — Provenance preservation
Acceptance, rejection, modification and reassessment are separate recorded events. They never erase, overwrite or re-attribute the original proposal or its provenance. The original proposal and all later changes are retained in an append-only, auditable history (DR-023; source-model.md §19 "Audit").

### Safeguard C — Evidence-completeness disclosure
Acceptance of surfaced evidence does not establish that all relevant evidence was discovered. Tarka discloses discovery scope and limitations (P5-8), and the performance, scope and results of counter-evidence and contradiction discovery are visible separately from supporting-evidence discovery. Tarka does not claim exhaustive discovery. All disclosure is subject to workspace isolation, rights and licence restrictions, private-content handling and external-processing restrictions, and never reveals restricted content, or the existence or identity of private material, to unauthorized users.

## 5. Authority classes
Acceptance authorizes use; it is not proof. For semantic properties, acceptance is an explicit action by an accountable human.

| Property | Mechanical? | How it becomes an active input | Recorded judgment read, not made |
|---|---|---|---|
| Anchor resolves to passage and snapshot | Yes | Deterministic validation | — |
| Exact text, quote and hash match | Yes | Deterministic validation (not repeated by a human) | — |
| Snapshot and CorpusState membership | Yes | Deterministic | — |
| G1 integrity | Yes | Deterministic | — |
| G2 rights for the use | Evaluation only | Deterministic reading of the recorded RightsDecision | Licence evidence; curator or legal confirmation |
| G3 workspace | Yes | Deterministic | Workspace membership |
| G4 layer match | Partly | Layer equality is deterministic; a claim's target layer needs human acceptance if LLM-proposed | ROOT_TEXT designation (reviewed) |
| G5 origin not LLM | Yes | Deterministic, on the recorded origin of the passage or annotation (not on who proposed an anchor) | Origin as recorded |
| Referential integrity of a relationship | Yes | Deterministic | — |
| Structural graph constraint | Yes | Deterministic (the rule itself is GAP-1b) | — |
| Human or expert verification states | Read only | Deterministic reading | Human or expert collation (source-model.md §8) |
| Source authority | No | Not decided here | AuthorityAssessment (curator; DR-049 open) |
| Relevance | No | Human acceptance | — |
| Faithfulness in context of a verbatim selection | No | Human acceptance of its use in context | — |
| Faithfulness of a paraphrase | No | Human faithfulness review plus acceptance in context | — |
| Supports / contradicts | No | Human acceptance | — |
| Natural-language inference validity | No | Human acceptance | — |
| Assumption appropriateness | No | Human acceptance | — |
| Genuine contradiction | No (trivial cases open) | Human acceptance | — |
| Independence of evidence | No (duplicate spans: yes) | Duplicate detection only; calculus open | — |

## 6. Authority matrix

| Operation | LLM may propose? | Deterministic validation | Accountable human acceptance | Active status input? |
|---|---|---|---|---|
| Candidate claim | Yes (DR-003) | Well-formedness, duplicates | To become an active premise, for a stated reasoning context | As a premise, only after acceptance |
| Human-authored claim | n/a | Same | Same premise acceptance; authorship is not acceptance | Same |
| Source / passage discovery | Yes, as hints | Existence, CorpusState, recorded rights | No (inert) | No |
| EvidenceAnchor | Yes | Fully (DR-067, DR-069, DR-070, DR-071; G1–G5 on recorded states) | Not for structure; its interpretation is never implied | Only through an accepted relationship |
| `EVIDENCE` proposition, verbatim | Yes | Exact text, anchor, hash, resolution | Use in context, when used in a status-affecting relationship | After relationship acceptance |
| `EVIDENCE` proposition, paraphrase | Yes | Anchor integrity only | Use in context plus faithfulness review | After acceptance |
| Evidence relationship | Yes | Endpoints exist and are eligible | Required: endpoints, polarity, use in context | After acceptance |
| Polarity | Yes | Cannot establish | Required, explicitly | After acceptance |
| Inference | Yes | Premises exist, are active, are structurally valid | Required for natural-language steps; formal steps open | After acceptance; `INFERRED` set only by rules (DR-075) |
| Assumption | Yes | Existence | Required | After acceptance (effect on status: GAP-1b) |
| Contradiction | Yes (flag) | Trivial cases only (open) | Required to record | After acceptance (effect on status: GAP-1b) |
| Epistemic kind | Yes | No | Before any rule consumes it | Never sufficient alone |
| Claim target layer (G4) | Yes | Layer equality once the target is known | Required if LLM-proposed | Through eligibility |
| Conclusion wording | PR-043 (provisional) | Consistency with computed status (recommended) | Open | No |
| Status computation | **No** (DR-003) | Rules | **No direct setting** (DR-003) | — |

## 7. Compatibility with DR-003
Accepting a reasoning input is an authorization for use, given by an accountable human. Status is computed by rules from eligible, active inputs. No acceptance action may name, select or override a status. DR-003's wording is unchanged.

## 8. Relationship to DR-017, ADR-0009, ADR-0019 and PR-053
The evidential material remains the anchored source passage, whose recorded origin must satisfy G5. An accepted `EVIDENCE` proposition, including a paraphrase, is a reasoning-layer report. It is not source evidence. This ADR does not resolve the existing question of whether an LLM *annotation or interpretation* that has been independently verified can become evidence (ADR-0009 vs ADR-0019). That remains with P7 and DR-065.

## 9. Provenance requirements
These are requirements. The schema and its granularity remain open.
1. **Proposal:** actor type and identity; model, provider and version; prompt or instruction version; input references; CorpusState; timestamp; content as made.
2. **Deterministic validation:** check identity and version; target; result; timestamp.
3. **Acceptance:** the accountable human's identity; the exact scope (Safeguard A), including use in context and, for a premise, the intended reasoning context; timestamp.
4. **Rejection:** retained, not deleted.
5. **Modification:** creates a new proposal.
6. **Reassessment:** trigger, result, and a link to the prior record.
7. **Status computation:** rule identity and version, the active inputs used, and the CorpusState (DR-014).
8. **History:** append-only and origin-preserving.
9. **Display:** showing provenance is itself an exit, subject to rights, workspace and privacy controls.

Not decided: granularity; whether rejected proposals are visible; retention of prompts and outputs under rights constraints; how a reasoning context is identified.

## 10. Residual risks
The pathways in §11 are the indirect routes by which LLM proposals could influence status.

Control types: D = deterministic, H = accountable human, G = governance. "Controlled" means an input cannot become active without accountable authorization. It does not mean that authorization is correct.

## 11. Indirect status-influence pathways

| # | Pathway | Control | Type | Residual |
|---|---|---|---|---|
| 1 | Proposed polarity counted | P5-1, P5-4, Safeguard A | D (gate) + H | Controlled at activation; quality mitigated |
| 2 | Paraphrase drift or a misleading verbatim selection | P5-7(b)(c); anchored text shown; acceptance of use in context | D + H | Mitigated |
| 3 | Selective evidence | P5-8, Safeguard C; deterministic retrieval baseline (recommended); counter-evidence search; Challenge | D + G | Mitigated; acceptance does not solve it |
| 4 | Claim framing | Decomposition visible; premise acceptance regardless of origin and per context; Challenge | H + G | Mitigated |
| 5 | Premise injection, including reuse in a different context | P5-10; Safeguard A | D (gate) + H | Controlled at activation; "materially different" open |
| 6 | Assumption smuggling | Acceptance; shown in "Why?" | H + G | Controlled at activation; effect on status: GAP-1b |
| 7 | Fabricated contradiction | Acceptance before recording | H | Controlled at activation |
| 8 | Suppressed contradiction | Contradiction search disclosed; ADR-0010; Challenge | D + G | Mitigated |
| 9 | Duplicated evidence | Duplicate-anchor detection; independence deferred | D | Mitigated / open |
| 10 | Kind used as a status lever | P5-9; GAP-1b rule design | D (gate) + G | Controlled, subject to the rules |
| 11 | Conclusion wording | Consistency check (recommended) | D + G | Mitigated |
| 12 | Evaluation scheduling | Deterministic evaluation of claims in use (recommended; mechanism open); `UNVERIFIED` shown honestly | D + G | Mitigated |
| 13 | LLM-as-judge, and automated acceptance in general | P5-5; P5-2 | G | Controlled by rule |
| 14 | Provenance laundering | P5-6, Safeguard B | D + G | Controlled if history is append-only |
| 15 | USER_SUPPLIED laundering | USER_SUPPLIED badge; authority `UNASSESSED`; isolation; curator review before promotion | G | Open |
| — | Disclosure leakage | P5-8, Safeguard C, scoped to the viewer's authorization | G | Mitigated; exact form open |

## 12. Alternatives considered

| Model | Why not chosen |
|---|---|
| A — LLM proposal plus deterministic validation only | Semantic properties would pass on mechanical checks alone, which would let status be set indirectly, contrary to DR-003 |
| B — human acceptance of everything | Humans would repeat mechanical checks that software does better; a high burden that invites rubber-stamping |
| E — LLM excluded from the evidence path | Kept as the stricter fallback; not chosen because it gives up useful assistance while C + D keeps the authority boundary |

## 13. GENERAL MVP authority boundary

| Category | Capabilities |
|---|---|
| Automated (deterministic) | Anchor structure and integrity; text, quote and hash match; G1–G5 evaluated on recorded states; CorpusState membership; duplicate-anchor detection; structural checks; verbatim/paraphrase flag; disclosure scoped by rights |
| LLM-assisted, then validated | Candidate claims; source and passage hints; proposed anchors; verbatim `EVIDENCE` propositions (integrity only) |
| Accepted by the single user as the accountable human acceptor | Use in context of `EVIDENCE` propositions in status-affecting relationships; faithfulness of paraphrases; relationships and polarity; natural-language inferences; assumptions; contradictions; kinds consumed by rules; every claim used as a premise, including the user's own, for the stated reasoning context |
| Deferred or prohibited | LLM-as-judge (prohibited); automated acceptance of semantic judgments (prohibited); automatic status effects from LLM-flagged contradictions; independence calculus; LLM tool use (PR-213); cloud providers (PR-174); external processing (PR-193); multi-reviewer and expert workflows |

The single user both asks the question and accepts the inputs. Making the basis of each acceptance visible in "Why?", keeping Challenge available, and showing counter-evidence separately are the counterweights to confirmation bias. "Why?" should present an acceptance as "authorized by", never as "verified true".

## 14. Consequences
- No LLM output can become an active status input without the required validation and accountable human acceptance.
- Mechanical properties are automated; humans review only semantic judgments.
- Acceptance is auditable and preserves origin; it never proves correctness.
- Some influence remains, through selection, framing, scheduling, duplication and USER_SUPPLIED laundering. It is disclosed and mitigated, not eliminated.
- DR-003, DR-017, DR-022, DR-023, DR-024, DR-067, DR-070, DR-071, DR-073 to DR-076, ADR-0009, ADR-0019 and source-model.md §6, §8, §19 and §22 are unchanged.
- The substance of PR-055 (quote check) and part of PR-061 ("Why?" provenance) is adopted in this context; their status is unchanged.

## 15. Non-decisions
This ADR does **not** decide:
- **Records and display:** the acceptance schema and UI; the provenance schema and granularity; whether rejected proposals are visible; retention of prompts and outputs.
- **Reasoning model:** Claim vs Statement; how evidence relationships are represented; how a reasoning context is identified and what counts as "materially different" (depends on the reasoning-record definition).
- **Status:** the computation algorithm, thresholds, transitions, persistence and coexistence; the effect of an `UNVERIFIED` accepted premise; the independence calculus; reassessment triggers.
- **Workflows:** multi-reviewer and expert-review workflows.
- **Providers and tools:** provider selection (PR-174); external processing (PR-193); LLM tool use (PR-213).
- **Acceptance edge cases:** whether formal inference steps need human acceptance; trivial mechanical detection of contradictions.
- **Recommended mechanisms:** the baseline retrieval method; the mechanism for scheduling evaluation; the wording-consistency check; the exact form of disclosure.
- **Other open items:** PR-083; OQ-E21; P6; P7 (including ADR-0009 vs ADR-0019); E17; E18; ingestion and segmentation.

## 16. Cross-references

| Decision | Relationship |
|---|---|
| DR-003 | Unchanged; acceptance of an input is not setting a status (P5-3) |
| DR-017 / ADR-0009, PR-053, PR-210 | Unchanged; an accepted `EVIDENCE` proposition is not source evidence |
| ADR-0019 / DR-056 | Unchanged; the verified-annotation question is not resolved |
| DR-022, source-model.md §22 | Unchanged; G5 is about recorded origin; G2 reads recorded decisions |
| DR-023, DR-024, source-model.md §19 | Unchanged; disclosure and provenance displays are exits |
| DR-067, DR-069, DR-070, DR-071 | Unchanged; integrity is mechanical, meaning in context is not |
| DR-073, DR-074, DR-075, DR-076 | Unchanged; DR-074's LLM-boundary non-decision is now addressed |
| DR-057 / ADR-0020, source-model.md §3, §17 | Recorded designations and curator judgments are read, not made |
| source-model.md §6, §8 | Unchanged; requirements for reasoning-layer provenance are added; acceptance is not source verification |
| PR-043, PR-055, PR-061, PR-213 | Provisional status unchanged; consistent as described |
| PR-083 | Remains open |
| PR-041, PR-070 … PR-074 | "Why?" and Challenge are counterweights |
