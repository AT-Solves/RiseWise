# Tarka Reasoning Architecture — M4A study (revision 6, recorded)

| | |
|---|---|
| **Status** | **Recorded — reference study.** The decisions in this study are recorded and **authoritative only as** DR-085 … DR-089 and ADR-0036 … ADR-0040 (2026-11-30). Where this study and those records differ, the records govern. Items marked OPEN or DEFERRED here remain open or deferred. (Previously PROPOSED, revisions 1–6.) |
| **Milestone** | M4A — architecture only; no implementation |
| **Baseline** | M3 commit `1eca9cc` |
| **Date** | 2026-11-30 |
| **Precedence** | Approved documents win over this study. **P6 (DR-079 / ADR-0035) is authoritative** for grounding and eligibility; nothing here narrows, extends or reinterprets it. |

**Sources read:** `PRODUCT_REQUIREMENTS.md` (read-only); `DECISION_REGISTER.md` (DR-002, DR-003, DR-014, DR-019, DR-022, DR-024, DR-028, DR-066, DR-068 … DR-084); `source-model.md` (§3, §4, §6, §7, §8, §10, §11, §12, §19, §22); ADR-0004, ADR-0008 … ADR-0010, ADR-0019, ADR-0020, ADR-0022 … ADR-0035; `OPEN_QUESTIONS.md`; code in `packages/core`, `packages/ingestion`, `packages/passages`.

## Revision 6 note

Pre-recording refinement (after the revision 6 review): §3.1, §3.3 and §8.2 now state that acceptance scope includes the Question identity and version whenever the intended use depends on that question, that recording the Question version is mandatory, and that Inquiry-scoped acceptances are reused across related questions only for genuinely identical uses; materiality remains OPEN.

Revision 6 itself changed only §8 and §12.1 item 8: the Question / Inquiry model is corrected — a genuinely new research objective creates a new Inquiry; related follow-up questions may share an Inquiry; a materially revised question receives a new Question version; Inquiry identity, Question identity and Question version are distinct; materiality remains OPEN. All other revision-5 content is unchanged. The product owner has approved the architecture direction with conditions; recording has not been authorized.

## Revision 5 summary (targeted refinement)

| Area | Change |
|---|---|
| Acceptance uses (§3.2) | Clarified: premise acceptance ≠ inference acceptance; exact-use only; uses are not kinds, statuses or roles; `PARAPHRASE_FAITHFULNESS` records P5-7(c)'s review; no acceptance establishes truth, support or sufficiency |
| Acceptance events (§3.3) | Proposed current-state interpretation for `ACCEPT` / `REJECT` / `WITHDRAW`; a withdrawn acceptance never revives from an older `ACCEPT`; single accountable human for the MVP; cross-reviewer reuse OPEN |
| AnchorReference (§4) | Check names aligned with the ten concerns; applicability per mode stated |
| Argument / Counterargument (§5) | M-c clarifications: references not copies; ordering, target, provenance; identity for citation, comparison, revision, challenge |
| Uncertainty (§6) | Lettering aligned with the review: A = asserted `UNCERTAINTY`-kind proposition; B = run-produced UncertaintyAssessment |
| G4 (§7) | `TargetLayerAssignment` (proposed name) scoped to inquiry, proposition in its claim role, target layer, origin, provenance; proposal, acceptance and evaluation described; extension-neutral |
| Inference and P6 (§9.2) | Inference is the canonical structured representation of explicit derivation relationships; P6 stays broader than the entity |
| Question versioning (§8.2) | Run records the Question version; material changes may require reassessment of affected acceptances; minor wording need not; materiality OPEN |
| Pending checks (§7, §13, §14) | A basis whose grapheme or G4 check is pending is **not currently eligible** for the relevant operation — not permanently ineligible |
| Governance separation (§12.3) | OQ-E13, status rules and shared/official rights are separated from approval of the foundational architecture |

## Revision 4 summary

| Area | Change |
|---|---|
| P6 audit (§9) | **Three revision-3 statements corrected** because they went beyond P6: (1) "only quotation, evidence evaluation and inference establish P6 eligibility" conflated *bases* (P6-1) with *per-operation eligibility* (P6-2) and narrowed P6's "explicit reasoning relationship"; (2) "evidence evaluation and inference are the direct status inputs" — which inputs status rules consume is OPEN; (3) "assumptions are never status-affecting" — P6-3 says this only of **unsourced** propositions; for accepted assumptions it is deferred. The taxonomy no longer states eligibility or status-input restrictions. |
| Classification tokens | P6 writes "DIRECTLY SOURCED", "DERIVED", "UNSOURCED". Earlier revisions used `DIRECTLY_SOURCED`; the machine token is an implementation representation of the approved classes and is flagged, not renamed (§9). |
| Acceptance (§3) | Seven candidate uses analysed against DR-077; append-only semantics, reuse versus new event, and the OPEN effective-decision rule |
| AnchorReference (§4) | Checks separated: structural, identity, passage-boundary, hash, grapheme, exact text fidelity, semantic faithfulness, acceptance, P6 classification, P6 eligibility |
| Argument / Counterargument (§5) | Three models compared; minimum recommended; acceptance stays DEFERRED |
| Uncertainty (§6) | Run-derived assessment and asserted `UNCERTAINTY` proposition separated; linking between them OPEN |
| G4 target layer (§7) | Analysis and alternatives; minimum representation PROPOSED; G4 makes DR-022 eligibility **claim-relative** |
| Question versioning (§8) | Inquiry / Question / Proposition clarified; materiality ungoverned (limitation stated) |
| Evidence validation (§10) | Independent checks separated from the OQ-E13-blocked grapheme check |

