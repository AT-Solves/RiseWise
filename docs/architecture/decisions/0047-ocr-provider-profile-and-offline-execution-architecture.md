# ADR-0047: OCR provider, profile and offline-execution architecture

- **Status:** Accepted (2026-12-27)
- **Decision Register:** DR-101, DR-102
- **Product owner decision:** M8.0 OCR governance package, revision 2, approved with conditions (2026-12-27)
- **Related:** DR-008, DR-017, DR-023, DR-042, DR-097, DR-098; ADR-0009, ADR-0027, ADR-0028, ADR-0046

## 1. Context
RiseWise needs OCR that works across documents, languages, scripts and engines without changing core logic, runs locally with honest offline guarantees, and is reproducible.

## 2. Decision

### 2.1 Ports
The OCR domain depends only on: `PageRasteriser`; registered `ImagePreprocessor` steps; and `OcrProvider` with `describe()` (engine identity and version, each model's identity and SHA-256, offered language and script tags as BCP-47 / ISO 15924, and provided output features) and `recognise()`. A field an engine does not provide is recorded as `NOT_PROVIDED`, never fabricated. Adapters are registered by the application's composition root.

### 2.2 Engine independence
Engine names, model names and engine settings exist only in adapters and profiles; the mapping from language and script tags to engine models is adapter configuration. Before any page is processed, the profile's required capabilities are checked against `describe()`; a mismatch refuses the run. There is no silent fallback to another engine.

### 2.3 Profiles
- A profile is a versioned document validated by a strict schema.
- Profile hash: SHA-256 over the RFC 8785 (JCS) canonical JSON of the fully resolved, validated profile (after documented defaults and explicit overrides), with a profile-specific domain prefix distinct from the source-text (ADR-0027) and snapshot (ADR-0028) hash domains.
- Every run stores the profile hash and the complete resolved profile.
- Overrides are explicit, recorded, and produce a new resolved hash.
- Core business logic reads no environment variables or configuration files; the composition root loads profiles and passes typed values.
- Defaults exist only where documented and approved; none for quality thresholds or resource limits (DR-102).

### 2.4 Offline execution and integrity
- Preflight, before any page: every required asset present and matching its approved SHA-256; profile valid and capability-matched; isolation level determined and recorded (application-level; operating-system-level, verified by a local check that makes no external connection; or deployment-level, as declared by the operator); where only application-level isolation applies, the limitation is shown and explicitly acknowledged. Any failure stops the run before processing.
- Child processes: argument arrays only, never a shell; cleaned environment; asset locations as explicit arguments; an approved temporary root; per-page and total timeouts.
- No record or message states guaranteed offline execution without operating-system or deployment evidence. Windows operating-system isolation is not assumed.

### 2.5 Execution and results
Pages are processed one at a time. Each page result is write-once, keyed by (page-image hash, profile hash, engine-descriptor hash); interrupted runs resume by key. An aborted run is a processing fact, not a verification state; its completed pages are kept, but the run is never presented as complete.

## 3. Consequences
New engines, languages and scripts arrive as adapters or profiles without core changes. Reproducibility depends on pinned asset hashes. Offline guarantees are honest, and weaker where only application-level isolation exists.

## 4. Explicit non-decisions
The page rasteriser (OQ-E23); profile storage location (OQ-E24); the Python sidecar (DR-008); numeric limits (DR-102); any specific engine's recognition quality.
