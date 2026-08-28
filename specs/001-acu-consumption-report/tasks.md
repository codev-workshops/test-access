---

description: "Task list for ACU Consumption & Productivity Report implementation"
---

# Tasks: ACU Consumption & Productivity Report

**Input**: Design documents from `/specs/001-acu-consumption-report/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Full TDD was not requested. Test tasks are included ONLY for the report calculation logic
(aggregation, reconciliation, productivity, cost, selectors) and key drill-down flows, because the
project constitution and plan mandate automated unit tests for report calculations. UI is otherwise
built without exhaustive test-first tasks.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US5); Setup/Foundational/Polish carry no story label
- All paths are relative to the repository root and follow the `src/` layout in plan.md

## User story ↔ requested UI mapping

- Global Tailwind sidebar layout → Foundational (T039), tweaks in Polish (T067)
- Org selection dropdown → US2 (T049)
- User selection dropdown → US3 (T056)
- Pie chart (category breakdown) → US2 (T050)
- Trend chart → US1 (T042)
- Productivity measurement → US4 (T061)
- Load real data with a proper key → Foundational config (T013, T027) + Polish verification (T070)

> **Note**: Tailwind CSS is added per the user's request. It is consistent with the constitution's
> "React + current, well-supported toolchain" and does not change any other stack decision in plan.md.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the single deployable Node service with the React SPA toolchain under `src/`.

- [X] T001 Create the source tree `src/client/`, `src/server/`, `src/shared/` and `tests/{unit,integration,component}/` per plan.md Project Structure
- [X] T002 Initialize a single Node package at repo root: `package.json` with scripts `dev`, `build`, `start`, `test`, `lint`, `typecheck`, and set `"type": "module"`
- [X] T003 [P] Add and pin frontend dependencies (React 19, react-dom, vite, @vitejs/plugin-react, react-router-dom, @tanstack/react-query, lucide-react, recharts) in `package.json` (each version published ≥7 days ago, no floating ranges)
- [X] T004 [P] Add and pin backend dependencies (express, zod, and dev deps tsx, @types/express, supertest) in `package.json`
- [X] T005 [P] Configure Tailwind CSS in `tailwind.config.js`, `postcss.config.js`, and `src/client/styles/index.css` (with `@tailwind base/components/utilities`)
- [ ] T006 [P] Configure ESLint + Prettier for TypeScript/React in `.eslintrc.cjs` and `.prettierrc` (English US), and wire the `lint` script
- [X] T007 [P] Configure Vitest + React Testing Library + Supertest in `vitest.config.ts` and `tests/setup.ts`
- [X] T008 Configure `vite.config.ts` (React plugin, dev proxy `/api` → Node `PORT`) and create the SPA host `index.html`
- [X] T009 [P] Create `tsconfig.json` (client, DOM libs) and `tsconfig.server.json` (Node) with path aliases for `src/shared`
- [X] T010 [P] Create `.env.example` documenting `DEVIN_ENTERPRISE_BASE_URL`, `DEVIN_ENTERPRISE_TOKEN`, `APP_ACCESS_TOKEN`, `ACU_RATE`, `ACU_CURRENCY`, `PORT`, `VITE_DRILLDOWN_DELAY_MS`, `VITE_ACU_CURRENCY`; add `.env` to `.gitignore`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, the server aggregation/proxy, and the client data/state/layout shell that every user story depends on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Shared types

- [X] T011 [P] Define domain types (`ReportSnapshot`, `Enterprise`, `Organization`, `User`, `Metrics`, `TrendPoint`, `Money`, `UserOrgMembership`, `DataQuality`) in `src/shared/types/report.ts` and (`ReportingPeriod`, `PeriodPreset`) in `src/shared/types/period.ts`, matching `contracts/report-snapshot.schema.json`
- [X] T012 [P] Add shared constants (period presets, default currency) in `src/shared/constants.ts`

### Server (Devin Enterprise integration + aggregation)

- [X] T013 Implement zod-validated server config in `src/server/config/env.ts` (reads `DEVIN_ENTERPRISE_*`, `APP_ACCESS_TOKEN`, `ACU_RATE`, `ACU_CURRENCY`, `PORT`; fails fast on missing required values)
- [X] T014 [P] Implement English-US structured logger with secret redaction in `src/server/lib/logger.ts`
- [X] T015 [P] Implement access-control middleware (single trusted audience via `APP_ACCESS_TOKEN`) in `src/server/middleware/auth.ts`
- [X] T016 [P] Implement normalized error handler (no secret/token leakage) in `src/server/middleware/errorHandler.ts`
- [X] T017 Implement the Devin Enterprise API client with pagination, retry/backoff on 429/5xx honoring `Retry-After`, and zod response validation in `src/server/services/devinClient.ts`
- [X] T018 [P] Implement cost function (`acuTotal × rate`; hidden when no rate) in `src/server/services/cost.ts`
- [X] T019 [P] Implement productivity function (merged-PR count, ACUs-per-merged-PR with inputs, `null` when zero) in `src/server/services/productivity.ts`
- [X] T020 Implement the report aggregator (build snapshot; per-scope metrics; reconcile totals; de-duplicate multi-org users; distinct enterprise `userCount`; populate `dataQuality`) in `src/server/services/reportAggregator.ts` (depends on T017, T018, T019, T011)
- [X] T021 [P] Implement in-memory TTL snapshot cache keyed by reporting period in `src/server/cache/snapshotCache.ts`
- [X] T022 Implement the report controller (parse/validate period, invoke aggregator, shape response) in `src/server/controllers/report.controller.ts` and routes `GET /api/report`, `GET /api/health` in `src/server/routes/report.routes.ts` + `src/server/routes/index.ts` (depends on T020, T015, T016)
- [X] T023 Assemble the Express app (middleware order, routes, static SPA asset serving in production) in `src/server/app.ts` and the entrypoint in `src/server/index.ts` (depends on T022, T014)

### Constitution-mandated calculation tests

- [X] T024 [P] Unit tests for aggregator reconciliation + multi-org de-duplication in `tests/unit/reportAggregator.test.ts`
- [X] T025 [P] Unit tests for productivity and cost functions in `tests/unit/productivity.test.ts` and `tests/unit/cost.test.ts`
- [ ] T026 [P] Integration test: `GET /api/report` response validates against `contracts/report-snapshot.schema.json`, and `devinClient` pagination/retry against a mocked upstream, in `tests/integration/report.api.test.ts`

### Client (data, local state, layout shell)

- [X] T027 [P] Implement the typed API client (calls `/api`, attaches the app access header, never handles the upstream token) in `src/client/services/apiClient.ts`
- [X] T028 [P] Implement the client config reader (`VITE_DRILLDOWN_DELAY_MS` default 2000, `VITE_ACU_CURRENCY`) in `src/client/config/env.ts`
- [X] T029 [P] Implement the cancellable `delay()` utility in `src/client/lib/delay.ts`
- [X] T030 [P] Implement formatting utilities (`formatAcu`, `formatCurrency`, `formatDate`) in `src/client/features/report/utils/format.ts`
- [X] T031 Implement the report-view reducer, action creators, and initial state (`drillPath`, `activeScope`, `aspect`, `period`, `sort`, `filter`, `isDrilling`, `pendingTarget`) in `src/client/features/report/state/reportViewReducer.ts` and `src/client/features/report/state/actions.ts` (depends on T011)
- [X] T032 [P] Implement pure selectors that derive the enterprise/org/user view, lists, and detail from a `ReportSnapshot` in `src/client/features/report/state/selectors.ts` (depends on T011, T031)
- [X] T033 Implement `ReportViewProvider` context wrapping the reducer in `src/client/features/report/state/ReportViewProvider.tsx` (depends on T031)
- [X] T034 [P] Implement `useReportSnapshot` (TanStack Query fetch keyed by reporting period) in `src/client/features/report/hooks/useReportSnapshot.ts` (depends on T027, T011)
- [X] T035 [P] Implement `useReportingPeriod` (presets 7/30/90 + custom range) in `src/client/features/report/hooks/useReportingPeriod.ts` (depends on T011)
- [X] T036 Implement `useDrilldown` (drill navigation wrapped in the configurable ~2000 ms simulated, cancellable loading delay) in `src/client/features/report/hooks/useDrilldown.ts` (depends on T029, T031, T033)
- [X] T037 Compose app providers (`QueryClientProvider`, `ReportViewProvider`, config) in `src/client/app/providers/` and the SPA shell in `src/client/app/router.tsx`, `src/client/main.tsx`, `src/client/App.tsx` (depends on T033, T034)
- [X] T038 [P] Build common UI components (`Card`, `Skeleton`, `LoadingOverlay`, `ErrorState`, `EmptyState`, `Badge`) in `src/client/components/common/`
- [X] T039 Build the global layout: `AppShell` + Tailwind-styled `Sidebar` (brand, nav slots, responsive) + `Header` hosting the persistent `TotalSummaryBar` slot, in `src/client/components/layout/` (depends on T037, T038)

**Checkpoint**: Foundation ready — the app boots, serves `/api/report` from real data, and renders an empty shell. User stories can now begin.

---

## Phase 3: User Story 1 - Enterprise-wide total consumption at a glance (Priority: P1) 🎯 MVP

**Goal**: On load, show the enterprise total ACU consumption + estimated cost and headline metrics pinned at the top, plus a consumption trend chart — no interaction required.

**Independent Test**: Open the app with a valid key; the enterprise total, headline metrics, and trend render at the top within ~3 s, sourced from live data (SC-001, FR-001).

- [X] T040 [US1] Build `TotalSummaryBar` (persistent top bar: total ACUs, cost, headline metrics) in `src/client/features/report/components/TotalSummaryBar.tsx` (depends on T039, T032)
- [X] T041 [P] [US1] Build `MetricCard` (label, value, and visible inputs/sublabel) in `src/client/features/report/components/MetricCard.tsx`
- [X] T042 [P] [US1] Build `TrendChart` (Recharts line/area of consumption over time) in `src/client/components/charts/TrendChart.tsx`
- [X] T043 [US1] Build `PeriodPicker` (presets 7/30/90 + custom range) wired to state and the snapshot query key in `src/client/components/common/PeriodPicker.tsx` (depends on T035)
- [X] T044 [US1] Compose the enterprise landing view (TotalSummaryBar + headline MetricCards + enterprise TrendChart) wired to `useReportSnapshot` + selectors in `src/client/features/report/components/EnterpriseOverview.tsx` (depends on T040, T041, T042, T034, T032)
- [X] T045 [US1] Add loading (skeletons via `LoadingOverlay`), empty, error, and `dataQuality` banner states to the landing view in `src/client/features/report/components/EnterpriseOverview.tsx` (depends on T044, T038)
- [ ] T046 [P] [US1] Component test: enterprise total + headline + trend render from a fixture snapshot in `tests/component/enterpriseLanding.test.tsx` (run with `VITE_DRILLDOWN_DELAY_MS=0`)

**Checkpoint**: User Story 1 is fully functional and demoable as the MVP.

---

## Phase 4: User Story 2 - Drill down the enterprise by organizations (Priority: P1)

**Goal**: From the enterprise level, break consumption down by organization (ranked list + pie), pick an organization via a dropdown or by clicking a row, and drill in through the simulated loading effect.

**Independent Test**: Choose the "By organizations" aspect; all orgs list ranked by consumption and reconcile to the enterprise total; the pie shows the org breakdown; selecting an org drills in with a ~2 s loading state (US2, FR-003, FR-012, SC-003).

- [X] T047 [US2] Build `DrilldownAspectTabs` (enterprise aspect toggle: organizations | users) in `src/client/features/report/components/DrilldownAspectTabs.tsx` (depends on T031)
- [X] T048 [US2] Build `OrganizationList` (ranked by consumption; row click drills in) in `src/client/features/report/components/OrganizationList.tsx` (depends on T032, T036)
- [X] T049 [P] [US2] Build the organization selection dropdown in the sidebar (jump to any org) in `src/client/features/report/components/OrgSelect.tsx` (depends on T032, T036)
- [X] T050 [P] [US2] Build `ConsumptionBreakdownPie` (Recharts pie: category breakdown of the active scope by its children) in `src/client/components/charts/ConsumptionBreakdownPie.tsx`
- [X] T051 [US2] Compose the "by organizations" view (OrganizationList + ConsumptionBreakdownPie by org + drill via `useDrilldown`) in `src/client/features/report/components/OrganizationsBreakdown.tsx` (depends on T048, T049, T050, T036)
- [X] T052 [P] [US2] Build `Breadcrumbs` and wire back-navigation across scopes in `src/client/features/report/components/Breadcrumbs.tsx` (depends on T031, T036)
- [X] T053 [P] [US2] Build `TopConsumers` (top 5 consuming organizations) in `src/client/features/report/components/TopConsumers.tsx` (SC-007)
- [ ] T054 [P] [US2] Component test: org breakdown list is ranked, pie renders, and drilling triggers the loading state in `tests/component/orgDrilldown.test.tsx`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Drill down the enterprise or an organization by users (Priority: P2)

**Goal**: List users at enterprise scope and within an organization, pick a user via a dropdown or row, and open a user detail view.

**Independent Test**: From "By users" (and from within an org) each user lists with consumption + productivity; a user dropdown jumps to any user; selecting a user opens detail; org-scoped list shows only that org's members (US3, FR-003, FR-004).

- [X] T055 [US3] Build `UserList` (enterprise-wide and org-scoped, ranked by consumption) in `src/client/features/report/components/UserList.tsx` (depends on T032, T036)
- [X] T056 [P] [US3] Build the user selection dropdown in the sidebar (jump to any user) in `src/client/features/report/components/UserSelect.tsx` (depends on T032, T036)
- [X] T057 [US3] Build `UserDetail` (scope metrics + per-scope charts) in `src/client/features/report/components/UserDetail.tsx` (depends on T032, T042, T050)
- [X] T058 [US3] Wire the enterprise "by users" and organization → users drill paths (reusing the pie for org→users breakdown) via `useDrilldown` in `src/client/features/report/components/UsersBreakdown.tsx` (depends on T055, T057, T036)
- [X] T059 [P] [US3] Build `SearchBox` and wire org/user filtering through selectors in `src/client/components/common/SearchBox.tsx` (FR-018, SC-009) (depends on T032)
- [ ] T060 [P] [US3] Component test: user drill-down (enterprise + org scope) and the user dropdown selection in `tests/component/userDrilldown.test.tsx`

**Checkpoint**: User Stories 1–3 all work independently.

---

## Phase 6: User Story 4 - Productivity measured by merged pull requests (Priority: P2)

**Goal**: At every scope show a transparent productivity measure: merged-PR count and ACUs-per-merged-PR with the input numbers visible.

**Independent Test**: Any scope with merged PRs shows the ratio plus its inputs; a scope with zero merged PRs shows "N/A" (US4, FR-007, FR-008, SC-006).

- [X] T061 [US4] Build `ProductivityPanel` (merged-PR count + ACUs-per-merged-PR with visible inputs; "N/A" when zero) in `src/client/features/report/components/ProductivityPanel.tsx` (depends on T032)
- [X] T062 [US4] Integrate `ProductivityPanel` into the enterprise, organization, and user views in `src/client/features/report/components/EnterpriseOverview.tsx`, `OrganizationsBreakdown.tsx`, and `UserDetail.tsx` (depends on T061, T044, T051, T057)
- [ ] T063 [P] [US4] Component test: productivity shows inputs and renders "N/A" on zero merged PRs in `tests/component/productivity.test.tsx`

**Checkpoint**: User Stories 1–4 all work independently.

---

## Phase 7: User Story 5 - Org-wide view for users in multiple organizations (Priority: P3)

**Goal**: For a user in multiple organizations, clearly flag multi-org membership and show org-wide (combined) consumption plus the per-org breakdown, without double-counting at the enterprise level.

**Independent Test**: A multi-org user's detail flags multiple memberships and shows org-wide totals equal to the sum of per-org values; the enterprise total counts the user once (US5, FR-005, FR-010, SC-005).

- [X] T064 [US5] Add the multi-org indicator and the org-wide vs. per-org breakdown to `src/client/features/report/components/UserDetail.tsx` (depends on T057)
- [X] T065 [US5] Verify and surface non-double-counting: confirm the aggregator computes the enterprise total over distinct users and add an explanatory reconciliation note to the org breakdown UI in `src/client/features/report/components/OrganizationsBreakdown.tsx` (depends on T020, T051)
- [X] T066 [P] [US5] Unit test: org-wide equals the sum of per-org metrics and the enterprise distinct-user total is correct in `tests/unit/multiOrg.test.ts` (SC-005, SC-003)

**Checkpoint**: All user stories are independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: UI tweaks, accessibility, real-data verification, and final validation across all stories.

- [X] T067 [P] UI tweaks: responsive Tailwind sidebar, active/hover/focus states, consistent spacing/typography across all views in `src/client/components/` and `src/client/styles/`
- [ ] T068 [P] Accessibility pass: keyboard navigation for the org/user dropdowns and drill actions, ARIA labels, and focus management across `src/client/features/report/components/`
- [X] T069 [P] Consistency pass: number/currency/date formatting and English-US copy review across the UI (uses `src/client/features/report/utils/format.ts`)
- [X] T070 Real-data enablement: with a valid `DEVIN_ENTERPRISE_TOKEN` and `APP_ACCESS_TOKEN` in `.env`, verify the app loads live data (no mock/placeholder values) by running quickstart scenarios 1–9 in `specs/001-acu-consumption-report/quickstart.md`
- [ ] T071 [P] Performance: virtualize/paginate large organization and user lists and memoize selectors for enterprises with thousands of users (SC-009) in `src/client/features/report/components/OrganizationList.tsx` and `UserList.tsx`
- [ ] T072 Final validation: run `npm run lint`, `npm run typecheck`, and `npm test`, then execute the full `quickstart.md` and fix any failures

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phase 3–7)**: All depend on Foundational. US1 and US2 (both P1) are the priority; US3, US4 build on the drill views; US5 refines multi-org handling.
- **Polish (Phase 8)**: Depends on the desired user stories being complete.

### User story dependencies

- **US1 (P1)**: Depends only on Foundational. No dependency on other stories.
- **US2 (P1)**: Depends on Foundational; reuses the drill hook and layout. Independently testable.
- **US3 (P2)**: Depends on Foundational; shares the pie (T050) and breadcrumbs (T052) from US2 but is independently testable (build T050/T052 first if US2 is skipped).
- **US4 (P2)**: Depends on Foundational; integrates panels into whichever views exist. Independently testable at the enterprise scope alone.
- **US5 (P3)**: Depends on Foundational and the user detail view (T057 from US3).

### Within each user story

- Reusable components (charts, lists) before the composing view.
- Views before their integration/wiring tasks.
- Component/unit tests can be written alongside or after the components they cover.

---

## Parallel Opportunities

- **Setup**: T003, T004, T005, T006, T007, T009, T010 can run in parallel.
- **Foundational**: T011/T012 together; server T014/T015/T016 and (after T017) T018/T019 in parallel; client T027/T028/T029/T030 in parallel; tests T024/T025/T026 in parallel.
- **Across stories**: Once Foundational is done, US1 and US2 can be built in parallel by different developers; US4's `ProductivityPanel` (T061) can be built in parallel and integrated later.

### Parallel example: Foundational client utilities

```bash
Task: "Implement apiClient in src/client/services/apiClient.ts"        # T027
Task: "Implement client config in src/client/config/env.ts"           # T028
Task: "Implement delay util in src/client/lib/delay.ts"               # T029
Task: "Implement format utils in src/client/features/report/utils/format.ts"  # T030
```

### Parallel example: User Story 2 building blocks

```bash
Task: "Build OrgSelect dropdown in src/client/features/report/components/OrgSelect.tsx"        # T049
Task: "Build ConsumptionBreakdownPie in src/client/components/charts/ConsumptionBreakdownPie.tsx"  # T050
Task: "Build TopConsumers in src/client/features/report/components/TopConsumers.tsx"           # T053
```

---

## Implementation Strategy

### MVP first (User Story 1 only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational) — this already wires **real data** through `devinClient` when a valid key is configured.
2. Complete Phase 3 (US1) — enterprise total + headline metrics + trend at the top.
3. **STOP and VALIDATE**: run quickstart scenario 1 with a valid key; demo the MVP.

### Incremental delivery

1. Setup + Foundational → foundation ready (real-data capable).
2. US1 → enterprise overview (MVP) → demo.
3. US2 → organization breakdown (dropdown + pie + drill) → demo.
4. US3 → user breakdown (dropdown + detail + search) → demo.
5. US4 → productivity panels everywhere → demo.
6. US5 → multi-org org-wide handling → demo.
7. Polish → UI tweaks, accessibility, performance, final validation.

---

## Notes

- `[P]` tasks touch different files and have no dependency on incomplete tasks.
- `[Story]` labels map each task to a spec user story for traceability.
- The simulated drill-down delay is timing-only (`VITE_DRILLDOWN_DELAY_MS`, default 2000, `0` disables) and never alters data — set it to `0` in tests.
- The app loads real data only when a valid `DEVIN_ENTERPRISE_TOKEN` (upstream) and `APP_ACCESS_TOKEN` (app access) are configured; no mock data ships in the delivered report (constitution Principle I).
- Commit after each task or logical group; keep the constitution's English-US and secret-handling rules in every change.
