# Phase 0 Research: ACU Consumption & Productivity Report

All Technical Context items are resolved below; no `NEEDS CLARIFICATION` markers remain. Decisions
are constrained by the project constitution (React + modern toolchain, Lucide React, Node backend,
single deployable service, English US, secure credentials, accurate API-sourced data).

## 1. Application shape — SPA + single Node service

- **Decision**: One deployable Node.js (Express) service. In production it serves the built React
  assets and hosts the `/api/*` endpoints. In development, the Vite dev server runs the SPA and
  proxies `/api` to the Node process.
- **Rationale**: Constitution mandates minimal deployment overhead and a single service serving both
  the API layer and the built React assets. It also keeps the Devin Enterprise API token server-side
  (Principle V).
- **Alternatives considered**:
  - Separate static host (CDN) + separate API service — rejected: more deployment overhead, no
    benefit at this scale.
  - Serverless functions per endpoint — rejected: token handling and aggregation are simpler in one
    long-lived service; overkill for a single-enterprise report.

## 2. Local state management

- **Decision**: React Context + `useReducer` for the **report view store** (the drill path/breadcrumb
  stack, active scope, selected drill-down aspect, reporting period, sort/filter/search, and the
  `isDrilling` simulated-loading flag). Server data (the report snapshot) is fetched and cached with
  **TanStack Query**, keyed by reporting period. Drill-down views are derived from the cached snapshot
  via pure **selectors**.
- **Rationale**:
  - The user explicitly asked for "local state management" and client-side "drill down of data". A
    reducer + selectors keeps all navigation/UI state local, predictable, and unit-testable.
  - Separating *server state* (TanStack Query) from *UI state* (reducer) is the current idiomatic
    React pattern; it gives loading/error/retry semantics for free (supports FR-014) while keeping
    drill-down logic pure and synchronous over already-loaded data.
  - Drilling over a locally-held snapshot makes navigation instant, so the only latency is the
    intentional simulated delay (below).
- **Alternatives considered**:
  - Redux Toolkit — rejected: heavier than needed for one feature; Context + reducer is sufficient.
  - Zustand — viable and lightweight, but adds a dependency for state the reducer already covers;
    Context + reducer keeps the dependency surface minimal and the pattern obvious for reviewers.
  - Fetching per drill-down from the backend — rejected as the default: unnecessary network round
    trips; the snapshot is small enough to hold locally and drill client-side. (The backend still
    exposes per-scope endpoints as an escape hatch for very large enterprises — see contracts.)

## 3. Drill-down data flow

- **Decision**: The backend returns a single **ReportSnapshot** per reporting period containing:
  enterprise totals, an organizations array, a users array, and user↔organization membership. The
  client stores it via TanStack Query and computes each view with selectors:
  - Enterprise (default) → summary + two aspects: **by organizations** and **by users**.
  - Organization → its users (membership-filtered).
  - User → detail; if the user belongs to multiple organizations, an **org-wide** aggregate across
    all their organizations, clearly labeled.
- **Rationale**: Matches FR-002…FR-006 and FR-010. Centralizing aggregation on the server keeps the
  reconciliation and multi-org de-duplication authoritative (Principle II), while the client only
  *selects/projects* pre-reconciled data — it never re-derives totals in a way that could disagree.
- **Multi-org de-duplication**: A user in N organizations contributes their consumption to each org's
  breakdown, but the **enterprise total counts each user once**. The aggregator computes the
  enterprise total from unique users (not by summing org subtotals) and exposes both so the UI can
  explain any apparent difference (FR-010, SC-003, SC-005).
- **Alternatives considered**: Client-side aggregation from raw records — rejected: risks
  client/server disagreement and duplicates trust-critical math on an untrusted surface.

## 4. Simulated loading delay on drill-down

- **Decision**: A configurable artificial delay wraps every drill-down transition, default **2000 ms**,
  via `VITE_DRILLDOWN_DELAY_MS` (set `0` to disable). Implemented in `src/client/lib/delay.ts`
  (a cancellable promise) and orchestrated by `useDrilldown`: on a drill action it sets `isDrilling`,
  renders skeleton/loading UI, waits the configured delay, then commits the new scope and clears the
  flag.