---

## 1. Updated T1–T13 disposition (not recorded)

| # | Disposition | Content |
|---|---|---|
| T1 | APPROVE | One `Proposition` entity; *claim* is a contextual role within an Inquiry; source-layer records separate |
| T2 | MODIFY | Acceptance scope is structured (§3.1); the use vocabulary in §3.2 is PROPOSED; a materially different use, relationship, record or operation is never authorized |
| T3 | MODIFY | `SUPPORTS` / `CONTRADICTS` are the evaluative evidence relationship; the taxonomy (§9.2) describes relationships without adding eligibility or status restrictions beyond P6 and DR-077 |
| T4 | APPROVE WITH CONDITIONS | Inference dependencies acyclic; no acyclicity elsewhere |
| T5 | APPROVE | Contradiction keeps endpoints, provenance, basis; no automatic status change |
| T6 | APPROVE | `KindAssignment` separate, with origin, context, acceptance history; no exclusivity |
| T7 | APPROVE | Acceptance append-only; accountable humans (DR-077); no status field; not truth |
| T8 | APPROVE WITH CONDITIONS | Immutable reproducible runs with governed identifiers and hashes; no invented serialisation; ADR-0028 §6 open |
| T9 | APPROVE WITH CONDITIONS | Argument, Counterargument, UncertaintyAssessment, StageRecord durable — minimum models in §5, §6; "Why?" and presentation derived |
| T10 | APPROVE WITH CONDITIONS | Definition scoped and traceable; acceptance use for definitions OPEN (§3.3) |
| T11 | APPROVE WITH CONDITIONS | ChallengeRun targets an exact conclusion version; reports differences; no PR-074 outcome until its rules are approved |
| T12 | APPROVE | What-if runs are independent immutable runs with explicit modification/exclusion manifests |
| T13 | APPROVE | Claim status evaluation remains `UNVERIFIED` until a status algorithm is governed; grounding, eligibility, provenance, acceptance evaluated independently; no direct status assignment |

## 2. Updated A1–A6 disposition (not recorded)

| # | Disposition | Content |
|---|---|---|
| A1 | APPROVE WITH CONDITIONS | A materially revised proposition gets a new identity referencing its predecessor; nothing transfers (acceptances, relationships, anchor references, inference dependencies, roles, status, conclusion eligibility); nothing is deleted |
| A2 | APPROVE OPTION (a) | OQ-E13 is resolved before activating EvidenceAnchors that require grapheme-boundary validation; ADR-0022 §5 and DR-064 unchanged; independent checks proceed (§10) |
| A3 | DEFER | `DefinitionApplication` withdrawn; Definition's own scope fields used |
| A4 | MODIFY → refined in §4 | `AnchorReference` (proposition ↔ EvidenceAnchor, VERBATIM / PARAPHRASE) separated from P6 classification |
| A5 | DEFER | Role vocabulary not frozen; minimum candidate `CLAIM` only (§8.1) |
| A6 | DEFER | No reason taxonomy; uncertainty model in §6 |

---

## 3. Acceptance-use vocabulary (PROPOSED)

### 3.1 Structured scope (T2)

Every `Acceptance` event records: **inquiry**; **question** (Question identity and version — **part of the scope whenever the intended reasoning use depends on that question**; always recorded); **exact target record** (ID — records are immutable, so the ID fixes the version); **use** (§3.2); **operation** (optional: the one relationship or inference the acceptance is limited to); **accountable human principal**; **decision**; **provenance** (time; advisory material shown, P5-5). Recording the Question version is **mandatory** on every acceptance. A free-text note may accompany it for display; it never defines scope.

### 3.2 Candidate uses

Distinct from: epistemic kinds (what a proposition is), roles (whether it is evaluated as a claim), statuses (computed by rules). A use is *what a human authorizes a record to be used for*.

| Use | What is accepted | Applies to | Authorizes | Does **not** authorize | Governance |
|---|---|---|---|---|---|
| `PREMISE` | That a proposition may be relied on as a premise | Proposition (exact ID), in the inquiry; optionally one Inference | Its use as an active premise in that context (and operation, if named) | That it is `FACT` or true; any status; acceptance of any inference using it; use in another inquiry or operation | **Covered:** DR-077 P5-10 (a)–(d), Safeguard A ("records the specific intended reasoning context") |
| `ASSUMPTION` | That a proposition may be used as an explicit, visible assumption | Proposition, in the inquiry | Its use as a declared assumption with visible dependencies | Any status effect (deferred until status rules, P6-3); the `ASSUMPTION` kind; truth; use as a premise | **Covered:** DR-077 matrix ("Assumption … Required"); P6-3 |
| `EVIDENCE_RELATIONSHIP` | The relationship's endpoints, its polarity, and the use in context of its `EVIDENCE` endpoint | EvidenceRelationship (exact ID) | It becoming an active input in that inquiry | The paraphrase's faithfulness (separate use); the anchor's interpretation; truth; sufficiency (DR-070); status; the endpoints as anything else | **Covered:** P5-4, P5-7(b), Safeguard A |
| `INFERENCE` | That the stated step validly derives its conclusion from its stated premises | Inference (exact ID) | The step as an active derivation | Its premises (Safeguard A); its conclusion's truth; `INFERRED` (rules only, DR-075) | **Covered** for natural-language steps (DR-077 matrix); **OPEN** for formal steps (ADR-0033 §15) |
| `CONTRADICTION` | That the two propositions genuinely conflict, on the stated basis | Contradiction (exact ID) | Its recording as an active contradiction | Which side is true; any status change (GAP-1b; T5) | **Covered:** DR-077 matrix ("Required to record"); trivial mechanical detection OPEN |
| `KIND_ASSIGNMENT` | That a proposed kind may be consumed by rules | KindAssignment (exact ID) | Rules reading that kind | Truth; any status (P5-9: never sufficient alone); exclusivity; `FACT` as a verdict (DR-073) | **Covered:** P5-9; PR-083 (human review before `FACT`) remains OPEN |
| `PARAPHRASE_FAITHFULNESS` | That a paraphrased `EVIDENCE` proposition faithfully represents its anchored text | AnchorReference (exact ID) with mode `PARAPHRASE` | The paraphrase being treated as faithful to its anchor | Its use in any relationship (that is `EVIDENCE_RELATIONSHIP`); relevance; truth | **Covered in substance:** P5-7(c) requires "non-LLM review"; **PROPOSED:** representing that review as an acceptance-event use |

