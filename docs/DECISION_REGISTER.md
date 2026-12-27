# RiseWise Decision Register

## About this register

**Why it exists.** This is the long-term memory of RiseWise. It records important architectural, product, business, legal/licensing, scholarly, security, privacy, data, research and operational decisions, plus unresolved concerns, temporary assumptions, deviations, risks and review points, so that none are lost across conversations, ADRs, commits, conflicts or open-question documents.

**How it relates to other documents.** The register is the central **index and history**. It does not replace the detailed documents, which remain the source of truth:

| Document | Holds |
|---|---|
| [`architecture/decisions/`](architecture/decisions/README.md) (ADRs) | Detailed architectural decisions |
| [`CONFLICTS.md`](CONFLICTS.md) | Discovered conflicts between requirements, designs or sources |
| [`OPEN_QUESTIONS.md`](OPEN_QUESTIONS.md) | Unresolved questions |
| [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md) | Product requirements (approved / provisional / open) |
| [`architecture/source-model.md`](architecture/source-model.md) | The approved Knowledge Source Model |
| **This register** | One entry per decision/finding: its status, significance, limits and review trigger, linking to the above |

**Create a new entry when work discovers:** a legal or licensing uncertainty · a scholarly uncertainty · a security or privacy concern · a deviation from approved architecture · a temporary assumption · a product decision with long-term consequences · a conflict between sources · an intentionally deferred decision · a decision that needs expert review · a decision that could invalidate previous work · a situation where "we don't know" is itself an important finding.

**Update an existing entry when:** its status changes; a reviewer responds; a related ADR, conflict or open question is added, resolved or superseded; its revisit trigger occurs; or new evidence changes its significance. Never delete an entry — mark it `SUPERSEDED`, `REJECTED` or `RESOLVED` and add a dated note.

**Rules**

- **This is a project governance record, not legal advice.** `APPROVED` means approved by the product owner as RiseWise policy or design. It does **not** mean legally, scholarly or security verified.
- **Unresolved items must never be silently treated as approved.** `OPEN`, `PROPOSED`, `REVIEW_REQUIRED`, `BLOCKED` and `TEMPORARY` entries may not be relied on as settled.
- `REVIEW_REQUIRED` is used whenever expert, legal, scholarly, security or other specialist review is still needed.
- Keep entries short; put detail in the linked document.

**Classifications:** `ARCHITECTURE` `TECHNICAL` `PRODUCT` `BUSINESS` `LEGAL` `LICENSING` `SCHOLARLY` `SECURITY` `PRIVACY` `DATA` `RESEARCH` `OPERATIONAL` `OTHER`

**Statuses:** `PROPOSED` `APPROVED` `OPEN` `BLOCKED` `REVIEW_REQUIRED` `TEMPORARY` `SUPERSEDED` `REJECTED` `RESOLVED`

**Entry format:** each entry lists ID, date, classification and status in its header line, then: Decision / finding · Why it matters · Sources · Related · Allowed · Not allowed · Risk if ignored · Revisit if · Reviewer · Review trigger.

**"Session"** in *Sources* means the decision originated in a Claude Code session; such product decisions are now recorded in [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md) (DR-006).

---

## Status summary

Verified against the entries below (104 entries; every entry appears exactly once in the index). DR-096 is reserved by an open pull request and is not yet recorded here. DR-104, DR-105, DR-106 and DR-109 are reserved for proposed UX decisions that have not been decided.

| Status | Count | Entries |
|---|---|---|
| APPROVED | 74 | DR-001, DR-002, DR-003, DR-004, DR-005, DR-007, DR-011, DR-012, DR-013, DR-014, DR-015, DR-016, DR-017, DR-018, DR-019, DR-020, DR-021, DR-022, DR-023, DR-024, DR-025, DR-026, DR-027, DR-028, DR-042, DR-052, DR-053, DR-054, DR-055, DR-056, DR-057, DR-060, DR-061, DR-062, DR-063, DR-064, DR-067, DR-068, DR-069, DR-070, DR-071, DR-072, DR-073, DR-074, DR-075, DR-076, DR-077, DR-078, DR-079, DR-080, DR-081, DR-082, DR-083, DR-084, DR-085, DR-086, DR-087, DR-088, DR-089, DR-090, DR-091, DR-092, DR-093, DR-094, DR-095, DR-097, DR-098, DR-099, DR-100, DR-101, DR-102, DR-103, DR-107, DR-108 |
| OPEN | 10 | DR-009, DR-010, DR-032, DR-041, DR-043, DR-047, DR-048, DR-049, DR-065, DR-066 |
| REVIEW_REQUIRED | 14 | DR-030, DR-031, DR-034, DR-035, DR-036, DR-037, DR-038, DR-039, DR-040, DR-044, DR-045, DR-046, DR-050, DR-051 |
| BLOCKED | 1 | DR-033 |
| TEMPORARY | 1 | DR-029 |
| PROPOSED | 1 | DR-008 |
| RESOLVED | 3 | DR-006, DR-058, DR-059 |
| SUPERSEDED | 0 | — |
| REJECTED | 0 | — |
| **Total** | **104** | |

## Index

| ID | Topic | Classification | Status |
|---|---|---|---|
| DR-001 | RiseWise platform definition | PRODUCT, ARCHITECTURE | APPROVED |
| DR-002 | Tarka is structured reasoning, not a chatbot | PRODUCT | APPROVED |
| DR-003 | LLM statements never automatically facts; status from evidence and rules | PRODUCT, ARCHITECTURE | APPROVED |
| DR-004 | MVP domains: GENERAL and VEDIC_SANSKRIT | PRODUCT | APPROVED |
| DR-005 | Greenfield implementation; v0.1–v0.3 are product history only | PRODUCT, RESEARCH | APPROVED |
| DR-006 | Product requirements not yet recorded in the repository | PRODUCT, OPERATIONAL | RESOLVED |
| DR-007 | Documentation-first, approval-gated delivery | OPERATIONAL | APPROVED |
| DR-008 | Proposed technical defaults (stack, excluding schema technology) | TECHNICAL | PROPOSED |
| DR-009 | Deployment target and cloud LLM provider | PRODUCT, PRIVACY, TECHNICAL | OPEN |
| DR-010 | Commercial intent and tiers | BUSINESS, LICENSING | OPEN |
| DR-011 | Work → Edition → Source → SourceSnapshot → Passage | ARCHITECTURE, DATA | APPROVED |
| DR-012 | Locus separate from Passage | ARCHITECTURE, DATA | APPROVED |
| DR-013 | Translations and commentaries are separate works | ARCHITECTURE, SCHOLARLY | APPROVED |
| DR-014 | Immutable, content-addressed snapshots | ARCHITECTURE, DATA | APPROVED |
| DR-015 | Original text preserved where legally permitted | ARCHITECTURE, DATA, LICENSING | APPROVED |
| DR-016 | Provenance, licence, verification, authority, availability kept separate | ARCHITECTURE | APPROVED |
| DR-017 | LLM output is never a source | ARCHITECTURE, PRODUCT | APPROVED |
| DR-018 | No silent merging of editions | ARCHITECTURE, SCHOLARLY | APPROVED |
| DR-019 | No substitution for requested source material | ARCHITECTURE, SCHOLARLY | APPROVED |
| DR-020 | Domain specifics via extensions; extension content provisional | ARCHITECTURE | APPROVED |
| DR-021 | Availability dimensions with derived labels | ARCHITECTURE, DATA | APPROVED |
| DR-022 | Evidence-eligibility gate (G1–G5) | ARCHITECTURE | APPROVED |
| DR-023 | Source-layer security controls | SECURITY | APPROVED |
| DR-024 | Workspace isolation of private and internal content | PRIVACY, SECURITY | APPROVED |
| DR-025 | Rights evaluated per use context | LICENSING, ARCHITECTURE | APPROVED |
| DR-026 | Silence in a licence is not permission | LICENSING | APPROVED |
| DR-027 | Unknown rights block shared/public evidence | LICENSING | APPROVED |
| DR-028 | Private USER_SUPPLIED pathway | LICENSING, PRIVACY, PRODUCT | APPROVED |
| DR-029 | Conservative default for NC / scholarly-only material | LICENSING | TEMPORARY |
| DR-030 | Rights policy per tier, required uses, excerpt limits | LEGAL, LICENSING, BUSINESS | REVIEW_REQUIRED |
| DR-031 | Sending non-open text to external processors | LEGAL, LICENSING, PRIVACY | REVIEW_REQUIRED |
| DR-032 | Who may verify licences | LICENSING, OPERATIONAL | OPEN |
| DR-033 | Current third-party Vedic examples are LICENCE_PENDING | LICENSING, DATA | BLOCKED |
| DR-034 | VedaWeb licensing chain | LICENSING | REVIEW_REQUIRED |
| DR-035 | Sanskrit Library / TITUS licensing relationship | LICENSING | REVIEW_REQUIRED |
| DR-036 | DCS licence discrepancy and upstream editions | LICENSING | REVIEW_REQUIRED |
| DR-037 | ashtadhyayi.com permission and provenance | LICENSING, SCHOLARLY | REVIEW_REQUIRED |
| DR-038 | GRETIL per-file licences | LICENSING | REVIEW_REQUIRED |
| DR-039 | Ambuda licence metadata and coverage | LICENSING, DATA | REVIEW_REQUIRED |
| DR-040 | Tool and dictionary licences (Vidyut, Heritage, Cologne) | LICENSING | REVIEW_REQUIRED |
| DR-041 | Owner of permission correspondence | OPERATIONAL, LICENSING | OPEN |
| DR-042 | Code licence | LICENSING, BUSINESS | APPROVED |
| DR-043 | First-party corpus strategy and licence | PRODUCT, DATA, LICENSING | OPEN |
| DR-044 | Edition rights for public-domain transcription | LEGAL | REVIEW_REQUIRED |
| DR-045 | Vedic citation conventions not frozen | SCHOLARLY | REVIEW_REQUIRED |
| DR-046 | Unverified Vedic bibliographic and encoding facts | SCHOLARLY, RESEARCH | REVIEW_REQUIRED |
| DR-047 | Traditional commentaries largely unavailable as verified text | DATA, SCHOLARLY | OPEN |
| DR-048 | Expert reviewer availability | SCHOLARLY, OPERATIONAL | OPEN |
| DR-049 | Vedic authority rubric | SCHOLARLY | OPEN |
| DR-050 | Corpus research was partly indirect | RESEARCH | REVIEW_REQUIRED |
| DR-051 | Vedic Unicode and accent handling | TECHNICAL, SCHOLARLY | REVIEW_REQUIRED |
| DR-052 | Evidence span offsets | TECHNICAL, DATA | APPROVED |
| DR-053 | Citation-scheme scope and locus mappings | TECHNICAL, DATA | APPROVED |
| DR-054 | Identifier scheme | TECHNICAL | APPROVED |
| DR-055 | SourceSnapshot granularity | TECHNICAL, DATA | APPROVED |
| DR-056 | Annotation alignment | TECHNICAL, DATA | APPROVED |
| DR-057 | ROOT_TEXT designation | TECHNICAL, DATA, SCHOLARLY | APPROVED |
| DR-058 | "EVIDENCE" as epistemic kind and as entity | PRODUCT, ARCHITECTURE | RESOLVED |
| DR-059 | Terminology: Source, Manifest, Version | ARCHITECTURE | RESOLVED |
| DR-060 | Target user, primary job and MVP specialization | PRODUCT | APPROVED |
| DR-061 | GENERAL domain | PRODUCT, ARCHITECTURE | APPROVED |
| DR-062 | Schema technology: TypeScript + Zod (only) | TECHNICAL, ARCHITECTURE | APPROVED |
| DR-063 | Python prototype retired as the core implementation path | TECHNICAL, ARCHITECTURE | APPROVED |
| DR-064 | Passage granularity and cross-passage evidence spans | TECHNICAL, DATA | APPROVED |
| DR-065 | Evidence eligibility of human-curated annotation datasets | TECHNICAL, DATA, SCHOLARLY | OPEN |
| DR-066 | Layer type for non-Vedic base texts | TECHNICAL, DATA | OPEN |
| DR-067 | EvidenceAnchor semantics | TECHNICAL, DATA | APPROVED |
| DR-068 | Passage order within a SourceSnapshot | TECHNICAL, DATA | APPROVED |
| DR-069 | Join relations between EvidenceAnchor segments | TECHNICAL, DATA | APPROVED |
| DR-070 | EvidenceAnchor structural well-formedness | TECHNICAL, DATA | APPROVED |
| DR-071 | Canonical byte encoding for source text hashes | TECHNICAL, DATA | APPROVED |
| DR-072 | SourceSnapshot content identity for hashing | TECHNICAL, DATA | APPROVED |
| DR-073 | FACT is an asserted epistemic kind, distinct from evidential status | PRODUCT, ARCHITECTURE | APPROVED |
| DR-074 | EVIDENCE is an asserted epistemic kind, distinct from grounding, evidence relationships and status | PRODUCT, ARCHITECTURE | APPROVED |
| DR-075 | INFERRED is a derivation status, not a confidence, origin or kind marker | PRODUCT, ARCHITECTURE | APPROVED |
| DR-076 | UNVERIFIED means status evaluation not completed; INSUFFICIENT_EVIDENCE is an evaluation outcome | PRODUCT, ARCHITECTURE | APPROVED |
| DR-077 | LLM authority over reasoning inputs: propose, validate, accept | PRODUCT, ARCHITECTURE, SECURITY | APPROVED |
| DR-078 | Interpretation semantics: source Interpretation records, the INTERPRETATION kind, attribution and LLM origin | PRODUCT, ARCHITECTURE | APPROVED |
| DR-079 | Unsourced propositions and model knowledge: grounding, eligibility and recalled citations | PRODUCT, ARCHITECTURE | APPROVED |
| DR-080 | M0 development tooling: Node.js 22 LTS, pnpm workspace, Vitest, Biome, GitHub Actions | TECHNICAL, OPERATIONAL | APPROVED |
| DR-081 | M1 source-kernel domain-model decisions and acceptance criteria | TECHNICAL, DATA | APPROVED |
| DR-082 | M2 PDF ingestion: scope, pdfjs-dist, operator-list extraction, PdfExtraction record, Node.js 22.13 | TECHNICAL, DATA, SECURITY | APPROVED |
| DR-083 | M3 passages from PDF text, physical page provenance, `pdf.page@1` segmentation, run concatenation, exact search | PRODUCT, ARCHITECTURE, DATA | APPROVED |
| DR-084 | M3 clarifications: blank pages, invisible OCR text, collation disclosure, combining-sequence disclosure | PRODUCT, DATA | APPROVED |
| DR-085 | Tarka reasoning records: Inquiry, Question, Proposition, claim role, KindAssignment and Definition | PRODUCT, ARCHITECTURE | APPROVED |
| DR-086 | Tarka acceptance: structured scope, seven uses and the ACCEPT / REJECT / WITHDRAW lifecycle | PRODUCT, ARCHITECTURE, SECURITY | APPROVED |
| DR-087 | Tarka reasoning relationships: AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument and Counterargument | PRODUCT, ARCHITECTURE, DATA | APPROVED |
| DR-088 | Tarka reasoning runs: ReasoningRun, StageRecord, Conclusion, uncertainty, what-if and challenge runs, interim status | PRODUCT, ARCHITECTURE, DATA | APPROVED |
| DR-089 | Claim target layer for evidence gate G4: TargetLayerAssignment | ARCHITECTURE, DATA | APPROVED |
| DR-090 | EvidenceRelationship: structural recording and inquiry-specific reasoning use | PRODUCT, ARCHITECTURE | APPROVED |
| DR-091 | Contradiction: inactive recording before acceptance, basis and endpoints | PRODUCT, ARCHITECTURE | APPROVED |
| DR-092 | Argument and Counterargument: recording as durable groupings | PRODUCT, ARCHITECTURE | APPROVED |
| DR-093 | Reasoning runs: implementation interpretations and P6 grounding classification | PRODUCT, ARCHITECTURE | APPROVED |
| DR-094 | Development and CI runtime: Node.js 24.23.0 | TECHNICAL, OPERATIONAL | APPROVED |
| DR-095 | Grapheme-boundary validation within a Passage (resolves OQ-E13) | TECHNICAL, DATA, LICENSING | APPROVED |
| DR-097 | Local OCR authorisation for private research | TECHNICAL, LICENSING, PRIVACY | APPROVED |
| DR-098 | Recognised text as derived source snapshots | ARCHITECTURE, DATA, SECURITY | APPROVED |
| DR-099 | Verification of recognised and corrected text | DATA, SCHOLARLY | APPROVED |
| DR-100 | Search and use of recognised text | PRODUCT, DATA | APPROVED |
| DR-101 | OCR tooling, licences, offline execution and integrity | TECHNICAL, LICENSING, SECURITY | APPROVED |
| DR-102 | OCR configuration and resource limits | TECHNICAL, SECURITY | APPROVED |
| DR-103 | Staged UX delivery authorisation | PRODUCT, OPERATIONAL | APPROVED |
| DR-107 | Meaning-preserving user-facing terminology | PRODUCT | APPROVED |
| DR-108 | Design-system and UI tooling | TECHNICAL, OPERATIONAL | APPROVED |

---

## Product and project foundation

### DR-001 — RiseWise platform definition
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** RiseWise is a provenance-first knowledge, research and reasoning platform. Pillars: Tarka Core, Knowledge Layer, Evidence & Provenance, Domain Adapters, Evaluation, Research Workspace, Administration/Governance.
- **Why:** Defines scope; every later design must serve provenance-first knowledge work.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin); [source-model.md](architecture/source-model.md) §1 · **Related:** DR-002, DR-006
- **Allowed:** knowledge, research and reasoning features that preserve provenance · **Not allowed:** features that present untraceable output as knowledge
- **Risk if ignored:** drift into a generic chatbot product
- **Revisit if:** product owner changes the positioning
- **Reviewer:** — · **Review trigger:** —

