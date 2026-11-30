# ADR-0037: Tarka acceptance — structured scope, seven uses and the ACCEPT / REJECT / WITHDRAW lifecycle

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-086
- **Product owner decision:** M4A dispositions T2 and T7, the seven acceptance uses, the event lifecycle and the pre-recording refinement on Question scope, approved for recording (2026-11-30)
- **Reference study:** [`../tarka-reasoning-architecture.md`](../tarka-reasoning-architecture.md) §3, §8.2
- **Related:** DR-003, DR-022, DR-023, DR-024, DR-076, DR-077, DR-079, DR-085, DR-087 … DR-089; ADR-0033, ADR-0035, ADR-0036; PR-041, PR-191, PR-192

## 1. Context
DR-077 / ADR-0033 requires that semantic judgments become active reasoning inputs only through an explicit action of an accountable human, that acceptance is specific (Safeguard A), append-only and origin-preserving (Safeguard B), and that it is an authorization for use, not truth. ADR-0033 §15 left the acceptance schema and the identification of the reasoning context undecided.

## 2. Decision

### 2.1 Structured scope (T2)
Every `Acceptance` event records, as structured fields:
- **Inquiry.**
- **Question identity and version** — part of the scope whenever the intended reasoning use depends on that question. **Recording the Question version is mandatory** on every acceptance.
- **Exact target record** — its identifier; records are immutable, so the identifier fixes the version.
- **Use** (§2.2) and, optionally, the **specific operation** (relationship or inference) the acceptance is limited to.
- **Accountable human principal.**
- **Decision** (§2.3).
- **Provenance** — time; advisory material shown (DR-077 P5-5).

A free-text note may accompany an acceptance for display; it never defines scope. An acceptance never authorizes a materially different use, relationship, record or reasoning operation.

### 2.2 Uses
| Use | Accepts | Does not authorize |
|---|---|---|
| `PREMISE` | A proposition relied on as a premise (P5-10) | `FACT`, truth or any status; any inference using it; other inquiries or operations |
| `ASSUMPTION` | A proposition used as an explicit, visible assumption (P6-3) | Any status effect (deferred to status rules); the `ASSUMPTION` kind; truth |
| `EVIDENCE_RELATIONSHIP` | An evidence relationship's endpoints, polarity and the use in context of its `EVIDENCE` endpoint (P5-4, P5-7(b)) | Paraphrase faithfulness; the anchor's interpretation; truth; sufficiency (DR-070); status |
| `INFERENCE` | That a step validly derives its conclusion from its stated premises | Its premises; its conclusion's truth; `INFERRED` (rules only) |
| `CONTRADICTION` | That two propositions genuinely conflict on the stated basis | Which side is true; any status change |
| `KIND_ASSIGNMENT` | That a proposed kind may be consumed by rules (P5-9) | Truth; status; exclusivity; `FACT` as a verdict |
| `PARAPHRASE_FAITHFULNESS` | **The human review required by P5-7(c)**: a paraphrase faithfully represents its anchored text | Its use in any relationship; relevance; truth |

- Accepting a proposition as a premise is different from accepting an inference that uses it; neither implies the other (Safeguard A).
- Uses are not epistemic kinds, claim statuses or proposition roles.
- **No acceptance establishes truth, support or evidential sufficiency.**
- There is **no status field**; no acceptance names, selects or overrides a status (P5-3).

### 2.3 Event lifecycle (T7)
- Events are **append-only** and never edited or deleted (Safeguard B).
- `ACCEPT` authorizes the specified use. `REJECT` records that the proposed use was not accepted. `WITHDRAW` records withdrawal of a previously granted acceptance and references the `ACCEPT` it withdraws.
- **Current state for one identical scope** is determined by the most recent event: none, `REJECT` or `WITHDRAW` → not accepted; `ACCEPT` → accepted. A withdrawn acceptance does not become active because an older `ACCEPT` remains in history; reactivation requires a new `ACCEPT`.

### 2.4 Reuse
- An existing `ACCEPT` applies to a later use only when every scope field is identical.
- An Inquiry-scoped acceptance (one whose use does not depend on a particular question) may be reused across related questions in the inquiry **only when the authorized use is genuinely identical**.
- A material change (record revision, question revision, different use or operation) may require reassessment through **new append-only events**. **Materiality rules remain OPEN.**

### 2.5 Principals
- Only accountable human principals accept semantic judgments (DR-077 P5-2, P5-5). No automated workflow, rule or model can produce an acceptance.
- For the MVP, a **single accountable human principal** — the researcher in their workspace (DR-077 P5-11).

## 3. Consequences
- Every active reasoning input is traceable to an itemised, scoped human decision.
- Changing a record, use or question never silently reuses an earlier authorization.
- Reasoning runs record the acceptances they relied on; later events never change earlier runs (ADR-0039).

## 4. Explicit non-decisions
Cross-reviewer reuse of acceptances and multi-reviewer workflows; acceptance uses for Definitions, Arguments, Counterarguments and target-layer assignments; acceptance of formal inference steps; question and record materiality; authentication (PR-192); storage, API and UI representation.
