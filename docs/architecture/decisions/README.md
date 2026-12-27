# Architecture Decision Records

Format: Context → Decision → Consequences. ADRs are immutable once accepted; a change is a new ADR that supersedes the old one. The only permitted edit to an accepted ADR is adding a dated cross-reference to its status line (e.g. "Amended by ADR-0021").

ADR-0001 … 0011 were accepted with the RiseWise Knowledge Source Model v0.1 ([`../source-model.md`](../source-model.md)), approved by the product owner on 2026-10-26. They freeze the **shape** of the model only. No Vedic scholarly fact, citation convention or licence value is frozen by any ADR; those live in [`../../OPEN_QUESTIONS.md`](../../OPEN_QUESTIONS.md).

| ADR | Title | Status |
|---|---|---|
| [0001](0001-work-edition-source-snapshot-passage.md) | Separate Work, Edition, Source, SourceSnapshot and Passage | Accepted |
| [0002](0002-locus-distinct-from-passage.md) | Locus (address) is distinct from Passage (text) | Accepted |
| [0003](0003-translations-commentaries-are-separate-works.md) | Translations and commentaries are separate Works; commentary ≠ interpretation | Accepted |
| [0004](0004-immutable-content-addressed-snapshots.md) | Immutable, content-addressed snapshots and passages | Accepted |
| [0005](0005-preserve-original-text.md) | Preserve the original text; normalisation is additive; accents are text | Accepted |
| [0006](0006-evidence-backed-licences-contextual-rights.md) | Evidence-backed licences, most-restrictive rights, unknown = pending, rights per context | Accepted |
| [0007](0007-access-classes-and-availability-dimensions.md) | Five access classes; availability as stored dimensions with derived labels | Accepted |
| [0008](0008-separate-provenance-authority-verification-licence-availability.md) | Provenance, authority, verification, licence and availability are separate records | Accepted |
| [0009](0009-llm-output-is-never-a-source.md) | LLM output is never a source | Accepted |
| [0010](0010-no-silent-merging-no-substitution.md) | No silent merging of editions; no substitution of unavailable sources | Accepted |
| [0011](0011-domain-specifics-via-extensions.md) | Domain specifics only through extensions | Accepted |
| [0012](0012-conservative-rights-policy-silence-is-not-permission.md) | Conservative rights policy — silence is not permission (refines 0006; resolves C-009) | Accepted |
| [0013](0013-typescript-and-zod-for-domain-models.md) | TypeScript and Zod for domain models and validation schemas (only) | Accepted |
| [0014](0014-retire-python-prototype-as-core-implementation.md) | Retire the Python prototype as the core implementation path | Accepted |
| [0015](0015-evidence-span-offsets.md) | Evidence span offsets | Accepted |
| [0016](0016-citation-scheme-scope-and-locus-mappings.md) | Citation-scheme scope and explicit locus mappings (amends 0002) | Accepted |
| [0017](0017-identifier-scheme.md) | Identifier scheme | Accepted |
| [0018](0018-sourcesnapshot-granularity.md) | SourceSnapshot granularity (refines 0004) | Accepted |
| [0019](0019-annotation-alignment.md) | Annotation alignment | Accepted |
| [0020](0020-root-text-designation.md) | ROOT_TEXT is a reviewed designation, not a layer or an authority tier | Accepted |
| [0021](0021-acquired-bytes-and-decoded-passage-text.md) | Acquired bytes and decoded passage text (amends 0005) | Accepted |
| [0022](0022-passage-granularity-and-cross-passage-evidence-spans.md) | Passage granularity and cross-passage evidence spans | Accepted |
| [0023](0023-evidenceanchor-semantics.md) | EvidenceAnchor semantics | Accepted |
| [0024](0024-passage-order-within-a-sourcesnapshot.md) | Passage order within a SourceSnapshot | Accepted |
| [0025](0025-join-relations-between-evidenceanchor-segments.md) | Join relations between EvidenceAnchor segments | Accepted |
| [0026](0026-evidenceanchor-structural-well-formedness.md) | EvidenceAnchor structural well-formedness | Accepted |
| [0027](0027-canonical-byte-encoding-for-source-text-hashes.md) | Canonical byte encoding for source text hashes | Accepted |
| [0028](0028-sourcesnapshot-content-identity-for-hashing.md) | SourceSnapshot content identity for hashing | Accepted |
| [0029](0029-fact-is-an-asserted-epistemic-kind.md) | FACT is an asserted epistemic kind distinct from evidential status | Accepted |
| [0030](0030-evidence-is-an-asserted-epistemic-kind.md) | EVIDENCE is an asserted epistemic kind | Accepted |
| [0031](0031-inferred-as-a-derivation-status.md) | INFERRED as a derivation status | Accepted |
| [0032](0032-unverified-and-insufficient-evidence-claim-statuses.md) | UNVERIFIED and INSUFFICIENT_EVIDENCE claim statuses | Accepted |
| [0033](0033-llm-proposals-deterministic-validation-and-non-llm-acceptance.md) | LLM proposals, deterministic validation and non-LLM acceptance | Accepted |
| [0034](0034-interpretation-semantics-attribution-and-llm-origin.md) | Interpretation semantics, attribution and LLM origin | Accepted |
| [0035](0035-unsourced-propositions-grounding-and-reasoning-eligibility.md) | Unsourced propositions, grounding and reasoning eligibility | Accepted |
| [0036](0036-tarka-reasoning-records.md) | Tarka reasoning records: Inquiry, Question, Proposition, claim role, KindAssignment and Definition | Accepted |
| [0037](0037-tarka-acceptance-scope-uses-and-lifecycle.md) | Tarka acceptance: structured scope, seven uses and the ACCEPT / REJECT / WITHDRAW lifecycle | Accepted |
| [0038](0038-tarka-reasoning-relationships.md) | Tarka reasoning relationships: AnchorReference, EvidenceRelationship, Inference, Contradiction, Argument and Counterargument | Accepted |
| [0039](0039-tarka-reasoning-runs.md) | Tarka reasoning runs: ReasoningRun, StageRecord, Conclusion, uncertainty, what-if and challenge runs, interim status | Accepted |
| [0040](0040-claim-target-layer-for-evidence-gate-g4.md) | Claim target layer for evidence gate G4: TargetLayerAssignment | Accepted |
| [0041](0041-evidence-relationship-recording-and-inquiry-specific-use.md) | EvidenceRelationship: structural recording and inquiry-specific reasoning use (refines 0038) | Accepted |
| [0042](0042-contradiction-recording-basis-and-endpoints.md) | Contradiction: inactive recording before acceptance, basis and endpoints (refines 0038; clarifies 0033) | Accepted |
| [0043](0043-argument-and-counterargument-recording.md) | Argument and Counterargument: recording as durable groupings (refines 0038) | Accepted |
| [0044](0044-reasoning-run-implementation-interpretations-and-p6-classification.md) | Reasoning runs: implementation interpretations and P6 grounding classification (clarifies 0039) | Accepted |
| [0045](0045-grapheme-boundary-validation-within-a-passage.md) | Grapheme-boundary validation within a Passage (resolves OQ-E13; implements 0022 §5) | Accepted |
| [0046](0046-recognised-text-as-derived-source-content.md) | Recognised text as derived source content (adds to 0021 and 0004) | Accepted |
| [0047](0047-ocr-provider-profile-and-offline-execution-architecture.md) | OCR provider, profile and offline-execution architecture | Accepted |
| [0048](0048-five-layer-presentation-architecture.md) | Five-layer presentation architecture | Accepted |