**Clarifications:**
- **Premise ≠ inference.** `PREMISE` authorizes a proposition to be relied on as a premise; `INFERENCE` authorizes a derivation step. Accepting one never accepts the other (Safeguard A: "accepting an inference does not accept its premises; accepting a claim as a premise does not accept it as anything else").
- **Exact use only.** An acceptance authorizes only the use, record and scope it names (§3.1).
- **Not kinds, statuses or roles.** `ASSUMPTION` the use is not `ASSUMPTION` the kind; no use is a status; `CLAIM` is a role, not a use.
- **`PARAPHRASE_FAITHFULNESS` records the human review required by P5-7(c)** — it is that review, recorded as an event.
- **No acceptance establishes truth, support or evidential sufficiency** (P5-2, P5-3, DR-070).

**Uses not yet covered (OPEN):** definitions (T10), arguments and counterarguments (§5), and a claim's target layer when LLM-proposed (ADR-0033 matrix row "Claim target layer (G4)"; representation in §7).

### 3.3 Append-only history, reuse and new events (PROPOSED)

- **Never overwritten.** Every decision is a new event. An earlier acceptance, rejection or withdrawal is never edited or deleted (Safeguard B).
- **Decision values (PROPOSED):** `ACCEPT`, `REJECT`, `WITHDRAW` (ends an earlier acceptance without asserting rejection). DR-077 names acceptance, rejection, modification and reassessment as separate recorded events; `WITHDRAW` is a proposed representation of reassessment that ends an authorization.
- **Reuse:** an existing `ACCEPT` applies to a later use only when **every** scope field is identical (inquiry, question where in scope, record ID, use, operation or its absence). No new event is needed then. An Inquiry-scoped acceptance (one whose use does not depend on a particular question) may be reused across related questions in the inquiry **only when the authorized use is genuinely identical**.
- **New event required** when any scope field differs, when the record is revised (new ID, A1), or when a different decision is taken.
- **Event meanings (PROPOSED):** `ACCEPT` authorizes the specified use; `REJECT` records that the proposed use was not accepted; `WITHDRAW` records the withdrawal of a previously granted acceptance and references the `ACCEPT` event it withdraws.
- **Current-state interpretation (PROPOSED; requires approval):** for one identical scope, the **most recent event determines the current state**:

  | Most recent event for the scope | Current state |
  |---|---|
  | none | not accepted (inactive) |
  | `ACCEPT` | accepted (active) |
  | `REJECT` | not accepted |
  | `WITHDRAW` | not accepted — the withdrawn acceptance does **not** revive because an older `ACCEPT` remains in history |

  Becoming active again after a `REJECT` or `WITHDRAW` requires a new `ACCEPT` event. Every event stays in the append-only history.
- **Runs are unaffected by later events:** a run records the acceptances it relied on (§11).
- **Principal:** for the MVP, one accountable human principal — the researcher in their workspace (P5-11). Whether an acceptance by one principal can be reused by another is **OPEN** (ADR-0033 §15); no multi-reviewer policy is proposed.

---

## 4. AnchorReference model (PROPOSED)

A durable record: **proposition** (ID), **EvidenceAnchor** (value object: snapshot, ordered segments with passage ID, content hash, span, quoted-text hash, join relations), **mode** (`VERBATIM` or `PARAPHRASE`), **origin**.

| Concern | What it means | How established | Status today |
|---|---|---|---|
| **Structural validation** | Segments non-empty, forward, joined correctly, in one snapshot (ADR-0023, ADR-0025, ADR-0026) | Deterministic | Available (M1) |
| **Source and snapshot identity** | Snapshot and passages exist; passages belong to the snapshot; the snapshot belongs to the Source | Deterministic | Available |
| **Passage-boundary** | Each segment is passage-local; spans within passage length (ADR-0022, DR-052) | Deterministic | Available |
| **Hash integrity** | Passage `contentHash` and `quotedTextHash` re-verify (ADR-0027); G1 | Deterministic | Available; G1's `INTEGRITY_HASH` record not yet created (§10) |
| **Grapheme boundary** | No span splits an extended grapheme cluster (ADR-0022 §5, DR-064) | Deterministic, with a pinned library | **Blocked: OQ-E13** — recorded as unevaluated |
| **Verbatim text fidelity** (VERBATIM only) | The proposition's quoted text equals the anchored text, segment by segment, code point for code point; presentation ellipses are not text (ADR-0025 §4) | Deterministic (P5-7a); not re-checked by a human | Available once the record exists |
| **Paraphrase semantic faithfulness** (PARAPHRASE only) | The paraphrase represents the anchored text's meaning | Human review (P5-7c), recorded as `PARAPHRASE_FAITHFULNESS` | Requires the record and acceptance port |
| **Human acceptance for contextual use** | The selection is not misleading for its stated use | Human acceptance of the EvidenceRelationship (P5-7b) | Not an AnchorReference concern |
| **P6 grounding classification** | Whether the proposition has an eligible direct-source basis (P6-1) | Computed in a run | Never assigned |
| **P6 eligibility** | Whether an operation may rely on it (P6-2) | Computed per operation in a run | Never assigned |