### DR-002 — Tarka is structured reasoning, not a chatbot
`PRODUCT` · **APPROVED** · 2026-10-26
- **Decision:** Tarka examines questions through Question → Claims → Definitions → Evidence → Sources → Arguments → Counterarguments → Assumptions → Inferences → Contradictions → Uncertainty → Conclusion → Provenance. Users must see what Tarka thinks, why, supporting and contradicting evidence, assumptions, known vs inferred, and uncertainty. "Why?" and "Challenge this conclusion" are required; challenge must not manufacture artificial balance.
- **Why:** Core product identity; drives the reasoning model and UI.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin) · **Related:** DR-003, DR-058
- **Allowed:** structured, explainable reasoning outputs · **Not allowed:** free-form chat answers presented as conclusions; invented counterarguments
- **Risk if ignored:** unexplainable conclusions
- **Revisit if:** Tarka design begins (requirements must be recorded first, DR-006)
- **Reviewer:** — · **Review trigger:** start of Tarka design
- **Note (2026-11-03):** The wording above is retained unchanged. "Known vs inferred" is product language; per [DR-075](#dr-075--inferred-is-a-derivation-status-not-a-confidence-origin-or-kind-marker) ([ADR-0031](architecture/decisions/0031-inferred-as-a-derivation-status.md)) the technical status `INFERRED` is not automatically assumed to define every occurrence of lower-case "inferred" or "known" (analogous to DR-073's treatment of "fact"). "Known" remains undefined.

### DR-003 — LLM statements are never automatically facts; status comes from evidence and rules
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** Epistemic kinds FACT, EVIDENCE, INFERENCE, ASSUMPTION, INTERPRETATION, UNCERTAINTY and statuses SUPPORTED, PARTIALLY_SUPPORTED, CONTRADICTED, CONTESTED, UNVERIFIED, INSUFFICIENT_EVIDENCE, INFERRED. Evidence and verification rules determine a claim's status; the LLM does not.
- **Why:** The central trust principle of RiseWise.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin); [source-model.md](architecture/source-model.md) §3 · **Related:** DR-017, DR-058, [C-002](CONFLICTS.md)
- **Allowed:** LLMs proposing candidate claims, labelled UNVERIFIED · **Not allowed:** any model or person setting a status directly
- **Risk if ignored:** hallucinations presented as established facts
- **Revisit if:** never relaxed without product-owner decision
- **Reviewer:** — · **Review trigger:** —
- **Note (2026-11-03):** The wording above is retained unchanged. Under [DR-073](#dr-073--fact-is-an-asserted-epistemic-kind-distinct-from-evidential-status) ([ADR-0029](architecture/decisions/0029-fact-is-an-asserted-epistemic-kind.md)), the lower-case "facts" in this entry's title and risk line is ordinary product language for an established, trustworthy fact; it is not the Tarka `FACT` epistemic kind. `FACT` is an asserted epistemic kind and is not a status or a verdict; a claim's evidential standing is determined by evidence and verification rules through its status (definitions open: PR-044, PR-093).
- **Note (2026-11-03):** The meaning of the status `INFERRED` is recorded by [DR-075](#dr-075--inferred-is-a-derivation-status-not-a-confidence-origin-or-kind-marker) ([ADR-0031](architecture/decisions/0031-inferred-as-a-derivation-status.md)): derivation through reasoning from premises; not confidence, LLM origin, evidence-free or computed from the `INFERENCE` kind. No other status is defined, and status coexistence remains open.
- **Note (2026-11-03):** The wording above is retained unchanged. Per [DR-076](#dr-076--unverified-means-status-evaluation-not-completed-insufficient_evidence-is-an-evaluation-outcome) ([ADR-0032](architecture/decisions/0032-unverified-and-insufficient-evidence-claim-statuses.md)): claim-status `UNVERIFIED` means status evaluation has not yet been completed and is origin-neutral; "candidate claims, labelled UNVERIFIED" is an application of that status, not a definition of `UNVERIFIED` as an LLM-origin status. `INSUFFICIENT_EVIDENCE` is an evaluation outcome. In "evidence and verification rules determine a claim's status", "verification rules" refers to the rules used to evaluate claim status and evidential standing; it does not make a Source Model source-verification state a claim status.
- **Note (2026-11-28):** The wording above is retained unchanged. Per [DR-077](#dr-077--llm-authority-over-reasoning-inputs-propose-validate-accept) ([ADR-0033](architecture/decisions/0033-llm-proposals-deterministic-validation-and-non-llm-acceptance.md)): LLM proposals are inactive until the validation and acceptance their type requires; semantic judgments become active inputs only after an explicit action by an accountable human; accepting or rejecting an input is an authorization for use, not setting a status, and no acceptance action may name, select or override a status. Status remains computed only by evidence and verification rules from eligible, active inputs.

### DR-004 — MVP domains: GENERAL and VEDIC_SANSKRIT
`PRODUCT` · **APPROVED** · 2026-10-26
- **Decision:** The first two domains are GENERAL and VEDIC_SANSKRIT (Pāṇini, Aṣṭādhyāyī, Siddhānta Kaumudī, Vedic Sanskrit, Ṛgveda, Kṛṣṇa Yajurveda / Taittirīya Saṃhitā, linguistic analysis, commentary, translation, scholarly interpretation). Product/Business, History, Science and Law come later.
- **Why:** Bounds MVP scope while keeping the core domain-neutral.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin); [source-model.md](architecture/source-model.md) §11–12 · **Related:** DR-020
- **Allowed:** core work that serves both domains · **Not allowed:** building other domain adapters in the MVP
- **Risk if ignored:** scope explosion
- **Revisit if:** MVP is complete or product priorities change
- **Reviewer:** — · **Review trigger:** end of MVP

### DR-005 — Greenfield implementation; v0.1–v0.3 are product history only
`PRODUCT` `RESEARCH` · **APPROVED** · 2026-10-26
- **Decision / finding:** The repository contained no earlier implementation (only a README). RiseWise v0.1 (TypeScript demo, no database), v0.2 (14/14 eval checks) and v0.3 (verification rules, source-record fields, 31/31 checks) are treated as requirements history, not code to preserve. The v0.3 check list and field list are **not available**.
- **Why:** Prevents claims of compatibility with code that does not exist; v0.3 artefacts were re-proposed, not recovered.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) PR-004 (session audit) · **Related:** DR-006
- **Allowed:** fresh design informed by the history · **Not allowed:** claiming to reproduce v0.3 behaviour or checks
- **Risk if ignored:** false continuity claims
- **Revisit if:** the v0.3 code, 31 checks or field list are found — then map to them
- **Reviewer:** product owner · **Review trigger:** if v0.3 artefacts surface
- **Correction (2026-10-26):** The statement that the repository contained no earlier implementation was based on the repository state visible to the governance work at the time (`main` at the initial commit `22ffae5`). It is incorrect: the `main` history contains an earlier Python prototype (commits `7d3199a`, `41713d5`, `fa1c324`, `cb43582`). That prototype is now formally recorded as historical and retired as the core path by [ADR-0014](architecture/decisions/0014-retire-python-prototype-as-core-implementation.md) / DR-063. No historical implementation work should be treated as nonexistent.

### DR-006 — Product requirements are not yet recorded in the repository
`PRODUCT` `OPERATIONAL` · **RESOLVED** · 2026-10-26
- **Resolution (2026-10-26):** recorded in [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md) v0.1, each item classified APPROVED / PROVISIONAL / OPEN with its session source.
- **Finding:** DR-001–DR-005, DR-008 and DR-009 existed only in Claude session history. The repository has no `docs/product/` requirements document; `source-model.md` covers the source layer only.
- **Why:** Sessions are not durable project memory; later work could lose or misremember requirements.
- **Sources:** this register · **Related:** DR-001–DR-005, DR-008, DR-009
- **Allowed:** relying on this register's summaries meanwhile · **Not allowed:** treating unrecorded session statements as detailed specifications
- **Risk if ignored:** requirements drift; schema built on unrecorded assumptions
- **Revisit if:** product requirements documents are created
- **Reviewer:** product owner · **Review trigger:** before Tarka design; ideally before schema design

### DR-007 — Documentation-first, approval-gated delivery
`OPERATIONAL` · **APPROVED** · 2026-10-26
- **Decision:** Work proceeds step by step; each step stops for product-owner review. No schema, database, importers, corpus downloads, Tarka, LLM integration, embeddings, UI, auth/tiers or billing until explicitly approved.
- **Why:** Gets the foundation right before code depends on it.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin); [source-model.md](architecture/source-model.md) §21 · **Related:** DR-008
- **Allowed:** documentation and design · **Not allowed:** starting the next step without approval
- **Risk if ignored:** rework on unapproved foundations
- **Revisit if:** product owner changes the delivery mode
- **Reviewer:** product owner · **Review trigger:** each step
- **Note (2026-11-28):** The product owner authorised milestone M0 (development foundation) as the next step: licence, workspace, TypeScript configuration, Zod dependency, test runner, lint/format and CI only ([DR-042](#dr-042--code-licence), [DR-080](#dr-080--m0-development-tooling-nodejs-22-lts-pnpm-workspace-vitest-biome-github-actions)). M0 adds no domain schemas, database, importers, corpus downloads, Tarka, LLM integration, embeddings, UI, authentication or deployment; each of those still requires its own explicit approval. This entry is otherwise unchanged.
- **Note (2026-11-28):** The product owner authorised milestone M1 (Source and Evidence Kernel): TypeScript + Zod domain models and validation rules for approved source-layer contracts (ADR-0001 … ADR-0028), limited to components whose semantics are already decided. Open items remain blocked: grapheme segmentation (OQ-E13), SourceSnapshot hash serialisation (ADR-0028 §6), composite EvidenceAnchor hash (OQ-E18), rights mapping per use context (OQ-L01, OQ-L15), the evidence-relationship representation and reasoning records. M1 adds no PDF ingestion, segmentation, database, Tarka, LLM integration, status computation, UI, API, authentication or deployment. This entry is otherwise unchanged.
- **Note (2026-11-30):** The product owner approved the M4A Tarka reasoning architecture, recorded as DR-085 … DR-089 (ADR-0036 … ADR-0040). M4A is architecture only: implementing it (M4B), activating direct-source evidence and any status rules each require separate authorisation. This entry is otherwise unchanged.
- **Note (2026-12-27):** The product owner approved the staged UX delivery plan ([DR-103](#dr-103--staged-ux-delivery-authorisation)), the five-layer presentation architecture ([ADR-0048](architecture/decisions/0048-five-layer-presentation-architecture.md)), meaning-preserving terminology ([DR-107](#dr-107--meaning-preserving-user-facing-terminology)) and design-system tooling ([DR-108](#dr-108--design-system-and-ui-tooling)). UX-1a (framework-independent design tokens, the Quiet Intelligence theme, the `en-IN` localisation catalogue, product configuration, the status-to-presentation mapping, configuration validation and enforcement checks) is approved for planning; its implementation begins only after the product owner reviews and authorises the UX-1a implementation plan. No UI framework, application, API, persistence, authentication, LLM integration, Knowledge Hub ingestion or publication, or deployment is authorised, and PR-220 is unchanged. This entry is otherwise unchanged.
- **Note (2026-12-27):** The product owner approved the UX-1a implementation plan and its decisions: a purpose-built source scanner for hard-coded user-facing text and the presentation tones ([DR-108](#dr-108--design-system-and-ui-tooling)), terms for check and condition outcomes ([DR-107](#dr-107--meaning-preserving-user-facing-terminology)), and narrowly scoped import restrictions. This approves the plan only; it does not authorise implementation to begin. Implementation of UX-1a, starting with stage A1, begins only after a separate, explicit product-owner authorisation, which will be recorded as a further dated note. The UX-1a scope is unchanged (DR-103): no UI framework, components, screens, API, persistence or new external dependency, and no change to domain packages, PR-220 or accepted ADRs. This entry is otherwise unchanged.
- **Note (2026-12-28):** The product owner approved UX-1a Implementation Plan Revision 3 as the implementation baseline and separately authorised implementation of stage A1 (design tokens) only. A1 is limited to establishing the new `packages/design-system` package, including package metadata, README, public entry point, schemas, vocabulary, primitive tokens, semantic tokens, presentation tones and their associated token and contrast tests. A1 must meet the plan's internal contrast targets on top of WCAG 2.2 AA:
  - Normal text: at least 5.0:1.
  - Large text: at least 3.5:1.
  - Meaningful non-text elements: at least 3.5:1.

  Every token must be classified as meaningful or decorative. Status must never be conveyed by colour alone. Presentation tones must follow [DR-108](#dr-108--design-system-and-ui-tooling). A1 does not authorise CSS generation, localisation, product configuration, application UI or any subsequent UX-1a stage. Stages A2, A3, A4, A5 and A6 are not authorised. Each requires review of the preceding work and separate, explicit authorisation recorded as a further dated note. The UX-1a boundaries remain unchanged under [DR-103](#dr-103--staged-ux-delivery-authorisation): no UI framework, components, screens, routing, API, persistence or new external dependencies; no changes to domain packages, Tarka reasoning, provenance, PR-220 or accepted ADRs. This entry is otherwise unchanged.

### DR-008 — Proposed technical defaults
`TECHNICAL` · **PROPOSED** · 2026-10-26
- **Proposal:** TypeScript monorepo (pnpm); React + Vite SPA; Fastify API; Zod schemas; SQLite by default with Postgres for teams (both tested in CI); Ollama as default LLM provider plus a Fake provider for tests; qualitative confidence bands; no open-web retrieval in MVP; Python NLP tools only as a later sidecar.
- **Why:** These were offered as "defaults unless you object" in architecture proposal rev. 2 and have **not** been explicitly approved.
- **Update (2026-10-26):** TypeScript + Zod for domain models and validation schemas was approved separately (DR-062, ADR-0013). Everything else in this entry remains PROPOSED.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) PR-172 (session origin: architecture proposal rev. 2) · **Related:** DR-009, DR-054
- **Allowed:** discussing them as proposals · **Not allowed:** treating them as approved
- **Risk if ignored:** schema written in an unapproved stack
- **Revisit if:** product owner approves or changes them
- **Reviewer:** product owner · **Review trigger:** before schema design
- **Note (2026-11-28):** The pnpm workspace (from the monorepo proposal above) is approved for the M0 development foundation by [DR-080](#dr-080--m0-development-tooling-nodejs-22-lts-pnpm-workspace-vitest-biome-github-actions), together with Node.js 22 LTS, Vitest, Biome and GitHub Actions. React + Vite SPA, Fastify, SQLite/Postgres, Ollama, the Fake LLM provider, confidence bands and the Python sidecar remain PROPOSED. This entry is otherwise unchanged.

### DR-009 — Deployment target and cloud LLM provider
`PRODUCT` `PRIVACY` `TECHNICAL` · **OPEN** · 2026-10-26
- **Question:** MVP local-only vs. hosted demo; whether any cloud LLM provider is allowed and which (architecture proposal rev. 2, decisions D2/D3). Recommendation was local-only, Ollama by default, one opt-in cloud provider.
- **Why:** Affects auth scope, data egress and external-processing rights.
- **Sources:** [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) (session origin) · **Related:** DR-031, DR-010
- **Allowed:** — · **Not allowed:** sending any content to a cloud provider before decision
- **Risk if ignored:** unplanned data egress
- **Revisit if:** decided
- **Reviewer:** product owner · **Review trigger:** before LLM integration

### DR-010 — Commercial intent and tiers
`BUSINESS` `LICENSING` · **OPEN** · 2026-10-26
- **Question:** Whether and when RiseWise offers free, paid professional and enterprise tiers. The model is designed to support them; no commitment has been made.
- **Why:** Determines how NC / scholarly-only material can be used (DR-030).
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-P02 · **Related:** DR-029, DR-030
- **Allowed:** designing for multiple contexts · **Not allowed:** assuming commercial use of NC material
- **Risk if ignored:** licence breaches in a paid tier
- **Revisit if:** business plan is set
- **Reviewer:** product owner · **Review trigger:** before any hosted or paid offering

## Source model architecture

### DR-011 — Work → Edition → Source → SourceSnapshot → Passage
`ARCHITECTURE` `DATA` · **APPROVED** · 2026-10-26
- **Decision:** Five distinct levels; Acquisition/Manifest records how snapshots were obtained.
- **Why:** Exact provenance requires never collapsing work, printing, digital file, version and text.
- **Sources:** [ADR-0001](architecture/decisions/0001-work-edition-source-snapshot-passage.md) · **Related:** DR-012, DR-014
- **Allowed:** 0..* cardinalities (known work without edition/source) · **Not allowed:** a flat "document" model
- **Risk if ignored:** ambiguous citations
- **Revisit if:** schema design proves a level redundant (requires new ADR)
- **Reviewer:** — · **Review trigger:** schema design

### DR-012 — Locus is separate from Passage
`ARCHITECTURE` `DATA` · **APPROVED** · 2026-10-26
- **Decision:** A Locus is an address and holds no text; passages map to loci (EXACT / PARTIAL / SPLIT / MERGED).
- **Why:** Editions, translations and commentaries align without being merged.
- **Sources:** [ADR-0002](architecture/decisions/0002-locus-distinct-from-passage.md) · **Related:** DR-053
- **Allowed:** edition-specific schemes · **Not allowed:** storing text on a Locus
- **Risk if ignored:** lost variants
- **Revisit if:** DR-053 decisions require amendment
- **Reviewer:** — · **Review trigger:** schema design

### DR-013 — Translations and commentaries are separate works; commentary ≠ interpretation
`ARCHITECTURE` `SCHOLARLY` · **APPROVED** · 2026-10-26
- **Decision:** `TRANSLATION_OF` / `COMMENTARY_ON` relations between Works; Interpretation is an attributed, anchored reading (deferred to Tarka phase).
- **Why:** The model cannot cite a translation or commentary as the original.
- **Sources:** [ADR-0003](architecture/decisions/0003-translations-commentaries-are-separate-works.md) · **Related:** DR-019
- **Allowed:** sub-commentary chains · **Not allowed:** labelling translation/commentary passages as root text
- **Risk if ignored:** misattributed scholarship
- **Revisit if:** never without new ADR
- **Reviewer:** — · **Review trigger:** —

### DR-014 — Immutable, content-addressed snapshots
`ARCHITECTURE` `DATA` · **APPROVED** · 2026-10-26
- **Decision:** Snapshots, passages and annotations are immutable and SHA-256 hashed; reasoning cites passage id + hash + CorpusState; corrections are new snapshots; purges leave tombstones.
- **Why:** Reproducibility of reasoning results.
- **Sources:** [ADR-0004](architecture/decisions/0004-immutable-content-addressed-snapshots.md) · **Related:** DR-052
- **Allowed:** append-only revisions · **Not allowed:** in-place edits of cited content
- **Risk if ignored:** irreproducible results
- **Revisit if:** storage cost becomes prohibitive
- **Reviewer:** — · **Review trigger:** —

### DR-015 — Original text preserved where legally permitted
`ARCHITECTURE` `DATA` `LICENSING` · **APPROVED** · 2026-10-26
- **Decision:** Text stored exactly as received where the licence allows; normalisations are additive; accents are text; hash-only passages where storage is not allowed.
- **Why:** No silent loss of script, encoding or accent information.
- **Sources:** [ADR-0005](architecture/decisions/0005-preserve-original-text.md) · **Related:** DR-051
- **Allowed:** derived search/display forms · **Not allowed:** replacing the original; storing text without storage rights
- **Risk if ignored:** corrupted Vedic texts
- **Revisit if:** DR-051 is decided
- **Reviewer:** — · **Review trigger:** —
- **Amendment (2026-10-27):** "Exactly as received" applies to the acquired bytes (preserved and hashed); Passage `original` is the faithful decoded Unicode text, decoding recorded, undecodable material quarantined ([ADR-0021](architecture/decisions/0021-acquired-bytes-and-decoded-passage-text.md)).

### DR-016 — Provenance, licence, verification, authority and availability are separate
`ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** Five separate record types with separate histories; upstream provenance stored as claims; authority never inferred from popularity; licence evidence separate from provenance and verification.
- **Why:** Each answers a different question; conflation hides risk.
- **Sources:** [ADR-0008](architecture/decisions/0008-separate-provenance-authority-verification-licence-availability.md) · **Related:** DR-021, DR-025
- **Allowed:** showing all five independently · **Not allowed:** deriving one from another
- **Risk if ignored:** "we know where it came from" mistaken for "we may use it" or "it is reliable"
- **Revisit if:** never without new ADR
- **Reviewer:** — · **Review trigger:** —

### DR-017 — LLM output is never a source
`ARCHITECTURE` `PRODUCT` · **APPROVED** · 2026-10-26
- **Decision:** LLM output never becomes source content; LLM annotations/interpretations carry `origin: LLM` and are excluded as evidence; tool output is not evidence until verified.
- **Why:** Enforces DR-003 at the data layer.
- **Sources:** [ADR-0009](architecture/decisions/0009-llm-output-is-never-a-source.md) · **Related:** DR-003, DR-022
- **Allowed:** LLM-proposed items, labelled and excluded · **Not allowed:** LLM recollection as a substitute source
- **Risk if ignored:** fabricated evidence
- **Revisit if:** never
- **Reviewer:** — · **Review trigger:** —
- **Note (2026-11-28):** DR-078 clarifies that 'LLM interpretations' covers both LLM-authored readings and LLM-proposed extractions, and that `LLM_PROPOSED` is the Interpretation-specific expression of `origin: LLM`.

### DR-018 — No silent merging of editions
`ARCHITECTURE` `SCHOLARLY` · **APPROVED** · 2026-10-26
- **Decision:** Disagreeing passages at a locus are kept side by side; preferences are attributed AuthorityAssessments.
- **Why:** Edition differences are scholarly information.
- **Sources:** [ADR-0010](architecture/decisions/0010-no-silent-merging-no-substitution.md); [source-model.md](architecture/source-model.md) §22 case 5 · **Related:** DR-019
- **Allowed:** recorded preferences · **Not allowed:** canonical-text overwrite
- **Risk if ignored:** hidden variants
- **Revisit if:** never without new ADR
- **Reviewer:** — · **Review trigger:** —

### DR-019 — No substitution for requested source material
`ARCHITECTURE` `SCHOLARLY` · **APPROVED** · 2026-10-26
- **Decision:** When a requested work/edition/layer/recension is unavailable, the label and reason are passed on; no translation, commentary, other recension, unaccented text, unverified OCR, unclear-licence copy or LLM recollection may substitute.
- **Why:** Honest absence over confident substitution.
- **Sources:** [ADR-0010](architecture/decisions/0010-no-silent-merging-no-substitution.md) · **Related:** DR-013, DR-017
- **Allowed:** INSUFFICIENT_EVIDENCE outcomes · **Not allowed:** any substitution listed above
- **Risk if ignored:** misleading answers
- **Revisit if:** never without new ADR
- **Reviewer:** — · **Review trigger:** —

### DR-020 — Domain specifics via extensions; extension content is provisional
`ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** Core entities are domain-neutral; extensions declare schemes, layers, annotation schemas, rubrics, rules. Vedic schemes and layer names are provisional data, not architecture.
- **Why:** Multi-domain future; prevents uncertain scholarship from becoming architecture.
- **Sources:** [ADR-0011](architecture/decisions/0011-domain-specifics-via-extensions.md) · **Related:** DR-045, DR-057
- **Allowed:** versioned extension changes · **Not allowed:** Vedic structures in core entities
- **Risk if ignored:** core locked to one domain
- **Revisit if:** a domain cannot be expressed as an extension
- **Reviewer:** — · **Review trigger:** —

### DR-021 — Availability dimensions with derived labels
`ARCHITECTURE` `DATA` · **APPROVED** · 2026-10-26
- **Decision:** Store holding, origin, coverage and reason codes; compute access class per context; derive labels (LICENCE_PENDING, NOT_AVAILABLE, REFERENCE_ONLY, IMPORT_REQUIRED, SCAN_ONLY, PARTIAL, AVAILABLE); USER_SUPPLIED is an origin badge. Availability ≠ reliability.
- **Why:** "We don't have this source" represented honestly, with reasons.
- **Sources:** [ADR-0007](architecture/decisions/0007-access-classes-and-availability-dimensions.md); [C-001](CONFLICTS.md) (resolved) · **Related:** DR-016
- **Allowed:** new derived labels without migration · **Not allowed:** implying quality from availability
- **Risk if ignored:** false "available" signals
- **Revisit if:** UI research shows labels confuse users
- **Reviewer:** — · **Review trigger:** UI design

### DR-022 — Evidence-eligibility gate (G1–G5)
`ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** A passage may back evidence only if text held and hash verified (G1), rights permit the use in context (G2), workspace may see it (G3), layer matches the claim (G4), origin is not LLM (G5).
- **Why:** The single check that keeps unavailable, restricted or unverified material out of evidence.
- **Sources:** [source-model.md](architecture/source-model.md) §22 · **Related:** DR-017, DR-027, DR-028
- **Allowed:** usable ≠ authoritative (authority and verification still shown) · **Not allowed:** bypassing any gate
- **Risk if ignored:** restricted or fabricated material used as evidence
- **Revisit if:** Tarka design adds gates
- **Reviewer:** — · **Review trigger:** Tarka design

### DR-023 — Source-layer security controls
`SECURITY` · **APPROVED** · 2026-10-26
- **Decision:** Source text is untrusted data for LLMs (prompt injection); safe parsing (no XXE, size/archive limits, quarantine); Unicode safety flags; RightsDecision checked at every exit (API, export, display, snippets, embeddings, caches, external calls); append-only audit; tombstones.
- **Why:** Integrity and licence enforcement depend on these.
- **Sources:** [source-model.md](architecture/source-model.md) §19 · **Related:** DR-024, DR-031
- **Allowed:** — · **Not allowed:** any exit path that skips the rights check
- **Risk if ignored:** injection, leakage, tampering
- **Revisit if:** implementation begins (security review of design)
- **Reviewer:** security reviewer · **Review trigger:** before first importer or API is built

### DR-024 — Workspace isolation of private and internal content
`PRIVACY` `SECURITY` · **APPROVED** · 2026-10-26
- **Decision:** User-supplied and internal-only content is scoped to its workspace, never enters shared indexes, and is not sent to external processors without explicit user consent.
- **Why:** Protects users' private material and third-party rights.
- **Sources:** [source-model.md](architecture/source-model.md) §19, §7.1 (R6) · **Related:** DR-028
- **Allowed:** private use by the owner · **Not allowed:** cross-workspace visibility
- **Risk if ignored:** privacy and licence breaches
- **Revisit if:** team/shared workspaces are designed
- **Reviewer:** privacy/security reviewer · **Review trigger:** auth/workspace design

## Licensing

### DR-025 — Rights evaluated per use context
`LICENSING` `ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** Evidence-backed, append-only licence records; effective rights computed across the rights chain and evaluated per use context into a RightsDecision; five access classes.
- **Why:** Same material can be usable in one context and not another.
- **Sources:** [ADR-0006](architecture/decisions/0006-evidence-backed-licences-contextual-rights.md), [ADR-0012](architecture/decisions/0012-conservative-rights-policy-silence-is-not-permission.md) · **Related:** DR-026, DR-030
- **Allowed:** context-specific outcomes · **Not allowed:** a single global "usable" flag
- **Risk if ignored:** over- or under-use of licensed material
- **Revisit if:** never without new ADR
- **Reviewer:** — · **Review trigger:** —

### DR-026 — Silence in a licence is not permission
`LICENSING` · **APPROVED** · 2026-10-26
- **Decision:** Explicitly permitted → permitted (with conditions); explicitly prohibited → prohibited; silent/unknown → UNKNOWN, pending review; conflicts → more restrictive reading; undocumented upstream links → UNKNOWN. RiseWise never claims silence means permission. **RiseWise conservative product policy, not legal advice.**
- **Why:** Resolved C-009; decides whether any third-party text can be used.
- **Sources:** [ADR-0012](architecture/decisions/0012-conservative-rights-policy-silence-is-not-permission.md); [source-model.md](architecture/source-model.md) §7.1; [C-009](CONFLICTS.md) (resolved) · **Related:** DR-027, DR-033
- **Allowed:** using explicitly permitted uses · **Not allowed:** inferring permission from silence or free accessibility
- **Risk if ignored:** licence breaches
- **Revisit if:** legal review recommends a different policy
- **Reviewer:** legal (optional, policy is conservative) · **Review trigger:** before any hosted or paid offering

### DR-027 — Unknown rights block shared/public evidence
`LICENSING` · **APPROVED** · 2026-10-26
- **Decision:** A source with unresolved rights for a use must not become shared or public evidence. Rights are resolved only when every chain link has evidence and the licence record is reviewed.
- **Why:** Implements DR-026 at the evidence gate (G2).
- **Sources:** [ADR-0012](architecture/decisions/0012-conservative-rights-policy-silence-is-not-permission.md) (R5) · **Related:** DR-022, DR-032
- **Allowed:** private USER_SUPPLIED use (DR-028) · **Not allowed:** shared evidence from LICENCE_PENDING sources
- **Risk if ignored:** restricted material published via answers
- **Revisit if:** never relaxed without product-owner decision
- **Reviewer:** — · **Review trigger:** —

### DR-028 — Private USER_SUPPLIED pathway
`LICENSING` `PRIVACY` `PRODUCT` · **APPROVED** · 2026-10-26
- **Decision:** A user may import their own legitimately obtained source privately: INTERNAL_USE_ONLY in their workspace, licence UNVERIFIED (user attestation), always labelled, never shared/redistributed/externally processed without consent; promotion to shared corpus only via curator review.
- **Why:** Keeps restricted material usable for its lawful holder without RiseWise redistributing it.
- **Sources:** [ADR-0012](architecture/decisions/0012-conservative-rights-policy-silence-is-not-permission.md) (R6); [source-model.md](architecture/source-model.md) §17, §22 case 4 · **Related:** DR-024
- **Allowed:** private evidence in the owner's workspace · **Not allowed:** treating user attestation as verified licence
- **Risk if ignored:** RiseWise redistributing users' licensed material
- **Revisit if:** terms of service are drafted (user warranties)
- **Reviewer:** legal · **Review trigger:** before public launch

### DR-029 — Conservative default for NC / scholarly-only material
`LICENSING` · **TEMPORARY** · 2026-10-26
- **Decision:** Until the tier policy is decided, NC and scholarly-only material is USER_IMPORT_ONLY in every hosted or paid context.
- **Why:** Safe placeholder while DR-030 is open.
- **Sources:** [ADR-0006](architecture/decisions/0006-evidence-backed-licences-contextual-rights.md); [source-model.md](architecture/source-model.md) §7 · **Related:** DR-030, DR-010
- **Allowed:** local/private use via import · **Not allowed:** hosted or paid redistribution of NC material
- **Risk if ignored:** commercial use of NC material
- **Revisit if:** DR-030 is decided
- **Reviewer:** legal · **Review trigger:** DR-030 decision

### DR-030 — Rights policy per tier, required uses per context, excerpt limits
`LEGAL` `LICENSING` `BUSINESS` · **REVIEW_REQUIRED** · 2026-10-26
- **Question:** How NC, share-alike and scholarly-only licences map to each use context; which uses each context requires; maximum excerpt length for non-redistributable text.
- **Why:** Configures the rights policy; affects every tier.
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-L01, OQ-L03, OQ-L15 · **Related:** DR-029, DR-010
- **Allowed:** conservative default (DR-029) · **Not allowed:** choosing a mapping without legal review
- **Risk if ignored:** licence breaches at scale
- **Revisit if:** legal advice received
- **Reviewer:** legal + product owner · **Review trigger:** before any hosted or paid offering

### DR-031 — Sending non-open text to external processors
`LEGAL` `LICENSING` `PRIVACY` · **REVIEW_REQUIRED** · 2026-10-26
- **Question:** Whether text from non-open sources may be sent to cloud LLM or embedding services. Proposed default: only REDISTRIBUTABLE content, unless the licence explicitly allows it.
- **Why:** An external call may itself be a redistribution.
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-L02; [source-model.md](architecture/source-model.md) §19 · **Related:** DR-009, DR-023
- **Allowed:** local processing · **Not allowed:** external processing of non-REDISTRIBUTABLE text before decision
- **Risk if ignored:** licence breach and data egress
- **Revisit if:** legal advice received or DR-009 decided
- **Reviewer:** legal · **Review trigger:** before LLM integration

### DR-032 — Who may verify licences
`LICENSING` `OPERATIONAL` · **OPEN** · 2026-10-26
- **Question:** Who may set CURATOR_VERIFIED / LEGAL_REVIEWED and what evidence is required.
- **Why:** Rights resolution (DR-027) depends on it.
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-L04 · **Related:** DR-027
- **Allowed:** — · **Not allowed:** marking licences verified without a defined reviewer role
- **Risk if ignored:** unaccountable licence approvals
- **Revisit if:** governance roles are defined
- **Reviewer:** product owner · **Review trigger:** before any licence is marked resolved

### DR-033 — Current third-party Vedic examples are LICENCE_PENDING
`LICENSING` `DATA` · **BLOCKED** · 2026-10-26
- **Finding:** Under DR-026, every VedaWeb Ṛgveda layer (incl. the CC BY 4.0 Zurich morphology) and the Sanskrit Library Taittirīya Saṃhitā are LICENCE_PENDING for shared/public use. No third-party Vedic text is shared evidence today.
- **Why:** Vedic MVP depth depends on clearing these chains.
- **Sources:** [source-model.md](architecture/source-model.md) §22.6; examples [01](architecture/source-model-examples/01-rigveda-passage.yaml), [02](architecture/source-model-examples/02-taittiriya-samhita-passage.yaml) · **Related:** DR-034, DR-035
- **Allowed:** private USER_SUPPLIED copies · **Not allowed:** shared/public evidence from these sources
- **Risk if ignored:** licence breach; or, if forgotten, an MVP with no usable Vedic text
- **Revisit if:** any rights chain is resolved
- **Reviewer:** product owner (correspondence), legal · **Review trigger:** responses to DR-034/DR-035

### DR-034 — VedaWeb licensing chain
`LICENSING` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** VedaWeb states CC licences per layer [V], but upstream links (van Nooten–Holland/UT Austin notice "research, not commercial" [S]; GRETIL/Sansknet input; Lubotsky; Zurich annotation) have undocumented or narrower terms; translation layers (Griffith 1890, Geldner HOS 2003) have unverified underlying rights.
- **Why:** Blocks all VedaWeb layers (DR-033).
- **Sources:** [C-004](CONFLICTS.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-L09, OQ-L14 · **Related:** DR-033
- **Allowed:** recording statements as licence evidence · **Not allowed:** assuming VedaWeb's licence covers upstream rights
- **Risk if ignored:** relying on a grant the provider may not have been able to give
- **Revisit if:** VedaWeb or upstream holders clarify in writing
- **Reviewer:** legal; curator · **Review trigger:** clarification received

### DR-035 — Sanskrit Library / TITUS licensing relationship
`LICENSING` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Sanskrit Library offers its TITUS-derived TS under CC BY-NC-SA 3.0 [S]; TITUS terms allow scholarly use, prohibit commercial use and are silent on redistribution [S]; GRETIL lists the TITUS TS as restricted [S].
- **Why:** The only licence-clear-looking structured TS found is blocked.
- **Sources:** [C-006](CONFLICTS.md); OQ-L10 · **Related:** DR-033
- **Allowed:** — · **Not allowed:** shared use until clarified
- **Risk if ignored:** redistribution beyond upstream terms
- **Revisit if:** written confirmation from Sanskrit Library and/or TITUS
- **Reviewer:** legal; curator · **Review trigger:** clarification received

### DR-036 — DCS licence discrepancy and upstream editions
`LICENSING` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Website states CC BY 3.0, repository CC BY 4.0 [S]; base texts come from various upstream editions with undocumented terms.
- **Why:** DCS was a candidate openly licensed linguistic layer; currently LICENCE_PENDING.
- **Sources:** [C-005](CONFLICTS.md); OQ-L13 · **Related:** DR-033
- **Allowed:** recording both statements (DISPUTED) · **Not allowed:** treating DCS as REDISTRIBUTABLE
- **Risk if ignored:** relying on an unconfirmed licence version and upstream rights
- **Revisit if:** maintainer confirms
- **Reviewer:** curator; legal · **Review trigger:** confirmation received

### DR-037 — ashtadhyayi.com permission and provenance
`LICENSING` `SCHOLARLY` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** README: "free to use … provided that appropriate credits are mentioned" [V]; no formal licence; source editions of commentaries undocumented.
- **Why:** Richest grammar/commentary source (Pāṇini, Siddhānta Kaumudī) is LICENCE_PENDING and lacks edition provenance.
- **Sources:** [C-008](CONFLICTS.md); OQ-L11; example [03](architecture/source-model-examples/03-panini-rule.yaml) · **Related:** DR-041
- **Allowed:** — · **Not allowed:** ingestion or evidence use before written permission and edition provenance
- **Risk if ignored:** licence breach; unverifiable edition basis
- **Revisit if:** written permission and edition list obtained
- **Reviewer:** legal; Sanskrit expert (editions) · **Review trigger:** response received

### DR-038 — GRETIL per-file licences
`LICENSING` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Collection licence reported CC BY-NC-SA 4.0 [S]; individual file headers decide; GRETIL is also an upstream link for VedaWeb layers.
- **Why:** Affects GRETIL directly and VedaWeb indirectly.
- **Sources:** OQ-L07 · **Related:** DR-034
- **Allowed:** — · **Not allowed:** assuming collection-level terms per file
- **Risk if ignored:** per-file restrictions missed
- **Revisit if:** files of interest are checked
- **Reviewer:** curator · **Review trigger:** before any GRETIL-derived source is used

### DR-039 — Ambuda licence metadata and coverage
`LICENSING` `DATA` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Permissive/public-domain intent stated, but per-text licence fields missing [S]; Vedic and grammar coverage unconfirmed.
- **Why:** Potential future licence-clear source; currently LICENCE_PENDING.
- **Sources:** [C-007](CONFLICTS.md); OQ-V14 · **Related:** DR-043
- **Allowed:** — · **Not allowed:** treating Ambuda texts as public domain without per-text evidence
- **Risk if ignored:** relying on intent, not licence
- **Revisit if:** per-text licences published or confirmed
- **Reviewer:** curator · **Review trigger:** before any Ambuda text is used

### DR-040 — Tool and dictionary licences (Vidyut, Sanskrit Heritage, Cologne)
`LICENSING` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Vidyut code MIT [V], data-bundle licence unstated; Sanskrit Heritage data LGPLLR [S]; Cologne dictionaries CC BY-SA 4.0 at repository level [V], per-dictionary terms unconfirmed.
- **Why:** Linguistic layers and definitions depend on them; share-alike obligations.
- **Sources:** OQ-L13 · **Related:** DR-043
- **Allowed:** — · **Not allowed:** bundling their data before confirmation
- **Risk if ignored:** unmet share-alike or attribution obligations
- **Revisit if:** confirmed
- **Reviewer:** curator; legal · **Review trigger:** before integration

### DR-041 — Owner of permission correspondence
`OPERATIONAL` `LICENSING` · **OPEN** · 2026-10-26
- **Question:** Who sends permission/clarification requests to VedaWeb, Sanskrit Library/TITUS, ashtadhyayi.com, DCS (drafts can be prepared on request).
- **Why:** DR-033–DR-037 cannot progress without it.
- **Sources:** OQ-P03 · **Related:** DR-033–DR-037
- **Allowed:** preparing drafts · **Not allowed:** contacting third parties without product-owner approval
- **Risk if ignored:** Vedic sources stay blocked indefinitely
- **Revisit if:** owner assigned
- **Reviewer:** product owner · **Review trigger:** now (long lead time)

### DR-042 — Code licence
`LICENSING` `BUSINESS` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28):** RiseWise application code is licensed under the **Apache License 2.0** (`Apache-2.0`), recorded in the repository `LICENSE` file.
- **Why:** Needed before code is committed to a public repository.
- **Not decided:** the licence of RiseWise's first-party corpus, annotations and other non-code content (DR-043, OQ-L05); third-party source texts keep their own licences (DR-025 … DR-027); contributor agreements; per-file headers.
- **Sources:** product-owner approval (session, 2026-11-28); OQ-L06 · **Related:** DR-043, DR-080
- **Allowed:** publishing RiseWise application code under Apache-2.0 · **Not allowed:** reading this decision as licensing any corpus, source text, annotation or dataset; relicensing third-party material
- **Risk if ignored:** unclear reuse terms for contributors and users
- **Revisit if:** commercial, hosting or contribution decisions (DR-010) call for a different code licence
- **Reviewer:** product owner · **Review trigger:** —
- **History:** opened 2026-10-26 as OPEN — "Licence for RiseWise code (Apache-2.0 recommended; AGPL-3.0 alternative)." Review trigger was "before first code commit".

### DR-043 — First-party corpus strategy and licence
`PRODUCT` `DATA` `LICENSING` · **OPEN** · 2026-10-26
- **Question:** Whether and how RiseWise builds its own redistributable corpus (e.g. verified transcriptions of public-domain editions), and under which licence (OQ-L05); whether to transcribe SCAN_ONLY commentaries.
- **Why:** Long-term path out of third-party licence dependence (DR-033).
- **Sources:** [source-model.md](architecture/source-model.md) §18; OQ-L05 · **Related:** DR-044, DR-047, DR-048
- **Allowed:** design support (FIRST_PARTY origin) · **Not allowed:** starting transcription before DR-044 review
- **Risk if ignored:** permanent dependence on blocked sources
- **Revisit if:** product owner decides
- **Reviewer:** product owner · **Review trigger:** after MVP source model is implemented

### DR-044 — Edition rights for public-domain transcription
`LEGAL` · **REVIEW_REQUIRED** · 2026-10-26
- **Question:** Which public-domain printed editions are legally free to transcribe, given possible protection of scholarly/critical editions in some jurisdictions (e.g. German law [K]).
- **Why:** Precondition for DR-043.
- **Sources:** OQ-L08 · **Related:** DR-043
- **Allowed:** — · **Not allowed:** treating an old print as free to transcribe without review
- **Risk if ignored:** infringing edition rights
- **Revisit if:** legal advice received
- **Reviewer:** legal · **Review trigger:** before any first-party transcription

## Scholarly and research

### DR-045 — Vedic citation conventions are not frozen
`SCHOLARLY` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** `rv.aas` [K], `ts.kpa` lowest unit [K], `sk.num` edition-specific numbering [K], SK `REARRANGEMENT_OF` relation [K], Kṛṣṇa Yajurveda grouping are provisional.
- **Why:** Wrong schemes would mis-address passages.
- **Sources:** [ADR-0011](architecture/decisions/0011-domain-specifics-via-extensions.md); OQ-V02–V05, OQ-V09 · **Related:** DR-020, DR-053
- **Allowed:** provisional, versioned scheme definitions · **Not allowed:** freezing them as architecture or presenting them as established
- **Risk if ignored:** systematic citation errors
- **Revisit if:** expert confirms
- **Reviewer:** Sanskrit/Vedic expert · **Review trigger:** before Vedic extension implementation

### DR-046 — Unverified Vedic bibliographic and encoding facts
`SCHOLARLY` `RESEARCH` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** Śākala recension [S]; accent presence/encoding in VedaWeb and Sanskrit Library files [K]; edition dates and derivation chains [S]; Keith and Böhtlingk editions [K]; padapāṭha in SL TS (unknown); DCS/Ambuda coverage [K]; Cologne dictionary list [K].
- **Why:** These appear in examples; none may be used as truth.
- **Sources:** OQ-V01, OQ-V07, OQ-V08, OQ-V10–V15 · **Related:** DR-050
- **Allowed:** use with tags as hypotheses · **Not allowed:** copying into fixtures, UI or code as facts
- **Risk if ignored:** invented scholarship
- **Revisit if:** verified against primary sources/expert
- **Reviewer:** Sanskrit expert; curator · **Review trigger:** before any fixture or UI uses them

### DR-047 — Traditional commentaries largely unavailable as verified text
`DATA` `SCHOLARLY` · **OPEN** · 2026-10-26
- **Finding:** No licence-clear verified digital text found for Sāyaṇa (RV, TS) or Bhaṭṭa Bhāskara (TS); the Mysore Bhaṭṭa Bhāskara edition is incomplete (kāṇḍa 4 commentary missing; vols 6–7 not published [S]). They are SCAN_ONLY / NOT_AVAILABLE.
- **Why:** "We don't have this" is a key finding for the commentary layer of the Vedic model.
- **Sources:** corpus research (session); example [02](architecture/source-model-examples/02-taittiriya-samhita-passage.yaml) · **Related:** DR-043, DR-019
- **Allowed:** linking scans; NOT_AVAILABLE labels · **Not allowed:** OCR or LLM text as commentary evidence
- **Risk if ignored:** commentary claims without source text
- **Revisit if:** a licensed transcription is found or created
- **Reviewer:** Sanskrit expert · **Review trigger:** DR-043 decision

### DR-048 — Expert reviewer availability
`SCHOLARLY` `OPERATIONAL` · **OPEN** · 2026-10-26
- **Question:** Is a Sanskritist available for collation, scheme confirmation and Vedic golden cases?
- **Why:** DR-045, DR-046, DR-051 and Vedic evaluation depend on it; RiseWise will not write expected answers from model memory.
- **Sources:** OQ-P01 · **Related:** DR-045, DR-046, DR-051
- **Allowed:** structural (non-scholarly) Vedic checks · **Not allowed:** scholarly-accuracy tests without expert input
- **Risk if ignored:** unverified scholarship ships
- **Revisit if:** expert engaged
- **Reviewer:** product owner · **Review trigger:** before Vedic extension implementation

### DR-049 — Vedic authority rubric
`SCHOLARLY` · **OPEN** · 2026-10-26
- **Question:** Tiers and purposes for authority assessments in the Vedic domain (provisional list in source-model.md §11g).
- **Why:** Authority must be justified per purpose.
- **Sources:** OQ-V06 · **Related:** DR-016, DR-048
- **Allowed:** UNASSESSED default · **Not allowed:** authority inferred from popularity
- **Risk if ignored:** arbitrary weighting of sources
- **Revisit if:** expert input
- **Reviewer:** Sanskrit expert · **Review trigger:** before authority assessments are recorded
- **Note (2026-10-27):** The provisional tier `ROOT_TEXT_EDITION` overlaps with the DR-057 ROOT_TEXT designation (it names a text role, not a degree of authority). Retained, not renamed; its rename or removal is decided here ([ADR-0020](architecture/decisions/0020-root-text-designation.md)).

### DR-050 — Corpus research was partly indirect
`RESEARCH` · **REVIEW_REQUIRED** · 2026-10-26
- **Finding:** GRETIL, TITUS, Ambuda, Sanskrit Library and Zenodo could not be opened directly during research (session network restrictions); findings from them are [S] search summaries. Nothing was downloaded.
- **Why:** Licence and coverage conclusions rest partly on secondary summaries.
- **Sources:** corpus research (session); tag legend in [source-model.md](architecture/source-model.md) · **Related:** DR-034–DR-040, DR-046
- **Allowed:** using [S] findings as leads · **Not allowed:** acting on [S] findings as verified
- **Risk if ignored:** decisions based on misread summaries
- **Revisit if:** a verification pass reads primary pages and sample files
- **Reviewer:** curator · **Review trigger:** before any source is approved for acquisition

## Technical and data (pre-schema)

### DR-051 — Vedic Unicode and accent handling
`TECHNICAL` `SCHOLARLY` · **REVIEW_REQUIRED** · 2026-10-26
- **Question:** Working-copy normalisation (NFC or none) given canonical reordering of combining accent marks; raw original stays the reference.
- **Why:** Accents are scholarly content.
- **Sources:** OQ-E03; [ADR-0005](architecture/decisions/0005-preserve-original-text.md) · **Related:** DR-015, DR-052
- **Allowed:** raw-original storage · **Not allowed:** destructive normalisation
- **Risk if ignored:** silent accent corruption; offset mismatches
- **Revisit if:** expert + engineering decision
- **Reviewer:** Sanskrit expert + engineering · **Review trigger:** schema design (affects DR-052)
- **Note (2026-10-27):** Offsets no longer depend on this policy (DR-052 uses the stored `original`), but the working-copy normalisation policy remains open.

### DR-052 — Evidence span offsets
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** Evidence spans use Unicode scalar-value (code-point) offsets, zero-based and half-open `[start,end)`, over the exact stored `original` Passage text. Normalised/search text is never the coordinate system. `quotedTextHash` verifies the span; `contentHash` verifies the passage. Spans never split invalid Unicode sequences. Reconciled with ADR-0005 by ADR-0021: acquired bytes are preserved and hashed; `original` is decoded Unicode with the decoding recorded; undecodable material is quarantined, never replaced. Unicode offsets are not byte offsets.
- **Why:** Anchors must be re-verifiable and are costly to migrate.
- **Sources:** [ADR-0015](architecture/decisions/0015-evidence-span-offsets.md); [ADR-0021](architecture/decisions/0021-acquired-bytes-and-decoded-passage-text.md) · **Related:** DR-014, DR-015, DR-051, DR-064
- **Allowed:** evidence anchors in the approved coordinate system · **Not allowed:** byte offsets, grapheme offsets or normalised-text offsets; U+FFFD substitution in citable text
- **Risk if ignored:** anchors that cannot be re-verified
- **Revisit if:** a script or source requires a different unit (new decision required)
- **Reviewer:** — · **Review trigger:** —
- **History:** opened 2026-10-26 as "Evidence span offsets and passage granularity" (OQ-E02, OQ-E08). Passage granularity and cross-passage spans were not part of the approval and moved to DR-064 (OPEN).

### DR-053 — Citation-scheme scope and locus mappings
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** Every CitationScheme declares scope `WORK` or `EDITION`; a Locus belongs to its scheme's scope. Work-scoped loci support cross-edition addressing only where genuinely valid; edition-scoped loci preserve edition numbering. Locus mappings are not automatically required; they exist only where established and are explicit, typed and provenance-bearing (a constrained Relation `LOCUS_MAPS_TO` with type, basis and provenance). Never inferred from matching or sequential numbers. A Locus is an address; a Passage is evidence.
- **Why:** Edition numberings differ; inferred correspondences would mis-cite.
- **Sources:** [ADR-0016](architecture/decisions/0016-citation-scheme-scope-and-locus-mappings.md) (amends [ADR-0002](architecture/decisions/0002-locus-distinct-from-passage.md)); [C-012](CONFLICTS.md) · **Related:** DR-012, DR-045
- **Allowed:** recording unresolved suspected correspondences as notes · **Not allowed:** mappings without basis or provenance; mappings from numbering alone
- **Risk if ignored:** systematic mis-citation across editions
- **Revisit if:** schema design needs a different mapping representation
- **Reviewer:** — (scheme scopes still need expert confirmation, DR-045) · **Review trigger:** —
- **History:** opened 2026-10-26 as "Citation-scheme mapping and locus scope" (OQ-E04, OQ-E05).

### DR-054 — Identifier scheme
`TECHNICAL` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** Every persisted entity has an immutable opaque primary ID (MVP: ULID). Human-readable keys may exist as separate scoped aliases and are never identity. Content hashes identify immutable content and are distinct from entity IDs. Citation/locus identifiers are governed by their CitationScheme and never embedded in primary IDs. IDs are never reused.
- **Why:** Identifiers are referenced everywhere.
- **Sources:** [ADR-0017](architecture/decisions/0017-identifier-scheme.md) · **Related:** DR-008, DR-062
- **Allowed:** readable aliases, clearly labelled · **Not allowed:** aliases or locus strings as identity; ID reuse
- **Risk if ignored:** unstable or overloaded identifiers
- **Revisit if:** ULID proves unsuitable (format change needs a new decision)
- **Reviewer:** — · **Review trigger:** —
- **History:** opened 2026-10-26 as an OPEN question (OQ-E01); the "both" proposal is what was approved, with ULID chosen.

### DR-055 — SourceSnapshot granularity
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** A SourceSnapshot is the immutable version boundary for citable source content. A Source may have multiple snapshots; every Passage belongs to exactly one. Snapshots have a deterministic content hash. Changed citable content creates a new snapshot; metadata-only changes do not. Reasoning runs are traceable to the exact snapshot/content used.
- **Why:** Reproducibility and per-layer licensing.
- **Sources:** [ADR-0018](architecture/decisions/0018-sourcesnapshot-granularity.md) (refines [ADR-0004](architecture/decisions/0004-immutable-content-addressed-snapshots.md)) · **Related:** DR-011, DR-014
- **Allowed:** one Acquisition producing snapshots for several Sources · **Not allowed:** modifying a snapshot; new textual snapshots for metadata-only changes
- **Risk if ignored:** irreproducible reasoning
- **Revisit if:** schema design defines the canonical serialisation for hashing
- **Reviewer:** — · **Review trigger:** —
- **History:** recorded 2026-10-26 as PROPOSED ("one SourceSnapshot per Source under a shared Acquisition", OQ-E09).

### DR-056 — Annotation alignment
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** Annotations are separate, versioned objects that never modify SourceSnapshot or Passage content. They may target passages, exact spans (DR-052 coordinates), structural units or other annotations, and every reference is bound to a specific SourceSnapshot and Passage. Cross-text alignments (e.g. Sanskrit ↔ translation/commentary) are explicit, typed and provenance-bearing, never inferred from position. Content changes never silently migrate annotations. LLM-generated annotations remain proposals unless independently verified.
- **Why:** Analysis must stay attached to the exact text it describes.
- **Sources:** [ADR-0019](architecture/decisions/0019-annotation-alignment.md) · **Related:** DR-017, DR-022, DR-065
- **Allowed:** explicit, recorded re-targeting as a new annotation version · **Not allowed:** silent migration; positional alignment; LLM annotations as evidence without verification
- **Risk if ignored:** misaligned or unvetted linguistic evidence
- **Revisit if:** —
- **Reviewer:** — · **Review trigger:** —
- **History:** opened 2026-10-26 as "Annotation alignment and dataset evidence eligibility" (OQ-E06, OQ-E10). Human-curated dataset evidence eligibility was not part of the approval and moved to DR-065 (OPEN).

### DR-057 — ROOT_TEXT designation
`TECHNICAL` `DATA` `SCHOLARLY` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** `ROOT_TEXT` is an explicit, reviewed source-role designation for the authoritative textual layer of a specified Work or Edition context. Never inferred from language, origin, OCR, website labels, agreement with another source or LLM generation. Multiple legitimate representations across editions/recensions stay distinct. Derived representations (translation, commentary, transliteration, normalised text, OCR, reconstruction) never silently replace it. Vedic accents are textual content. Represented as a constrained Relation `DESIGNATED_ROOT_TEXT_FOR` with reviewer provenance — distinct from layer type and from authority assessment.
- **Why:** Prevents unreviewed text being treated as authoritative.
- **Sources:** [ADR-0020](architecture/decisions/0020-root-text-designation.md); [C-011](CONFLICTS.md) · **Related:** DR-020, DR-048, DR-049, DR-066
- **Allowed:** designations made through review · **Not allowed:** `ROOT_TEXT` as a layer type; inferred designations; reading the `ROOT_TEXT_EDITION` authority tier as a designation
- **Risk if ignored:** unreviewed or derived text cited as the authoritative text
- **Revisit if:** —
- **Reviewer:** Sanskrit expert for each Vedic designation · **Review trigger:** each designation
- **History:** opened 2026-10-26 as "Root-text layer for non-Vedic śāstra works" (OQ-E07). The remaining question — which layer type non-Vedic base texts use — moved to DR-066 (OPEN). `ROOT_TEXT_EDITION` tier naming moved to DR-049.

### DR-058 — "EVIDENCE" as epistemic kind and as entity
`PRODUCT` `ARCHITECTURE` · **RESOLVED** · 2026-10-26 (resolved 2026-11-03 by DR-074)
- **Question:** How the epistemic kind EVIDENCE relates to the EvidenceAnchor/evidence link.
- **Why:** Affects how users read "known vs inferred".
- **Sources:** [C-002](CONFLICTS.md) · **Related:** DR-003
- **Allowed:** source model provides EvidenceAnchor only · **Not allowed:** defining Tarka evidence semantics ad hoc
- **Risk if ignored:** inconsistent labelling in Tarka
- **Revisit if:** Tarka design
- **Reviewer:** product owner · **Review trigger:** before Tarka schema work
- **Resolution (2026-11-03):** Resolved at the semantic level by [DR-074](#dr-074--evidence-is-an-asserted-epistemic-kind-distinct-from-grounding-evidence-relationships-and-status) ([ADR-0030](architecture/decisions/0030-evidence-is-an-asserted-epistemic-kind.md)): `EVIDENCE` is an asserted epistemic kind for a proposition that reports or represents what a source says or contains; its grounding (source/provenance structures and EvidenceAnchor) and its relationship to a claim are represented separately; supporting/contradicting polarity belongs to the evidence-to-claim relationship, not to the EvidenceAnchor. The original status (OPEN) and question above are retained as history. **Still open (not resolved by this entry):** the exact representation of the evidence-to-claim relationship and of grounding (entity form, cardinality, polarity values) — a Tarka architecture (GAP-1) decision recorded as not decided in DR-074.

### DR-059 — Terminology: Source, Manifest, Version
`ARCHITECTURE` · **RESOLVED** · 2026-10-26
- **Decision:** Source = concrete representation of an Edition; Version = SourceSnapshot plus append-only revisions; Manifest embedded in Acquisition.
- **Why:** Shared vocabulary.
- **Sources:** [C-003](CONFLICTS.md) (resolved); [source-model.md](architecture/source-model.md) §3 · **Related:** DR-011
- **Allowed:** loose "source" in UI copy · **Not allowed:** other meanings in APIs/schemas
- **Risk if ignored:** ambiguous APIs
- **Revisit if:** schema naming review
- **Reviewer:** — · **Review trigger:** —

### DR-060 — Target user, primary job and MVP specialization
`PRODUCT` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):**
  - **Primary user/persona — Evidence-driven Researcher:** a researcher who needs to investigate a question using traceable evidence and produce a defensible, challengeable conclusion.
  - **Primary job:** investigate a question using traceable evidence and produce a defensible, challengeable conclusion with explicit provenance, assumptions, contradictions and uncertainty — mapping to the Tarka reasoning chain (Question → Claims → Evidence → Sources → Arguments → Counterarguments → Assumptions → Inferences → Contradictions → Uncertainty → Conclusion → Provenance).
  - **Primary MVP specialization:** Vedic/Sanskrit Researcher/Scholar — the first deeply supported research context, not a restriction on the Tarka engine and not the universal primary user.
  - **Secondary MVP pathway:** a researcher working with their own legitimately obtained sources (the approved `USER_SUPPLIED` route, DR-028).
  - **Model:** RiseWise → Evidence-driven Researcher → research context (Vedic/Sanskrit — primary MVP specialization; own sources — secondary MVP pathway). Tarka remains the structured reasoning capability inside RiseWise.
  - **Positioning (product definition, not marketing copy):** RiseWise — a provenance-first research and reasoning platform; Tarka — the structured reasoning capability inside RiseWise. The prototype-era line "A provenance-first AI reasoning engine for defensible decisions" is retired as the product definition. Final marketing copy is not decided.
  - **Scope:** individual researcher first; institutional/team use is later, not MVP. Private `USER_SUPPLIED` sources are acceptable as an MVP pathway. Students/learners are not an MVP persona (future support is not prohibited). Decision-makers are not a separate primary persona; the retired prototype framing does not determine product identity.
- **Why:** Evaluation cases, UI and MVP priorities depend on who RiseWise serves.
- **Sources:** product-owner approval (session, 2026-10-27); [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) PR-013 · **Related:** DR-001, DR-002, DR-004, DR-028, DR-033, DR-061, DR-063
- **Allowed:** designing MVP work around the evidence-driven researcher with the two research contexts above · **Not allowed:** treating Vedic scholars as the only user; adding decision-makers or students as MVP personas; inventing a marketing tagline as an approved decision; reading this as a decision on DR-061 (GENERAL scope), DR-009 (deployment) or DR-010 (commercial intent)
- **Risk if ignored:** features built for an imagined user; the retired prototype framing redefining the product
- **Revisit if:** institutional/team use or learners are brought into scope; the Vedic corpus remains unusable for shared evidence (DR-033)
- **Reviewer:** product owner · **Review trigger:** before Tarka or UI design
- **History:** opened 2026-10-26 as "Target users, personas and use cases undefined" (OPEN) — "No target users, personas or primary use cases have been defined. Identified while writing PRODUCT_REQUIREMENTS.md."

### DR-061 — GENERAL domain
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** GENERAL is a structural, domain-neutral baseline extension of RiseWise/Tarka. It applies generic source, citation, provenance and reasoning behaviour to material that does not require specialised domain rules. For the MVP, GENERAL operates over legitimately supplied user sources. GENERAL is not a topical catch-all, a general-knowledge model, or the historical decision-analysis system. Live open-web retrieval and a curated GENERAL corpus are outside the MVP unless separately approved. `USER_SUPPLIED` is a domain-neutral source/rights route and may be used by both GENERAL and specialised domains such as VEDIC_SANSKRIT.
- **Scope interpretation:**
  - GENERAL is structural, not topical; it is not "everything that is not Vedic".
  - MVP source scope: legitimately supplied user sources. `USER_SUPPLIED` is a source/rights route, not a domain, and may serve both GENERAL and VEDIC_SANSKRIT.
  - Tarka's domain-neutral core rules apply; LLM/model knowledge cannot become supported evidence merely because a question is in GENERAL.
  - Live open-web retrieval is outside the MVP; captured web pages are also outside the MVP unless separately approved.
  - A curated GENERAL corpus is outside the MVP; its strategy remains with DR-043.
  - The historical RITA decision-analysis prototype is not part of GENERAL.
  - MVP includes baseline GENERAL evaluation focused on generic reasoning, provenance and evidence behaviour, without a separate subject-matter expert role.
- **Not resolved or changed by this decision (each keeps its current status):** DR-009 (deployment), DR-010 (commercial intent), DR-030 (tier/source rights), DR-031 (external processing), DR-023 (safe import controls), DR-024 (workspace isolation), DR-043 (first-party corpus), DR-064 (passage granularity), document ingestion and supported formats, detailed web-capture policy beyond the MVP exclusion, detailed GENERAL evaluation design.
- **Why:** Determines what the GENERAL extension must support and prevents an unbounded domain.
- **Sources:** product-owner approval (session, 2026-10-27); [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) PR-120, PR-121, PR-122, PR-213, PR-214; [source-model.md](architecture/source-model.md) §12; [ADR-0011](architecture/decisions/0011-domain-specifics-via-extensions.md) · **Related:** DR-004, DR-020, DR-028, DR-043, DR-060, DR-063
- **Allowed:** GENERAL reasoning over legitimately supplied user sources under core rules · **Not allowed:** treating GENERAL as a topical catch-all or general-knowledge model; live web retrieval, captured web pages or a curated GENERAL corpus in the MVP without separate approval; equating `USER_SUPPLIED` with GENERAL
- **Risk if ignored:** GENERAL becomes an empty or unbounded domain
- **Revisit if:** web retrieval/capture or a curated corpus is proposed; DR-043 is decided
- **Reviewer:** product owner · **Review trigger:** before GENERAL extension design
- **History:** opened 2026-10-26 as "GENERAL domain scope undefined" (OPEN) — "GENERAL is an approved MVP domain, but its scope (question types, source types, any curated corpus) is undefined; 'user-supplied sources only' is a Claude proposal, not approved."

### DR-062 — Schema technology: TypeScript + Zod (only)
`TECHNICAL` `ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** TypeScript is the definition language and Zod the runtime validation library for RiseWise domain models and validation schemas.
- **Why:** Step 2 (schema definitions validated by tests) needs both; removes the blocker identified in DR-008.
- **Sources:** [ADR-0013](architecture/decisions/0013-typescript-and-zod-for-domain-models.md); product-owner approval (session) · **Related:** DR-008, DR-007
- **Allowed:** writing domain-model types and Zod schemas once Step 2 is authorised · **Not allowed:** treating any other stack item as approved — React/Vite, Fastify, SQLite, PostgreSQL, Ollama, cloud LLM providers, embeddings, search, authentication, deployment platform, billing/tiers, monorepo/ORM/test tooling all stay PROPOSED or OPEN
- **Risk if ignored:** scope creep from "schema technology approved" to "stack approved"
- **Revisit if:** Zod cannot express a required model constraint, or a cross-language need arises
- **Reviewer:** — · **Review trigger:** —

### DR-063 — Python prototype retired as the core implementation path
`TECHNICAL` `ARCHITECTURE` · **APPROVED** · 2026-10-26
- **Decision:** The earlier Python implementation on `main` (Context Structurer, RITA Engine, pipeline orchestration, Ollama integration) was a narrower prototype that informed the evolution of the current RiseWise/Tarka design. It is retired as the core implementation path and remains recoverable through Git history: [`7d3199a`](https://github.com/AT-Solves/RiseWise/commit/7d3199a43a47ea9c5071be5e01224c28264672fd), [`41713d5`](https://github.com/AT-Solves/RiseWise/commit/41713d5614c20dbab156e52c2d940f9e902aab0f), [`fa1c324`](https://github.com/AT-Solves/RiseWise/commit/fa1c324b6b2dadbe084910a1c71c565cc6f80dd6), [`cb43582`](https://github.com/AT-Solves/RiseWise/commit/cb43582520107201119395629a551b61a8d0dd10).
- **Why:** Records the prototype's existence and status explicitly, so it is neither lost nor mistaken for the current core path; corrects DR-005.
- **Sources:** [ADR-0014](architecture/decisions/0014-retire-python-prototype-as-core-implementation.md); [ADR-0013](architecture/decisions/0013-typescript-and-zod-for-domain-models.md) · **Related:** DR-062, DR-005, DR-008
- **Allowed:** referring to and recovering the prototype from history; future explicitly approved Python for supporting tooling (research tools, corpus processing, evaluation, scripts) · **Not allowed:** continuing the prototype as the core implementation path; treating this as a judgement that the prototype was wrong; treating ADR-0013 as the decision that retired Python
- **Risk if ignored:** two competing core implementations; or prototype work forgotten
- **Revisit if:** a supporting Python tool is proposed; or `main` and the design branch are integrated (removal of prototype files and the old `docs/adr-0001` … `0004` numbering collision are separate, undecided items)
- **Reviewer:** — · **Review trigger:** branch integration

### DR-064 — Passage granularity and cross-passage evidence spans
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):**
  - **Passage model:** Passages are flat, non-overlapping, immutable, text-bearing units within exactly one SourceSnapshot, created as part of the snapshot's declared segmentation. A SourceSnapshot has one declared Passage segmentation. Passages must not be nested or overlapping. No synthetic or containing Passages are created to represent larger scholarly structures or cross-passage evidence.
  - **Structure:** scholarly and document structure is represented separately from Passage identity, using Locus, PassageLocus, explicit locus mappings and optional span mappings within a Passage. A Locus is an address defined by its CitationScheme, not textual evidence. No nested Passages for sections, pādas, sūktas, chapters, paragraphs, pages, etc.
  - **Evidence spans:** DR-052 unchanged — Unicode code-point offsets, zero-based, half-open `[start,end)`, over the exact stored `original` Passage text; normalised/search text is never the coordinate system.
  - **Cross-passage evidence:** an EvidenceAnchor may contain multiple ordered, passage-local segments. All segments of one EvidenceAnchor must belong to the same SourceSnapshot, reference their own Passage, use DR-052 span coordinates and preserve explicit ordering. A cross-passage EvidenceAnchor does not create a new Passage; no EvidenceAnchor crosses a SourceSnapshot boundary.
  - **Unicode grapheme safety:** an evidence span must not split a Unicode extended grapheme cluster, validated against a pinned, explicit Unicode segmentation version. This is an additional boundary constraint; it does not replace DR-052's code-point coordinate system.
- **Not decided (follow-up):** exact schema of a multi-segment EvidenceAnchor; composite hash/join encoding; whether gaps/ellipsis are permitted; exact Unicode segmentation library/version; domain-specific Passage segmentation rules (OQ-E11 … OQ-E14); UI rendering, database/index implementation and API representation.
- **Why:** One textual identity per character and immutable snapshots, while still allowing quotations that cross structural boundaries.
- **Sources:** [ADR-0022](architecture/decisions/0022-passage-granularity-and-cross-passage-evidence-spans.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E08, OQ-E11 … OQ-E14 · **Related:** DR-052, DR-053, DR-055, DR-056, DR-057, DR-051
- **Allowed:** ordered multi-segment anchors within one snapshot; structural loci mapped to passages or passage spans · **Not allowed:** nested, overlapping, synthetic or containing Passages; anchors crossing SourceSnapshots; spans splitting an extended grapheme cluster; normalised-text coordinates
- **Risk if ignored:** duplicated textual identities, mutable snapshots, or quotations that misrepresent accented text
- **Revisit if:** a source cannot be represented with one flat segmentation per snapshot
- **Reviewer:** — · **Review trigger:** —
- **History:** split from DR-052 on 2026-10-27 as OPEN — "Flat vs hierarchical passages (e.g. sūkta ⊃ ṛc ⊃ pāda); how evidence spans crossing passage boundaries are represented; whether span boundaries inside grapheme clusters are allowed."
- **Note (2026-12-01):** The grapheme-safety rule is implemented by [DR-095](#dr-095--grapheme-boundary-validation-within-a-passage-resolves-oq-e13) (ADR-0045): UAX #29 revision 47, Passage-local evaluation with context probes, fail-closed outcomes. This entry is otherwise unchanged.

### DR-065 — Evidence eligibility of human-curated annotation datasets
`TECHNICAL` `DATA` `SCHOLARLY` · **OPEN** · 2026-10-27
- **Question:** Whether human-curated annotation datasets (e.g. the Zurich Ṛgveda morphology) are evidence-eligible immediately (origin `DATASET`) or only after review such as `ANNOTATION_SPOT_CHECK`.
- **Why:** Split from DR-056, whose approval covered alignment and LLM annotations only.
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E10; [ADR-0019](architecture/decisions/0019-annotation-alignment.md) · **Related:** DR-056, DR-022
- **Allowed:** — · **Not allowed:** treating dataset annotations as evidence before decided
- **Risk if ignored:** unvetted linguistic evidence
- **Revisit if:** decided
- **Reviewer:** engineering + Sanskrit expert · **Review trigger:** before annotation import

### DR-066 — Layer type for non-Vedic base texts
`TECHNICAL` `DATA` · **OPEN** · 2026-10-27
- **Question:** Which layer/artifact type a Source uses when it represents the text of a non-Vedic work itself (e.g. the Aṣṭādhyāyī sūtrapāṭha), now that `ROOT_TEXT` is a designation and not a layer.
- **Why:** Remainder of the original DR-057 question.
- **Sources:** [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E07; [ADR-0020](architecture/decisions/0020-root-text-designation.md); example [03](architecture/source-model-examples/03-panini-rule.yaml) · **Related:** DR-057, DR-020
- **Allowed:** placeholder in examples · **Not allowed:** `ROOT_TEXT` or `SAMHITA_PATHA` as the layer for sūtra texts
- **Risk if ignored:** mislabelled layers
- **Revisit if:** decided
- **Reviewer:** engineering (+ Sanskrit expert) · **Review trigger:** schema design

### DR-067 — EvidenceAnchor semantics
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** An EvidenceAnchor is a value object representing one cited textual selection, consisting of one or more ordered, passage-local segments belonging to exactly one SourceSnapshot.
  - EvidenceAnchor remains a value object and is not a persisted entity or ULID-bearing entity.
  - One EvidenceAnchor represents one cited textual selection, potentially crossing Passage boundaries. Multiple independent pieces of evidence are represented by multiple EvidenceAnchors at the Tarka claim/evidence layer.
  - Each segment is local to one Passage and is independently verifiable using the approved Passage identity, Passage content hash, DR-052 span, exact stored `original` text and quoted-text verification rules.
  - The complete anchor must be deterministically verifiable as an ordered whole. Verification must be capable of detecting changes to SourceSnapshot identity, segment membership/count, segment ordering, Passage identity, Passage content hash, span or quoted text.
  - The representation must remain extensible for future join/omission semantics; no join or omission vocabulary or semantics are defined.
  - No particular composite hash construction, canonical byte encoding, canonical serialisation, passage-order rule, segment well-formedness rule, verification-state vocabulary, storage representation, API or UI is approved.
- **Why:** Makes multi-segment evidence exact and tamper-evident without prematurely fixing hashing, ordering or join rules.
- **Sources:** [ADR-0023](architecture/decisions/0023-evidenceanchor-semantics.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E11 (resolved), OQ-E12 … OQ-E21 · **Related:** DR-052, DR-054, DR-055, DR-056, DR-064
- **Allowed:** one anchor per cited selection; several anchors per claim at the Tarka layer · **Not allowed:** treating EvidenceAnchor as an entity with a ULID; anchors spanning SourceSnapshots; reading this decision as approving `CONTIGUOUS` or any join vocabulary, gap/ellipsis, overlap, repeated-passage or reverse-order rules, passage ordering, a hash byte encoding, a composite hash algorithm, verification-state names or snapshot-migration semantics
- **Risk if ignored:** evidence selections that can be silently altered, reordered or truncated
- **Revisit if:** OQ-E12, OQ-E16, OQ-E18 or OQ-E20 cannot be satisfied within these semantics
- **Reviewer:** — · **Review trigger:** —

### DR-068 — Passage order within a SourceSnapshot
`TECHNICAL` `DATA` · **APPROVED** · 2026-10-27
- **Decision (approved 2026-10-27):** A SourceSnapshot has a declared, deterministic logical reading order over its Passages — conceptually a snapshot-level ordered Passage sequence.
  - The order is the logical textual/reading order of the SourceSnapshot's declared Passage segmentation; immutable as part of that segmentation; provenance-bearing; independent of physical acquisition order, scholarly/citation order and UI display order.
  - It is never inferred from citation numbers, Locus numbering, page numbering, Passage IDs, sequential database IDs or matching numeric labels (consistent with DR-053).
  - Separate orders: logical reading order → SourceSnapshot segmentation; physical/acquisition order → Acquisition / Manifest / provenance; scholarly/citation order → CitationScheme / Locus; structural order → Locus / PassageLocus; display order → UI.
  - A materially different Passage order is a different segmentation state and requires a new SourceSnapshot (DR-055, DR-064).
  - EvidenceAnchor segment order remains the anchor's explicit segment order as defined by DR-067. Passage order is the source-level order for future OQ-E12 / OQ-E20 rules.
  - No storage representation, field names, ordinal format, `NEXT` links, API or UI ordering is decided. No source is declared physically "one linear text"; ingestion/segmentation rules decide what material enters the citable textual content.
- **Why:** Provides the missing source-level order needed to reason about multi-segment evidence, without confusing it with citation, physical or display order.
- **Sources:** [ADR-0024](architecture/decisions/0024-passage-order-within-a-sourcesnapshot.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E15 (resolved) · **Related:** DR-053, DR-055, DR-064, DR-067
- **Allowed:** one declared logical Passage order per SourceSnapshot, with provenance · **Not allowed:** inferring order from numbering or IDs; changing order without a new SourceSnapshot; reading this decision as resolving OQ-E12, OQ-E13, OQ-E14, OQ-E16, OQ-E17, OQ-E18, OQ-E19, OQ-E20 or OQ-E21, or the placement of footnotes, marginalia, tables, multi-column layouts, headers/footers, appendices or damaged/missing material
- **Risk if ignored:** contiguity and order checks on evidence that change on replay, or that rely on unsafe numbering
- **Revisit if:** a source cannot be given a single declared logical reading order
- **Reviewer:** — · **Review trigger:** —

### DR-069 — Join relations between EvidenceAnchor segments
`TECHNICAL` `DATA` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03):** Consecutive segments of one EvidenceAnchor are joined by a declared relation, verified against the SourceSnapshot's citable textual content in DR-068 order:
  - **`CONTINUOUS`** — the next segment begins exactly where the previous segment ends;
  - **`DISCONTINUOUS`** — citable source text lies between the segments that is not part of the anchor.
  - A declared relation that does not match the mechanically derived relationship fails verification.
  - The relation is a structural fact about the cited selection only. It does not state or imply why the intervening text is excluded, nor any intent of an author, editor or citer; any such interpretation requires a separate, evidenced claim.
  - An ellipsis is the presentation of `DISCONTINUOUS` and is never stored as source text or quoted text. Ellipsis or lacuna marks that are part of the source text remain source text.
  - Material that is not part of the citable textual content (missing, damaged, or excluded by ingestion/segmentation rules) does not by itself create a `DISCONTINUOUS` join; such absence is recorded through availability/coverage and segmentation rules.
  - Each segment's quoted text remains exact; no representation may present `DISCONTINUOUS` text as continuous.
- **Not decided:** reverse order, repeated Passages, overlap and merging — validity and representation remain OQ-E20 (no relation is defined for them); composite hash and serialisation (OQ-E18, OQ-E16, OQ-E17); placement of complex material (OQ-E14); Tarka/UI presentation (OQ-E21); any additional join relation; field names, storage, API and UI.
- **Why:** Lets one elided quotation be one verifiable selection while preventing a structural fact ("text was skipped") from becoming an unsupported interpretation ("someone intentionally omitted it").
- **Sources:** [ADR-0025](architecture/decisions/0025-join-relations-between-evidenceanchor-segments.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E12 (resolved) · **Related:** DR-052, DR-064, DR-067, DR-068, DR-017
- **Allowed:** `CONTINUOUS` and `DISCONTINUOUS` joins, declared and mechanically verified · **Not allowed:** inferring author, editor or citer intent from a join; storing a presentation ellipsis as source or quoted text; presenting `DISCONTINUOUS` text as continuous; reading this decision as resolving OQ-E14, OQ-E16, OQ-E17, OQ-E18, OQ-E20 or OQ-E21
- **Risk if ignored:** misquotation by silent omission, or unsupported claims about why text was omitted
- **Revisit if:** OQ-E20 needs a relation for reverse order or repeated Passages, or a further join relation is proposed
- **Reviewer:** — · **Review trigger:** —

### DR-070 — EvidenceAnchor structural well-formedness
`TECHNICAL` `DATA` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03):**
  1. That an EvidenceAnchor contains one or more segments is a restatement of DR-067, not a new rule.
  2. Every segment has a non-empty span (`start < end`). This restricts EvidenceAnchor well-formedness only; it does not alter DR-052's general half-open span model.
  3. For every pair of consecutive segments, the relation mechanically derived under DR-069 must be `CONTINUOUS` or `DISCONTINUOUS`. Therefore reverse ordering, overlapping segments and identical/repeated spans are not well-formed. No new ordering formula or join relation is introduced.
  4. A Passage identity may repeat only in consecutive segments; a repeated Passage with separated spans is well-formed and joined by `DISCONTINUOUS` (e.g. `A[0,10) → A[20,30)`). `A[0,10) → B[0,10) → A[20,30)` is not well-formed.
  5. A well-formed EvidenceAnchor contains no pair of consecutive segments within the same Passage joined `CONTINUOUS`; such a selection must be expressed as a single segment (e.g. `A[0,20)`, not `A[0,10) → A[10,20)`).
  6. `DISCONTINUOUS` segments are never merged.
  7. These rules define structural well-formedness only; they do not determine whether an EvidenceAnchor provides sufficient evidence for a claim.
  8. E20 presupposes, and does not restate or redefine, DR-064 and DR-067: every segment resolves to a Passage in the anchor's single SourceSnapshot; spans are valid and grapheme-safe; the anchor remains within one SourceSnapshot.
  9. A well-formed EvidenceAnchor is structurally valid only if every consecutive boundary has exactly one mechanically valid DR-069 relation.
- **Not decided:** hashing and serialisation (OQ-E16, OQ-E17, OQ-E18); Unicode version policy (OQ-E13); complex material and segmentation (OQ-E14); snapshot migration (OQ-E19); normalisation implementation and violation reporting; Tarka/UI representation (OQ-E21); evidential sufficiency.
- **Why:** Gives every cited selection one coherent, verifiable structure without new join relations, and keeps structural validity separate from evidential sufficiency.
- **Sources:** [ADR-0026](architecture/decisions/0026-evidenceanchor-structural-well-formedness.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E20 (resolved) · **Related:** DR-052, DR-064, DR-067, DR-068, DR-069
- **Allowed:** forward-progressing anchors; repeated Passages across `DISCONTINUOUS` joins · **Not allowed:** empty segments; reverse order; overlap; identical repeated spans; returning to an earlier Passage; same-Passage `CONTINUOUS` neighbours; reading this decision as deciding normalisation behaviour, violation reporting, hashing, Tarka/UI treatment or evidential sufficiency
- **Risk if ignored:** rearranged or inflated quotations, and multiple representations of the same selection
- **Revisit if:** a new join relation is ever approved, or OQ-E18 requires a different structural representation
- **Reviewer:** — · **Review trigger:** —

### DR-071 — Canonical byte encoding for source text hashes
`TECHNICAL` `DATA` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03):** When a single source text value is hashed independently, the hashed text is its exact stored Unicode scalar-value sequence — the Passage `original`, or for `quotedTextHash` the DR-052 code-point span of it — encoded as standard, well-formed UTF-8, with no encoder-generated byte order mark and no normalisation, line-ending conversion or other transformation, and hashed with SHA-256 as established by ADR-0004. The encoding rule and hash algorithm used for a stored hash must be identifiable so that the hash can be reproduced and verified in the future; how that identification is represented is not decided. Detailed rules: ADR-0027.
- **Why:** "UTF-8" alone does not fix the bytes. An encoder-added byte order mark or a non-standard UTF-8 variant would make hashes differ between implementations or collide across different texts. Hashing the exact stored text keeps hashes aligned with ADR-0021 and DR-052 and keeps normalisation out of hashing.
- **Scope:** conversion of one source text value to bytes when that value is hashed independently (e.g. `contentHash`, `quotedTextHash`).
- **Not in scope:** composite constructions that combine several values or fields (OQ-E17, OQ-E18); acquired-byte hashes (ADR-0021); working-copy normalisation (DR-051 / OQ-E03); Unicode segmentation and version policy (OQ-E13); the hash algorithm itself (ADR-0004); how encoding and algorithm are identified; storage fields or representation.
- **Sources:** [ADR-0027](architecture/decisions/0027-canonical-byte-encoding-for-source-text-hashes.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E16 (resolved) · **Related:** ADR-0004, ADR-0015 (DR-052), ADR-0021, DR-051
- **Allowed:** standard UTF-8 encoding of the exact stored text · **Not allowed:** encoder-added byte order mark; Modified UTF-8 or CESU-8; normalisation, line-ending conversion or other transformation before hashing; byte-offset spans; reading this decision as resolving OQ-E03, OQ-E13, OQ-E17 or OQ-E18, or as redefining the hash algorithm
- **Risk if ignored:** hashes that differ between implementations, or collide across different texts
- **Revisit if:** the text-encoding scheme changes; the hash algorithm remains governed by ADR-0004.
- **Reviewer:** — · **Review trigger:** —

### DR-072 — SourceSnapshot content identity for hashing
`TECHNICAL` `DATA` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03):** The SourceSnapshot content hash is derived from the ordered sequence of the snapshot's Passage `contentHash` values, in the snapshot's DR-068 logical Passage order, and nothing else. PassageLocus/locus information, entity IDs, acquisition/provenance/decoding/licence/verification/parser metadata, storage state (including `contentState`) and derived/search data are excluded. The hash algorithm remains governed by ADR-0004 and each Passage `contentHash` by DR-071 / ADR-0027. The eventual serialisation must be deterministic, preserve Passage order and boundaries, distinguish an empty Passage from an absent Passage, use a snapshot-hash domain distinct from other hash types, and have an identifiable format/version. The exact serialisation is not chosen. Detailed rules: ADR-0028.
- **Why:** Passage `contentHash` values identify citable text exactly, keep Passage boundaries, and remain available when text is `HASH_ONLY`, `WITHHELD` or tombstoned (ADR-0004, ADR-0005), so the snapshot hash stays recomputable. Excluding addressing and metadata keeps metadata-only changes from altering content identity (DR-055).
- **Scope:** which inputs constitute SourceSnapshot content identity for its content hash, and the requirements its serialisation must meet.
- **Not in scope:** exact serialisation framing, field tags, count or length encoding, domain tag value, representation of the format/version, any structured serialisation format, storage fields; the text-to-bytes rule (DR-071); the hash algorithm (ADR-0004); empty-Passage validity (OQ-E14); composite EvidenceAnchor hashing (OQ-E18). E17's snapshot-hash domain must remain distinct from other hash types, including the eventual EvidenceAnchor hash domain; E18 remains responsible for deciding its own domain and serialisation.
- **Consequences:** identical segmentation, order and Passage text give the same snapshot hash regardless of entity IDs or metadata; locus corrections and other metadata revisions do not change it; a snapshot hash can be recomputed from retained Passage hashes without the text.
- **Sources:** [ADR-0028](architecture/decisions/0028-sourcesnapshot-content-identity-for-hashing.md); [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) OQ-E17 (resolved at identity/requirements level) · **Related:** ADR-0004, ADR-0005, ADR-0021, DR-053, DR-054, DR-055, DR-064, DR-067, DR-068, DR-071
- **Allowed:** snapshot hashing over ordered Passage `contentHash` values · **Not allowed:** including PassageLocus, entity IDs, metadata, storage state or derived data in snapshot content identity; ordering by IDs, loci or insertion order; reading this decision as choosing a serialisation format, framing, tag or version representation, or as resolving OQ-E13, OQ-E14, OQ-E18, OQ-E19 or OQ-E21
- **Risk if ignored:** snapshot hashes that change with metadata, or cannot be recomputed for withheld content
- **Revisit if:** the exact serialisation is chosen, or an identity input proves insufficient
- **Reviewer:** — · **Review trigger:** —

---

### DR-073 — FACT is an asserted epistemic kind, distinct from evidential status
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03; product owner explicitly selected option P1-E):** `FACT` is an asserted epistemic kind describing what kind of proposition a claim is. `FACT` does not mean that the proposition has been proven true, sufficiently supported, or otherwise established as true. Detailed rules: ADR-0029.
- **Clarification:** The lower-case word "fact" in existing product prose — such as the DR-003 title and risk line, PR-011 and PR-031 — is ordinary product language referring to an established, trustworthy fact. It is not a technical synonym for the Tarka `FACT` epistemic kind. That wording is retained unchanged.
- **Consequence:** `FACT` must not be treated as synonymous with any claim status, including `SUPPORTED`: `FACT` ≠ `SUPPORTED`, and `FACT` ≠ established truth. A `FACT` kind alone must not be presented, including in "Why?" traces, as proof, truth or an evidential verdict.
- **Governance boundary:** Evidence and verification rules determine a claim's status (DR-003, PR-032); the evidential standing of a claim is determined separately through Tarka's status, evidence and rule machinery. This decision defines none of the seven statuses; their definitions, thresholds and propagation remain open (PR-044, PR-093).
- **Why:** Preserves the approved six-kind vocabulary (DR-003, PR-080) while avoiding duplication of the seven-status vocabulary, and avoids silently turning `FACT` into a second status.
- **Not decided:** whether kinds are mutually exclusive or a claim may have more than one kind; which `FACT` + status combinations are valid; who assigns kinds; whether an LLM may assign a kind; whether an LLM-origin claim may later receive `FACT`; whether human review is required (PR-083) or may confer any status; how `FACT` interacts with `INFERENCE` or `EVIDENCE`; the meaning of the `EVIDENCE` kind (DR-058, PR-082, C-002); status definitions, thresholds and propagation (PR-044, PR-093); contradiction semantics, including `CONTESTED` vs `CONTRADICTED`; `UNVERIFIED` vs `INSUFFICIENT_EVIDENCE`; evidence sufficiency; source authority (DR-049); interpretation semantics, including the Source Model Interpretation entity vs the `INTERPRETATION` kind; unavailable evidence (OQ-E21); the general relationship between kinds and statuses; the remaining Tarka product-semantics questions (meaning of `EVIDENCE`, meaning of `INFERRED`, how initial `UNVERIFIED` is established, the LLM evidence-proposal boundary, unsourced GENERAL knowledge, Source Interpretation vs `INTERPRETATION`).
- **Sources:** product-owner decision (session, 2026-11-03; P1 product-semantics study, option P1-E); [ADR-0029](architecture/decisions/0029-fact-is-an-asserted-epistemic-kind.md) · **Related:** DR-003, DR-017, DR-022, DR-058, ADR-0008, PR-011, PR-031, PR-032, PR-041, PR-080, PR-081, PR-083, PR-090 … PR-093, [source-model.md](architecture/source-model.md) §3
- **Allowed:** using `FACT` to classify what kind of proposition a claim is, independently of its status · **Not allowed:** treating `FACT` as a status, as `SUPPORTED` or as established truth; presenting a `FACT` kind alone as proof; reading lower-case "fact" in product prose as the `FACT` kind; reading this decision as defining any status or as resolving any item listed under *Not decided*
- **Risk if ignored:** `FACT` becomes an unruled second status; users read a classification as a verdict
- **Revisit if:** status definitions or the kind/status relationship make the asserted-kind reading unworkable
- **Reviewer:** product owner · **Review trigger:** definition of claim statuses (PR-044, PR-093)
- **Note (2026-11-03):** The meaning of `INFERRED` is now recorded by [DR-075](#dr-075--inferred-is-a-derivation-status-not-a-confidence-origin-or-kind-marker); the interaction of `FACT` with `INFERENCE` and all other items listed under *Not decided* remain not decided. This entry is otherwise unchanged.
- **Note (2026-11-28):** The Interpretation-semantics item listed above as not decided is now addressed by DR-078; kind exclusivity remains not decided.
- **Note (2026-11-28):** The unsourced-GENERAL-knowledge item listed above as not decided is now addressed by DR-079.

---

### DR-074 — EVIDENCE is an asserted epistemic kind, distinct from grounding, evidence relationships and status
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03; product owner explicitly selected option P2-A1):** `EVIDENCE` is an asserted epistemic kind describing a proposition that reports or represents what a source says or contains (e.g. "Source S states that P"). `EVIDENCE` does not by itself establish that the reported proposition is true, authoritative, relevant, sufficient, or supportive of any claim. Its grounding in source material and its relationship to a claim are represented separately. Detailed rules: ADR-0030.
- **Clarifications:** (1) `EVIDENCE` is a kind, not an evidence-strength verdict. (2) It does not mean true, proven, authoritative, sufficient, relevant, `SUPPORTED`, or source verification. (3) It does not itself determine claim status; evidence and verification rules do (DR-003, PR-032). (4) Grounding is represented separately, through source/provenance structures and the EvidenceAnchor. (5) The relationship between evidential material and a claim is represented separately from the kind. (6) Supporting/contradicting polarity belongs to that evidence-to-claim relationship, not to the EvidenceAnchor. (7) The EvidenceAnchor remains the exact textual selection and value object governed by DR-067. (8) Structural validity of an EvidenceAnchor remains distinct from evidential sufficiency (DR-070). (9) A verified source does not automatically make a claim `SUPPORTED`. (10) An `EVIDENCE` proposition can exist without being sufficient to establish the claim it concerns.
- **Asserted, not gated:** assigning the kind does not require an eligible EvidenceAnchor or evidence-eligibility (DR-022) to have been established; grounding, validity, eligibility, sufficiency and status remain separate dimensions.
- **Semantic chain (not a schema):** Source → SourceSnapshot → Passage → EvidenceAnchor → `EVIDENCE` proposition → evidence relationship to Claim → status computation. There is one evidence-to-claim relationship concept; its exact representation, entity form and cardinality are a Tarka architecture (GAP-1) decision.
- **Why:** Keeps the approved six-kind vocabulary (DR-003, PR-080) with a defined meaning, makes the step from "Source S states P" to "P" explicit (PR-054 Source vs Claim), keeps evidence, relationship and status distinguishable for "Why?" (PR-041, PR-050, PR-051), and follows the asserted-kind pattern of DR-073. A future "Why?" trace must be able to distinguish the `EVIDENCE` proposition, the EvidenceAnchor / source passage grounding it, its relationship to a claim, and the independently computed claim status (trace UI and schema not defined here).
- **Rejected:** P2-A2 (kind only for propositions grounded in an eligible anchor — would make the kind gated); P2-B (`EVIDENCE` only as the claim ↔ anchor relationship — conflicts with DR-003/PR-080); P2-C (kind plus a second, equivalent evidential representation duplicating the relationship — two parallel routes); P2-D (`EVIDENCE` as an argument role — blurs kind, relationship, sufficiency and status).
- **Not decided:** whether `FACT` and `EVIDENCE` (or any kinds) may coexist on one reasoning object, and kind exclusivity; the representation of the evidence-to-claim relationship and of grounding (what it connects, entity form, cardinality, polarity values beyond supporting and contradicting); the meaning of `INFERRED`; initial `UNVERIFIED` vs `INSUFFICIENT_EVIDENCE`; whether and how an LLM may locate passages, propose EvidenceAnchors, `EVIDENCE` propositions, evidence relationships or polarity, or receive human confirmation; treatment of unsourced GENERAL model knowledge (existing governance stands: model knowledge is not evidence, DR-017, DR-061); the relationship between the Source Model `Interpretation` entity, the `INTERPRETATION` kind, commentary, Tarka-generated interpretations and the evidential status of interpretations; status meanings, thresholds and propagation (PR-044, PR-093); evidence sufficiency; authority and contradiction weighting; human review (PR-083); the FACT path; LLM-origin evidence eligibility; inference semantics; circularity rules; the reasoning-record schema; unavailable evidence (OQ-E21).
- **Sources:** product-owner decision (session, 2026-11-03; P2 product-semantics study, option P2-A1); [ADR-0030](architecture/decisions/0030-evidence-is-an-asserted-epistemic-kind.md); resolves DR-058, PR-082 and [C-002](CONFLICTS.md) at the semantic level · **Related:** DR-003, DR-017, DR-022, DR-058, DR-067, DR-069, DR-070, DR-073, ADR-0003, ADR-0008, ADR-0019, PR-040, PR-041, PR-050, PR-051, PR-053, PR-054, PR-080, PR-082, PR-090 … PR-093, [source-model.md](architecture/source-model.md) §3
- **Allowed:** classifying a proposition that reports what a source says or contains as `EVIDENCE`, independently of its grounding, eligibility, sufficiency and the claim's status · **Not allowed:** treating `EVIDENCE` as true, authoritative, relevant, sufficient, supportive or `SUPPORTED`; treating it as the EvidenceAnchor, passage or source; requiring eligibility to assign the kind; placing polarity on the EvidenceAnchor; creating a second evidential representation parallel to the evidence-to-claim relationship; reading this decision as expanding LLM authority or as resolving any item listed under *Not decided*
- **Risk if ignored:** `EVIDENCE` becomes a back-door verdict or status; evidence, grounding and support become indistinguishable in "Why?"
- **Revisit if:** the evidence-relationship architecture or status definitions make the asserted-kind reading unworkable
- **Reviewer:** product owner · **Review trigger:** Tarka evidence-relationship architecture (GAP-1); definition of claim statuses (PR-044, PR-093)
- **Note (2026-11-03):** The meaning of `INFERRED`, listed above as not decided, is now recorded by [DR-075](#dr-075--inferred-is-a-derivation-status-not-a-confidence-origin-or-kind-marker), which confirms that an evidence relationship by itself is not an inference and does not make a claim `INFERRED`. All other items listed under *Not decided* remain not decided. This entry is otherwise unchanged.
- **Note (2026-11-28):** The LLM boundary listed above as not decided (locating passages, proposing EvidenceAnchors, `EVIDENCE` propositions, evidence relationships and polarity, human confirmation) is now addressed by [DR-077](#dr-077--llm-authority-over-reasoning-inputs-propose-validate-accept): such proposals are inactive until deterministic validation and, for semantic judgments, accountable human acceptance; polarity acceptance must be explicit. The evidence-relationship representation and all other items listed under *Not decided* remain not decided. This entry is otherwise unchanged.
- **Note (2026-11-28):** The P7 item listed above as not decided is now addressed by DR-078; the evidence-relationship representation remains not decided.
- **Note (2026-11-28):** The treatment of unsourced GENERAL model knowledge, listed above as not decided, is now addressed by DR-079; this entry's definition of `EVIDENCE` is unchanged.
- **Note (2026-11-30):** The evidence-relationship representation listed above as not decided (GAP-1) is now addressed by DR-087 (ADR-0038): one `EvidenceRelationship` with polarity `SUPPORTS` or `CONTRADICTS`, and `AnchorReference` for grounding in anchored text. This entry's definition of `EVIDENCE` is unchanged.

---

### DR-075 — INFERRED is a derivation status, not a confidence, origin or kind marker
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03; product owner explicitly selected the refined Candidate 3 of the P3 study):** `INFERRED` is a claim/conclusion status indicating that the proposition is derived through reasoning from premises. `INFERRED` does not mean that the proposition is weakly supported, unsupported, uncertain, evidence-free, or produced by an LLM. `INFERRED` is not computed merely from the `INFERENCE` epistemic kind. An evidence relationship by itself does not make a claim `INFERRED`. Whether `INFERRED` can coexist with another claim status, and how inference affects status computation, remain open. Detailed rules: ADR-0031.
- **Not equivalent to:** weakly supported; unsupported; uncertain; evidence-free (an inference may be derived from premises that themselves have evidence); LLM-generated (origin is provenance, ADR-0008; a human, a deterministic rule or another approved reasoning mechanism could participate in an inference); automatically the `INFERENCE` kind; automatically `UNVERIFIED`, `INSUFFICIENT_EVIDENCE`, `PARTIALLY_SUPPORTED` or `SUPPORTED`. `INFERRED` is not a confidence or strength level and implies no ordering such as `SUPPORTED > INFERRED > PARTIALLY_SUPPORTED`; PR-163 remains provisional.
- **Kind/status separation:** the existence or assignment of the `INFERENCE` kind must not itself directly set the `INFERRED` status, preserving DR-003 (no model or person sets a status directly). The meaning of the `INFERENCE` kind remains open.
- **Evidence-relationship boundary:** an evidence relationship between a claim and evidential material (DR-074) does not, by itself, constitute an inference and does not by itself cause the claim to receive `INFERRED`. This does not mean reasoning can never use evidence; whether a particular step from evidence to a proposition is an inference in a specific reasoning record, and the exact relationship between evidence, premises, inference and conclusion, remain open.
- **Premises (minimum only):** an `INFERRED` proposition is derived through reasoning from premises. Premise entity type, cardinality, claims vs evidence propositions as premises, graph structure, warrants, inference rules and inference categories are not decided.
- **Kept open:** whether `INFERRED` can coexist with another claim status, including `SUPPORTED` (neither permitted nor forbidden); whether the seven status tokens form one mutually exclusive dimension or more than one; status precedence and propagation; status definitions and thresholds (PR-044, PR-093); whether a conclusion is automatically `INFERRED`; P4 (initial `UNVERIFIED` vs `INSUFFICIENT_EVIDENCE`; the claim-status vs source-verification `UNVERIFIED` name collision); whether insufficient or unavailable premise evidence changes a status (OQ-E21 not resolved); circularity; the compatibility matrix between kinds and statuses and kind exclusivity; inference reproducibility and rule/warrant versioning (CorpusState governance unchanged).
- **Product language:** the technical status `INFERRED` is not automatically assumed to define every occurrence of lower-case "inferred" or "known" (e.g. "known versus inferred", PR-041, DR-002) unless explicitly stated — analogous to DR-073's treatment of "fact". "Known" remains undefined.
- **LLM boundary (unchanged):** the LLM does not directly assign status (DR-003); LLM output is not a source (DR-017) and not automatically evidence; an LLM-origin inference is not `INFERRED` merely because of its origin. Whether an LLM may propose inferences, premises, inference relationships or warrants, human confirmation, acceptance workflow and provenance requirements remain open (P5).
- **Why:** gives the approved status a meaning that does not collide with confidence, verification, insufficiency, origin, the `INFERENCE` kind or DR-074's evidence relationship, while leaving the inference architecture and status model undecided. Rejected readings: weak-confidence (strength scale), evidence-free (conflicts with PR-050), mirror of the `INFERENCE` kind (conflicts with DR-003), LLM-origin marker (conflicts with DR-003, ADR-0008), and derivation definitions that decide status coexistence either way.
- **Sources:** product-owner decision (session, 2026-11-03; P3 product-semantics study, refined Candidate 3); [ADR-0031](architecture/decisions/0031-inferred-as-a-derivation-status.md) · **Related:** DR-002, DR-003, DR-014, DR-017, DR-073, DR-074, ADR-0008, PR-022, PR-032, PR-040, PR-041, PR-044, PR-050, PR-090 … PR-093, PR-160 … PR-163, [source-model.md](architecture/source-model.md) §3, §6
- **Allowed:** using `INFERRED` to indicate that a proposition is derived through reasoning from premises · **Not allowed:** treating `INFERRED` as confidence, strength, uncertainty, evidence-free, insufficiency, unverified or LLM origin; setting it from the `INFERENCE` kind alone; treating an evidence relationship by itself as an inference; reading this decision as permitting or forbidding status coexistence, or as defining any other status, precedence, propagation, premise model, inference graph or LLM permission
- **Risk if ignored:** `INFERRED` becomes a back-door confidence scale or origin label, or swallows every source-backed claim
- **Revisit if:** status coexistence/dimensionality or the inference architecture make this definition unworkable
- **Reviewer:** product owner · **Review trigger:** decision on status coexistence and dimensionality; definition of claim statuses (PR-044, PR-093)
- **Note (2026-11-03):** The P4 item kept open above is now addressed by [DR-076](#dr-076--unverified-means-status-evaluation-not-completed-insufficient_evidence-is-an-evaluation-outcome): the meanings of `UNVERIFIED` and `INSUFFICIENT_EVIDENCE` are defined, and claim-status `UNVERIFIED` is distinguished from source- and licence-verification `UNVERIFIED` (no token renamed). Coexistence of `INFERRED` with `UNVERIFIED` or `INSUFFICIENT_EVIDENCE`, and every other item kept open above, remain open. This entry is otherwise unchanged.
- **Note (2026-11-28):** Per [DR-077](#dr-077--llm-authority-over-reasoning-inputs-propose-validate-accept), an LLM may propose inferences and premises; they are inactive until accepted by an accountable human (natural-language steps), only accepted premises are active, and `INFERRED` remains set only by status rules, never by an LLM proposal. Whether formal inference steps need human acceptance remains open. This entry is otherwise unchanged.
- **Note (2026-11-30):** The inference representation is now addressed by DR-087 (ADR-0038): `Inference` is the canonical structured representation of explicit derivation relationships, with acyclic dependencies. The meaning of `INFERRED`, its computation and status coexistence are unchanged and remain as stated above.

---

### DR-076 — UNVERIFIED means status evaluation not completed; INSUFFICIENT_EVIDENCE is an evaluation outcome
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-03
- **Decision (approved 2026-11-03; product owner explicitly approved the P4 decision):** `UNVERIFIED` is a claim/conclusion status indicating that status evaluation has not yet been completed. It is origin-neutral and does not mean LLM-generated, untrusted, false, uncertain, unsupported, source-unverified, licence-unverified or low-confidence. The existing rule that LLM candidate claims begin as `UNVERIFIED` (DR-003) is an application of the status, not its definition. `INSUFFICIENT_EVIDENCE` is an evaluation outcome indicating that the evidence available to the evaluation is insufficient to establish the claim's evidential standing. `UNVERIFIED` and `INSUFFICIENT_EVIDENCE` are distinct. Exact thresholds, transitions, persistence, propagation, run relativity, unavailable-evidence handling and coexistence with other statuses remain open. Detailed rules: ADR-0032.
- **UNVERIFIED is not:** an origin marker; an LLM-origin marker; a provenance judgment; a source-verification state; a licence-verification state; a truth judgment; a confidence level; a synonym for `INSUFFICIENT_EVIDENCE`. An LLM-proposed claim is initially `UNVERIFIED` because it has not yet been evaluated, not because it came from an LLM; the status applies equally to claims proposed by people, rules or other mechanisms.
- **INSUFFICIENT_EVIDENCE is not defined as:** "truth is unknown"; "the claim is false"; "the claim is weak"; "the claim has no evidence"; "the source is unavailable"; "the claim is less supported than another status". No status ordering is introduced. PR-162, DR-019, ADR-0010 and source-model.md §22 are preserved: it remains a valid outcome, including when a corpus is unavailable.
- **Conceptual distinction (not a lifecycle):** before status evaluation is completed a claim is `UNVERIFIED`; after evaluation it has an applicable evaluation outcome, which may be `INSUFFICIENT_EVIDENCE`. Whether every evaluation replaces `UNVERIFIED` with exactly one other status is not decided.
- **Semantic layers of `UNVERIFIED`:** claim-status `UNVERIFIED` (this entry) is distinct from source-verification `UNVERIFIED` (source-model.md §8) and licence-verification `UNVERIFIED` (`LicenceRecord.verificationStatus`, §7; USER_SUPPLIED licence, DR-028). These are prose distinctions only; no field is renamed and no schema changes. Source and licence verification do not set claim status (§3, PR-092, ADR-0008); they affect evidence eligibility (DR-022). Lower-case "unverified" in ordinary product prose is not reinterpreted.
- **"Verification rules":** where DR-003 and PR-032 say "evidence and verification rules" determine a claim's status, "verification rules" refers to the rules used to evaluate claim status and evidential standing; source verification (§8 checks and extension domain verification rules such as VR-101 … VR-105) remains a Source Model concern acting through evidence eligibility. The historical wording is retained.
- **Not decided:** the status transition lifecycle; when evaluation begins or ends operationally; whether status is run-relative or globally persisted; persistence model; whether statuses are mutually exclusive; coexistence of `INFERRED` with another status, including with `UNVERIFIED` and `INSUFFICIENT_EVIDENCE`; evidence, support and contradiction thresholds (PR-044, PR-093); unavailable-corpus transitions and unavailable or unverifiable evidence (OQ-E21); partial-evaluation rules; propagation; confidence (PR-163 remains provisional) and uncertainty semantics; a reason-code schema; storage, API and UI representation; the status engine; Claim vs Statement; the evidence-relationship representation; LLM evidence-link proposal rights (P5); unsourced GENERAL knowledge (P6); Source Interpretation vs `INTERPRETATION` (P7); E18; E17 framing; ingestion and segmentation; any renaming of `UNVERIFIED` tokens.
- **Why:** gives both approved statuses distinct meanings, removes the LLM-origin reading of `UNVERIFIED`, keeps source and licence verification out of claim status, and preserves honest insufficient-evidence outcomes, without deciding the status engine. Rejected readings: "not yet sufficient evidence" and "truth/standing not established" (duplicate `INSUFFICIENT_EVIDENCE`), untrusted provenance and LLM-generated (status from origin, contrary to DR-003, ADR-0008, DR-075), a workflow label outside status computation (reinterprets an approved status), and "cannot support a stronger status" (implies ordering).
- **Sources:** product-owner decision (session, 2026-11-03; P4 product-semantics study); [ADR-0032](architecture/decisions/0032-unverified-and-insufficient-evidence-claim-statuses.md) · **Related:** DR-003, DR-014, DR-017, DR-019, DR-021, DR-022, DR-028, DR-073, DR-074, DR-075, ADR-0008, ADR-0010, PR-031, PR-032, PR-090 … PR-093, PR-160 … PR-163, OQ-E21, [source-model.md](architecture/source-model.md) §3, §7, §8, §22
- **Allowed:** using `UNVERIFIED` for claims whose status evaluation has not been completed, whatever their origin; using `INSUFFICIENT_EVIDENCE` as an evaluation outcome · **Not allowed:** treating `UNVERIFIED` as origin, provenance, truth, confidence, source verification or licence verification; treating the two statuses as synonyms; reading source- or licence-verification `UNVERIFIED` as claim status; introducing a status ordering; reading this decision as deciding any item listed under *Not decided*
- **Risk if ignored:** `UNVERIFIED` becomes an LLM badge or a duplicate of `INSUFFICIENT_EVIDENCE`; source verification is mistaken for claim standing
- **Revisit if:** the status lifecycle, coexistence or persistence decisions make these definitions unworkable
- **Reviewer:** product owner · **Review trigger:** decision on status coexistence, lifecycle and persistence; definition of claim statuses (PR-044, PR-093)
- **Note (2026-11-28):** Per [DR-077](#dr-077--llm-authority-over-reasoning-inputs-propose-validate-accept), accepting a claim for use as a premise is not status evaluation: an accepted premise may remain `UNVERIFIED`, and premise acceptance neither declares truth nor sets any status. The effect of an `UNVERIFIED` accepted premise on derived claims remains open (GAP-1b). This entry is otherwise unchanged.
- **Note (2026-11-28):** P7, listed above as not decided, is now addressed by DR-078.
- **Note (2026-11-28):** P6 (unsourced GENERAL knowledge), listed above as not decided, is now addressed by DR-079.

---

### DR-077 — LLM authority over reasoning inputs: propose, validate, accept
`PRODUCT` `ARCHITECTURE` `SECURITY` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28; product owner explicitly approved the P5 Product-Owner Decision Proposal, revision 3):** Model C + D. LLM proposals are inactive until the validation and acceptance their type requires are satisfied; mechanically verifiable properties are established by deterministic validation; semantic judgments become active reasoning inputs only after non-LLM acceptance, which means an explicit action by an accountable human user or reviewer — deterministic software, automated workflows and other non-LLM systems cannot independently accept semantic judgments; status is computed only by rules from eligible, active inputs. LLM output can never directly set a status, and can never become an active status input without the validation and non-LLM acceptance its type requires; residual indirect influence through selection, framing and scheduling is disclosed and mitigated, not claimed to be eliminated. Exact wording of P5-1 … P5-11 and Safeguards A–C: ADR-0033.
- **Decisions (summary):** P5-1 proposals are inactive records (candidate claims may still exist as `UNVERIFIED` and be evaluated). P5-2 authority divided by property type; acceptance records an accountable review and authorization for use and does not establish objective truth, guarantee correctness or eliminate human error; a deterministic check may read but never make a recorded human or curator judgment. P5-3 accepting or rejecting an input is not setting a status; no acceptance action may name, select or override a status. P5-4 an LLM may propose polarity; it is inactive until acceptance explicitly covering endpoints and polarity; a polarity change is a new proposal. P5-5 no LLM-as-judge: LLM review, agreement or scoring is advisory only. P5-6 acceptance adds provenance and never replaces it; an accepted LLM proposal remains LLM-originated. P5-7 verbatim text integrity is mechanical; use in context of an `EVIDENCE` proposition in a status-affecting relationship requires acceptance; paraphrases additionally require a faithfulness review; an accepted `EVIDENCE` proposition is not source evidence. P5-8 discovery scope, limitations and counter-evidence/contradiction searches are disclosed, without guaranteeing completeness, and disclosure respects workspace isolation, rights, licences, private content and external-processing restrictions. P5-9 an LLM may propose kinds; an LLM-proposed kind is inactive for any rule consuming kinds until accepted; no kind alone sets a status. P5-10 only claims accepted as premises are active premises, regardless of origin; premise acceptance does not declare `FACT`, establish truth, assign `SUPPORTED` or set the premise's status. P5-11 GENERAL MVP: the individual researcher is the accountable acceptor in their own workspace; local-first; user-supplied sources; no cloud dependency.
- **Safeguards:** (A) acceptance specificity — an acceptance covers exactly what it names; anchor acceptance does not accept interpretation; relationship acceptance covers endpoints, polarity and in-context use; premise acceptance records the specific intended reasoning context and does not authorize use in a materially different context; changes require new acceptance; no implicit or blanket acceptance; humans do not repeat mechanical checks. (B) provenance preservation — acceptance, rejection, modification and reassessment are separate append-only events that never re-attribute the original proposal. (C) completeness disclosure — acceptance of surfaced evidence does not establish that all relevant evidence was found; counter-evidence and contradiction discovery are visible separately; disclosure is scoped by rights and privacy.
- **Clarifications:** G5 concerns the recorded origin of the passage or annotation, not who proposed an anchor; a claim's G4 target layer, if LLM-proposed, needs human acceptance; acceptance is not source verification.
- **Residual risks:** selective evidence, claim framing, suppressed contradictions, duplicated evidence, conclusion wording, evaluation scheduling (mitigated); USER_SUPPLIED laundering (open); disclosure leakage (mitigated). Full matrix: ADR-0033 §11.
- **Rejected:** Model A (deterministic validation only — lets semantic properties set status indirectly); Model B (human acceptance of everything — duplicates mechanical checks). Model E (LLM excluded from the evidence path) retained as the stricter fallback.
- **Not decided:** acceptance schema and UI; provenance schema and granularity; visibility of rejected proposals; prompt/output retention; Claim vs Statement; evidence-relationship representation; identification of a reasoning context and what is "materially different"; status algorithm, thresholds, transitions, persistence and coexistence; effect of an `UNVERIFIED` accepted premise; independence calculus; reassessment triggers; multi-reviewer and expert workflows; provider selection (PR-174); external processing (PR-193); LLM tool use (PR-213); formal-inference acceptance; trivial contradiction detection; baseline retrieval method; evaluation-scheduling mechanism; wording-consistency check; disclosure form; PR-083; OQ-E21; P6; P7 (including ADR-0009 vs ADR-0019); E17; E18; ingestion and segmentation.
- **Why:** closes the indirect status-setting pathways that can be closed at activation, assigns each property to the authority able to establish it, keeps an accountable human between LLM proposals and status-affecting inputs, and keeps the remaining influence visible rather than claimed away.
- **Sources:** product-owner decision (session, 2026-11-28; P5 challenge study and P5 Product-Owner Decision Proposal, revision 3); [ADR-0033](architecture/decisions/0033-llm-proposals-deterministic-validation-and-non-llm-acceptance.md) · **Related:** DR-003, DR-014, DR-017, DR-019, DR-022, DR-023, DR-024, DR-056, DR-057, DR-060, DR-061, DR-067, DR-070, DR-071, DR-073, DR-074, DR-075, DR-076, ADR-0009, ADR-0010, ADR-0019, ADR-0020, PR-041, PR-043, PR-053, PR-055, PR-061, PR-070 … PR-074, PR-083, PR-170, PR-191, PR-210 … PR-213, [source-model.md](architecture/source-model.md) §6, §7, §8, §19, §22
- **Allowed:** LLM proposals of claims, discovery hints, anchors, `EVIDENCE` propositions, relationships and polarity, inferences, premises, assumptions, contradictions and kinds, as inactive records; deterministic validation of mechanical properties; explicit accountable human acceptance of semantic judgments · **Not allowed:** any LLM or automated system accepting a semantic judgment; LLM-as-judge acceptance; status computation consuming inactive or unaccepted inputs; acceptance that names, selects or overrides a status; acceptance that erases or re-attributes provenance; implicit, inferred or blanket acceptance; treating acceptance as proof; claiming exhaustive discovery; disclosure that exposes restricted or private material; reading this decision as resolving any item listed under *Not decided*
- **Risk if ignored:** an LLM sets claim status indirectly through the inputs status rules consume; accepted model output is laundered as human judgment
- **Revisit if:** GAP-1b status rules, the reasoning-record definition, a provider or external-processing decision, or multi-user workflows change the assumptions
- **Reviewer:** product owner · **Review trigger:** GAP-1b status rules; reasoning-record definition; PR-174 / PR-193 decisions; multi-user workflows
- **Note (2026-11-28):** The verified-LLM-interpretation question deferred to P7 (ADR-0033 §8) is addressed by DR-078 (5A); the annotation side of ADR-0009 vs ADR-0019 / DR-056 remains with DR-065.
- **Note (2026-11-28):** P6, listed above as not decided, is now addressed by DR-079, which defines "otherwise eligible" in P5-10 for unsourced propositions; P5-10 is unchanged.
- **Note (2026-11-30):** From the items listed as not decided in ADR-0033 §15, "Claim vs Statement" is now addressed by DR-085 (ADR-0036), and the acceptance schema and the identification of the reasoning context by DR-086 (ADR-0037). P5-1 … P5-11 and Safeguards A–C are unchanged; the other items remain not decided.

- **Note (2026-11-30):** [DR-091](#dr-091--contradiction-inactive-recording-before-acceptance-basis-and-endpoints) (ADR-0042) records how two phrases in ADR-0033 are read for Contradiction: "Required to record" (§6) and "Acceptance before recording" (§11, row 7) mean recording as an *active* contradiction; an inactive, origin-identified proposal may be stored before acceptance and becomes active only through `CONTRADICTION` acceptance. This entry and ADR-0033 are otherwise unchanged.
---

### DR-078 — Interpretation semantics: source Interpretation records, the INTERPRETATION kind, attribution and LLM origin
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28; product owner explicitly approved the P7 Interpretation Semantics Study positions D1–D9, including the Focused Clarification and the Final Attribution Clarification):**
  (D1) The Source Model `Interpretation` entity and the Tarka `INTERPRETATION` epistemic kind are distinct concepts with a defined relationship. The entity is a source-layer record of an attributed reading (source-model.md §3); the kind classifies a reasoning proposition whose content is a reading or meaning. They do not map one-to-one.
  (D2) A statement such as "Source W, traditionally attributed to X, states that Y means Z" comprises separate propositions: the source-text observation "Source W states that Y means Z", which reports what a source contains and may be classified `EVIDENCE` (DR-074); the attribution of W to X, which is a separate proposition with its own provenance and basis and remains visibly flagged where it is traditional rather than independently verified; and the reading "Y means Z", which may be classified `INTERPRETATION`. Kind exclusivity is not decided, and this decision does not determine the kind of classification propositions.
  (D3) The evidential material is the anchored source passage in which the reading is stated, reached through an EvidenceAnchor satisfying DR-022. An EvidenceAnchor establishes what text an identified source contains at a locus, not who authored it; attribution to an author is a separate proposition with its own provenance and basis, is not established by source verification, and is not implied to be verified. An Interpretation record is never itself evidence and never a substitute for its underlying passage; a non-LLM record may serve as a route to ground `EVIDENCE` propositions reporting what that passage states. Where the structured Interpretation record differs from the underlying passage in its representation of the passage's content, the passage governs. Attribution to an author remains a separate proposition governed by its own provenance and verification basis. The bearing of a reading on the meaning of the interpreted text is represented only through an evidence-to-claim relationship accepted by an accountable human (DR-077). A commentator's reading is never presented as what the interpreted text itself says.
  (D4) A Tarka- or LLM-generated interpretation is an `INTERPRETATION`-kind proposal with LLM origin, inactive until an accountable human accepts it for a stated reasoning context (DR-077). Acceptance does not change its origin, make it source evidence, attribute it to any source or human author, declare it `FACT` or assign any status.
  (D5) An LLM-authored reading never becomes evidence. The extraction by an LLM of an attributed-reading statement from source text follows this sequence: (1) the LLM proposes extraction of a statement representing what the source passage says; (2) a human checks the extraction's fidelity against the anchored passage; (3) the resulting `EVIDENCE` proposition is grounded in the actual source passage, which is the evidential material; (4) accountable human acceptance under DR-077 separately governs its semantic use in each reasoning context; (5) the record retains origin `LLM_PROPOSED` throughout. This sequence concerns only what the source passage says: it does not establish historical authorship of the source or independently verify an attribution of the work to an author, and any proposition concerning who historically authored the work remains separate, with its own attribution provenance and verification basis. Verification and acceptance are separate recorded events; verification is not acceptance for any reasoning context, and neither re-originates nor re-attributes the extraction.
  (D6) Commentaries, translations and scholarly works are source Works whose passages are source material. A source Interpretation is recorded where the source passage containing the reading is held and anchored, rather than relying solely on a second-hand report. Attribution to an author remains a separate proposition with its own provenance and basis. A second-hand report is an `EVIDENCE` proposition about the reporter's text, attributed to the reporter, and creates no Interpretation for the earlier author's reading unless the source passage containing that reading is held and anchored. Translators' renderings are attributed to the translator and never cited as the original (PR-151).
  (D7) DEFERRED: the semantic treatment of `SUTRA_TYPE`. No classification, annotation or interpretation architecture is approved, `INTERPRETATION` is not broadened to include classifications, and source-model.md §11f remains provisional (DR-020).
  (D8) "LLM interpretation" in PR-053, ADR-0009 and source-model.md §2 P7 covers both an LLM-authored reading and an LLM-proposed extraction of an attributed reading; neither is evidence in itself. `LLM_PROPOSED` (§3) is the Interpretation-specific expression of `origin: LLM`. No vocabulary is renamed.
  (D9) Documentation inconsistency recorded: the product-semantics labels "P6" and "P7" in DR-074 … DR-077 and ADR-0030 … ADR-0033 are distinct from principles P6 and P7 in source-model.md §2; separately, §11f lists `SUTRA_TYPE` under "Grammar-specific relations" while storing it "as an Interpretation". Nothing is renamed or edited by this decision.
  Detailed rules: ADR-0034.
- **Distinctions preserved:** source material ≠ evidence proposition ≠ interpretation proposition ≠ Tarka-generated interpretation ≠ accepted reasoning input; source-text observation ≠ historical authorship; verification ≠ acceptance; source, attribution, interpretation and acceptance provenance are kept separate and never merged into one verification result (DR-016, DR-077).
- **Why:** gives the remaining epistemic kind a defined relationship to the source layer; keeps commentary distinct from root-text meaning (ADR-0003, PR-054); prevents structured records or LLM output from substituting for source text (ADR-0009, PR-053); prevents unverified attribution from being presented as established authorship.
- **Not decided:** `SUTRA_TYPE` and the kind of classification propositions (D7); kind exclusivity; reasoning-record and relationship representation, including any form for reported attributions; authorship-verification states and processes (not governed); representation of disputed attributions beyond the traditional flag; authority and how it affects evidential weight (DR-049, OPEN); evidence sufficiency, status algorithms, thresholds, propagation, persistence and coexistence (PR-044, PR-093); expert reviewer availability (DR-048, OPEN); commentary availability (DR-047, OPEN); annotation dataset eligibility and the annotation side of ADR-0009 vs ADR-0019 / DR-056 (DR-065, OPEN); unsourced GENERAL model knowledge (P6); OQ-E21; E17; E18; ingestion and segmentation; UI, API, storage; any renaming of labels or vocabularies.
- **Sources:** product-owner decision (session, 2026-11-28; P7 study, Focused Clarification and Final Attribution Clarification); [ADR-0034](architecture/decisions/0034-interpretation-semantics-attribution-and-llm-origin.md) · **Related:** DR-003, DR-016, DR-017, DR-020, DR-022, DR-047, DR-048, DR-049, DR-056, DR-065, DR-067, DR-070, DR-073 … DR-077, ADR-0003, ADR-0008, ADR-0009, ADR-0019, ADR-0029 … ADR-0033, PR-053, PR-054, PR-071, PR-080, PR-151, [source-model.md](architecture/source-model.md) §2, §3, §4, §6, §8, §11f
- **Allowed:** distinct treatment of source Interpretation records and `INTERPRETATION`-kind propositions; `EVIDENCE` propositions about what a source passage states; accepted Tarka/LLM interpretations as reasoning inputs for stated contexts · **Not allowed:** treating an Interpretation record, an LLM-authored reading or an accepted interpretation as source evidence; re-originating or re-attributing LLM work on verification or acceptance; treating verification as acceptance for any reasoning context; treating verification of an LLM extraction as establishing authorship; presenting traditional or unverified attribution as established authorship; inferring authorship from an EvidenceAnchor, a source passage or source verification; presenting a commentator's reading as the interpreted text's meaning; recording a source Interpretation solely on the basis of a second-hand report when the source passage containing the reading is not held; broadening `INTERPRETATION` to classifications; reading this decision as resolving any item listed under *Not decided*
- **Risk if ignored:** commentary or LLM readings presented as source meaning; curated or LLM records substituting for source text; traditional attribution presented as verified authorship; verification mistaken for authorisation to use
- **Revisit if:** D7 is decided; kind exclusivity, the reasoning-record representation, DR-049 or authorship verification are decided
- **Reviewer:** product owner · **Review trigger:** D7 (`SUTRA_TYPE`) decision; reasoning-record architecture; DR-049
- **Note (2026-11-28):** P6 (unsourced GENERAL model knowledge), listed above as not decided, is now addressed by DR-079. The P6/P7 label inconsistency recorded in D9 is unchanged.

---

### DR-079 — Unsourced propositions and model knowledge: grounding, eligibility and recalled citations
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28; product owner explicitly approved P6-1 … P6-8):**
  (P6-1) Every proposition has a grounding classification, independent of its epistemic kind, origin and status. A proposition may have direct-source bases and/or derivation bases. A direct-source basis is an `EVIDENCE` proposition grounded in an identified, held, anchored passage satisfying DR-022, or an accepted supporting evidence-to-claim relationship to such material. A derivation basis is an explicit reasoning relationship from stated premises; it is eligible only if every premise it relies on has an eligible basis and the step is accepted as DR-077 requires. A proposition is DIRECTLY SOURCED if it has at least one eligible direct-source basis, and DERIVED if it has at least one eligible derivation basis. A proposition with no eligible direct-source or derivation basis is classified as UNSOURCED. A proposition may have several bases, including ineligible ones, which remain recorded and visible. Grounding is not status and establishes neither sufficiency nor truth.
  (P6-2) Reasoning eligibility is determined per reasoning operation, not per proposition. Under O1, a derivation step, a use of a proposition as a premise, or the consumption of an input by status computation is status-affecting only if every input it actually relies on has an eligible basis and has been accepted as DR-077 requires. An operation relying on any unsourced input is not status-affecting; it may be recorded and shown as conditional, with its unsourced dependency visible. A source relationship supports eligibility only through its own path and never makes eligible a different path that relies on an unsourced dependency. When a proposition is later used as a premise, only its eligible bases may be relied on, and no contribution from an ineligible basis is carried forward. Reasoning derived from eligible premises remains eligible although no source passage states its conclusion. This defines "otherwise eligible" in DR-077 P5-10; P5-10 is unchanged.
  (P6-3) Unsourced propositions may be recorded, displayed with a label, used as discovery leads or candidate claims, and declared as explicit assumptions whose dependencies are visible (PR-040, PR-041). They are not status-affecting inputs. Whether accepted assumptions may affect status is deferred until status rules are decided (PR-044, PR-093).
  (P6-4) An LLM statement that a source says something, made without a located and anchored passage, may carry the asserted `EVIDENCE` kind (DR-074) but is unsourced: it is never grounded evidence, never shown as a verified citation, and is a discovery lead only. Before it can take part in an evidential relationship, the source must be held and eligible (DR-022), a passage located and anchored (DR-067, DR-070, DR-071), fidelity checked against that passage (DR-077 P5-7; DR-078 D5), and use in context accepted (DR-077). Attribution of the work to an author remains a separate proposition (DR-078). Discrepancies between the recalled statement and the source are recorded, not silently corrected.
  (P6-5) This decision defines no status transition, threshold or computation. `UNVERIFIED` and `INSUFFICIENT_EVIDENCE` keep their DR-076 meanings; status rules remain governed by PR-044 / PR-093. P6-2 governs only which inputs status computation may consume.
  (P6-6) Eligibility follows grounding, not declared origin. An ungrounded proposition remains ineligible whether LLM-authored, copied or paraphrased by a human, repeated by another model or accepted by a human. Known origin is preserved; unknown origin is recorded as unknown and never invented. Acceptance does not change grounding, origin or evidential standing. Grounding changes only through anchoring with accepted relationships (P6-4) or valid derivation (P6-1).
  (P6-7) Tarka may display unsourced explanations, hypotheses, candidate claims, research leads and assumptions. Unsourced content must be clearly labelled with its grounding classification and known origin. Where the content is model-originated, its available model provenance must also be disclosed. Unknown origin must remain explicitly unknown. Unsourced content must not be presented as an evidence-backed answer or finding. Where eligible evidence is absent, Tarka discloses that limitation (PR-161, PR-162). Displaying unsourced content does not constitute acceptance and does not make it an accepted premise or a status-affecting input. A model's self-reported confidence is never presented as evidential uncertainty.
  (P6-8) This policy is domain-neutral. Any stricter domain-specific constraints, where separately approved, remain unaffected.
- **Why:** completes the treatment of model knowledge left open by DR-073 … DR-078 within DR-017, DR-019, DR-061 and PR-122; prevents recalled citations and re-authored model output from entering reasoning as grounded inputs; preserves legitimate derivation and visible assumptions.
- **Not decided:** status definitions, thresholds, transitions and propagation, including whether partially supported premises propagate standing (PR-044, PR-093); whether accepted assumptions may affect status (O2 revisit); the meaning of `ASSUMPTION`; kind exclusivity; formal-inference acceptance; reasoning-record, derivation and grounding representation; the representation of bases, reasoning paths and dependencies (reasoning-record architecture study); provider, deployment and external processing (DR-009, PR-174, PR-193); LLM tool use (PR-213); confidence bands (PR-163); evaluation thresholds (PR-201, PR-203); web capture and curated corpora (PR-214, DR-043); renaming the P6/P7 labels (DR-078 D9).
- **Sources:** product-owner decision (session, 2026-11-28; P6 study and revisions); [ADR-0035](architecture/decisions/0035-unsourced-propositions-grounding-and-reasoning-eligibility.md) · **Related:** DR-003, DR-017, DR-019, DR-022, DR-061, DR-067, DR-070, DR-071, DR-073 … DR-078, ADR-0009, ADR-0010, ADR-0030 … ADR-0034, PR-034, PR-035, PR-040, PR-041, PR-044, PR-093, PR-115, PR-122, PR-152, PR-160 … PR-162, PR-210
- **Allowed:** labelled display of unsourced explanations, hypotheses, candidate claims, research leads and explicit assumptions; reasoning operations whose inputs all have eligible bases · **Not allowed:** status-affecting reasoning that relies on an unsourced input, including where the proposition also has a source relationship; carrying forward a contribution from an ineligible basis; recalled citations shown as citations or used as grounded evidence; grounding, origin or standing changed by acceptance, repetition, model agreement, paraphrase or re-authoring; invented origin; unsourced content presented as an evidence-backed answer or finding; display treated as acceptance; reading this decision as defining any status transition or resolving any item under *Not decided*
- **Risk if ignored:** model knowledge or fabricated citations laundered into reasoning; legitimate derivation or assumptions wrongly excluded
- **Revisit if:** status rules are decided (O2 revisit); provider or tool-use decisions change the risk profile
- **Reviewer:** product owner · **Review trigger:** PR-044 / PR-093 status rules; DR-009
- **Note (2026-11-30):** DR-087 (ADR-0038) makes `Inference` the canonical structured representation of explicit derivation relationships; P6 is unchanged and remains broader than that entity. DR-088 (ADR-0039) computes grounding classification and eligibility in reasoning runs; they are never assigned.

---

### DR-080 — M0 development tooling: Node.js 22 LTS, pnpm workspace, Vitest, Biome, GitHub Actions
`TECHNICAL` `OPERATIONAL` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28):** The M0 development foundation uses:
  - **Runtime:** Node.js 22 LTS.
  - **Package manager and layout:** pnpm with a pnpm workspace; exact dependency versions pinned and the lockfile committed.
  - **Language and validation:** TypeScript with strict compiler settings, and Zod (DR-062).
  - **Tests:** Vitest.
  - **Lint and format:** Biome.
  - **CI:** GitHub Actions on GitHub-hosted runners, installing from the committed lockfile.
- **Why:** M0 needs a reproducible, local-first toolchain before schema work; DR-008's tooling items were only proposals.
- **Not decided:** application framework, API server, database, ORM, LLM providers, embeddings, search, authentication, deployment (DR-008, DR-009); any domain schema (Step 2 remains separately authorised).
- **Sources:** product-owner approval (session, 2026-11-28) · **Related:** DR-007, DR-008, DR-042, DR-062, ADR-0013, ADR-0014
- **Allowed:** development tooling, toolchain tests and CI checks · **Not allowed:** treating Vite (installed only as Vitest's required peer dependency) or any other DR-008 item as approved for the application; adding cloud or paid services beyond GitHub-hosted CI runners without approval
- **Risk if ignored:** unreproducible builds; tooling chosen ad hoc
- **Revisit if:** a tool proves unsuitable or unsupported, or Node.js 22 leaves LTS
- **Reviewer:** product owner · **Review trigger:** next major tooling upgrade
- **Note (2026-12-01):** The runtime item (Node.js 22 LTS) is superseded by [DR-094](#dr-094--development-and-ci-runtime-nodejs-24230) (Node.js 24.23.0, `engines >=24.23.0 <25`). This entry is otherwise unchanged.

---

### DR-081 — M1 source-kernel domain-model decisions and acceptance criteria
`TECHNICAL` `DATA` · **APPROVED** · 2026-11-28
- **Decision (approved 2026-11-28):** For the M1 Source and Evidence Kernel:
  - **D1 Edition:** only `id` and `workId` are defined. The remaining Edition metadata schema is not frozen; `published` vs `years` and metadata verification tags are deferred; no other metadata fields are introduced.
  - **D2 Licence scope:** `LicenceRecord.scope` takes `UNDERLYING_WORK`, `EDITION_APPARATUS`, `DIGITAL_REPRESENTATION` or `ANNOTATION_LAYER`. Scope and attachment level are separate concepts; no one-to-one mapping between them is enforced.
  - **D3 Locus scope target:** a Locus carries a typed reference to a Work or an Edition, which must match its CitationScheme's scope (`WORK` → Work, `EDITION` → Edition).
  - **D4 Snapshot origin:** `SourceSnapshot.producedBy` supports only `ACQUISITION`. Derivation and correction workflows are deferred; no correction structures are introduced.
  - **D5 Kinds:** Agent kinds (`PERSON`, `ORGANISATION`, `TOOL`, `MODEL`, `USER`) and Source kinds (`DIGITAL_TEXT`, `SCAN`, `PRINT_REFERENCE`) are versioned, append-only core enumerations: existing values are never silently removed or reused; new values require an approved core change; no namespaced extension values.
  - **D6 Hashing:** SHA-256 over the canonical text bytes (ADR-0027) via Node.js `node:crypto`; `@types/node` remains a development dependency; digests are lowercase hexadecimal; algorithm identification alongside stored hashes stays deferred (ADR-0027 rule 9).
  - **Acceptance criteria:** M1 is complete when M1-AC01 … M1-AC10 are met: (01) Work, Edition and Source relationships follow the approved source model; (02) SourceSnapshot and Passage preserve original source text without normalization; (03) Passage ordering and relationships follow DR-068; (04) source text hashes follow DR-071 and ADR-0027; (05) EvidenceAnchor validation follows approved structural rules without claiming grapheme safety; (06) rights calculations follow ADR-0012 and preserve unknown restrictions; (07) provenance, verification, licensing and availability remain separate concepts; (08) no implementation bypasses P5, P6 or P7 safeguards; (09) all implemented behaviour has automated tests, including negative cases; (10) deferred decisions remain explicitly blocked rather than implemented through assumptions.
- **Why:** M1 review identified field-level choices not fixed by ADR-0001 … ADR-0028 or the source model.
- **Not decided:** remaining Edition metadata; derivation and correction workflows; grapheme segmentation (OQ-E13); SourceSnapshot hash serialisation (ADR-0028 §6); composite EvidenceAnchor hash (OQ-E18); anchor migration (OQ-E19); hash algorithm identification (ADR-0027 rule 9); rights mapping per use context (OQ-L01, OQ-L15); `LOCUS_MAPS_TO` and `DESIGNATED_ROOT_TEXT_FOR` contracts.
- **Sources:** product-owner approval (session, 2026-11-28; M1 domain-model review) · **Related:** DR-007, DR-062, DR-080, ADR-0001, ADR-0004, ADR-0006, ADR-0011, ADR-0016, ADR-0027
- **Allowed:** implementing the decisions above in the M1 kernel · **Not allowed:** adding Edition metadata fields, derivation variants or kind values without approval; reading D2 as a scope-to-attachment rule
- **Risk if ignored:** field-level assumptions frozen into stored data
- **Revisit if:** Edition metadata, correction workflows or a non-Node runtime are taken up
- **Reviewer:** product owner · **Review trigger:** next change to these schemas
- **Note (2026-11-30):** Final M1 field review approved: `Work.title`, `Source.providerAgentId` and `Source.format` are deferred and not modelled (Work titles and metadata need a decision; the provider is recorded on the Acquisition; file formats on the Manifest). `Work.extensionFields` (ADR-0011), `Acquisition.providerAgentId` and `Locus.address` (the address within the scheme, without the scheme prefix) are retained. Decisions D1–D6 above are unchanged.
- **Note (2026-12-01):** Under [DR-095](#dr-095--grapheme-boundary-validation-within-a-passage-resolves-oq-e13), anchor validation may report grapheme safety (PASS) for boundaries established in the pinned environment; M1-AC05's restriction continues to apply wherever DR-095 does not establish them. This entry is otherwise unchanged.
- **Note (2026-12-27):** [DR-098](#dr-098--recognised-text-as-derived-source-snapshots) adds the `RECOGNITION` and `CORRECTION` snapshot origins for OCR only, with mandatory fail-closed protection against AnchorReferences and reasoning runs during M8; D4 remains in force for all other derivations. This entry is otherwise unchanged.

---

### DR-082 — M2 PDF ingestion: scope, pdfjs-dist, operator-list extraction, PdfExtraction record, Node.js 22.13
`TECHNICAL` `DATA` `SECURITY` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30):**
  1. **Scope.** The M2 PDF ingestion implementation (`packages/ingestion`) is approved within its defined scope: private research uploads through the USER_SUPPLIED pathway (DR-028, DR-024) with a required rights attestation; original bytes kept in content-addressed, write-once storage and identified by SHA-256; text-layer extraction with page-level results; provenance via M1 `Acquisition` and `ProvenanceRecord` (`acquire`, `parse`); outcomes use the existing lifecycle states `ACQUIRED` and `PARSE_FAILED`. Official-corpus uploads are refused (`BLOCKED`).
  2. **Dependency.** `pdfjs-dist` is the PDF extraction dependency, pinned at exactly 6.5.438; its optional native canvas package is not installed.
  3. **Extraction method.** Text is read from the operator list as each glyph's mapped Unicode, in content-stream order (`operator-list-glyph-unicode`), not from `getTextContent()`, which drops or rewrites characters (ZWJ, ZWNJ, zero-width space, soft hyphen, RLM removed; U+FEFF, NBSP, tab, U+2028 turned into spaces). The method is isolated behind the `PdfTextExtractor` interface.
  4. **Traceability record.** `PdfExtraction` is approved as the intermediate, non-citable output of the `parse` activity: PDF SHA-256, extractor name, version and method, extraction time, and per-page status, text runs (exact text, ADR-0027 hash, positioning operators, invisibility, unmapped glyph count) and warnings.
  5. **Runtime.** The minimum Node.js version is 22.13.0 (within Node.js 22 LTS, DR-080), as required by `pdfjs-dist`.
- **Conditions:**
  - The exact dependency version and extraction method are preserved; any change is a governed change.
  - A PDF.js upgrade requires the Unicode fidelity regression tests to pass (Devanagari, Vedic accents in both orders, NFC/NFD distinctness, ZWJ/ZWNJ, U+FEFF and other format and space characters, astral characters, punctuation, and the pinned lone-surrogate behaviour).
  - Any change in extraction behaviour is investigated before upgrading.
  - Use of the operator-list API (glyph objects, which are not part of PDF.js's typed public API) remains isolated in the extractor adapter.
  - No OCR and no external processing are authorised.
  - Extraction does not establish authenticity, accuracy, authority, rights approval or activation; no SourceSnapshot, Passage, VerificationRecord or LicenceRecord is created by ingestion.
- **Known limitation recorded:** PDF.js rewrites a ToUnicode entry for an unpaired surrogate (U+D800) as U+10000 inside the library; this cannot be detected from its output and is pinned by a test.
- **Why:** M2 needs reproducible, fidelity-preserving acquisition and extraction before any Taittirīya Saṃhitā material can be considered.
- **Not decided (remain open):** official-corpus acquisition approval (source-model.md §5; DR-032 / OQ-L04; OQ-L01 / OQ-L15; DR-043 / OQ-L05; DR-033); Passage segmentation for PDF-derived sources, page loci and the TS citation scheme (OQ-E14, OQ-V03); availability holding for unverified PDF text and OCR governance (PR-152, DR-047); the licence record and its scope for a user attestation (DR-081 D2); the Source ↔ Acquisition link before a snapshot exists; where workspace scope is represented on Source records (DR-024); the default maximum file size; the "official corpus" / "private research corpus" terminology versus governed terms; PR-220's documentation-only wording.
- **Sources:** product-owner approval (session, 2026-11-30; M2 report) · **Related:** DR-007, DR-021, DR-022, DR-023, DR-024, DR-028, DR-071, DR-080, DR-081, ADR-0004, ADR-0009, ADR-0010, ADR-0012, ADR-0021, ADR-0027
- **Allowed:** private PDF ingestion as described; upgrading PDF.js after the fidelity tests pass and any behaviour change is investigated · **Not allowed:** official-corpus ingestion; OCR; external processing; using `getTextContent()` text as the text of record; treating extracted text as verified, authoritative, rights-cleared, citable or active
- **Risk if ignored:** silent character loss in Sanskrit text; unverified material entering the official corpus
- **Revisit if:** official-corpus approval, Passage segmentation or OCR governance is decided; PDF.js changes its operator-list glyph objects
- **Reviewer:** product owner · **Review trigger:** any PDF.js upgrade; any change to the extraction method
- **Note (2026-12-01):** Item 5 (minimum Node.js 22.13.0) is superseded by [DR-094](#dr-094--development-and-ci-runtime-nodejs-24230) (Node.js `>=24.23.0 <25`); `pdfjs-dist` 6.5.438 declares support for Node.js `>=24`. The `pdfjs-dist` pin, the extraction method and all conditions are unchanged.
- **Note (2026-12-27):** [DR-097](#dr-097--local-ocr-authorisation-for-private-research) supersedes only the condition "No OCR … is authorised", and only for local, explicitly started OCR of private `USER_SUPPLIED` uploads; the "no external processing" condition and all other parts of this entry are unchanged.

---

### DR-083 — M3 passages from PDF text, physical page provenance, `pdf.page@1` segmentation, run concatenation, exact search
`PRODUCT` `ARCHITECTURE` `DATA` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; product owner decisions on proposals P1 … P6):**
  - **P1 — PDF text as `Passage.original` (approved).** PDF text-layer extraction may become a Passage's `original`, provided the exact extracted Unicode is preserved; the extraction method and extractor version are recorded in `parse` provenance; the resulting snapshot remains `UNVERIFIED`; and extraction success implies no source authenticity, scholarly accuracy or verification.
  - **P2 — Evidence eligibility (modified).** No universal PDF-specific evidence restriction and no new verification status are introduced. The existing DR-077 acceptance requirements, DR-079 grounding and eligibility rules, the P5/P6/P7 constraints and the existing verification and provenance model apply. A stricter human-collation requirement against the relevant printed edition for official Vedic research may be proposed as a separate domain-specific decision; it is not implemented until separately approved.
  - **P3 — Physical page versus scholarly Locus (approved).** A PDF page index is physical acquisition provenance. It is not automatically an Edition- or Work-scoped Locus. Printed page or folio references become Loci only when established from the relevant edition. Printed page numbers are never inferred from PDF page indexes.
  - **P4 — PDF segmentation (approved with conditions).** For the initial PDF ingestion profile, one Passage per PDF page, declared by an explicit, named, versioned profile (`pdf.page@1`) recorded in provenance. This is physical page segmentation, not scholarly segmentation: mantras, anuvākas, sections or other scholarly boundaries are not inferred. The flat, non-overlapping Passage model is preserved and Passages are not merged. A materially different segmentation produces a separately governed snapshot or versioned representation and never silently mutates existing Passages.
  - **P5 — Text-run concatenation (approved).** Text runs are concatenated exactly in content-stream order. No spaces, newlines or other characters that were not extracted are inserted. Line and run boundaries are kept in separate layout metadata, with offsets against the exact `original` text. `original` is not normalised.
  - **P6 — Search matching (approved).** Initial search matches exact code points against `original` Passage text, is scoped to the relevant workspace, preserves the original text in results, returns source and snapshot identity and physical page provenance where available, and discloses verification state. Search relevance never establishes truth, authority or evidential sufficiency. Accent-insensitive, transliteration-insensitive and normalised search remain deferred until OQ-E03 / DR-051 is resolved and a separate, versioned search-key profile is approved.
  - **OQ-V03 remains OPEN.** No Taittirīya Saṃhitā-specific citation scheme is invented or implemented; it requires the appropriate scholarly reviewer (DR-048) and an approved edition choice.
- **Why:** M3 needs identifiable, traceable passages and source-grounded search before any reasoning work, without inventing scholarly structure or relaxing evidence rules.
- **Not decided (remain open):** OQ-V03 (TS citation scheme); OQ-E14 beyond the `pdf.page@1` physical profile (scholarly segmentation per extension); OQ-E03 / DR-051 and any search-key profile; a domain-specific collation requirement for official Vedic research (P2); official-corpus acquisition (DR-082); SourceSnapshot content hash serialisation (ADR-0028 §6); grapheme-boundary checks (OQ-E13).
- **Sources:** product-owner decisions (session, 2026-11-30; M3 governance analysis, proposals P1 … P6) · **Related:** DR-024, DR-028, DR-051, DR-053, DR-064, DR-068, DR-071, DR-077, DR-079, DR-081, DR-082, ADR-0005, ADR-0012, ADR-0016, ADR-0021, ADR-0022, ADR-0024, ADR-0025
- **Allowed:** `pdf.page@1` snapshots and Passages from PDF text layers; layout metadata outside `original`; exact, workspace-scoped search with provenance and verification disclosure · **Not allowed:** inferred scholarly boundaries or citation schemes; treating a PDF page index as a Locus or printed page; inserted or normalised characters in `original`; merging or rewriting Passages; ranking or relevance presented as evidence, truth or authority; cross-workspace results
- **Risk if ignored:** physical page numbers presented as scholarly references; silent text alteration; search hits mistaken for evidence
- **Revisit if:** OQ-V03, OQ-E14 for an extension, OQ-E03 / DR-051, or a Vedic collation requirement is decided
- **Reviewer:** product owner · **Review trigger:** any new segmentation profile or search-key profile

---

### DR-084 — M3 clarifications: blank pages, invisible OCR text, collation disclosure, combining-sequence disclosure
`PRODUCT` `DATA` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; clarifies the implementation of DR-083, which is unchanged):**
  - **D1 — Blank pages (empty Passage rejected).** A page with no text and no images creates no Passage. It stays represented at page level as `NO_CONTENT`, with its PDF page index and extraction provenance preserved, and search reports it as not searchable.
  - **D2 — Invisible OCR text (exclusion approved).** A page containing invisible text (as used by OCR layers) produces no Passage. Its page outcome and warning are preserved. Invisible OCR text is not treated as verified source text; OCR remains outside M3.
  - **D3 — Verification disclosure (modified).** Original `EDITION_COLLATION` verification records are preserved and returned unmodified. FAIL and PARTIAL outcomes remain explicitly distinguishable. Integrity verification is not textual verification. No new status is introduced, and failed or partial outcomes are not mapped into an unapproved status. A successful, accepted edition collation may support the applicable verified state only where the existing governed model permits it: because no approved rule yet maps collation records to the derived verification states of source-model.md §8 (`HUMAN_VERIFIED`, `EXPERT_VERIFIED`, `FAILED`, `DISPUTED`), only `UNVERIFIED` is derived (when no collation record exists); with collation records present, no derived state is assigned. DR-077, DR-079 and existing verification semantics are unchanged.
  - **D4 — Partial grapheme matching (deferred).** Exact code-point matching is retained and grapheme boundaries stay `NOT_EVALUATED`; grapheme-safe matching is not claimed. A match that starts with, or is followed by, a combining mark (Unicode General_Category M, with the Unicode version reported) is disclosed as such and not presented as a complete textual match. This disclosure is not a grapheme check (it does not cover, e.g., virama-joined clusters). OQ-E13 stays open; no normalisation or search-key profile is introduced.
- **Why:** M3 review of choices left open by DR-083.
- **Not decided (remain open):** the rule mapping verification records to the derived verification states of source-model.md §8 (needed before search can report a verified state; requires a separate decision); OQ-E13 (grapheme segmentation); OCR governance; the optional domain-specific collation requirement for official Vedic research (DR-083 P2).
- **Sources:** product-owner decisions (session, 2026-11-30; M3 report) · **Related:** DR-047, DR-064, DR-077, DR-079, DR-082, DR-083, ADR-0010, ADR-0022
- **Allowed:** as above · **Not allowed:** empty Passages for blank pages; Passages from invisible text; new verification statuses or unapproved mappings; claiming grapheme-safe matches
- **Risk if ignored:** empty or OCR-derived Passages presented as source text; failed collation hidden behind a single status
- **Revisit if:** a verification-state mapping, OQ-E13 or OCR governance is decided
- **Reviewer:** product owner · **Review trigger:** any change to page representation or verification disclosure
- **Note (2026-12-27):** [DR-099](#dr-099--verification-of-recognised-and-corrected-text) maps verification records to derived states for OCR recognition and correction snapshots only, scoped to the exact artifact verified; the general mapping named under "Not decided" remains open, and D2 (exclusion of invisible OCR text layers) is unchanged. This entry is otherwise unchanged.

---

### DR-085 — Tarka reasoning records: Inquiry, Question, Proposition, claim role, KindAssignment and Definition
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; M4A dispositions T1, T6, T10, A1, A3, A5 and the Question/Inquiry correction):** Every statement Tarka reasons about is an immutable, workspace-scoped `Proposition`; *claim* is a contextual role within an Inquiry; source-layer records stay separate. Identity, epistemic kind (`KindAssignment`, with origin, context and acceptance history; no exclusivity), inquiry role and acceptance for a use are distinct. A materially revised proposition receives a new identity referencing its predecessor; nothing transfers and nothing is deleted. `CLAIM` is the only role with an approved basis; premise and assumption are acceptance uses (DR-086). `Definition` is scoped and traceable, not universally authoritative. A genuinely new research objective creates a new Inquiry; related follow-up questions may share an Inquiry; a materially revised question receives a new Question version; Inquiry identity, Question identity and Question version are distinct. Detail: [ADR-0036](architecture/decisions/0036-tarka-reasoning-records.md).
- **Why:** Tarka needs durable, auditable records; ADR-0033 §15 left Claim vs Statement open.
- **Not decided:** kind exclusivity; PR-083; Definition acceptance (OPEN); `DefinitionApplication` (DEFERRED); role vocabulary beyond `CLAIM` (DEFERRED); question materiality (OPEN); storage, API and UI.
- **Sources:** product-owner approval (session, 2026-11-30; M4A study revisions 1–6) · **Related:** DR-002, DR-003, DR-073 … DR-079, DR-086 … DR-089, ADR-0017, ADR-0029 … ADR-0035, PR-032, PR-040, PR-080, PR-091
- **Allowed:** reasoning records as described · **Not allowed:** separate Statement/Claim or EvidenceItem entities; carrying acceptances or relationships to a revised proposition; treating a kind as a verdict or a definition as universally authoritative; automatic materiality decisions
- **Risk if ignored:** silent reuse of authorizations; unauditable reasoning inputs
- **Revisit if:** kind exclusivity, role vocabulary, Definition acceptance or materiality is decided
- **Reviewer:** product owner · **Review trigger:** M4B implementation of reasoning records

---

### DR-086 — Tarka acceptance: structured scope, seven uses and the ACCEPT / REJECT / WITHDRAW lifecycle
`PRODUCT` `ARCHITECTURE` `SECURITY` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; M4A dispositions T2, T7 and the pre-recording Question-scope refinement):** Every `Acceptance` records inquiry; Question identity and version (part of the scope whenever the intended use depends on that question; recording the Question version is mandatory); exact target record; use; optional specific operation; accountable human principal; decision; provenance. Free text never defines scope. Uses: `PREMISE`, `ASSUMPTION`, `EVIDENCE_RELATIONSHIP`, `INFERENCE`, `CONTRADICTION`, `KIND_ASSIGNMENT`, `PARAPHRASE_FAITHFULNESS` (the human review required by P5-7(c)). Uses are not kinds, statuses or roles; accepting a premise is not accepting an inference that uses it; no acceptance establishes truth, support or evidential sufficiency; there is no status field. Events `ACCEPT`, `REJECT`, `WITHDRAW` are append-only; for one identical scope the most recent event determines the current state, and a withdrawn acceptance never revives from an older `ACCEPT`. An acceptance is reused only for an identical scope; an Inquiry-scoped acceptance may be reused across related questions only when the authorized use is genuinely identical; material changes may require reassessment through new events. MVP: a single accountable human principal. Detail: [ADR-0037](architecture/decisions/0037-tarka-acceptance-scope-uses-and-lifecycle.md).
- **Why:** DR-077 requires scoped, itemised, append-only human acceptance; ADR-0033 §15 left the schema and the reasoning-context identification open.
- **Not decided:** cross-reviewer reuse and multi-reviewer workflows (OPEN); acceptance uses for Definitions, Arguments, Counterarguments and target-layer assignments (OPEN); formal inference steps (OPEN); materiality rules (OPEN); authentication (PR-192).
- **Sources:** product-owner approval (session, 2026-11-30) · **Related:** DR-003, DR-022, DR-023, DR-024, DR-076, DR-077, DR-079, DR-085, DR-087 … DR-089, ADR-0033, ADR-0035, ADR-0036, PR-041, PR-191, PR-192
- **Allowed:** acceptance as described · **Not allowed:** automated or model acceptance; acceptance naming or setting a status; reuse across non-identical scopes; editing or deleting events
- **Risk if ignored:** status laundering through unscoped or blanket acceptance
- **Revisit if:** multi-reviewer workflows, authentication or materiality rules are decided
- **Reviewer:** product owner · **Review trigger:** M4B acceptance implementation

---

### DR-087 — Tarka reasoning relationships: AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument and Counterargument
`PRODUCT` `ARCHITECTURE` `DATA` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; M4A dispositions T3, T4, T5, T9 (Argument and Counterargument), A2 option (a) and A4):** A descriptive relationship taxonomy (R1–R12) that adds no eligibility or status rule; P6 (DR-079) is applied, not narrowed. `AnchorReference` links a Proposition to an EvidenceAnchor (`VERBATIM` / `PARAPHRASE`); structural, identity, passage-boundary, hash, grapheme-boundary, verbatim-fidelity, paraphrase-faithfulness, contextual-use acceptance, P6 classification and P6 eligibility are separate concerns, and full validity requires every applicable check. `EvidenceRelationship` has polarity `SUPPORTS` or `CONTRADICTS` only. `Inference` is the canonical structured representation of explicit derivation relationships; inference dependencies are acyclic; P6 itself remains broader than the entity. `Contradiction` preserves endpoints, provenance and basis and never changes status automatically. Argument and Counterargument are durable structured groupings that reference existing records without their own inference logic; composite acceptance never authorizes components; a Counterargument may be recorded as an inactive proposal; their acceptance policy is DEFERRED. OQ-E13 is resolved before EvidenceAnchors requiring grapheme-boundary validation can be fully validated and activated; pending checks leave a basis not currently eligible, not permanently ineligible. Detail: [ADR-0038](architecture/decisions/0038-tarka-reasoning-relationships.md).
- **Why:** completes the evidence-relationship representation (GAP-1) and the inference representation without changing DR-074, DR-075, DR-078 or DR-079.
- **Not decided:** whether an unreviewed paraphrase counts as a P6 direct-source basis (OPEN); trivial contradiction detection; independence calculus; formal inference acceptance; Argument / Counterargument acceptance (DEFERRED); whether arguments as units affect status; OQ-E13, OQ-E18, OQ-E19; polarity values beyond `SUPPORTS` / `CONTRADICTS`.
- **Sources:** product-owner approval (session, 2026-11-30) · **Related:** DR-022, DR-064, DR-067 … DR-071, DR-074, DR-075, DR-077, DR-078, DR-079, DR-083, DR-085, DR-086, DR-088, DR-089, ADR-0022 … ADR-0027, ADR-0030, ADR-0031, ADR-0033 … ADR-0037, PR-040, PR-041, PR-050, PR-070 … PR-073
- **Allowed:** relationship records as described · **Not allowed:** treating a relationship, anchor, search result or extracted text as evidence by itself; narrowing P6 to one relationship type; activating anchors whose grapheme check is unevaluated; composite acceptance authorizing components
- **Risk if ignored:** evidence laundering; P6 silently narrowed
- **Revisit if:** OQ-E13 is decided; status rules are decided; Argument / Counterargument acceptance is decided
- **Reviewer:** product owner · **Review trigger:** M4B implementation; OQ-E13 decision

- **Note (2026-11-30):** How the `EVIDENCE` endpoint of an `EvidenceRelationship` is established is now recorded by [DR-090](#dr-090--evidencerelationship-structural-recording-and-inquiry-specific-reasoning-use) (ADR-0041): recording requires existing endpoints in one workspace, an approved polarity and origin, but no `EVIDENCE` KindAssignment; `EVIDENCE` classification, acceptance and P6 eligibility are established per inquiry and operation when a reasoning operation relies on the relationship. This entry is otherwise unchanged.
- **Note (2026-11-30):** Contradiction recording is detailed by [DR-091](#dr-091--contradiction-inactive-recording-before-acceptance-basis-and-endpoints) (ADR-0042): inactive recording before `CONTRADICTION` acceptance; required exact-text basis; two distinct endpoints in one workspace, kept in the supplied order; duplicates not rejected. This entry is otherwise unchanged.
- **Note (2026-11-30):** Argument and Counterargument recording is detailed by [DR-092](#dr-092--argument-and-counterargument-recording-as-durable-groupings) (ADR-0043): author is the record origin; components are EvidenceRelationships, Inferences or Propositions, at least one, kept in order with repeats; Counterargument targets Argument, Inference or EvidenceRelationship for now (premise acceptance and Conclusion deferred); no semantic validation. Acceptance remains DEFERRED. This entry is otherwise unchanged.
- **Note (2026-12-01):** OQ-E13 is decided by [DR-095](#dr-095--grapheme-boundary-validation-within-a-passage-resolves-oq-e13) (ADR-0045). The pending-check rule continues to apply to grapheme results that are context-dependent or evaluated in an unmatched environment. This entry is otherwise unchanged.
---

### DR-088 — Tarka reasoning runs: ReasoningRun, StageRecord, Conclusion, uncertainty, what-if and challenge runs, interim status
`PRODUCT` `ARCHITECTURE` `DATA` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; M4A dispositions T8, T9 (StageRecord and uncertainty), T11, T12, T13, A6):** A `ReasoningRun` is immutable and records the inquiry, the exact Question identity and version, active inputs, acceptances and validation results relied on, exclusions with reasons, sources by governed identifiers and hashes (passage `contentHash`, anchor `quotedTextHash`, acquisition SHA-256), rule and pipeline versions, configuration, outputs, provenance, uncertainty, limitations and timestamps; no canonical serialisation or hashing is invented and ADR-0028 §6 stays open. `StageRecord` and `Conclusion` are durable run outputs; "Why?" and human-readable presentation are derived views. An asserted `UNCERTAINTY`-kind Proposition and a run-produced `UncertaintyAssessment` are distinct; no confidence scores, thresholds or reason taxonomy (A6 DEFERRED). What-if runs are separate immutable runs with explicit modification manifests. A ChallengeRun references an exact conclusion version, preserves the original run, reports differences and assigns no PR-074 outcome until its rules are approved. Until a status algorithm is governed, claim status evaluation remains `UNVERIFIED`; P6 classification and eligibility, acceptance and provenance are still evaluated; no direct status assignment. Detail: [ADR-0039](architecture/decisions/0039-tarka-reasoning-runs.md).
- **Why:** DR-014 and ADR-0033 §9.7 require reproducible, traceable reasoning; PR-070 … PR-073 require challenge.
- **Not decided:** status algorithm, thresholds, coexistence, persistence, propagation (PR-044, PR-093, GAP-1b) — a separate governance track, not a prerequisite for this architecture; PR-074 outcome rules; linking asserted uncertainty to its subject (OPEN); uncertainty reason vocabulary (DEFERRED); PR-163; OQ-E21; ADR-0028 §6.
- **Sources:** product-owner approval (session, 2026-11-30) · **Related:** DR-002, DR-003, DR-014, DR-075, DR-076, DR-077, DR-079, DR-084, DR-085 … DR-087, DR-089, ADR-0004, ADR-0027, ADR-0028, ADR-0031 … ADR-0033, ADR-0035 … ADR-0038, PR-041, PR-052, PR-070 … PR-074, PR-160 … PR-163
- **Allowed:** runs as described · **Not allowed:** mutating runs or conclusions; assigning PR-074 outcomes; producing statuses other than `UNVERIFIED` without governed rules; confidence scores
- **Risk if ignored:** irreproducible or silently changed conclusions
- **Revisit if:** status rules or PR-074 outcome rules are decided
- **Reviewer:** product owner · **Review trigger:** status-rule decision; M4B run implementation

- **Note (2026-11-30):** Implementation interpretations of this decision are recorded by [DR-093](#dr-093--reasoning-runs-implementation-interpretations-and-p6-grounding-classification) (ADR-0044): explicit input selection with consulted records kept separate; candidate conclusion; unauthenticated single-user principal; exclusion-only what-if; ChallengeRun as a `CHALLENGE` mode; kinds in the Claims stage; and P6-1 grounding-classification semantics. This entry is otherwise unchanged.
- **Note (2026-12-01):** [DR-095](#dr-095--grapheme-boundary-validation-within-a-passage-resolves-oq-e13) (ADR-0045 §2.5) adds optional run-record fields for grapheme validation: `ReasoningRun.segmentation` and `CheckResult.graphemeReason` / `graphemeSegments`. They are provenance only; no serialisation, hash or identity is defined, and ADR-0028 §6 remains open. This entry is otherwise unchanged.
---

### DR-089 — Claim target layer for evidence gate G4: TargetLayerAssignment
`ARCHITECTURE` `DATA` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30):** A `TargetLayerAssignment` states that a proposition, in its claim role in an inquiry, concerns a target layer (one value from an extension vocabulary), with origin and provenance; a claim may have several. An LLM-proposed assignment requires accountable human acceptance before use, preserving ADR-0033's requirement; a proposed assignment is never treated as accepted; the acceptance use that records this remains OPEN. G4 compares the passage's existing `Source.layer` with the claim's active target layer(s) by layer equality; DR-022 eligibility is therefore relative to the claim; without an active assignment G4 is pending and DR-022 is not currently satisfied for that use. Layer values come only from extension vocabularies; no Vedic-specific default. Detail: [ADR-0040](architecture/decisions/0040-claim-target-layer-for-evidence-gate-g4.md).
- **Why:** G4 needs a claim-side target layer; ADR-0033's matrix already treats it as proposable and acceptable.
- **Not decided:** the acceptance use for target-layer assignments (OPEN); G4 evaluation with several target layers (OPEN); DR-066; extension layer vocabularies.
- **Sources:** product-owner approval (session, 2026-11-30) · **Related:** DR-019, DR-020, DR-022, DR-045, DR-057, DR-066, DR-077, DR-079, DR-085 … DR-088, ADR-0010, ADR-0011, ADR-0020, ADR-0033, ADR-0035 … ADR-0039, PR-113, PR-150 … PR-152
- **Allowed:** target-layer assignments as described · **Not allowed:** using an unaccepted LLM-proposed assignment; inferring a target layer; domain-specific defaults in the core
- **Risk if ignored:** substitution of one textual layer for another as evidence
- **Revisit if:** the acceptance use or multi-layer evaluation is decided; DR-066 is decided
- **Reviewer:** product owner · **Review trigger:** M4B evidence activation

---

### DR-090 — EvidenceRelationship: structural recording and inquiry-specific reasoning use
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; two-stage EvidenceRelationship policy):** (Stage 1) An `EvidenceRelationship` may be recorded when both proposition endpoints exist, both belong to the same workspace (DR-024), its polarity is `SUPPORTS` or `CONTRADICTS` (DR-087), and its origin and provenance are recorded. Recording does not require an `EVIDENCE` KindAssignment and implies no acceptance, verification, eligibility, truth, sufficiency or status change; the record is inactive (DR-077). (Stage 2) A reasoning operation may rely on the relationship as an eligible basis only if, for that operation's exact context, the source proposition has an `EVIDENCE` KindAssignment in the operation's inquiry whose consumption meets the kind-acceptance requirements (DR-077 P5-9; DR-086 `KIND_ASSIGNMENT`), the relationship is accepted as DR-077 / DR-086 require (`EVIDENCE_RELATIONSHIP`, plus `PARAPHRASE_FAITHFULNESS` for a paraphrased endpoint), and DR-079 grounding and eligibility are satisfied, including DR-087's pending-check rule (OQ-E13). Otherwise it is not an eligible basis for that operation and remains recorded and visible. Structurally invalid, recorded-but-not-eligible, not-currently-eligible and eligible are distinct outcomes. An `EVIDENCE` kind never makes a relationship eligible by itself or its source proposition true; `SUPPORTS` is not `SUPPORTED` and `CONTRADICTS` is not false. Detail: [ADR-0041](architecture/decisions/0041-evidence-relationship-recording-and-inquiry-specific-use.md).
- **Why:** ADR-0038 did not say how or when the `EVIDENCE` endpoint is established; kinds are inquiry-specific KindAssignments (DR-085) and asserted, not gated (DR-074), while the relationship has no inquiry context.
- **Not decided:** kind exclusivity, including whether a coexisting non-`EVIDENCE` kind affects Stage 2; further structural constraints (for example self-relationships, or whether the target must hold a claim role); whether an unreviewed paraphrase counts as a P6 direct-source basis (OPEN, DR-087); the run representation of Stage 2 results (DR-088); status rules (PR-044, PR-093); sufficiency; independence; OQ-E13, OQ-E18, OQ-E19; polarity values beyond `SUPPORTS` / `CONTRADICTS`.
- **Sources:** product-owner approval (session, 2026-11-30; M4B.3.1 report gap) · **Related:** DR-003, DR-022, DR-024, DR-070, DR-074, DR-076, DR-077, DR-079, DR-085 … DR-088, ADR-0030, ADR-0033, ADR-0035 … ADR-0039, ADR-0041
- **Allowed:** recording inactive evidence relationships that meet the Stage 1 constraints; treating a relationship as an eligible basis only when every Stage 2 condition is established for the operation · **Not allowed:** requiring an `EVIDENCE` KindAssignment to record a relationship; treating a recorded relationship as accepted, verified, eligible, true or sufficient; treating an `EVIDENCE` kind as making a relationship eligible or its source true; storing eligibility on the relationship; status changes from recording or polarity; reading this decision as resolving any item under *Not decided*
- **Risk if ignored:** relationships gated on an arbitrary inquiry, or evidence laundered into reasoning through recording alone
- **Revisit if:** kind exclusivity, status rules or OQ-E13 are decided; reasoning-run representation of eligibility is designed
- **Reviewer:** product owner · **Review trigger:** M4B.3.2 EvidenceRelationship implementation; M4B.4 reasoning runs

---

### DR-091 — Contradiction: inactive recording before acceptance, basis and endpoints
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; four M4B.3.4 interpretations):** (1) A `Contradiction` may be recorded as an inactive proposal by a USER or an LLM, with origin and provenance, before human acceptance; "Required to record" (ADR-0033 §6) and "Acceptance before recording" (ADR-0033 §11, row 7) mean recording as an *active* contradiction. It becomes active only when an accountable human accepts it under the existing `CONTRADICTION` use (DR-086); acceptance authorizes activation and establishes no truth, correctness or status. (2) The basis is required exact text with no predefined vocabulary, preserved exactly (never trimmed, normalised or interpreted), with no supporting-record references or additional input model. (3) The two endpoints must be different propositions; both exist in the same workspace (DR-024); there is no inquiry field (DR-085). (4) Endpoints are kept in the exact supplied order, never reordered or canonicalised; queries find a proposition in either position; duplicate contradictions between the same pair are not rejected. Detail: [ADR-0042](architecture/decisions/0042-contradiction-recording-basis-and-endpoints.md).
- **Why:** ADR-0038 §2.5 and ADR-0037's record-targeted acceptance require a recorded Contradiction before acceptance, while two ADR-0033 phrases read literally as forbidding it; ADR-0038 left basis form, endpoint distinctness, order and duplicates unstated.
- **Not decided:** enabling `CONTRADICTION` acceptance and activation; the effect of active contradictions on status (GAP-1b); trivial mechanical detection (OPEN); resolution; basis references to supporting records; deduplication.
- **Sources:** product-owner approval (session, 2026-11-30; M4B.3.4 ambiguity report) · **Related:** DR-024, DR-077, DR-085, DR-086, DR-087, DR-090, ADR-0033, ADR-0036, ADR-0037, ADR-0038, ADR-0041, ADR-0042
- **Allowed:** recording inactive, origin-identified Contradiction proposals meeting the endpoint and basis rules · **Not allowed:** treating a recorded Contradiction as active, accepted, true or status-affecting; altering the basis; identical endpoints; reordering endpoints; endpoints in different workspaces; reading this decision as enabling acceptance, detection or resolution
- **Risk if ignored:** fabricated contradictions activated without review, or no auditable record of proposed contradictions
- **Revisit if:** `CONTRADICTION` acceptance is enabled; status rules (GAP-1b) or mechanical detection are decided
- **Reviewer:** product owner · **Review trigger:** M4B.3.4 Contradiction implementation; `CONTRADICTION` acceptance

---

### DR-092 — Argument and Counterargument: recording as durable groupings
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; nine M4B.3.5 interpretations):** (1) The record's `origin` identifies who recorded an Argument or Counterargument; there is no separate author field; attribution to a scholar or other person is a separate concept (DR-078). (2) Components of both are references to `EvidenceRelationship`, `Inference` or `Proposition` records only. (3) Each has at least one component. (4) Components keep the exact supplied order and multiplicity; repeats are permitted, never deduplicated or reordered. (5) Counterargument attack targets are `Argument`, `Inference` or `EvidenceRelationship`; premise-acceptance and `Conclusion` targets are deferred until their records exist; no other target type is accepted. (6) No check that components derive, support, defeat or undermine the target. (7) No `revises` field now; future revisions are new records inheriting no acceptance or governed state. (8) PR-073 applies, but structural recording cannot establish whether a Counterargument was manufactured; this is a recorded limitation, not satisfied by validation. (9) No descriptive text on Counterargument now. Both remain inactive groupings; acceptance is DEFERRED and composite acceptance never authorizes components (DR-087). Detail: [ADR-0043](architecture/decisions/0043-argument-and-counterargument-recording.md).
- **Why:** ADR-0038 §2.6 left author versus origin, Counterargument component types, cardinality, repeats, unrepresentable targets, revision and descriptive text undefined.
- **Not decided:** Argument and Counterargument acceptance (DEFERRED); whether arguments as units affect status (OPEN); premise-acceptance and Conclusion targets; revision representation; descriptive text; attribution of arguments; challenge materiality and outcomes (PR-074, PROVISIONAL); detection of manufactured counterarguments.
- **Sources:** product-owner approval (session, 2026-11-30; M4B.3.5 ambiguity report) · **Related:** DR-024, DR-077, DR-078, DR-085 … DR-087, DR-091, ADR-0033, ADR-0034, ADR-0036 … ADR-0039, ADR-0042, ADR-0043, PR-071, PR-073, PR-074
- **Allowed:** recording inactive Argument and Counterargument groupings meeting these rules · **Not allowed:** a separate author field or inferring attribution from origin; other component or target types; empty component lists; reordering or deduplicating components; semantic validation of components against targets; composite acceptance authorizing components; claiming structural validation satisfies PR-073; reading this decision as enabling acceptance
- **Risk if ignored:** groupings mistaken for evaluated reasoning; components activated through a composite
- **Revisit if:** Argument / Counterargument acceptance is decided; `PREMISE` acceptance or Conclusions are implemented; revision is needed
- **Reviewer:** product owner · **Review trigger:** M4B.3.5 implementation; M4B.4 reasoning runs

---

### DR-093 — Reasoning runs: implementation interpretations and P6 grounding classification
`PRODUCT` `ARCHITECTURE` · **APPROVED** · 2026-11-30
- **Decision (approved 2026-11-30; M4B.4 implementation interpretations):** (1) A run's inputs are the principal's explicit selection and the records it explicitly references (Argument components; Counterargument target and components, recursively); selectable types are ClaimRole, KindAssignment, Definition, AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument and Counterargument, in the inquiry's workspace, inquiry-scoped ones in the exact inquiry; no relevance is inferred. (2) Records read only because a governed rule requires them (an `EVIDENCE` KindAssignment in the inquiry; the AnchorReferences of a proposition whose grounding is evaluated) are CONSULTED, recorded separately, and never active or status-affecting inputs. (3) The Conclusion's proposition is a principal-supplied candidate, not derived or verified by the run, and remains `UNVERIFIED`. (4) The single-user MVP principal is caller-supplied and unauthenticated in the domain layer until PR-192 is decided. (5) What-if runs support exclusions only. (6) A ChallengeRun is a `ReasoningRun` with a `CHALLENGE` mode recording the exact challenged run and Conclusion. (7) Kind assignments are reported in the Claims stage. (8) P6-1 grounding classification is recorded for the candidate conclusion and every proposition referenced by an input, with every basis considered: the proposition's own anchored grounding as an `EVIDENCE` proposition, incoming `SUPPORTS` relationships among the inputs, and input Inferences deriving it; each basis keeps its governed conditions and is eligible only when all are met; pending, unmet and not-evaluated conditions are never counted as eligible; an AnchorReference never supports a different proposition. Both P6-1 labels are kept (`eligibleBasisKinds`); the presented classification is DIRECTLY_SOURCED, else DERIVED, else UNSOURCED, from eligible bases only. Classification, eligibility, status, truth and sufficiency stay separate. Detail: [ADR-0044](architecture/decisions/0044-reasoning-run-implementation-interpretations-and-p6-classification.md).
- **Why:** ADR-0039 left input choice, conclusion identification, ChallengeRun representation, kind placement and the computation of DR-088's P6 classification to implementation.
- **Not decided:** additional acceptance uses; DR-022 gate and G4 evaluation; status rules (PR-044, PR-093); what-if modifications beyond exclusions; authentication and membership (PR-192); EvidenceRelationship target ClaimRole; persistence and concurrency.
- **Sources:** product-owner approval (session, 2026-11-30; M4B.4 follow-up reviews) · **Related:** DR-024, DR-077, DR-079, DR-085 … DR-092, ADR-0033, ADR-0035 … ADR-0044, PR-192
- **Allowed:** runs over explicitly selected inputs, with consulted records recorded separately and P6-1 classification from eligible bases · **Not allowed:** inferring relevance or scanning the workspace for inputs; activating or relying on consulted records; presenting the candidate as derived or verified; classifying from pending, unmet or unevaluated bases or from the existence of records; treating an anchor as supporting another proposition; collapsing classification, eligibility, status, truth or sufficiency; reading this decision as changing DR-079 or ADR-0039
- **Risk if ignored:** silently widened inputs; classifications manufactured from records rather than eligible bases
- **Revisit if:** further acceptance uses, DR-022 gate or G4 evaluation, status rules or authentication are decided
- **Reviewer:** product owner · **Review trigger:** M4B.4 finalisation; any acceptance-use enablement

---

### DR-094 — Development and CI runtime: Node.js 24.23.0
`TECHNICAL` `OPERATIONAL` · **APPROVED** · 2026-12-01
- **Decision (approved 2026-12-01):** RiseWise development and continuous integration use **Node.js 24 LTS, pinned exactly to 24.23.0** in `.nvmrc`; CI's `actions/setup-node` reads that file. The root `package.json` `engines.node` constraint is **`>=24.23.0 <25`**. `@types/node` is pinned exactly to **24.19.2** (its dependency `undici-types` resolves to 7.24.6). The pinned release bundles full ICU **78.3** with Unicode **17.0** (CLDR 48.0). Changing the Node.js release is a governed change: the full test suite, the PDF.js Unicode fidelity tests and the official GraphemeBreakTest for the bundled Unicode version must pass, and the ICU and Unicode versions reported by the new release must be recorded. This decision supersedes only the runtime item of DR-080 and item 5 of DR-082; all other parts of DR-080 and DR-082 are unchanged.
- **Why:** Node.js 22 reaches end of life on 2027-04-30; Node.js 24 is supported until 2028-04-30. An exact runtime pin is required for reproducible Unicode behaviour (the proposed grapheme-boundary decision for OQ-E13 depends on the pinned ICU and Unicode versions). Earlier Node.js 22 and 24 releases bundle different ICU and Unicode versions (for example Node.js 22.13.0: ICU 76.1 / Unicode 16.0; Node.js 24.0.0: ICU 77.1 / Unicode 16.0), so a major-line constraint alone is not reproducible.
- **Validation evidence (local, 2026-12-01):** the official Node.js 24.23.0 linux-x64 binary (SHA-256 matching nodejs.org SHASUMS256.txt) reported ICU 78.3, Unicode 17.0, CLDR 48.0. With the configuration above, on commit `15ce17f`: frozen install, typecheck, `biome ci`, 452 of 452 tests (identical test identities and results to Node.js 22.23.5), PDF.js Unicode extraction fidelity tests, `pnpm audit --audit-level high` (no known vulnerabilities) and GraphemeBreakTest-17.0.0 (766 of 766) all passed with no runtime warnings; installing under Node.js 22.23.5 is refused by the engines constraint. `@types/node` 24.19.2 was published 2026-10-09, more than two weeks before adoption.
- **Limitations:** validation was local (one Linux x64 container), not GitHub Actions; the SHASUMS256 file was not signature-verified; macOS and Windows were not tested. A GitHub Actions run on 24.23.0 reporting ICU 78.3 and Unicode 17.0 is required before this pin is relied on for M6.1, and its run link is to be recorded here as a dated note.
- **Not decided:** the grapheme-boundary decision for OQ-E13 (recorded separately); any later Node.js line; Corepack replacement on future Node.js lines; application runtime or deployment (DR-008, DR-009).
- **Sources:** product-owner approval (session, 2026-12-01; Node.js 24.23.0 validation and governance proposal) · **Related:** DR-080, DR-082, DR-064, DR-084, OQ-E13
- **Allowed:** the pinned runtime and engines range above; patch or minor Node.js 24 updates only through a governed change meeting the validation conditions · **Not allowed:** floating `.nvmrc` values; changing the Node.js release, `engines` or `@types/node` without a governed change; relying on a runtime whose reported ICU or Unicode version differs from the recorded one for grapheme validation
- **Risk if ignored:** silent Unicode, ICU or toolchain drift between developers, CI and recorded results
- **Revisit if:** Node.js 24 approaches end of life (2028-04-30); a Node.js 24 release changes its bundled ICU or Unicode version; a Node.js security release requires an update; Corepack is removed from a Node.js line under consideration; GitHub Actions verification fails
- **Reviewer:** product owner · **Review trigger:** any Node.js runtime change; the first GitHub Actions run on 24.23.0
- **Note (2026-12-01):** GitHub Actions verification completed: [run 46661200438](https://github.com/AT-Solves/RiseWise/actions/runs/46661200438) (workflow "CI", conclusion success, `ubuntu-24.04` runner). It tested commit `402a3e3` on a temporary verification branch: the M0–M3 baseline `0d97ac2` (`feature/m4a-tarka-reasoning-architecture`) plus only this decision's runtime configuration (`.nvmrc`, `engines`, `@types/node` 24.19.2 and the regenerated lockfile, with change lines identical to the configuration commit) and two temporary CI steps. `actions/setup-node` read `.nvmrc` and resolved exactly Node.js **24.23.0**; the runtime reported ICU **78.3**, Unicode **17.0**, CLDR **48.0** (V8 13.6.233.17-node.66). Results: frozen install, typecheck, `biome ci`, **150 of 150** tests (11 files), PDF.js Unicode extraction fidelity tests **11 of 11**, and `pnpm audit --audit-level high` (no known vulnerabilities) all passed; the only warnings were pdfjs-dist's optional canvas notices, identical on Node.js 22.23.5 (DR-082). **Scope:** this CI evidence covers M0–M3 only. The remaining **302** of the 452 tests (M4B–M5) were validated on Node.js 24.23.0 **locally only** (see *Validation evidence*), because those commits have not been published; GitHub Actions evidence for them remains outstanding. The GitHub Actions condition in *Limitations* is met for the runtime pin and M0–M3; the other limitations (no signature check of SHASUMS256, macOS and Windows untested) still apply.
- **Note (2026-12-01):** [DR-095](#dr-095--grapheme-boundary-validation-within-a-passage-resolves-oq-e13) depends on this pin (ICU 78.3, Unicode 17.0); a Node.js release change requires DR-095's conformance, self-test and differential checks to pass. This entry is otherwise unchanged.

---

### DR-095 — Grapheme-boundary validation within a Passage (resolves OQ-E13)
`TECHNICAL` `DATA` `LICENSING` · **APPROVED** · 2026-12-01
- **Decision (approved 2026-12-01):** (1) **Rule.** A DR-052 span boundary of an EvidenceAnchor segment satisfies DR-064 grapheme safety only when it is *established* as an extended grapheme cluster boundary under the default, untailored rules of **UAX #29 revision 47 (Unicode 17.0.0)**, evaluated on the complete stored `original` of the segment's Passage. Code-point offsets remain the only coordinate system; no grapheme offsets are stored; text is never normalised. (2) **Passage context.** A boundary is established only if its result is identical for the Passage as a whole text and for each of the nine governed context probes (`risewise.grapheme.context-probes@1`, ADR-0045 §2.3); an established non-boundary is a *split*; any other boundary is *context-dependent*. Context dependence is evaluated at every boundary, including internal positions. Neighbouring Passages are not used as context (OQ-E22). Passage segmentation (DR-083 P4) is unchanged. (3) **Environment.** Evaluation uses ECMAScript `Intl.Segmenter` with granularity `grapheme` and the requested locale tag `en`, which must resolve to `en`; ICU 78.3 applies no locale tailoring to grapheme segmentation, and the tag carries no linguistic meaning. The runtime is Node.js **24.23.0** (DR-094) and must report ICU **78.3** and Unicode **17.0**. Once per reasoning run, before any evaluation and independently of anchor prerequisites, the environment is determined in the order SEGMENTER_UNAVAILABLE, VERSION_NOT_REPORTED, VERSION_MISMATCH, SELF_TEST_FAILED, MATCHED; any status other than MATCHED fails closed. The self-test `risewise.grapheme.self-test@1` (ADR-0045 §2.4) checks that the locale resolves to `en`, runs one conjunct-rule canary (S1′) and two discriminators for the UAX #29 revision-49 change to GB9c (S2, S3). It is a targeted safeguard against those specific behaviours, not a guarantee against every possible Unicode or segmentation-rule divergence. (4) **Outcomes.** With a MATCHED environment and all prerequisites passed, the check is FAIL if any boundary of any segment is an established split, PASS only if every boundary of every segment is established, and otherwise NOT_EVALUATED for insufficient Passage context. Without a MATCHED environment it is NOT_EVALUATED for that environment status. These NOT_EVALUATED results are presented as PENDING and leave the anchor not currently eligible (DR-087). If a prerequisite check (snapshot identity, passage boundaries, hash integrity) did not pass, the check is NOT_EVALUATED, presented as not evaluated, and the anchor is invalid through that check. A missing, uncertain or blocked result is never PASS. (5) **Provenance.** Every reasoning run that evaluates at least one AnchorReference records its segmentation environment once, whatever its status; each grapheme check records its reason whenever its outcome is NOT_EVALUATED, and its per-segment results (segment index, Passage identity and `contentHash`, code-point span, start and end verdicts) exactly when the environment is MATCHED and all prerequisites passed (ADR-0045 §2.5; DR-088). Unreported runtime values are recorded as not reported. These fields are provenance only and define no serialisation, hash or identity; ADR-0028 §6 and OQ-E18 remain open. The "Why?" trace remains a deterministic derived view. (6) **Immutability.** Results are run-scoped and never rewritten; a PASS holds only for its recorded environment and is never carried into a run under another environment; re-evaluation occurs only in a new run. (7) **Conformance.** The configuration must pass 100% of the official GraphemeBreakTest 17.0.0, and the probe classification, the closed form of ADR-0045 §2.2 and a brute-force oracle must agree with zero disagreements over the deterministic corpus `risewise.grapheme.differential-corpus@1` (ADR-0045 §2.6). (8) **Unicode data.** The four Unicode 17.0.0 data files listed in ADR-0045 §2.7 may be vendored unmodified, for tests only, under the Unicode License V3, with that licence's copyright and permission notice accompanying them, a recorded source and SHA-256 for each file, and no use of the Unicode name to promote RiseWise. Unicode 18 data is not vendored and is not a dependency. (9) **Changes.** Changing the UAX #29 revision, Unicode or ICU version, Node.js release, locale tag, probe set, self-test, corpus or Unicode data is a governed change and requires a renewed completeness proof; ADR-0045's proof covers UAX #29 revisions 43, 45 and 47 only.
- **Why:** DR-064 and ADR-0022 §5 require spans not to split an extended grapheme cluster under a pinned, recorded segmentation version; OQ-E13 left the implementation, version and recording undecided, so no EvidenceAnchor could be fully valid (DR-087, ADR-0038 §2.7). One Passage per PDF page (DR-083 P4) means a Passage can begin or end inside a cluster, which the Passage alone cannot resolve, including at some internal positions. UAX #29 revision 49 (Unicode 18.0.0) changes GB9c, so version strings alone are not sufficient evidence of the rules applied.
- **Validation evidence (2026-12-01):** on Node.js 22.23.5 and 24.23.0 (ICU 78.3, Unicode 17.0), `Intl.Segmenter` passed 766 of 766 GraphemeBreakTest-17.0.0 lines; the closed form, the nine-probe classification and brute force agreed at all 3,989 positions of the corpus with zero disagreements; grapheme results were identical for locale tags en, hi, sa, ta, th, ja, ar and zh, and `en` resolved to `en` under different process locales. Independent rule-by-rule reference implementations passed 766 of 766 GraphemeBreakTest-17.0.0 lines (revision 47, Unicode 17 data) and 853 of 853 GraphemeBreakTest-18.0.0 lines (revision 49, Unicode 18 data); S2 and S3 are official test lines whose expected results differ between those files, and ICU 78.3 behaves as revision 47 on all three canaries. These checks were local; Node.js 24.23.0 runtime versions were verified in GitHub Actions (DR-094), grapheme conformance not yet. The licence evidence is the Unicode License V3 published with byte-identical copies of the four Unicode 17.0.0 files in the Unicode Consortium's `unicode-org/unicodetools` repository; the unicode.org terms-of-use page itself could not be consulted from the development environment.
- **Not decided:** neighbouring-Passage context (OQ-E22); adoption of UAX #29 revision 49 / Unicode 18; grapheme-safe search and its disclosure (DR-083 P6, DR-084 D4, unchanged); normalisation (OQ-E03, DR-051); OQ-E18, OQ-E19; ADR-0028 §6; any evidence activation, P6 eligibility, claim-status, acceptance or paraphrase change (M6.4 and later).
- **Sources:** product-owner approval (session, 2026-12-01; D1 proposal, technical validation, probe-completeness proof and GB9c revision-49 investigation) · **Related:** DR-026, DR-042, DR-052, DR-064, DR-067, DR-070, DR-071, DR-081, DR-083, DR-084, DR-087, DR-088, DR-093, DR-094, ADR-0015, ADR-0021, ADR-0022, ADR-0028, ADR-0038, ADR-0039, ADR-0044, [ADR-0045](architecture/decisions/0045-grapheme-boundary-validation-within-a-passage.md), OQ-E13, OQ-E22
- **Allowed:** grapheme validation within a Passage as described; recording its environment and results in reasoning runs; vendoring the four Unicode 17.0.0 data files for tests under (8) · **Not allowed:** grapheme offsets; normalisation; PASS from absent, uncertain, unmatched or blocked results; neighbouring-Passage context; carrying a PASS across environments; rewriting earlier results; modifying the vendored Unicode files; vendoring Unicode 18 data; treating the self-test as proof of full conformance; using this decision to activate evidence, change P6 eligibility, change claim status, accept paraphrases, or establish source truth or authority
- **Risk if ignored:** quotations that misrepresent accented or conjunct text; verdicts that silently change with the runtime
- **Revisit if:** the Node.js, ICU or Unicode pin changes (DR-094); OQ-E22 is decided; UAX #29 revision 49 is to be adopted; Unicode's licence terms change; a conformance or self-test failure occurs
- **Reviewer:** product owner · **Review trigger:** M6.1 implementation; any runtime or Unicode change

---

### DR-097 — Local OCR authorisation for private research
`TECHNICAL` `LICENSING` `PRIVACY` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Scope.** Optical character recognition (OCR) is authorised only for Acquisitions received through the private `USER_SUPPLIED` pathway (DR-028), within the owner's private research workspace (DR-024).
  2. **Local and offline only.** Rasterisation, preprocessing, recognition and the loading of engines, models and assets use no network (DR-101). Cloud OCR, external APIs and any external processing are outside this authorisation.
  3. **Explicit initiation.** Each OCR run is started explicitly by the workspace user for a named Acquisition and a resolved processing profile. Ingestion never starts OCR; no background or automatic OCR exists.
  4. **Derivation statement.** Before the first recognition of an Acquisition, the user records a separate statement that their rights cover making a machine-readable derivative for private research (ADR-0012 use `DERIVE`). It is recorded exactly as given, alongside the existing rights attestation, and is not a verified licence. Its wording is OQ-L16.
  5. **Official corpus.** Official-corpus material remains blocked (DR-082).
  6. **Derivatives.** Page images, raw OCR output, recognised text and corrections inherit the Source's rights and workspace scope (source-model.md §19) and are never shared, exported, redistributed or externally processed.
  7. **Partial supersession.** This decision supersedes DR-082's condition "No OCR … is authorised" only within items 1–6. DR-082's condition "no external processing" remains in full force. DR-082's wording is unchanged.
- **Why:** scanned sources (for example, user-supplied PDFs whose pages are all `IMAGE_ONLY`) cannot be searched or examined without OCR; a narrowly scoped, local authorisation keeps the rights, privacy and no-external-processing rules intact.
- **Not decided:** OCR of official-corpus material; shared or public use of OCR derivatives; cloud or external OCR (DR-009, DR-031); evidence use of recognised text (DR-100, OQ-E26).
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, approved with conditions and the DR-099 clarification) · **Related:** DR-009, DR-023, DR-024, DR-028, DR-031, DR-082, DR-098, DR-101, [ADR-0012](architecture/decisions/0012-conservative-rights-policy-silence-is-not-permission.md)
- **Allowed:** local OCR of private uploads, explicitly started by the workspace user · **Not allowed:** automatic or background OCR; OCR of official-corpus material; any network use during OCR; treating the derivation statement as a verified licence; sharing, exporting or externally processing OCR derivatives
- **Risk if ignored:** unlicensed derivation; data egress; OCR silently broadening the private pathway
- **Revisit if:** DR-009 or DR-031 is decided; official-corpus acquisition is governed; OQ-L16 is answered
- **Reviewer:** product owner; legal (statement wording) · **Review trigger:** before any OCR run on a real document

---

### DR-098 — Recognised text as derived source snapshots
`ARCHITECTURE` `DATA` `SECURITY` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Immutable original.** The PDF bytes, Acquisition, `PdfExtraction` and acquisition snapshot are never modified by OCR.
  2. **Recognition snapshots.** Recognised text exists only in a new derived SourceSnapshot of the same Source with `producedBy {kind: "RECOGNITION", recognitionRunId}`, linked by `DERIVED_FROM` to the acquisition snapshot and by provenance to the Acquisition and the PDF SHA-256 ([ADR-0046](architecture/decisions/0046-recognised-text-as-derived-source-content.md)).
  3. **Page images** are write-once, content-addressed artefacts identified by SHA-256, each produced by a `rasterise` activity. They are evidence references, not source content.
  4. **Recognition runs** are immutable records of: engine identity and version; each model file's identity and SHA-256; the complete resolved profile and its hash ([ADR-0047](architecture/decisions/0047-ocr-provider-profile-and-offline-execution-architecture.md)); the rasteriser and preprocessing chain; the isolation level (DR-101); and per page, the page-image hash, the raw engine output (stored and hashed) and the recognised text exactly as emitted with its ADR-0027 hash.
  5. **Multiple runs** may coexist against the same Source. None is preferred, activated or selected automatically.
  6. **Corrections.** A human correction creates a new SourceSnapshot with `producedBy {kind: "CORRECTION", basisSnapshotId}`, linked by `CORRECTS` to its basis, carrying the source-model.md §9 correction list and `correct` provenance. No snapshot is edited in place.
  7. **Content identity** is unchanged (DR-072 / ADR-0028). Processing data is provenance, never identity.
  8. **Lifecycle and corpus.** OCR does not change a Source's lifecycle state (source-model.md §5). Recognition and correction snapshots are not added to any CorpusState during M8.
  9. **Partial supersession** of DR-081 D4 for the `RECOGNITION` and `CORRECTION` origins only. DR-081's wording is unchanged.
  10. **Mandatory fail-closed protection.** Any change that introduces the `RECOGNITION` or `CORRECTION` origins must, in the same change, make every path that can create an AnchorReference, build an EvidenceAnchor from a search match, or execute a reasoning run refuse any snapshot whose `producedBy.kind` is not `ACQUISITION`: no record is written and the refusal is explicit. This applies throughout M8, whatever the snapshot's verification state, until a separate decision resolves OQ-E26.
     - **Implementation acceptance criterion:** tests must demonstrate the refusal at every applicable entry point. On `main` at `a478974` these are: tarka-core `createAnchorReference`; `checkAnchorReference` as used within runs; `executeReasoningRun`, `executeWhatIfRun` and `executeChallengeRun`, including the shared evaluation path that reads `snapshotContext` and AnchorReferences reaching a run as inputs, dependencies or consulted records; workbench `evidenceAnchorFromSearchMatch` and `passageIndexSourceReader` (`snapshotContext`, `sourceContext`); the M7 demonstrator's selection and run steps if PR #2 is merged; and any entry point added later. Each non-`ACQUISITION` origin is tested at each entry point, at creation and again at run time (defence in depth), and an inventory test fails if a new exported entry point that accepts a snapshot reader or an AnchorReference input lacks such a test.
- **Why:** derived snapshots and the `DERIVED_FROM` and `CORRECTS` relations are already part of the approved source model (DR-014, DR-055, source-model.md §4 and §9); reusing them avoids a parallel model, keeps the original immutable and keeps every quotation traceable to page image, engine, model and profile. Introducing the new origins without the protection would let recognised text reach Tarka through existing paths.
- **Not decided:** SourceSnapshot hash serialisation (ADR-0028 §6); loci and citation schemes for recognised text (OQ-E14); preference between snapshots; CorpusState inclusion after M8; holding changes (OQ-E27); Tarka use (OQ-E26).
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, conditions 1 and 5) · **Related:** DR-014, DR-055, DR-059, DR-072, DR-081, DR-097, DR-099, DR-100, [ADR-0004](architecture/decisions/0004-immutable-content-addressed-snapshots.md), [ADR-0005](architecture/decisions/0005-preserve-original-text.md), [ADR-0018](architecture/decisions/0018-sourcesnapshot-granularity.md), [ADR-0021](architecture/decisions/0021-acquired-bytes-and-decoded-passage-text.md), [ADR-0028](architecture/decisions/0028-sourcesnapshot-content-identity-for-hashing.md), [ADR-0046](architecture/decisions/0046-recognised-text-as-derived-source-content.md)
- **Allowed:** append-only derived snapshots and provenance as described · **Not allowed:** modifying the original PDF, Acquisition, extraction, acquisition snapshot or any earlier recognition or correction snapshot; engine, model, profile or entity IDs in content identity; introducing the new origins without the fail-closed protection and its tests; including recognition or correction snapshots in a CorpusState during M8
- **Risk if ignored:** corrupted originals; untraceable OCR text; recognised text entering reasoning without governance
- **Revisit if:** OQ-E26 or OQ-E27 is decided; the ADR-0028 §6 serialisation is chosen
- **Reviewer:** product owner · **Review trigger:** any change to `SourceSnapshot.producedBy`

---

### DR-099 — Verification of recognised and corrected text
`DATA` `SCHOLARLY` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Separate concepts, separate records.** OCR recognition = the recognition run and its `recognise` provenance. Human collation = a `VerificationRecord` (`EDITION_COLLATION`, method `HUMAN_COLLATION`, `evidenceRef` naming the page-image hash). Accent review = a separate `VerificationRecord` (`ACCENT_PRESERVED`, human method). Human correction = a `CORRECTION` snapshot with `correct` provenance. Expert verification = method `EXPERT_REVIEW`, unavailable until DR-048 decides who qualifies. Source authority (ADR-0008 authority assessment), rights (ADR-0012 licence records) and evidence eligibility (DR-079, DR-093) are governed elsewhere and are never set or inferred by OCR or verification.
  2. **What human verification establishes.** Only the fidelity of an exact recognised or corrected text artifact to the scanned page image, within the scope of the review performed. It does not establish the historical authenticity of the edition, the authority of the source, the correctness of the original printed text, the truth of any proposition expressed in the text, copyright permission, or evidence eligibility under Tarka. Verification is not acceptance, and acceptance is not verification (DR-077).
  3. **Exact-artifact scope.** A verification-derived state applies only to the exact text artifact identified by the `VerificationRecord`'s `target` and its `contentHash`. A PASS for one Passage never implies the verification of any other Passage, nor of the SourceSnapshot that contains it. Snapshot-level verification is never inferred from Passage-level reviews, however many Passages have been reviewed; any future snapshot-level coverage rule requires a separately defined and approved criterion (OQ-E27). A VerificationRecord yields a derived state for recognised or corrected text only when its target is a single Passage and carries that Passage's content hash; a record without a content hash, or one targeting a SourceSnapshot or a sample, yields no derived state for any Passage it does not identify exactly, until a snapshot-level criterion is approved (OQ-E27).
  4. **No transfer between versions.** A corrected snapshot has its own Passage hashes, so no verification of earlier text applies to it. Corrected text undergoes its own collation and, where applicable, its own accent review.
  5. **Derived states (recognition and correction snapshots only; per exact artifact):** the existing source-model.md §8 vocabulary is used — no collation record for the artifact's hash → `UNVERIFIED`; at least one human-collation PASS and no FAIL or PARTIAL for that hash → `HUMAN_VERIFIED`; a FAIL → `FAILED`; both PASS and FAIL → `DISPUTED`; `EXPERT_VERIFIED` unavailable until DR-048; a PARTIAL result is reported as recorded with no state assigned. The accent-review result is reported separately beside the derived state.
  6. **Mandatory disclosures** with every derived state: the reviewer's identity is caller-supplied and unauthenticated (PR-192); whether the reviewer is the agent who made the correction; and the scope of the review.
  7. **No new statuses.** "Image only", "OCR processed" and "OCR run aborted" are processing facts read from records. "OCR unverified" = `UNVERIFIED` with the `RECOGNITION` origin; "human corrected" = the `CORRECTION` origin with its own derived state; "rejected" = `FAILED`.
  8. **Accent review method.** `ACCENT_PRESERVED` may use the methods `HUMAN_COLLATION` and `EXPERT_REVIEW` (`EXPERT_REVIEW` only once DR-048 is decided) in addition to the automated method in the source-model.md §8 starter table.
  9. **DR-084 D3 remains open.** The general mapping of verification records to derived states for decoded text is not decided here.
- **Why:** keeps verification honest, narrow and attached to the exact text reviewed; reuses the approved verification model instead of adding a second vocabulary; binding to the content hash prevents verification from silently extending to other Passages, whole snapshots or changed text.
- **Not decided:** the general mapping (DR-084 D3); snapshot-level verification coverage (OQ-E27); expert qualification (DR-048); accent-review criteria and self-verification (OQ-V16, OQ-P04).
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, condition 4 and the exact-artifact clarification) · **Related:** DR-016, DR-048, DR-077, DR-079, DR-084, DR-093, DR-098, [ADR-0008](architecture/decisions/0008-separate-provenance-authority-verification-licence-availability.md), [ADR-0046](architecture/decisions/0046-recognised-text-as-derived-source-content.md), source-model.md §8
- **Allowed:** recording collation and accent reviews against exact text artifacts and page images · **Not allowed:** new verification statuses; extending a verification to another Passage, to a whole SourceSnapshot or to another text version; inferring snapshot-level verification from Passage-level reviews; presenting verification as authenticity, authority, correctness, truth, rights permission or evidence eligibility; `EXPERT_VERIFIED` before DR-048 is decided
- **Risk if ignored:** OCR text presented as verified or authoritative; verification leaking onto unreviewed or edited text
- **Revisit if:** DR-048 or DR-084 D3 is decided; OQ-V16 or OQ-E27 is answered
- **Reviewer:** product owner; Sanskrit expert (accent review) · **Review trigger:** before any review interface or review records are implemented

---

### DR-100 — Search and use of recognised text
`PRODUCT` `DATA` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Owner-only search.** Recognition and correction Passages are searchable only in the owner's private workspace, by exact code points; nothing is normalised.
  2. **Mandatory labels.** Every match carries its origin (`RECOGNITION` or `CORRECTION`), its DR-099 derived state, the recognition run and profile reference, and its physical PDF page. Matches from different origins are never merged or deduplicated.
  3. **Holding.** A Source's holding stays `IMAGE_ONLY` while its recognised text is unverified (source-model.md §10). Any holding change awaits OQ-E27.
  4. **No substitution.** Unverified recognised text is never presented or cited as source text, never substitutes for requested source material (DR-019, ADR-0010, PR-152) and is never commentary evidence (DR-047). It may be cited only as machine-recognised text of a named PDF page, with its derived state.
  5. **No AnchorReferences during M8.** No AnchorReference may be created against any recognition or correction Passage during M8, whatever its verification state; this is enforced fail-closed under DR-098 item 10. OQ-E26 remains open for a separately governed decision.
  6. **Third-party OCR layers.** Invisible OCR text layers supplied in a PDF remain excluded (DR-084 D2) and are never imported as recognised text.
  7. **Distinct concepts.** Search visibility does not imply source verification; source verification does not imply evidence eligibility; human acceptance does not establish truth. DR-077, DR-079, DR-086, DR-093 and DR-095 are unchanged; no FACT or EVIDENCE classification, EvidenceRelationship activation, P6 eligibility or claim or conclusion status change follows from OCR, search or verification.
- **Why:** makes scanned material findable for its owner without weakening source integrity or Tarka governance.
- **Not decided:** Tarka use of recognised text (OQ-E26); holding transitions (OQ-E27); query-side variant matching (OQ-E25).
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, conditions 1 and 5) · **Related:** DR-019, DR-021, DR-047, DR-077, DR-079, DR-084, DR-086, DR-093, DR-095, DR-098, DR-099, [ADR-0010](architecture/decisions/0010-no-silent-merging-no-substitution.md), PR-152
- **Allowed:** owner-only, fully labelled search of recognition and correction Passages · **Not allowed:** unlabelled results; citing unverified recognised text as source text; substitution; commentary evidence; AnchorReferences against recognition or correction Passages during M8; inferring evidence status from search or verification
- **Risk if ignored:** OCR errors entering reasoning as source text
- **Revisit if:** OQ-E26 or OQ-E27 is decided
- **Reviewer:** product owner · **Review trigger:** before search integration

---

### DR-101 — OCR tooling, licences, offline execution and integrity
`TECHNICAL` `LICENSING` `SECURITY` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Provider independence.** OCR engines are used only through the ADR-0047 provider interface. Core business logic names no engine. A failure of the configured engine is never answered by switching to another.
  2. **Offline principles.** (1) OCR processing must not require network access. (2) Engines, models and all other required assets must be locally available before processing. (3) RiseWise makes no external network calls during OCR execution. (4) Child processes run with argument arrays, never through a shell, with a cleaned environment (no proxy, telemetry or update variables; asset locations passed as explicit arguments). (5) Network isolation is enforced by the operating system where the operating system and deployment support it. (6) Where technical isolation cannot be guaranteed, the limitation is disclosed before execution and explicitly acknowledged by the user. (7) No message or record states that offline execution is guaranteed when only application-level restrictions apply. (8) Engine executables and model files are checked against approved SHA-256 values before use. (9) Any missing or unverifiable required asset stops processing safely before any page is processed; nothing is recorded as complete.
  3. **Isolation levels, recorded on every run:** *application-level* — RiseWise code opens no network connections and OCR modules contain no network client (verified by tests); this does not prevent a third-party executable from opening connections. *Operating-system-level* — isolation enforced by the operating system and confirmed by a local check that makes no external connection. *Deployment-level* — isolation provided by the environment (for example an air-gapped machine or a container without networking), recorded as declared by the operator and labelled as declared. Windows operating-system isolation has not been demonstrated; Windows runs are treated as application-level until it is demonstrated and recorded.
  4. **Third-party licence gate.** DR-042 covers RiseWise's own code only. For OCR: no GPL- or AGPL-licensed code is linked into or redistributed with RiseWise; external executables are installed by the user and invoked as separate processes, subject to legal confirmation; each model file's licence and SHA-256 are recorded before use.
  5. **No generative OCR.** Generative or vision-language-model OCR engines are not permitted while DR-017 / ADR-0009 stand.
  6. **Integration** is by Node.js subprocess. A Python sidecar is not approved (DR-008 unchanged).
  7. **Tesseract 5** is the first adapter candidate for engineering reasons only (licence, local command-line operation, structured output with confidence, determinism, retrainability). Sanskrit, conjunct and Vedic-accent recognition have not been demonstrated and must not be claimed until measured on real pages against ground truth.
  8. **Deferred:** PaddleOCR (pending a sidecar decision); the page rasteriser (OQ-E23).
- **Why:** offline execution must be a demonstrated and disclosed property, not an assumption; engine choice must not leak into core logic.
- **Not decided:** the rasteriser (OQ-E23); the Python sidecar (DR-008); legal confirmation of external-tool use; Windows operating-system isolation.
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, condition 3) · **Related:** DR-008, DR-009, DR-017, DR-023, DR-028, DR-031, DR-042, DR-080, DR-082, DR-094, DR-097, [ADR-0009](architecture/decisions/0009-llm-output-is-never-a-source.md), [ADR-0047](architecture/decisions/0047-ocr-provider-profile-and-offline-execution-architecture.md)
- **Allowed:** local engines through the provider interface, with verified assets and recorded isolation · **Not allowed:** network use during OCR; shell invocation; unverified assets; silent fallback between engines; claiming guaranteed offline execution without operating-system or deployment evidence; linking or redistributing GPL or AGPL code; generative OCR engines; claiming recognition quality without measurement
- **Risk if ignored:** data egress; tampered binaries or models; misleading offline claims; licence breach
- **Revisit if:** operating-system isolation is demonstrated on a platform; DR-008 or DR-017 changes; a second adapter is proposed
- **Reviewer:** product owner; security reviewer; legal · **Review trigger:** before the first real engine adapter

---

### DR-102 — OCR configuration and resource limits
`TECHNICAL` `SECURITY` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. OCR processing profiles and resource limits are explicit, validated, versioned and recorded with each run ([ADR-0047](architecture/decisions/0047-ocr-provider-profile-and-offline-execution-architecture.md)).
  2. No resource limit or quality threshold has a built-in default; each is supplied explicitly or approved as a documented default.
  3. The following require explicit approval, or an explicitly supplied value per run, before any real document is processed: maximum input size; maximum pages per run; maximum rasterisation resolution; maximum decoded pixels per page; per-page and total-run timeouts; concurrency; the temporary-files root and its disk quota; maximum raw output size per page; retention of page images and raw output.
  4. Fixed rules: page results are write-once; interrupted runs resume by result key; PDFs and images are untrusted input (DR-023); raw engine output is parsed by a strict, size-limited parser; core business logic reads no environment variables or configuration files.
- **Why:** safe processing of untrusted, large inputs without arbitrary hidden limits (zero hardcoding).
- **Not decided:** the values in item 3; the default maximum file size (DR-082, unchanged).
- **Sources:** product-owner approval (session, 2026-12-27; M8.0 OCR governance package, revision 2, condition 7) · **Related:** DR-023, DR-082, DR-101, [ADR-0047](architecture/decisions/0047-ocr-provider-profile-and-offline-execution-architecture.md)
- **Allowed:** explicitly configured limits and profiles · **Not allowed:** hidden defaults; hardcoded document, language, script, engine or threshold assumptions in core logic
- **Risk if ignored:** resource exhaustion; irreproducible runs
- **Revisit if:** values are approved or measured
- **Reviewer:** product owner; security reviewer · **Review trigger:** before any real document is processed

---

### DR-103 — Staged UX delivery authorisation
`PRODUCT` `OPERATIONAL` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Staged delivery.** RiseWise user-experience delivery proceeds in stages: UX-1a design-system foundation (framework-independent design tokens, the Quiet Intelligence theme, the `en-IN` localisation catalogue, product configuration, the status-to-presentation mapping, configuration validation and enforcement checks); UX-1b components; UX-2 local API; UX-3 researcher guided-mode MVP; UX-4 evidence interactions; UX-5 persistence; UX-6 administration.
  2. **Separate authorisation per stage.** Each stage requires its own product-owner authorisation, recorded as a dated note on DR-007.
  3. **UX-1a.** UX-1a is approved for planning. Its implementation begins only after the product owner has reviewed and authorised the UX-1a implementation plan.
  4. **Not authorised.** This decision authorises no UI framework, application, API, persistence, authentication, LLM integration, Knowledge Hub ingestion or publication, or deployment. PR-220 is unchanged.
- **Why:** PR-220 and DR-007 keep UI out of scope until explicitly approved; a staged authorisation lets the design foundation start without committing to an application stack, API, persistence or LLM.
- **Not decided:** the conversation model without an approved LLM, local access levels, Knowledge Hub presentation and application architecture (reserved as DR-104, DR-105, DR-106 and DR-109, not yet decided); authorisation of UX-1a implementation and of every later stage.
- **Sources:** product-owner approval (session, 2026-12-27; UX-0 governance decision package, approved with execution conditions) · **Related:** DR-007, DR-008, DR-080, DR-107, DR-108, PR-220, [ADR-0048](architecture/decisions/0048-five-layer-presentation-architecture.md)
- **Allowed:** UX-1a planning; documentation and design · **Not allowed:** UX-1a implementation before its plan is authorised; starting any later stage without its own authorisation; reading this decision as approving a UI framework, API, database, authentication, LLM integration, official-corpus ingestion or publication, or deployment
- **Risk if ignored:** UI work built on unapproved foundations; scope creep across the whole experience
- **Revisit if:** the product owner changes the delivery mode or the stage order
- **Reviewer:** product owner · **Review trigger:** each UX stage

---

### DR-107 — Meaning-preserving user-facing terminology
`PRODUCT` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **Per concept and state.** User-facing status terms are defined per concept and state, never per internal token. A token used by several concepts (for example `UNVERIFIED`) has a separate term for each concept.
  2. **Meaning preserved.** Each term has help text that preserves the governed meaning. A term never implies more certainty, verification or authority than the state establishes.
  3. **Reserved states.** States that exist in governance but cannot yet occur are not displayed.
  4. **Central management.** All user-facing text is managed in the localisation catalogue through an exhaustive mapping from domain states to terms ([ADR-0048](architecture/decisions/0048-five-layer-presentation-architecture.md)); no term is written into components or business logic.
  5. **Initial `en-IN` mapping:**

     | Concept | Internal state | Term | Help text (meaning preserved) |
     |---|---|---|---|
     | Claim or conclusion status | `UNVERIFIED` | Not yet evaluated | Status evaluation hasn't been completed (ADR-0032). |
     | Claim status (reserved) | `INSUFFICIENT_EVIDENCE` | Insufficient evidence | The evidence available to the evaluation isn't enough to establish the claim's standing. |
     | Claim status (reserved) | `CONTESTED` / `CONTRADICTED` / `INFERRED` | Contested / Contradicted / Inferred | As defined by their governing decisions. |
     | Grounding | `DIRECTLY_SOURCED` | Directly sourced | — |
     | Grounding | `DERIVED` | Derived | Grounded through accepted reasoning. |
     | Grounding | `UNSOURCED` | Not source-grounded | No eligible source basis under current rules (DR-079). |
     | Check or condition outcome | `PENDING` | Not yet determinable | A required check can't be completed yet. |
     | Check or condition outcome | `NOT_EVALUATED` | Not evaluated | No governed rule evaluates this yet. |
     | Source verification | `UNVERIFIED` | Text not verified | — |
     | Source verification | `HUMAN_VERIFIED` | Human verified | Matches the page as reviewed; doesn't establish truth or authority (DR-099). |
     | Source verification (reserved) | `EXPERT_VERIFIED` | Expert verified | Unavailable until DR-048 is decided. |
     | Source verification | `DISPUTED` | Disputed | Conflicting reviews of this text. |
     | Acceptance | `ACCEPT` / `REJECT` / `WITHDRAW` | Accepted by you / Rejected / Withdrawn | Acceptance authorises use; it isn't a verdict (DR-077). |
     | Licence | `USER_ATTESTED_UNVERIFIED` | Your rights statement (not verified) | — |

  6. **Changes.** Changing a term's wording is a localisation change. Changing a term's meaning requires a governed change.
  7. **Disclosure levels.** Progressive-disclosure levels are named "At a glance", "In detail" and "Full record", so they do not collide with the navigation area "Explore". "Insights" may name a section only if every item in it shows its status.
- **Why:** several tokens are shared by distinct concepts, and some proposed labels would have misstated their meaning (for example, "No Source Linked" for `UNSOURCED`, which is false when an anchor exists but is not eligible, and "Awaiting Review" for `PENDING`, which implies a human review that the state does not involve).
- **Not decided:** terms for future features; other locales; the general verification mapping (DR-084 D3, unchanged).
- **Sources:** product-owner approval (session, 2026-12-27; UX-0 governance decision package) · **Related:** DR-028, DR-048, DR-076, DR-077, DR-079, DR-084, DR-093, DR-099, DR-103, [ADR-0032](architecture/decisions/0032-unverified-and-insufficient-evidence-claim-statuses.md), [ADR-0048](architecture/decisions/0048-five-layer-presentation-architecture.md)
- **Allowed:** the terms above, managed in the localisation catalogue · **Not allowed:** merging distinct states under one term; terms that change the governed meaning; displaying reserved states; terms written into components or business logic
- **Risk if ignored:** users misreading status, verification or grounding; terminology drifting from governance
- **Revisit if:** a status, grounding class or verification state is added or its meaning changes; a new locale is added
- **Reviewer:** product owner · **Review trigger:** any change to a governed state or its term
- **Note (2026-12-27):** The initial `en-IN` mapping is extended for two existing domain concepts that remain separate, each with its own catalogue keys. **Check outcomes:** `PASS` → "Passed" (The specified check passed for the recorded input.); `FAIL` → "Failed" (The specified check did not pass for the recorded input.); `PENDING` → "Not yet determinable" (The specified check can't be completed yet for the recorded input.); `NOT_EVALUATED` → "Not evaluated" (The specified check wasn't evaluated: no governed rule evaluates it yet, or a prerequisite check didn't pass.); `NOT_APPLICABLE` → "Not applicable" (The specified check doesn't apply to the recorded input.). **Condition outcomes:** `MET` → "Met" (The specified condition was satisfied for this evaluation.); `UNMET` → "Not met" (The specified condition was not satisfied for this evaluation.); `PENDING` → "Not yet determinable" (The specified condition can't be determined yet for this evaluation, because a check it depends on can't be completed yet.); `NOT_EVALUATED` → "Not evaluated" (The specified condition wasn't evaluated: the rule to evaluate it isn't implemented yet.). No domain state is added, and no term implies more than its domain definition. This entry is otherwise unchanged.

---

### DR-108 — Design-system and UI tooling
`TECHNICAL` `OPERATIONAL` · **APPROVED** · 2026-12-27
- **Decision (approved 2026-12-27):**
  1. **UX-1a adds no external dependency.** Its tooling is:
     - design tokens defined in TypeScript as the single source of truth, generating CSS custom properties with a Node script;
     - the localisation catalogue and product configuration as typed modules validated with Zod (DR-062);
     - a WCAG contrast test over the semantic text and surface pairs;
     - a hard-coded-string check using the TypeScript compiler API;
     - a raw-style-value check (hexadecimal colours, `rgb()`, pixel values outside the token sources);
     - dependency-boundary checks using Biome `noRestrictedImports` and an import-graph test.
  2. **Proposed for UX-1b, not approved by this decision.** React and React DOM, Playwright and axe for Playwright, each pinned exactly, and vendored fonts (Inter, Source Serif 4, JetBrains Mono, under the SIL Open Font License) with their licence texts and SHA-256 values recorded. These require the UX-1b authorisation and the application-architecture decision (reserved as DR-109). React and Vite are not approved for application development by this decision.
  3. **Excluded.** No runtime font CDN, CSS utility framework or third-party component library is used without a further decision.
- **Why:** the design foundation should centralise tokens, terminology and checks without committing to an application framework, and without dependencies that overlap or scatter raw style values.
- **Not decided:** the UI framework, API and persistence technology (reserved as DR-109); the UX-1b dependency set and its exact versions.
- **Sources:** product-owner approval (session, 2026-12-27; UX-0 governance decision package, approved with execution conditions) · **Related:** DR-042, DR-062, DR-080, DR-094, DR-101, DR-103, DR-107, [ADR-0048](architecture/decisions/0048-five-layer-presentation-architecture.md)
- **Allowed:** the UX-1a tooling above · **Not allowed:** adding any UX-1b dependency, font file or framework before UX-1b is authorised; a runtime font CDN; a CSS utility framework; a third-party component library without a further decision
- **Risk if ignored:** scattered styling; overlapping component systems; unreviewed dependencies
- **Revisit if:** UX-1b is authorised; DR-109 is decided; a check proves insufficient
- **Reviewer:** product owner · **Review trigger:** UX-1b authorisation; any dependency addition
- **Note (2026-12-27):** For UX-1a, the hard-coded-text check (item 1) uses a purpose-built source scanner instead of the TypeScript compiler API, because TypeScript 7.0.2 (DR-080) exposes no stable compiler API. The scanner adds no dependency and is limited to the `src` folders of the three UX-1a packages. It accepts string literals only under explicit rules: localisation-catalogue files; message keys; domain-state constants; CSS custom-property names; members of explicitly declared technical-identifier vocabularies; and individually annotated exemptions, each with a documented reason. Unsupported syntax (regular-expression literals, template literals with substitutions, JSX or JavaScript source files, dynamic imports, `require`, unterminated strings or comments) fails the check; no file or construct is skipped silently. Type-only imports from domain packages, which Biome's `noRestrictedImports` cannot distinguish, are enforced by the import-graph test. JSX-aware detection is evaluated separately with UX-1b. **Presentation tones** (design-system decision): `FAIL` and `UNMET` use an attention tone, never the disputed tone; `PENDING` uses the uncertain tone; `PASS`, `MET`, claim `UNVERIFIED`, grounding `UNSOURCED`, source-text `UNVERIFIED`, acceptance decisions and the licence attestation use the neutral tone; `DIRECTLY_SOURCED` and `DERIVED` use an informational tone, never the verified tone. The verified and disputed tones are reserved for `HUMAN_VERIFIED` and the source-verification `DISPUTED` state, and are used only once those states are reachable. Every tone is shown with an icon and a label, and no tone implies more than the domain definition of its state. This entry is otherwise unchanged.

---

## Change log

| Date | Change |
|---|---|
| 2026-12-28 | Dated note added to DR-007 (wording unchanged): UX-1a Implementation Plan Revision 3 approved as the baseline; implementation of stage A1 (design tokens) authorised; A2 to A6 still require separate authorisation. No decision, status, count, domain state or dependency changes. |
| 2026-12-27 | Dated notes added (wording unchanged): DR-007 records approval of the UX-1a implementation plan, with implementation still awaiting a separate explicit authorisation; DR-107 adds separate terms and help texts for check outcomes and condition outcomes; DR-108 records the purpose-built, dependency-free source scanner in place of the TypeScript compiler API, failing closed on unsupported syntax, with type-only imports enforced by the import-graph test, and records the presentation tones (failed and unmet use an attention tone, never the disputed tone; the verified and disputed tones stay reserved). No decision, status, count, domain state or dependency changes. |
| 2026-12-27 | DR-103, DR-107 and DR-108 added and approved with ADR-0048 (UX-0): staged UX delivery, with UX-1a (framework-independent design tokens, Quiet Intelligence theme, `en-IN` localisation catalogue, product configuration, status-to-presentation mapping, configuration validation and enforcement checks) approved for planning, its implementation awaiting authorisation of its plan; five-layer presentation architecture; meaning-preserving terminology per concept and state, with the initial `en-IN` mapping; UX-1a tooling with no new dependency, and UX-1b tooling proposed only. No UI framework, API, persistence, authentication, LLM integration, Knowledge Hub ingestion or publication, or deployment is approved; React and Vite are not approved for application development. Dated note added to DR-007 (wording unchanged). PR-220 unchanged. DR-104, DR-105, DR-106 and DR-109 reserved for proposed UX decisions. |
| 2026-12-27 | DR-097 … DR-102 added and approved with ADR-0046 and ADR-0047 (M8.0 OCR governance): local, explicitly started OCR for private research only (supersedes DR-082's "No OCR" condition within that scope; "no external processing" unchanged); recognised text as derived `RECOGNITION` and `CORRECTION` snapshots with `rasterise` / `recognise` provenance and mandatory fail-closed protection of every AnchorReference and reasoning-run path during M8 (supersedes DR-081 D4 for these origins only); verification of recognised text through the existing records and derived states, scoped to the exact artifact verified, with no snapshot-level inference (the general DR-084 D3 mapping remains open); labelled owner-only search with no AnchorReferences during M8; offline, integrity and third-party licence rules with disclosed isolation levels; explicit configuration and resource limits. Dated notes added to DR-081, DR-082 and DR-084 (wording unchanged). source-model.md §§3, 5, 6, 8 and 9 amended (dated notes; provenance activities `rasterise` and `recognise`). OQ-E23 … OQ-E27, OQ-L16, OQ-V16 and OQ-P04 opened. DR-096 remains reserved by an open pull request. |
| 2026-12-01 | DR-095 added and approved with ADR-0045 (D1): grapheme-boundary validation within a Passage under UAX #29 revision 47 / Unicode 17.0.0 / ICU 78.3 on Node.js 24.23.0, locale tag `en`; nine context probes; self-test `risewise.grapheme.self-test@1` (locale check, conjunct canary S1′, revision-49 GB9c discriminators S2 and S3); fail-closed outcomes; additive run-scoped provenance; deterministic differential corpus; Unicode 17.0.0 test data under the Unicode License V3. OQ-E13 resolved; OQ-E22 (neighbouring-Passage context) opened. Dated notes added to DR-064, DR-081, DR-087, DR-088 and DR-094 (wording unchanged). No accepted ADR edited; no activation, eligibility or status change. |
| 2026-12-01 | Dated note added to DR-094 (wording unchanged): GitHub Actions run 46661200438 verified Node.js 24.23.0 with ICU 78.3 / Unicode 17.0 / CLDR 48.0 on the M0–M3 baseline (150 of 150 tests, PDF.js fidelity 11 of 11, typecheck, Biome, audit); the 302 M4B–M5 tests remain locally validated only. |
| 2026-12-01 | DR-094 added and approved (no ADR): development and CI runtime Node.js 24.23.0, exact `.nvmrc` pin, `engines >=24.23.0 <25`, `@types/node` 24.19.2 (`undici-types` 7.24.6); bundled ICU 78.3 / Unicode 17.0; local validation evidence and limitations recorded; GitHub Actions verification pending. Dated notes added to DR-080 (runtime item) and DR-082 (item 5), which remain APPROVED with wording unchanged. Runtime configuration files not yet changed. |
| 2026-11-30 | DR-093 added and approved with ADR-0044: M4B.4 implementation interpretations — explicit input selection, consulted records separate, candidate conclusion, unauthenticated single-user principal, exclusion-only what-if, ChallengeRun as a `CHALLENGE` mode, kinds in the Claims stage — and P6-1 grounding-classification semantics. Dated note added to DR-088 (wording unchanged); ADR-0039 status line cross-referenced. |
| 2026-11-30 | DR-092 added and approved with ADR-0043: Argument and Counterargument recorded as durable groupings — origin as author; EvidenceRelationship / Inference / Proposition components, at least one, order and repeats preserved; Counterargument targets Argument / Inference / EvidenceRelationship (premise acceptance and Conclusion deferred); no semantic validation, revision field or descriptive text; PR-073 limitation recorded. Dated note added to DR-087 (wording unchanged); ADR-0038 status line cross-referenced. |
| 2026-11-30 | DR-091 added and approved with ADR-0042: Contradiction recorded as an inactive proposal before `CONTRADICTION` acceptance (ADR-0033 "Required to record" / "Acceptance before recording" read as recording an active contradiction); required exact-text basis; distinct endpoints in one workspace, kept in supplied order; duplicates not rejected. Dated notes added to DR-077 and DR-087 (wording unchanged); ADR-0033 and ADR-0038 status lines cross-referenced. |
| 2026-11-30 | DR-090 added and approved with ADR-0041: EvidenceRelationship structural recording (no `EVIDENCE` KindAssignment required; inactive) and inquiry-specific reasoning use (`EVIDENCE` classification, DR-077 acceptance and DR-079 eligibility per operation). Dated note added to DR-087 (wording unchanged); ADR-0038 status line cross-referenced. OQ-E13, OQ-E18, OQ-E19 unchanged. |
| 2026-11-30 | DR-085 … DR-089 added and approved with ADR-0036 … ADR-0040 (M4A Tarka reasoning architecture): reasoning records; acceptance scope, uses and lifecycle; reasoning relationships; reasoning runs and interim status; claim target layer for G4. Dated notes added to DR-007, DR-074, DR-075, DR-077 and DR-079 (wording unchanged). OPEN and DEFERRED items preserved. |
| 2026-11-30 | DR-084 added and approved: M3 clarifications — D1 blank pages create no Passage (`NO_CONTENT` kept at page level); D2 invisible OCR text creates no Passage; D3 collation records disclosed unmodified with FAIL/PARTIAL distinguishable, only `UNVERIFIED` derived, no new status; D4 exact matching kept, combining-sequence disclosure, grapheme boundaries `NOT_EVALUATED`. DR-083 unchanged. |
| 2026-11-30 | DR-083 added and approved: M3 decisions P1 (PDF text as `Passage.original`, snapshot UNVERIFIED), P2 (modified: existing DR-077/DR-079 rules apply; no PDF-specific restriction), P3 (PDF page index is physical provenance, not a Locus), P4 (`pdf.page@1` physical page segmentation, with conditions), P5 (exact run concatenation; layout kept separately), P6 (exact, workspace-scoped search; normalised search deferred). OQ-V03 remains open. |
| 2026-11-30 | DR-082 added and approved: M2 PDF ingestion within its defined scope; `pdfjs-dist` 6.5.438; operator-list glyph extraction behind the extractor interface; `PdfExtraction` traceability record; minimum Node.js 22.13.0; with conditions (pinned version and method, fidelity regression tests before upgrades, no OCR or external processing, extraction establishes no verification, rights approval or activation). Official-corpus ingestion and related questions remain open. |
| 2026-11-30 | Dated note added to DR-081: `Work.title`, `Source.providerAgentId` and `Source.format` deferred; `Work.extensionFields`, `Acquisition.providerAgentId` and `Locus.address` retained. |
| 2026-11-28 | DR-081 added and approved: M1 source-kernel domain-model decisions D1–D6 (Edition `id`/`workId` only; four licence scopes, independent of attachment level; typed Locus scope target checked against scheme scope; snapshot origin ACQUISITION only; append-only core Agent and Source kinds; `node:crypto` SHA-256 hashing) and acceptance criteria M1-AC01 … M1-AC10. |
| 2026-11-28 | Dated note added to DR-007: M1 (Source and Evidence Kernel) authorised for approved source-layer contracts only; open items remain blocked. |
| 2026-11-28 | DR-042 approved: RiseWise application code licensed under Apache-2.0 (corpus and content licences remain DR-043). DR-080 added and approved: M0 development tooling (Node.js 22 LTS, pnpm workspace, TypeScript strict, Zod, Vitest, Biome, GitHub Actions on GitHub-hosted runners). Dated notes added to DR-007 (M0 authorised; later steps still need approval) and DR-008 (pnpm workspace approved; remainder PROPOSED). OQ-L06 resolved. |
| 2026-11-28 | DR-079 approved (ADR-0035): unsourced propositions and model knowledge — grounding classification (directly sourced / derived / unsourced) by bases; reasoning eligibility per operation on the inputs actually relied on (defines "otherwise eligible" in DR-077 P5-10); explicit assumptions visible but not status-affecting (O2 revisit deferred); recalled citations are unsourced discovery leads; no status transitions defined; eligibility follows grounding, not origin; labelled display with disclosure; domain-neutral. Dated notes added to DR-073, DR-074, DR-076, DR-077 and DR-078 (wording unchanged). |
| 2026-11-28 | DR-078 approved (ADR-0034): Interpretation semantics — source Interpretation entity and `INTERPRETATION` kind distinct; attribution, source-text observation and reading are separate propositions; the anchored passage is the evidential material and the record never substitutes for it; authorship is a separate attribution proposition; LLM-authored readings never evidence; LLM extractions keep `LLM_PROPOSED`, with verification separate from acceptance; `SUTRA_TYPE` deferred; P6/P7 label and §11f heading inconsistencies recorded. Dated notes added to DR-017, DR-073, DR-074, DR-076 and DR-077 (wording unchanged). |
| 2026-11-28 | DR-077 approved (ADR-0033): LLM authority over reasoning inputs — proposals inactive until required validation and acceptance; mechanical properties validated deterministically; semantic judgments accepted only by an explicit action of an accountable human; acceptance is authorization for use, not proof or status-setting; no LLM-as-judge; origin preserved; verbatim/paraphrase/in-context rules; rights- and privacy-scoped discovery disclosure; premise acceptance context-specific and origin-neutral; GENERAL MVP boundary. Dated notes added to DR-003, DR-074, DR-075 and DR-076 (wording unchanged). |
| 2026-11-03 | DR-076 approved (ADR-0032): claim-status `UNVERIFIED` = status evaluation not yet completed (origin-neutral; DR-003's LLM rule is an application); `INSUFFICIENT_EVIDENCE` = evaluation outcome; the two are distinct; claim-status `UNVERIFIED` separated from source- and licence-verification `UNVERIFIED` (no rename); "verification rules" in DR-003/PR-032 clarified. Dated notes added to DR-003 and DR-075 (wording unchanged). Lifecycle, thresholds, persistence, propagation, coexistence and OQ-E21 remain open. |
| 2026-11-03 | DR-075 approved (ADR-0031): `INFERRED` is a claim/conclusion status indicating derivation through reasoning from premises; not confidence, LLM origin, evidence-free or computed from the `INFERENCE` kind; an evidence relationship by itself is not an inference. Status coexistence and dimensionality remain open. Dated notes added to DR-002, DR-003, DR-073 and DR-074 (wording unchanged). |
| 2026-11-03 | DR-074 approved (ADR-0030): `EVIDENCE` is an asserted epistemic kind for propositions reporting what a source says or contains; grounding and the evidence-to-claim relationship (which carries polarity) are separate. DR-058 → RESOLVED at the semantic level (relationship representation still open); PR-082 → APPROVED; C-002 resolved. No status defined; DR-073 unchanged. |
| 2026-11-03 | DR-073 approved (ADR-0029): `FACT` is an asserted epistemic kind, not a status or verdict; lower-case "fact" in product prose is ordinary language. Dated note added to DR-003 (wording unchanged). No status defined; DR-058, PR-081, PR-083, PR-044/PR-093 and OQ-E21 remain as they were. |
| 2026-11-03 | DR-072 approved (ADR-0028): SourceSnapshot content identity for hashing; OQ-E17 resolved at identity/requirements level; exact serialisation remains open. |
| 2026-11-03 | DR-071 approved (ADR-0027): canonical byte encoding for source text hashes; OQ-E16 resolved. |
| 2026-11-03 | DR-070 approved (ADR-0026): EvidenceAnchor structural well-formedness; OQ-E20 resolved. |
| 2026-11-03 | DR-069 approved (ADR-0025): `CONTINUOUS` / `DISCONTINUOUS` join relations, declared and mechanically verified; structural only, no intent; OQ-E12 resolved. |
| 2026-10-27 | DR-068 approved (ADR-0024): declared logical reading order over Passages per SourceSnapshot; OQ-E15 resolved. |
| 2026-10-27 | DR-067 approved (ADR-0023): EvidenceAnchor semantics; OQ-E11 resolved (semantics); follow-ups OQ-E15 … OQ-E21 added; OQ-E12 wording extended to join/omission semantics. |
| 2026-10-27 | DR-064 approved (ADR-0022): flat non-overlapping Passages, one segmentation per snapshot; structure via Locus/PassageLocus; ordered multi-segment EvidenceAnchors within one snapshot; no span splits an extended grapheme cluster. Follow-ups OQ-E11 … OQ-E14. |
| 2026-10-27 | DR-061 approved: GENERAL is a structural, domain-neutral baseline extension; MVP sources are legitimately supplied user sources; live web retrieval, captured web pages and a curated GENERAL corpus outside the MVP; USER_SUPPLIED is a domain-neutral route. PR-120/121/122/213/222 reconciled; PR-214 split from PR-213. |
| 2026-10-27 | DR-060 approved: Evidence-driven Researcher; primary job; Vedic/Sanskrit as primary MVP specialization; own sources (USER_SUPPLIED) as secondary pathway; individual first; prototype-era positioning retired. |
| 2026-10-27 | DR-052 … DR-057 approved (ADR-0015 … ADR-0020); ADR-0021 reconciles ADR-0005 with DR-052. Unapproved remainders split out as DR-064 (passage granularity), DR-065 (dataset evidence eligibility), DR-066 (layer type for non-Vedic base texts). Notes added to DR-015, DR-049, DR-051. |
| 2026-10-26 | Added DR-063 (Python prototype retired as core path; ADR-0014). Added dated correction to DR-005 (earlier prototype exists on `main`). |
| 2026-10-26 | Added DR-062 (TypeScript + Zod approved for domain models/schemas only; ADR-0013). DR-008 updated: remainder of stack still PROPOSED. |
| 2026-10-26 | Status counts audited (index and entries consistent; earlier chat report had miscounted APPROVED, OPEN and REVIEW_REQUIRED). DR-006 → RESOLVED via PRODUCT_REQUIREMENTS.md. Added DR-060, DR-061 (gaps found while writing requirements). Added status summary. |
| 2026-10-26 | Register created and seeded with DR-001 … DR-059 from the source model, ADR-0001 … ADR-0012, CONFLICTS.md, OPEN_QUESTIONS.md and recorded session decisions. No existing open question was closed. |
