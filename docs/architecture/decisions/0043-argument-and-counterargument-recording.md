# ADR-0043: Argument and Counterargument — recording as durable groupings

- **Status:** Accepted (2026-11-30)
- **Decision Register:** DR-092
- **Product owner decision:** nine interpretations for M4B.3.5 approved for recording (2026-11-30)
- **Refines:** ADR-0038 §2.6 (Argument and Counterargument); ADR-0038 is otherwise unchanged
- **Related:** DR-024, DR-077, DR-078, DR-085 … DR-087, DR-091; ADR-0033, ADR-0034, ADR-0036 … ADR-0039, ADR-0042; PR-071, PR-073, PR-074

## 1. Context
ADR-0038 §2.6 defines an Argument as "a target proposition and an ordered list of component references (EvidenceRelationships, Inferences, premise propositions), with author and origin", and a Counterargument as "one attack target (an Argument, Inference, EvidenceRelationship, premise acceptance or Conclusion) and component references, with author and origin". Both are durable groupings of existing records without independent inference logic; accepting a composite never authorizes its components; their acceptance policy is DEFERRED. It leaves undefined: what "author" is beside origin; the Counterargument's component types; cardinality; repeated components; how the two not-yet-representable attack targets are handled; and whether revision or descriptive text belongs to the first implementation.

## 2. Decision

### 2.1 Author and origin
The record's `origin` identifies the person or agent who recorded the Argument or Counterargument. There is no separate author field. Attributing an argument to a scholar, commentator or other person is a separate attribution concept (DR-078) and is never inferred from, or confused with, record origin.

### 2.2 Components
- **Types.** Argument and Counterargument components are references to records of exactly three types: `EvidenceRelationship`, `Inference` and `Proposition`. No other component type is permitted.
- **Cardinality.** Each record has at least one component.
- **Order and multiplicity.** Components are kept in the exact order supplied, including repeated references; they are never reordered or deduplicated.

### 2.3 Counterargument attack targets
- Permitted now: `Argument`, `Inference`, `EvidenceRelationship`.
- Deferred: a premise acceptance (the `PREMISE` acceptance use is not enabled) and a `Conclusion` (ADR-0039, reasoning runs). They may be added later through governed implementation changes.
- No other target type is accepted.

### 2.4 No semantic validation
Recording does not check whether an Argument's components derive or support its target, or whether a Counterargument's components defeat or undermine its attack target. Those are reasoning-evaluation concerns outside ADR-0038 §2.6.

### 2.5 Revision
No `revises` field is introduced now. A future revision is a new record with a new identity and inherits no acceptance or other governed state (ADR-0036 §2.3).

### 2.6 PR-073
PR-073 ("do not manufacture counterarguments merely to create artificial balance") applies. Structural recording cannot establish whether a Counterargument was manufactured; this is an implementation limitation, and structural validation is not claimed to satisfy PR-073.

### 2.7 Descriptive text
No descriptive text is added to Counterargument now; it is not part of ADR-0038 §2.6.

### 2.8 Unchanged boundaries
Both records are inactive groupings (DR-077 P5-1). Acceptance of either is DEFERRED; accepting a composite never authorizes its components (DR-077 Safeguard A). Every referenced record (target and components) belongs to one workspace (DR-024); a record's workspace is that of its propositions. Neither record has an inquiry field, a status, a truth value, a strength or a sufficiency measure.

## 3. Consequences
- Arguments and Counterarguments can be cited, compared and attacked by identity without duplicating Inference or EvidenceRelationship semantics.
- Two attack target types wait for their records to exist.

## 4. Explicit non-decisions
Argument and Counterargument acceptance (DEFERRED); whether arguments as units affect status (OPEN, DR-087); premise-acceptance and Conclusion targets; revision representation; descriptive text; attribution of arguments to persons; materiality and outcomes of challenges (PR-074, PROVISIONAL); detection of manufactured counterarguments; storage, API and UI representation.