**Applicability:** the five anchor checks (structural, identity, passage-boundary, hash, grapheme) apply to every AnchorReference; verbatim text fidelity applies only to `VERBATIM`; paraphrase faithfulness only to `PARAPHRASE`. Contextual-use acceptance belongs to the EvidenceRelationship; P6 classification and eligibility are computed in runs. None of these substitutes for another.

**Full validity** requires **every applicable check** to pass. In particular, full anchor validity is claimed only when structural, identity, passage-boundary, hash **and** grapheme checks all pass. Until OQ-E13 is decided, an anchor is at most "valid pending grapheme check" (as M1 reports).

**What an AnchorReference does not establish:**
- **Truth** — it links a statement to text; the text may be wrong (source-model §8: verification is fidelity, not truth).
- **Support** — only an accepted `SUPPORTS` EvidenceRelationship represents bearing on a claim (DR-074).
- **Sufficiency** — anchoring is not sufficiency (DR-070).
- **Eligibility** — P6-1 requires the passage to satisfy DR-022 (all of G1–G5, including the claim-relative G4, §7) and the proposition's `EVIDENCE` kind to be active where rules consume kinds (P5-9); P6-2 evaluates eligibility per operation.

**OPEN (interpretation to confirm):** whether a `PARAPHRASE` AnchorReference awaiting its faithfulness review counts as an *ineligible* direct-source basis for P6-1 classification. P5-7(c) says such a paraphrase is not active before review; P6-1 does not mention faithfulness. This study does not decide it.

---

## 5. Argument and Counterargument (acceptance DEFERRED)

### 5.1 Models compared

| Model | Description | Pros | Cons |
|---|---|---|---|
| **M-a Durable record with its own logic** | Argument holds premises, steps and conclusion itself | Self-contained | **Duplicates** Inference and EvidenceRelationship semantics; two places for the same derivation |
| **M-b Presentation only** | Arguments rendered on demand from the inference graph | No new record | No stable identity: cannot be cited, compared, revised or targeted by a counterargument or challenge; the author's selection is lost |
| **M-c Durable structured grouping** | Argument references existing records: target proposition, ordered component references (EvidenceRelationships, Inferences, premise Propositions), author, origin — **no own reasoning semantics** | Stable identity for citation, comparison and challenge; no duplicated logic; components keep their own acceptance | One more record type |

**Recommendation (PROPOSED): M-c.** Argument's independent responsibility beyond grouping inferences is the **stated case**: which records an author offers, in which order, for which target, so it can be cited, compared, revised (A1-style) and attacked. It adds no logic of its own.

M-c properties (Argument and Counterargument alike):
- **References, not copies:** components are referenced by ID; their content, acceptance and provenance stay in their own records.
- **Ordering, target and provenance preserved:** the ordered component list, the target (or attack target) and the author's origin are part of the record.
- **Identity:** a stable ID allows citation, comparison, revision (a new record referencing its predecessor) and challenge.
- **No independent inference logic:** derivations exist only as `Inference` records.
- **Composite acceptance never authorizes components** (Safeguard A).
- **Acceptance policy: DEFERRED.**

**Counterargument (PROPOSED, M-c):** one **attack target** (an Argument, Inference, EvidenceRelationship, premise acceptance or Conclusion — by ID) plus component references, author and origin. PR-071's ways of weakening may describe its approach as descriptive text; no vocabulary is proposed.

### 5.2 Governance position

| Point | Position | Source |
|---|---|---|
| Accepting a composite authorizes its components | **No** | DR-077 Safeguard A (governed) |
| Counterargument recordable before its components are accepted | **Yes, as an inactive proposal** | DR-077 P5-1 (governed); PR-073 forbids manufactured counterarguments |
| Influence on claim status | Not as units in this design; status reads active inputs. Whether status rules ever consider arguments as units is **OPEN** | P5-3; PR-044, PR-093 |
| Whether Argument / Counterargument need acceptance; what it would authorize; materiality of a counterargument | **OPEN — DEFERRED** (no rule proposed) | ADR-0033 matrix has no rows; PR-074 provisional |

---

## 6. Uncertainty model (PROPOSED)

| | **A. `UNCERTAINTY`-kind Proposition** (asserted by a person or model) | **B. UncertaintyAssessment** (produced by a ReasoningRun) |
|---|---|---|
| What it is | A statement, e.g. "the attribution of W is disputed" | A record stating what remains open about one target in that run |
| Identity | Its own Proposition ID | Its own ID, owned by the run |
| Created by | A proposer (human or model), like any proposition | A run (origin `RULE`, rule id and version) |
| Target | Its own content; **how it is linked to what it is about is OPEN** | One record (claim, Inference, EvidenceRelationship, Argument, Counterargument, Conclusion) |
| Content | Proposition text; `KindAssignment` `UNCERTAINTY` (proposed or accepted, P5-9) | A statement plus references to the records that show it (unaccepted inputs, conditional operations under P6-2, unavailable or withheld sources, unresolved contradictions, open rules, unevaluated checks) |
| Context | Its inquiry roles and acceptances | The run (and so its inquiry) |
| Authority | An assertion; may itself be evaluated as a claim; not true because asserted | Reports facts about the run; asserts nothing about the world |
| Acceptance | As any proposition (per use) | None |
| Status effect | As any proposition, through the governed rules | None |

