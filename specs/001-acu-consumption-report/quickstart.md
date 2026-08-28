# Quickstart & Validation Guide

How to run the ACU Consumption & Productivity Report locally and validate that the feature works
end-to-end. This is a run/validation guide — implementation code lives in `src/` and is produced
during the implementation phase. See [plan.md](./plan.md), [data-model.md](./data-model.md), and
[contracts/](./contracts/) for details.

## Prerequisites

- Node.js 24 LTS ("Krypton"; Node 22 LTS "Jod" also works).
- Access to the Devin Enterprise API for `codev.devinenterprise.com` (base URL + API token).
- A single repository package at the repo root (one deployable Node service).

## Environment variables (`.env`)

Copy `.env.example` to `.env` and fill in real values. Secrets stay server-side and are never sent to
the browser (constitution Principle V).

| Variable | Side | Required | Example | Purpose |
|----------|------|----------|---------|---------|
| `DEVIN_ENTERPRISE_BASE_URL` | server | yes | `https://codev.devinenterprise.com/api` | Upstream API base. |
| `DEVIN_ENTERPRISE_TOKEN` | server | yes | `deent_...` | Upstream API bearer token (server only). |
| `APP_ACCESS_TOKEN` | server | yes | `long-random-string` | Gates `/api/*` to the trusted audience (FR-015). |
| `ACU_RATE` | server | no | `0.02` | ACU→currency rate; unset hides cost (FR-017). |
| `ACU_CURRENCY` | server | no | `USD` | Currency code for cost display. |
| `PORT` | server | no | `8787` | Node service port. |
| `VITE_DRILLDOWN_DELAY_MS` | client | no | `2000` | Simulated drill-down loading delay; `0` disables. |
| `VITE_ACU_CURRENCY` | client | no | `USD` | Currency symbol/format hint for the UI. |

## Install & run (development)

```bash
npm install
npm run dev        # starts the Node API (PORT) and the Vite dev server; Vite proxies /api -> Node
```

Open the printed Vite URL. The SPA loads a report snapshot for the default period (last 30 days) and
renders the persistent total-consumption summary at the top.

## Build & run (production, single service)

```bash
npm run build      # vite build (client) + bundle server
npm start          # one Node process serves the SPA and /api on a single origin
```

## Validation scenarios

Each scenario maps to spec acceptance criteria / success criteria.

### 1. Enterprise total at the top (US1, SC-001, FR-001)
- Load the app.
- Expect: total ACU consumption + headline metrics (active users, org count, merged PRs, ACUs per
  merged PR, and cost when `ACU_RATE` is set) visible at the top within ~3s, before any interaction.

### 2. Drill down by organizations (US2, FR-003, FR-012, SC-003, SC-007)
- Choose the "By organizations" aspect at the enterprise level.
- Expect: all orgs listed and ranked by consumption; a skeleton/loading state shows for ~2s
  (the simulated delay) before rows render; top consumers are obvious.
- Verify reconciliation: enterprise total is consistent with the org breakdown (the UI explains any
  multi-org overlap using distinct `userCount`).

### 3. Drill down by users, enterprise and org scope (US3, FR-003, FR-004)
- From the enterprise level choose "By users"; separately, open an organization and drill into its
  users.
- Expect: each user shows consumption + merged-PR productivity; org-scoped user list contains only
  that org's members; each drill transition shows the ~2s loading effect.

### 4. Productivity by merged PRs (US4, FR-007, FR-008, SC-006)
- Open any scope with merged PRs.
- Expect: merged-PR count and ACUs-per-merged-PR shown together with the input numbers. A scope with
  zero merged PRs shows "N/A" (never a divide-by-zero or fabricated value).

### 5. Multi-org user, org-wide consumption (US5, FR-005, FR-010, SC-005)
- Open a user who belongs to multiple organizations.
- Expect: the UI flags multi-org membership and shows org-wide totals plus a per-org breakdown.
- Verify: org-wide `acuTotal` equals the sum of the per-org values; the enterprise total does not
  double-count this user.

### 6. Reporting period (FR-011, SC-011)
- Switch presets (7d / 30d / 90d) and set a custom range.
- Expect: 100% of figures update to the selected period; no stale values from the previous period.

### 7. Cost display (FR-017, SC-010)
- Run once with `ACU_RATE` set and once unset.
- Expect: with a rate, every scope shows cost = ACU × rate and costs reconcile across levels; without
  a rate, cost is hidden entirely (not shown as zero).

### 8. Error / partial / empty states (FR-014, SC-008)
- Simulate upstream failure (e.g., point `DEVIN_ENTERPRISE_BASE_URL` to an unreachable host) and a
  partial-data response.
- Expect: an explicit error/warning state; affected figures are flagged; the app never presents
  incomplete data as complete.

### 9. Access control (FR-015)
- Call `GET /api/report` without `APP_ACCESS_TOKEN`.
- Expect: `401`; the SPA is not usable without the configured credential.

### 10. Simulated delay is configurable and data-safe (plan constraint)
- Set `VITE_DRILLDOWN_DELAY_MS=0` and repeat a drill-down.
- Expect: transitions are immediate; the underlying data is identical to the delayed run (the delay
  changes timing only, never data — constitution Principle I).

## Automated tests

```bash
npm test           # Vitest: unit + integration + component
npm run lint       # lint (English US enforced by convention)
npm run typecheck  # tsc --noEmit
```

Expected coverage highlights (constitution quality gate):
- Unit: `reportAggregator` reconciliation + multi-org de-dup, `productivity`, `cost`, client
  `selectors`, and `delay`.
- Integration: `GET /api/report` contract (matches `contracts/report-snapshot.schema.json`),
  `devinClient` pagination + retry against a mocked upstream.
- Component: drill-down flows and loading/skeleton/error states with `VITE_DRILLDOWN_DELAY_MS=0`.
