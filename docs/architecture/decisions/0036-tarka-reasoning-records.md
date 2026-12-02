# ADR-0036: Tarka reasoning records — Inquiry, Question, Proposition, claim role, KindAssignment and Definition

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-085
- **Product owner decision:** M4A architecture study, revisions 1–6, dispositions T1, T6, T10, A1, A3 (deferred), A5 (deferred) and the revision-6 Question/Inquiry correction, approved for recording (2026-11-30)
- **Reference study:** [`../tarka-reasoning-architecture.md`](../tarka-reasoning-architecture.md) §4, §5, §8
- **Related:** DR-002, DR-003, DR-073 … DR-079, DR-086 … DR-089; ADR-0017, ADR-0029 … ADR-0035, ADR-0037 … ADR-0040; PR-032, PR-040, PR-080, PR-091

## 1. Context
Tarka needs durable records for what it reasons about. ADR-0033 §15 left "Claim vs Statement" undecided. Kinds (DR-073 … DR-078) and statuses (DR-003, DR-075, DR-076) are defined semantically, without a record model. PR-040 names Question, Claims and Definitions as pipeline stages.

## 2. Decision

### 2.1 Proposition (T1)
- Every statement Tarka reasons about is a **`Proposition`**: immutable, workspace-scoped, with an opaque identifier (ADR-0017), independent of any inquiry.
- **Claim is a contextual role**, not a separate entity: a proposition is a claim when it is evaluated in an Inquiry.
- Source-layer records (Source, SourceSnapshot, Passage, EvidenceAnchor, source-layer Relation and Interpretation, ProvenanceRecord, VerificationRecord, LicenceRecord, AvailabilityRecord) remain separate and are referenced, never duplicated.

### 2.2 Identity, kind, role and acceptance are distinct
| Concept | Record |
|---|---|
| Identity — which statement | `Proposition` |
| Epistemic kind — what kind of proposition | `KindAssignment` (§2.4) |
| Inquiry role — evaluated as a claim | Claim role record |
| Acceptance for a use | `Acceptance` (ADR-0037) |

`ASSUMPTION` the kind and the use of a proposition as an assumption (ADR-0037) are different and neither implies the other.

### 2.3 Revision (A1)
- A materially revised or reworded proposition receives a **new identity** that references the earlier proposition.
- **Nothing transfers** to the new proposition: acceptances, evidence relationships, anchor references, inference dependencies, roles, status and conclusion eligibility stay with the version they were made for.
- The earlier proposition is never edited or deleted; supersession is recorded by the successor's reference.

### 2.4 KindAssignment (T6)
- Epistemic kinds are attached by separate `KindAssignment` records carrying origin, context and acceptance history.
- No kind exclusivity is assumed (kind exclusivity remains open).
- A kind is never a verdict and never sufficient alone to set a status (DR-073 … DR-075, DR-077 P5-9).

### 2.5 Roles (A5 — vocabulary deferred)
- `CLAIM` is the only role with an approved basis (PR-032, PR-091). No role vocabulary is frozen.
- Premise and assumption are **acceptance uses** (ADR-0037), not roles. A conclusion is a run output (ADR-0039), not a role.

### 2.6 Definition (T10)
- `Definition` is a scoped, traceable record: defined term, definition content, scope, applicable inquiry or domain, origin, provenance, optional anchoring to source text.
- A definition is **not universally authoritative** merely because it exists.
- Its acceptance requirement is **OPEN**. A separate `DefinitionApplication` record is **DEFERRED** (A3): Definition's own scope fields are used.

### 2.7 Inquiry and Question
- **Inquiry:** a stable, workspace-scoped research context for one research objective; the scope of acceptances (ADR-0037) and the subject of runs (ADR-0039).
- **Question:** a research question within an inquiry, with its own identity. An inquiry may contain several related (follow-up) questions.
- **Question version:** each wording of a question is an immutable version. Inquiry identity, Question identity and Question version are distinct.
- A genuinely new research objective creates a new Inquiry. A related follow-up question is a new Question in the same Inquiry. A materially revised question receives a new Question version.
- **Materiality rules are OPEN.** No automatic materiality algorithm is defined; the distinction is a recorded human decision. A material change may require reassessment of affected acceptances (ADR-0037).

## 3. Consequences
- One statement schema for all reasoning; no `Statement`, `EvidenceItem` or `SourceRecord` entities.
- Revisions never silently carry acceptances or relationships forward.
- Kinds, roles and acceptances can be proposed, reviewed and audited independently.

## 4. Explicit non-decisions
Kind exclusivity; PR-083; the meaning of `INFERENCE` and `ASSUMPTION` beyond DR-073 … DR-079; Definition acceptance; `DefinitionApplication` (deferred); role vocabulary beyond `CLAIM` (deferred); question materiality; storage, API and UI representation.