- **Relationship to P6:** neither is grounding. A *conditional* operation under P6-2 is one fact an assessment may reference; grounding classification stays a separate run output.
- **No confidence scores, bands, thresholds or reason taxonomy** (PR-163 provisional; A6 deferred). References to governed records carry the reasons.
- **OPEN:** (1) how an A proposition is linked to the record it is about; (2) whether a run's B assessments must reference active A propositions about their targets.

---

## 7. G4 target-layer representation (PROPOSED)

**What G4 says** (source-model §22): "the passage comes from a Source whose layer matches what is being claimed (no-substitution rule; VR-101/102/104/105)". A **target layer** is therefore the kind of textual layer a claim is *about* — e.g. a saṃhitā text versus its padapāṭha, a translation or a commentary; in the general extension, an original versus a translation or summary.

| Question | Analysis |
|---|---|
| Already provided? | **Partly.** The source side exists: `Source.layer` (M1, extension-defined; ROOT_TEXT is not a layer, ADR-0020). ADR-0033's matrix already treats "claim target layer (G4)" as a property of a claim that an LLM may propose and that needs human acceptance if LLM-proposed, with layer equality checked deterministically. Only the claim-side representation is missing. |
| Domain-neutral? | **Yes as a concept**; the **layer values** are extension vocabulary (Vedic: `SAMHITA_PATHA`, `PADAPATHA`, `TRANSLATION`, `COMMENTARY` …; general: `ORIGINAL`, `TRANSLATION`, `SUMMARY`), provisional (DR-020, DR-045, DR-066 open). No Vedic model is introduced. |
| Where it belongs | It describes **what a claim is about**, so it belongs with the proposition-as-claim, not with the Inquiry (too coarse) and not only with each EvidenceRelationship (the same claim could then carry inconsistent targets). |
| More than one? | **Yes, possible** — e.g. "the saṃhitā and padapāṭha agree at X" concerns two layers. |
| Interaction with P6 and eligibility | G4 compares the **passage's** layer with the **claim's** target layer, so **DR-022 eligibility of a passage is relative to the claim it is used for**. P6-1's "anchored passage satisfying DR-022" therefore cannot be evaluated for G4 without a target layer. Where none is recorded, G4 is pending and DR-022 (which requires all gates) is **not currently satisfied** for that use — this follows from DR-022 itself, not from a new rule, and is not permanent ineligibility. |

**Alternatives:**

| # | Representation | Trade-off |
|---|---|---|
| G4-1 | Field on `Proposition` | Simple, but the target layer is a proposable, acceptable judgment (ADR-0033 matrix); a field cannot carry origin and acceptance separately from the statement |
| G4-2 | Separate **target-layer assignment** record per proposition (like KindAssignment: proposition, layer value(s), origin, acceptance history) | Matches the governed matrix row (propose / accept / check equality); supports several layers and revision; one more record type |
| G4-3 | Field on `EvidenceRelationship` | Checked per relationship; risks inconsistent targets for one claim; mixes the claim's subject with the evidence's use |
| G4-4 | Field on `Inquiry` | Too coarse: claims in one inquiry may concern different layers |

**Recommendation (PROPOSED): G4-2** — the minimum that satisfies the existing matrix row. Not approved.

**Refined G4-2: `TargetLayerAssignment` (proposed name; PROPOSED)**

| Field | Content |
|---|---|
| Inquiry | The inquiry ID |
| Proposition | The proposition (exact ID) **in its claim role** in that inquiry |
| Target layer | One layer value from the vocabulary of the extension that defines the relevant Source layers |
| Origin | Proposer (human or model) with P5-6 origin |
| Provenance | Creation time; inputs referenced |

