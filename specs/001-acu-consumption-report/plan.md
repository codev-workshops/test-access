# Implementation Plan: ACU Consumption & Productivity Report

**Branch**: `001-acu-consumption-report` | **Date**: 2026-08-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-acu-consumption-report/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Build a single-page web report that shows ACU consumption and merged-PR productivity for the
`codev.devinenterprise.com` enterprise, with a persistent total-consumption summary at the top and
drill-down from Enterprise → (by Organizations | by Users) → Organization → Users → User detail.

Technical approach: a Node.js backend acts as the aggregation/proxy layer to the Devin Enterprise
API — it holds the API token server-side, paginates and retries, computes reconciled per-scope
metrics (de-duplicating users who belong to multiple organizations), applies the configurable
ACU→currency rate, and returns a single consolidated **report snapshot** per reporting period. A
React SPA loads that snapshot into **local state** (React Context + `useReducer`) and performs all
drill-down navigation client-side via selectors over the snapshot. Drill-down transitions run
through a configurable **simulated loading delay (default 2000 ms)** that shows skeletons before the
target scope renders. All source lives under `src/` (`src/client`, `src/server`, `src/shared`).

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 24 LTS ("Krypton"; Node 22 LTS "Jod" acceptable).
Exact patch versions pinned at install time and MUST satisfy the constitution's ≥7-day release-age
rule.

**Primary Dependencies**:
- Frontend: React 19, Vite (build/dev server), React Router (single SPA shell + optional deep-link
  routes), TanStack Query (server-state fetch/cache of the report snapshot), Lucide React (icons —
  mandated by constitution), Recharts (consumption trend charts).
- Backend: Express (HTTP + static asset serving), `undici`/native `fetch` for Devin Enterprise API
  calls, `zod` for response/config validation.
- Local state management: React Context + `useReducer` (no Redux) for the report view store
  (drill path, active scope, period, sort/filter/search, simulated-loading flag).

**Storage**: N/A for persistence. Data is sourced live from the Devin Enterprise API. The server MAY
keep a short-TTL in-memory cache of report snapshots keyed by reporting period; nothing sensitive is
persisted to disk (constitution Principle V).

**Testing**: Vitest + React Testing Library (client components, drill-down, loading states),
Vitest + Supertest (backend routes/contract), unit tests for aggregation, reconciliation,
productivity, and cost math.

**Target Platform**: Evergreen desktop browsers (Chromium, Firefox, Safari) for the SPA; a single
Node.js service (containerized/Linux) that serves both `/api/*` and the built client assets in
production.

**Project Type**: Web application — SPA frontend + Node backend delivered as one deployable Node
service (constitution: minimize deployment overhead).

**Performance Goals**: Enterprise total visible within 3 s of the snapshot loading (SC-001); reach
any user in ≤3 interactions (SC-002); drill-down feels instant except for the intentional simulated
delay; remains usable at thousands of users (search/virtualized lists, SC-009).

**Constraints**: All code/comments/logs/UI in English (US); API token never reaches the browser and
is never logged; single deployable service; drill-down simulated delay configurable
(`VITE_DRILLDOWN_DELAY_MS`, default 2000, `0` disables); the simulated delay affects timing only and
never alters or fabricates data.

**Scale/Scope**: One enterprise; up to hundreds of organizations and thousands of users; a single
SPA with a persistent summary bar and a handful of drill-down views.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|-----------|------|--------|
| I. Accurate, API-Sourced Data | All figures from the Devin Enterprise API; no mock/estimated data; pagination/rate-limit/retry handled; gaps surfaced not hidden | PASS — `devinClient` handles pagination/retry; `reportAggregator` computes real figures; FR-014 error/empty/partial states. The simulated delay is timing-only and does not touch data. |
| II. Hierarchical Drill-Down Reporting | Enterprise → Org → User with reconciling aggregates | PASS — snapshot carries all three scopes; `reportAggregator` reconciles and `selectors` derive consistent views; multi-org de-dup at enterprise level (FR-010). |
| III. Transparent Productivity Measurement | Merged PRs primary; ACUs-per-merged-PR derived; inputs visible; reproducible | PASS — `productivity.ts` exposes counts + inputs; UI shows the numbers behind the ratio; formula unit-tested and versioned in-repo. |
| IV. English (US) Only | All code/comments/logs/UI in English (US) | PASS — enforced by convention + lint; no i18n layer introduced. |
| V. Secure Credential Handling | Token server-side only; never in browser/logs; sensitive data not over-persisted | PASS — token read from server env; all authenticated calls originate server-side; client only sees aggregated snapshot; auth middleware gates access. |
| Technology Constraints | React + modern toolchain, Lucide React, Node backend, single service, locked deps ≥7 days old | PASS — React 19 + Vite, Lucide React, Express, one deployable service, pinned deps. |
| Development Workflow & Quality Gates | Reviewed PRs; lint/type/build pass; report calculations unit-tested; no secrets in commits | PASS — plan mandates unit tests for aggregation/reconciliation/productivity/cost; `.env.example` only, real secrets excluded. |

