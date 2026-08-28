<!--
Sync Impact Report
- Version change: (unversioned template) → 1.0.0
- Bump rationale: Initial ratification. The prior file contained only unfilled
  template placeholders, so this is the first concrete adoption (MAJOR baseline).
- Modified principles:
  - [PRINCIPLE_1_NAME] → I. Accurate, API-Sourced Data (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] → II. Hierarchical Drill-Down Reporting
  - [PRINCIPLE_3_NAME] → III. Transparent Productivity Measurement
  - [PRINCIPLE_4_NAME] → IV. English (US) Only
  - [PRINCIPLE_5_NAME] → V. Secure Credential Handling (NON-NEGOTIABLE)
- Added sections:
  - Technology Constraints (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
- Removed sections: none
- Templates / artifacts requiring follow-up: none pending; dependent Spec Kit
  templates read this constitution at runtime and need no manual edits.
- Deferred items / TODOs: none. RATIFICATION_DATE set to today as the initial
  adoption date, since no earlier constitution existed.
-->

# Codev ACU Consumption Report Constitution

## Core Principles

### I. Accurate, API-Sourced Data (NON-NEGOTIABLE)

All ACU consumption, usage, and productivity figures MUST be derived from the Devin
Enterprise API of `codev.devinenterprise.com`. Delivered reports MUST NOT contain
mock, hardcoded, or estimated data. API integrations MUST correctly handle
pagination, rate limiting, retries with backoff, and error states, and MUST NOT
silently drop, truncate, or double-count records. When data cannot be retrieved, the
report MUST surface the gap explicitly rather than presenting incomplete numbers as
complete.

Rationale: A consumption and cost report is only valuable if every figure is
trustworthy and reconcilable back to its source of record.

### II. Hierarchical Drill-Down Reporting

The report MUST present data at three consistent scopes — Enterprise, Organization,
and User — and MUST allow drilling down from any level to the one below it. Every
metric shown at a higher level MUST reconcile with the aggregate of its children
(e.g., an organization total MUST equal the sum of its users). Metric definitions
MUST be identical across levels so that the same name always means the same thing.

Rationale: Consistent, reconcilable aggregates prevent contradictory numbers and let
stakeholders trace any total down to the contributing users.

### III. Transparent Productivity Measurement

Productivity MUST be measured on an explicit, documented, and reproducible basis, with
merged pull requests as the primary signal. Any derived indicator (for example, ACUs
consumed per merged PR) MUST expose its inputs and formula so a reader can recompute
it. Hidden, unexplained, or non-reproducible scoring is prohibited. The measurement
methodology MUST be versioned alongside the code so changes to it are auditable.

Rationale: Productivity metrics inform decisions about teams and individuals; they
must be defensible, transparent, and reproducible.

### IV. English (US) Only

All source code, identifiers, comments, log messages, commit messages, documentation,
and user-visible UI text MUST be written in English (US). Non-English strings MUST NOT
be introduced into any of these surfaces.

Rationale: A single, consistent language keeps the codebase, logs, and reports
accessible to every maintainer and stakeholder and avoids ambiguity in review.

### V. Secure Credential Handling (NON-NEGOTIABLE)

Devin Enterprise API tokens and all other secrets MUST be supplied via environment
variables or a managed secrets store, and MUST NEVER be committed to the repository,
embedded in client-side bundles, or written to logs, telemetry, or error messages.
The browser MUST NOT receive API tokens; all authenticated Devin Enterprise API calls
MUST originate from the backend. Sensitive API responses MUST NOT be persisted beyond
what the report requires.

Rationale: The tool handles enterprise credentials and usage data; a leak carries real
financial and trust cost.

## Technology Constraints

- Frontend MUST be built with React on a current, well-supported toolchain (for
  example, Vite with TypeScript) using modern data-fetching and state-management
  patterns.
- Lucide React MUST be the standard icon library; introducing an additional icon
  library requires explicit justification in the amending PR.
- Backend MUST be Node.js, kept intentionally to reduce deployment overhead. It acts
  as the aggregation and proxy layer to the Devin Enterprise API and MUST hold all API
  credentials server-side (see Principle V).
- Deployment overhead MUST be minimized: a single Node service that serves both the API
  layer and the built React assets is preferred over multi-service topologies unless a
  documented need justifies otherwise.
- Dependencies MUST favor stable, widely-adopted libraries with locked versions.
  Brand-new releases (published fewer than 7 days ago) and floating version ranges
  (`latest`, `*`, unbounded `>=`) MUST be avoided.

## Development Workflow & Quality Gates

- Every change MUST land via a reviewed pull request on a fresh branch off the latest
  base; direct commits to protected branches are prohibited.
- Lint, type-check, and build MUST pass before merge.
- Report calculations — aggregations, cross-level drill-down reconciliation, and
  productivity formulas — MUST be covered by automated unit tests. Data-integrity edge
  cases (pagination boundaries, rate-limit retries, missing data) SHOULD be tested.
- Security and CI configuration MUST NOT be weakened to make a build pass; blockers are
  escalated to maintainers instead.
- No secrets may appear in commits, PR descriptions, or CI logs.

## Governance

This constitution supersedes all other development practices for this project. When a
practice conflicts with the constitution, the constitution prevails.

Amendments MUST be proposed via a pull request that documents the change, its
rationale, and the resulting version bump. Amendments take effect only after review and
approval by project maintainers.

Versioning follows semantic rules for governance documents:

- MAJOR: Backward-incompatible governance changes — removing or redefining a principle.
- MINOR: Adding a new principle or section, or materially expanding existing guidance.
- PATCH: Clarifications, wording, and non-semantic refinements.

Compliance is verified at review time: every PR and review MUST confirm adherence to
these principles, and any deviation MUST be explicitly justified in the PR description.
Unjustified deviations MUST block merge.

**Version**: 1.0.0 | **Ratified**: 2026-08-28 | **Last Amended**: 2026-08-28