- **Multiple layers:** a proposition in one inquiry may have **several assignments**, one per target layer, each with its own origin and acceptance history. How G4 is evaluated when a claim has several target layers (for example, whether evidence must match one of them or a particular one) is **OPEN**.
- **Proposed, accepted, evaluated:** an assignment is created as a record. Per ADR-0033's matrix, an **LLM-proposed** target layer requires accountable human acceptance before use; a proposed assignment is never treated as accepted. Which acceptance use records this is **OPEN** (it is not one of the seven uses in §3.2). Whether a human-authored assignment needs a separate acceptance is governed by the same matrix row ("Required if LLM-proposed") and is not changed here.
- **Interaction with `Source.layer`:** the passage side is the existing `Source.layer` of the passage's Source (M1; extension-defined; `ROOT_TEXT` is a designation, not a layer, ADR-0020).
- **G4 comparison:** for a passage used for a claim, G4 compares the passage's `Source.layer` with the claim's active target layer(s) by **layer equality** (the deterministic part named in ADR-0033's matrix). Domain verification rules (VR-101 … VR-105) remain extension rules evaluated through G4 as the source model defines; this study does not restate them.
- **No Vedic assumptions:** layer values are taken only from extension vocabularies, which are provisional data (ADR-0011, DR-020, DR-045); the core holds no default layer and no Vedic-specific mapping; DR-066 (layer type for non-Vedic base texts) remains OPEN.
- **Pending checks:** without an active assignment, G4 is pending and the relevant direct-source basis is not currently eligible for that use.

---

## 8. Inquiry, Question and Proposition; question versioning (PROPOSED)

### 8.1 Relationships

- **Inquiry** — a stable, workspace-scoped research context for one **research objective**; the scope of acceptances (T2) and the subject of runs.
- **Question** — a research question within an inquiry, with its own identity. An inquiry may contain **several related questions** (for example, follow-up questions serving the same objective).
- **Question version** — each wording of a question is an immutable version of that question. Three identities are kept distinct: **Inquiry identity**, **Question identity**, **Question version**.
- **Proposition** — workspace-scoped statements; they take roles in inquiries (`CLAIM` is the only role with an approved basis: PR-032, PR-091; A5 deferred). Premise and assumption are acceptance uses (§3.2), not roles; a conclusion is a run output.

### 8.2 Question changes

| Situation | Proposed handling |
|---|---|
| **Genuinely new research objective** | A new Inquiry. Nothing carries over; propositions may be reused, but every use needs acceptance in the new inquiry (Safeguard A). |
| **Related follow-up question** (same objective) | A new Question, with its own identity, in the **same** Inquiry. |
| **Materially revised question** | A new **Question version** of the same Question; earlier versions are retained. |
| **Material vs non-material** | **Not governed — OPEN.** No rule distinguishes them and no automatic materiality algorithm is proposed. The researcher decides, as a recorded human action. |
| **Acceptance scope** | Scoped to the Inquiry, **and to the Question identity and version whenever the intended reasoning use depends on that question** (§3.1). Recording the Question version is mandatory on every acceptance. An Inquiry-scoped acceptance may be reused across related questions only when the authorized use is genuinely identical (§3.3). |
| **Effect of a revision on acceptances** | A **material** change may require affected acceptances to be reassessed (by new events, §3.3). A **minor** wording change need not automatically invalidate every acceptance. What counts as material, and which acceptances are "affected", is **not governed — OPEN**; no materiality algorithm is proposed. |
| **Earlier runs and conclusions** | **Immutable.** Each ReasoningRun records the exact Question (identity and version) it evaluates; earlier runs and conclusions are never invalidated or changed; a run for a revised or follow-up question is a new run. |

---

## 9. P6 relationship taxonomy audit

### 9.1 Concepts kept distinct

| Concept | What it is | Governed by |
|---|---|---|
| **Source material** | The held passage text — the evidential material | source-model §3; DR-078 §6 |
| **Source attribution** | That a work or reading is attributed to an author | DR-078 §5, §11; `ATTRIBUTED_TO` |
| **Source reporting** | An `EVIDENCE` proposition reporting what a source says | DR-074 |
| **Evidence-bearing relationship** | The relationship between evidential material and a claim, with polarity | DR-074 ("evidence-to-claim relationship") |
| **Direct-source grounding** | A direct-source basis: an `EVIDENCE` proposition grounded in an identified, held, anchored passage satisfying DR-022, or an accepted supporting evidence-to-claim relationship to such material | P6-1 |
| **Derivation grounding** | A derivation basis: an explicit reasoning relationship from stated premises, eligible only if every premise relied on has an eligible basis and the step is accepted as DR-077 requires | P6-1 |
| **Grounding classification** | "DIRECTLY SOURCED" / "DERIVED" / "UNSOURCED", from eligible bases; not status, sufficiency or truth | P6-1 |
| **Reasoning eligibility** | Per operation: status-affecting only if every relied-on input has an eligible basis and the required acceptance | P6-2 |
| **Status-affecting inputs** | Inputs status computation consumes — subject to P6-2; which inputs and how is decided by status rules (OPEN) | P6-2, P6-5; DR-077; PR-044, PR-093 |

### 9.2 Revision-3 statements audited

| Revision-3 statement | Against P6 | Action |
|---|---|---|
| "Quotation/reporting and evidence evaluation carry evidence" | Imprecise. The **evidential material is the passage** (DR-078 §6). An `EVIDENCE` proposition *reports* it (DR-074); the evidence-to-claim relationship *bears on a claim* (DR-074). No relationship "is" evidence. | **Reworded** (§9.3) |
| "Only those two and inference establish P6 eligibility" | **Goes beyond P6.** (1) It conflates *bases* (P6-1, grounding) with *eligibility* (P6-2, per operation). (2) P6-1's derivation basis is "an explicit reasoning relationship from stated premises" — P6 does not limit it to one record type; saying "only Inference" would narrow P6. | **Removed.** `Inference` is proposed as the **canonical structured representation** of explicit derivation relationships, preserving premise-to-conclusion provenance. **P6 remains broader than the entity name or implementation**: P6-1's derivation basis is "an explicit reasoning relationship from stated premises", and P6 eligibility is not restricted to any relationship type unless approved governance explicitly requires it (§12 item 6) |
| "Evidence evaluation and inference are direct status inputs" | **Goes beyond P6 and DR-077.** DR-077's matrix lists evidence relationships, inferences, premises, assumptions and contradictions as possible active inputs, with assumption and contradiction effects left to GAP-1b; which inputs status rules consume is OPEN. | **Removed.** Status-input role deferred to status rules |
| (Revision 3, §14) "assumptions never status-affecting" | **Overstated.** P6-3: *unsourced* propositions declared as assumptions are not status-affecting; whether *accepted assumptions* may affect status is deferred. | **Corrected** |
| `DIRECTLY_SOURCED` token | P6 writes "DIRECTLY SOURCED". | **Flagged:** machine token is a representation of the approved class, to be fixed at implementation |

### 9.3 Corrected taxonomy (descriptive only)

This table describes relationships. It adds **no** eligibility or status rule; P6 and DR-077 govern those.

| # | Relationship | Layer | Role with respect to P6 (as P6 states it) | Acceptance (DR-077) |
|---|---|---|---|---|
| R1 | Source-layer `Relation` (`ATTRIBUTED_TO`, `COMMENTARY_ON`, `TRANSLATION_OF`, `ALIGNS_WITH`, `DERIVED_FROM`, `CORRECTS`, `REVISION_OF`, …) | Source | Not a P6 basis; describes source records | No |
| R2 | `AnchorReference` (VERBATIM / PARAPHRASE): an `EVIDENCE` proposition grounded in anchored text | Reasoning → source | The "grounded in an anchored passage" part of P6-1's first direct-source basis | Paraphrase: faithfulness review (P5-7c) |
| R3 | Attribution proposition "W is by X" | Reasoning | An ordinary proposition; its own bases | Per use |
| R4 | Source `Interpretation` record → passage | Source | Not a basis; a route to the passage (DR-078) | No |
| R5 | `EvidenceRelationship` `SUPPORTS` / `CONTRADICTS` | Reasoning | An accepted `SUPPORTS` relationship to anchored material is P6-1's second direct-source basis; `CONTRADICTS` is not a basis for the target | Yes (P5-4, P5-7b) |
| R6 | `Inference` (canonical structured representation of explicit derivation relationships) | Reasoning | An explicit reasoning relationship from stated premises → P6-1 derivation basis when its conditions hold; P6 itself is not limited to this entity | Natural-language steps |
| R7 | `Contradiction` | Reasoning | Not a P6 basis | Yes |
| R8 | `INTERPRETATION` proposition reached through R5 from an `EVIDENCE` proposition | Reasoning | As R5 | As R5 |
| R9 | Definition scope (Definition's own fields) | Reasoning | Not a basis | OPEN |
| R10 | Argument composition (references) | Reasoning | Not a basis; components keep their own | DEFERRED |
| R11 | Counterargument attack (references) | Reasoning | Not a basis | DEFERRED |
| R12 | Revision: successor → predecessor | Reasoning | Not a basis; nothing transfers (A1) | No |

Status effects of all relationships: decided by status rules (OPEN), subject to P6-2 and DR-077.

---

## 10. Evidence validation dependencies

Path: **Source → SourceSnapshot → Passage → EvidenceAnchor → `EVIDENCE` proposition + AnchorReference → EvidenceRelationship → human acceptance → P6 eligibility → ReasoningRun.** None of a discovered passage, search result (DR-083 P6), anchor, extracted text (DR-083 P1), Interpretation record (DR-078) or unanchored recalled citation (P6-4) is evidence by itself.

### 10.1 Independent checks

| Check | Depends on | Can proceed now? |
|---|---|---|
| Structural (ADR-0023, ADR-0025, ADR-0026) | — | **Yes** |
| Identity (snapshot, passage membership) | — | **Yes** |
| Passage-boundary (spans within passages, DR-052) | — | **Yes** |
| Hash integrity (ADR-0027; G1) | Passage text held | **Yes**; `INTEGRITY_HASH` VerificationRecord to be created for G1 (implementation gap) |
| Grapheme boundary (ADR-0022 §5, DR-064) | **OQ-E13** | **No — blocked** |
| G2 rights | RightsDecision | Private pathway: **yes** (DR-028); shared/official: **no** (OQ-L01, OQ-L15, DR-032) |
| G3 workspace | Workspace membership | **Yes** |
| G4 layer match | Claim target layer (§7) | **No** until a representation is approved |
| G5 origin not LLM | Recorded origin | **Yes** (passages are never LLM output, ADR-0009) |
| Exact text fidelity (P5-7a) | AnchorReference record | After record approval |
| Semantic faithfulness (P5-7c), use in context (P5-7b) | Acceptance port | After approval |
| Grounding classification, eligibility (P6) | All of the above | Logic approved; direct-source bases whose grapheme or G4 check is pending are **not currently eligible** for the relevant operation (not permanently ineligible); classification, eligibility and status stay separate |

### 10.2 Unaffected by OQ-E13

All record architecture, acceptance, inferences (derivation bases from active premises), contradictions, definitions, arguments, counterarguments, runs, stage records, uncertainty assessments, what-if and challenge runs, and the structural/identity/boundary/hash checks above.

---

## 11. Reproducibility manifest (T8, unchanged in substance)

A `ReasoningRun` records by **ID** (records are immutable): inquiry, Question version, every active input, every acceptance and validation result relied on, excluded / rejected / withdrawn / superseded inputs with reasons; **sources** by SourceSnapshot ID, passage ID and governed `contentHash` (ADR-0027), anchor `quotedTextHash`es, acquisition file SHA-256 (ADR-0004); rule and pipeline versions; configuration (including what-if modifications); outputs (conclusions, stage records, uncertainty assessments, computed classification, eligibility and status); limitations (including unevaluated grapheme and G4 checks); timestamps. No canonical serialisation or run hash is defined; ADR-0028 §6 stays open. ChallengeRuns reference an exact conclusion version and report differences only (T11); what-if runs carry an explicit modification manifest (T12).

---

## 12. Remaining governance decisions and open questions

### 12.1 Proposed for approval (this study)

1. Acceptance structured scope and the seven uses (§3.1, §3.2), with `PARAPHRASE_FAITHFULNESS` recording P5-7(c)'s review.
2. Acceptance event values `ACCEPT` / `REJECT` / `WITHDRAW` and the current-state interpretation (§3.3); single accountable human for the MVP.
3. `AnchorReference` as a durable record, VERBATIM / PARAPHRASE, with the separated checks (§4).
4. Argument and Counterargument as durable structured groupings without own logic (M-c, §5.1); acceptance stays deferred.
5. Uncertainty: A — asserted `UNCERTAINTY`-kind propositions; B — run-produced `UncertaintyAssessment` (§6).
6. `Inference` as the canonical structured representation of explicit derivation relationships, without narrowing P6 (§9.2).
7. G4: `TargetLayerAssignment` (§7, refined G4-2).
8. Question modelling: a genuinely new research objective → new Inquiry; related follow-up questions → new Questions in the same Inquiry; a materially revised question → new Question version; acceptances scoped to the Inquiry with the Question version recorded; every run records the exact Question version; materiality OPEN (§8).

### 12.2 OPEN (not proposed here)

Status algorithm, thresholds, coexistence, persistence, propagation (PR-044, PR-093, GAP-1b); OQ-E13; G2 outside the private pathway (OQ-L01, OQ-L15, DR-032); PR-074 outcome rules; Argument / Counterargument / Definition acceptance (DEFERRED / OPEN); the acceptance use for target-layer assignments; G4 evaluation with several target layers; formal inference acceptance; trivial contradiction detection; independence calculus; cross-reviewer reuse of acceptances; linking asserted uncertainty to its subject; unreviewed paraphrases as P6 bases (§4); question-change materiality and "affected" acceptances; PR-083; kind exclusivity; OQ-E18, OQ-E19, OQ-E21; ADR-0028 §6; DR-084 verification mapping; DR-066; authentication (PR-192); PR-043, PR-163.

### 12.3 Governance separation

- **OQ-E13** must be resolved before affected EvidenceAnchors can be **fully validated and activated**. It does not block other record architecture.
- **Status rules** require separate governance. **Status-rule approval is not a prerequisite** for approving the foundational Tarka architecture (T13 covers the interim).
- **Rights for shared and official sources** remain governed by their existing open questions (OQ-L01, OQ-L15, DR-032, DR-082); the private pathway (DR-028) is unaffected.
- **Other foundational records** (inquiries, questions, propositions, roles, kinds, relationships, inferences, contradictions, definitions, arguments, counterarguments, acceptances, runs, stage records, uncertainty assessments) can proceed wherever their own requirements are satisfied.

---

## 13. Recommended M4B implementation sequence (only after approval)

1. **Records and mechanical validation not blocked by OQ-E13:** Inquiry, Question (versions), Proposition (revision reference), Claim role, KindAssignment, EvidenceRelationship, Inference (acyclic dependencies), Contradiction, Definition, ValidationResult; AnchorReference with structural, identity, boundary, hash and exact-text checks, grapheme check recorded as unevaluated; `INTEGRITY_HASH` VerificationRecords for G1.
2. **Acceptance port** with the approved scope, uses and decision values.
3. **P6 grounding classification and eligibility** in runs. A direct-source basis whose grapheme or G4 check is pending is reported as **not currently eligible** for the relevant operation, with the pending check named — not as permanently ineligible. Classification, eligibility and status remain separate outputs.
4. **ReasoningRun, StageRecord, Conclusion, run-derived UncertaintyAssessment**, with the T13 status placeholder.
5. **Argument and Counterargument** groupings (acceptance deferred).
6. **What-if and challenge runs** reporting differences only.
7. **"Why?" rendering** as a derived view.
8. **After OQ-E13 and the G4 decision:** activation of direct-source bases.
9. **After a status decision:** status rule set.

New package `packages/tarka` (TypeScript + Zod), in-memory repositories behind ports; no database, model or network; M1–M3 unchanged.

---

## 14. Testing strategy

Invariants: inactive until accepted; acceptance covers only identical scopes; events never overwritten; nothing transfers on revision; acceptance carries no status; contradictions never change status automatically; **unsourced** assumptions are not status-affecting (P6-3) and accepted assumptions' effect is left to status rules; interpretation records never evidence; P6 classification never assignable; status vocabulary closed; only inference dependencies checked for cycles; anchors never fully valid while the grapheme check is unevaluated; G4 pending ⇒ DR-022 not currently satisfied for that use; a later `ACCEPT` is needed to reactivate after `REJECT` or `WITHDRAW`; an older `ACCEPT` never revives a withdrawn acceptance. Reproducibility: same manifest → same outputs; originals untouched by challenge and what-if runs. Architecture: the core imports no network, model, database or UI module; the acceptance port rejects non-human principals. Fixtures synthetic only.

---

## 15. Consistency review and risks

- **Checked against:** PRODUCT_REQUIREMENTS (read-only), DR-068 … DR-084, ADR-0022 and ADR-0027 … ADR-0035, the source model, P1–P7, M1–M3 code. Pipeline preserved, including **Sources**. Provisional requirements (PR-042, PR-043, PR-055, PR-061, PR-074, PR-163, PR-164) not adopted or resolved.
- **Corrections this revision:** the three P6 overstatements (§9.2).
- **No fundamental conflict** with approved governance.
- **Risks:** status blocked (`UNVERIFIED` only); direct-source evidence blocked by OQ-E13 and G4; single-user confirmation bias (ADR-0033 §13); acceptance burden; residual selection/framing/scheduling influence (ADR-0033 §11).