**Result**: PASS — no violations; Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-acu-consumption-report/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── backend-api.md    # Node REST endpoints served under /api
│   └── report-snapshot.schema.json  # ReportSnapshot JSON shape
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── client/                          # React SPA (Vite + TypeScript)
│   ├── main.tsx                     # SPA entry; mounts <App/>
│   ├── App.tsx                      # composes providers + AppShell
│   ├── app/
│   │   ├── providers/               # QueryClientProvider, ReportViewProvider, ConfigProvider
│   │   └── router.tsx               # single SPA shell; optional deep-link routes for scopes
│   ├── components/
│   │   ├── layout/                  # AppShell, Header (hosts persistent TotalSummaryBar)
│   │   ├── common/                  # Card, DataTable, Badge, SearchBox, Skeleton,
│   │   │                            #   LoadingOverlay, ErrorState, EmptyState, PeriodPicker
│   │   └── charts/                  # TrendChart (Recharts wrapper)
│   ├── features/
│   │   └── report/
│   │       ├── components/          # TotalSummaryBar, Breadcrumbs, DrilldownAspectTabs,
│   │       │                        #   OrganizationList, UserList, UserDetail, MetricCard,
│   │       │                        #   ProductivityPanel, TopConsumers
│   │       ├── state/               # LOCAL STATE MANAGEMENT (Context + useReducer)
│   │       │   ├── ReportViewProvider.tsx   # context provider
│   │       │   ├── reportViewReducer.ts     # drillPath, activeScope, aspect, period,
│   │       │   │                            #   sort, filter, search, isDrilling
│   │       │   ├── actions.ts               # typed action creators
│   │       │   └── selectors.ts             # derive scope view from snapshot (drill-down)
│   │       ├── hooks/
│   │       │   ├── useReportSnapshot.ts     # TanStack Query fetch keyed by period
│   │       │   ├── useDrilldown.ts          # drill nav + 2s simulated delay wrapper
│   │       │   └── useReportingPeriod.ts    # preset + custom range handling
│   │       └── utils/               # formatAcu, formatCurrency, formatDate, productivity mirror
│   ├── services/
│   │   └── apiClient.ts             # typed fetch wrapper for /api (no token on client)
│   ├── config/
│   │   └── env.ts                   # reads VITE_* (drilldown delay, currency symbol)
│   ├── lib/
│   │   └── delay.ts                 # cancellable delay() used by simulated drill-down
│   └── styles/                      # global styles / tokens
│
├── server/                          # Node backend (Express + TypeScript)
│   ├── index.ts                     # entry: build app, listen on PORT
│   ├── app.ts                       # express app, middleware, static assets in prod
│   ├── config/
│   │   └── env.ts                   # DEVIN_ENTERPRISE_BASE_URL/TOKEN, ACU_RATE, PORT (zod-validated)
│   ├── routes/
│   │   ├── index.ts
│   │   └── report.routes.ts         # GET /api/report, GET /api/health
│   ├── controllers/
│   │   └── report.controller.ts     # parse period, call aggregator, shape response
│   ├── services/
│   │   ├── devinClient.ts           # Devin Enterprise API client: pagination, retry/backoff, rate-limit
│   │   ├── reportAggregator.ts      # build snapshot; reconcile totals; de-dup multi-org users
│   │   ├── productivity.ts          # merged-PR metrics + ACUs-per-merged-PR (inputs preserved)
│   │   └── cost.ts                  # ACU→currency via configured rate
│   ├── cache/
│   │   └── snapshotCache.ts         # optional in-memory TTL cache keyed by period
│   ├── middleware/
│   │   ├── auth.ts                  # gate to authorized internal audience (FR-015)
│   │   └── errorHandler.ts          # normalized error responses; no secret leakage
│   └── lib/
│       └── logger.ts                # English (US) structured logs; redacts secrets
│
└── shared/                          # types shared by client + server (no runtime secrets)
    ├── types/
    │   ├── report.ts                # ReportSnapshot, EnterpriseScope, OrgScope, UserScope, Metrics
    │   └── period.ts                # ReportingPeriod, PeriodPreset
    └── constants.ts

tests/
├── unit/            # reportAggregator, reconciliation, productivity, cost, selectors, delay
├── integration/     # /api/report contract; devinClient pagination/retry (mocked upstream)
└── component/       # React Testing Library: drill-down flows + loading/skeleton states

# Root config (single package — one deployable Node service)
package.json         # scripts: dev (client+server), build (vite build + server bundle), start, test, lint
vite.config.ts       # client build; dev proxy /api -> server
tsconfig.json / tsconfig.server.json
index.html           # SPA host page
.env.example         # documents server + client env vars (no real secrets)
```

**Structure Decision**: Single deployable Node service with all application code under `src/`,
split into `src/client` (React SPA), `src/server` (Express aggregation/proxy), and `src/shared`
(cross-cutting TypeScript types). This satisfies the constitution's "single Node service serving both
the API layer and the built React assets" while giving a clear, feature-oriented layout. Drill-down
lives entirely in `src/client/features/report/state` (reducer + selectors) and
`hooks/useDrilldown.ts` (which applies the simulated delay), keeping local state management and the
loading-effect behavior in one place.

## Complexity Tracking

> No constitution violations; this section intentionally left without entries.
