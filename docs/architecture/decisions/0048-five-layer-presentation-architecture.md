# ADR-0048: Five-layer presentation architecture

- **Status:** Accepted (2026-12-27)
- **Decision Register:** DR-103 (with DR-107, DR-108)
- **Product owner decision:** UX-0 governance decision package, approved with execution conditions (2026-12-27)
- **Related:** DR-007, DR-062, DR-077, DR-079, DR-080, PR-220; ADR-0013, ADR-0032, ADR-0039

## 1. Context
RiseWise has no user interface. PR-220 and DR-007 keep UI out of scope until explicitly approved, and DR-103 stages UX delivery. A research product whose statuses carry precise governed meanings (ADR-0032; DR-079; DR-093; DR-099) is at risk if presentation becomes a collection of individually styled screens with hard-coded labels: terms drift from their meaning, styling scatters, and features that do not exist can look as if they work.

## 2. Decision

### 2.1 Five layers
1. **Design system** — how RiseWise looks: design tokens, themes and, once authorised, components. It contains no user-facing text and no business logic.
2. **Product configuration** — navigation, features and the mapping from domain states to terms. Each feature declares its capability class: implemented; integrable from existing functionality; requires new backend work; future (requires governance); or non-functional placeholder. It contains no business rules.
3. **Localisation** — all user-facing text, in catalogues per locale (initially `en-IN`).
4. **Layout** — reusable page shells, workspace composition and responsive rules.
5. **Application logic** — actual functionality: API access and the domain packages.

### 2.2 Rules
- Dependencies point downward only. Domain packages never import presentation, configuration or localisation code.
- Components consume semantic design tokens only; no raw colours, sizes, fonts, shadows or breakpoints appear outside the token sources.
- User-facing text comes only from the localisation catalogue.
- A feature whose capability class is future or placeholder can never be rendered as working.
- The mapping from domain states to terms is exhaustive, so a new domain state cannot be displayed until it has a governed term (DR-107).
- Themes change the mapping from semantic to primitive tokens only; they never change behaviour or meaning.

### 2.3 Enforcement
The automated checks in DR-108 enforce these rules. Rules that cannot be checked automatically (calm interaction, copy accuracy, intellectual autonomy) are covered by review.

## 3. Consequences
- A label, theme or locale can change without touching business logic, and a reasoning rule can change without unexpectedly altering presentation.
- Status presentation stays traceable to governed meanings.
- Some upfront structure is required before the first screen exists.

## 4. Explicit non-decisions
The UI framework, API and persistence technology (reserved as DR-109); the conversation model (reserved as DR-104); access levels (reserved as DR-105); Knowledge Hub presentation (reserved as DR-106); any component, screen or deployment.