- **Rationale**: The user requested a visible loading effect before dashboard data renders. Because
  drill-down operates on already-loaded local data, an explicit delay is needed to exercise the
  loading UI. It is **timing-only** and never alters, mocks, or fabricates data, so it complies with
  constitution Principle I (which forbids mock/estimated *data*, not UX timing).
- **Safeguards**: The delay is cancellable (rapid re-navigation cancels the pending transition to
  avoid flash/stale renders), configurable to `0` for tests and for environments that want the raw
  speed, and clearly documented in `.env.example` as a UX simulation.
- **Alternatives considered**:
  - Hard-coded 2000 ms with no override — rejected: makes tests slow and removes operator control.
  - Injecting delay on the server — rejected: couples a client UX affordance to the API and would
    slow real data retrieval.

## 5. Devin Enterprise API integration

- **Decision**: `src/server/services/devinClient.ts` encapsulates all calls to the Devin Enterprise
  API of `codev.devinenterprise.com`: base URL + bearer token from server env, pagination
  (follow cursors/pages until exhausted), retry with exponential backoff on 429/5xx honoring
  `Retry-After`, and typed responses validated with `zod`. Endpoint paths/params are centralized here
  so upstream shape changes are isolated.
- **Rationale**: Principle I requires correct pagination/rate-limit/retry and no dropped/double-counted
  records; Principle V requires the token stay server-side. Centralizing keeps these guarantees in one
  auditable module.
- **Open item (non-blocking)**: The exact Devin Enterprise API endpoint paths and field names for ACU
  consumption, organization membership, merged-PR counts, and sessions are confirmed against the live
  API during implementation. The client is written behind a small internal interface so only
  `devinClient.ts` changes if the upstream contract differs. This does not block design because the
  internal `ReportSnapshot` contract (data-model + contracts) is fixed regardless of upstream shape.

## 6. Productivity & cost math

- **Decision**: `productivity.ts` computes, per scope: merged-PR count and **ACUs per merged PR**
  (`acuTotal / mergedPrCount`), returning the inputs alongside the ratio and marking it *not
  applicable* when `mergedPrCount === 0`. `cost.ts` computes estimated monetary cost as
  `acuTotal × configuredRate`, hidden entirely when no rate is configured.
- **Rationale**: Principle III requires merged-PR-based, transparent, reproducible productivity with
  visible inputs; FR-008, FR-017, SC-006, SC-010. Keeping both as pure functions makes them trivially
  unit-testable (Development Workflow gate).
- **Alternatives considered**: A composite/opaque "productivity score" — rejected by Principle III
  (no hidden scoring).

## 7. Supporting data points (FR-013)

- **Decision**: Per scope also surface: number of sessions, count of active users, average ACUs per
  session, a consumption **trend over time** (Recharts line/area chart), and **Top Consumers** lists.
- **Rationale**: Adds analytical value the user asked for ("other valuable data points") while staying
  within data the Devin Enterprise API provides.

## 8. Access control (FR-015)

- **Decision**: A single trusted internal audience. `middleware/auth.ts` gates all `/api/*` routes and
  the app behind one shared mechanism (e.g., a required access token/header or reverse-proxy-provided
  identity); all authorized viewers see the full dataset — no per-viewer/per-role scoping.
- **Rationale**: Matches the clarified requirement; keeps scope minimal while still preventing
  unauthorized access (Principle V).
- **Alternatives considered**: Role-based or SSO per-user scoping — explicitly out of scope per the
  clarification; can be added later without changing the snapshot contract.

## 9. Reporting period (FR-011)

- **Decision**: Preset ranges (last 7 / 30 / 90 days) plus a custom date-range picker, default last
  30 days. The period is part of the TanStack Query key, so changing it refetches and fully replaces
  displayed figures (SC-011).
- **Rationale**: Matches the clarified requirement; keying the query by period gives correct cache
  isolation and guarantees no stale cross-period values.

## 10. Testing strategy

- **Decision**: Vitest across the board. Unit tests for `reportAggregator` (incl. reconciliation and
  multi-org de-dup), `productivity`, `cost`, and client `selectors`/`delay`. Integration tests for
  `/api/report` and `devinClient` (pagination/retry) against a mocked upstream. Component tests
  (React Testing Library) for drill-down flows and loading/skeleton/error states, running with
  `VITE_DRILLDOWN_DELAY_MS=0`.
- **Rationale**: The constitution requires report calculations to be unit-tested and encourages
  data-integrity edge-case tests.
