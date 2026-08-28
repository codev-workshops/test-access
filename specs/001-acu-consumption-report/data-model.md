# Phase 1 Data Model: ACU Consumption & Productivity Report

This model describes the **internal domain**, not the upstream Devin Enterprise API shape. The
backend maps upstream responses into these types (`src/shared/types`) and returns a single
`ReportSnapshot`. The client stores the snapshot and derives views with selectors. All figures are
scoped to a `ReportingPeriod`.

## Conventions

- Money is represented as `{ amount: number; currency: string }` and is `null` when no ACU→currency
  rate is configured (FR-017).
- Ratios that are undefined (division by zero) are represented as `null` and rendered as "N/A".
- All timestamps are ISO-8601 UTC strings. All labels/units are English (US).

## Entity: ReportingPeriod

The time window bounding every figure in a snapshot.

| Field | Type | Notes |
|-------|------|-------|
| `from` | string (ISO date) | Inclusive start. |
| `to` | string (ISO date) | Inclusive end. |
| `preset` | `"7d" \| "30d" \| "90d" \| "custom"` | Drives the period picker (FR-011). |

**Validation**: `from <= to`; custom ranges must be valid dates; default preset is `30d`.

## Entity: Metrics (value object)

The common metric bundle attached to every scope (enterprise, organization, user).

| Field | Type | Notes |
|-------|------|-------|
| `acuTotal` | number | Total ACUs consumed in the period. |
| `cost` | `Money \| null` | `acuTotal × rate`; `null` if no rate configured (FR-017). |
| `sessionCount` | number | Number of sessions (FR-013). |
| `activeUserCount` | number | Distinct users with activity (0 or 1 for a user scope). |
| `avgAcuPerSession` | number \| null | `acuTotal / sessionCount`; `null` when `sessionCount === 0`. |
| `mergedPrCount` | number | Merged PRs attributed to the scope (FR-007). |
| `acuPerMergedPr` | number \| null | `acuTotal / mergedPrCount`; `null` when `mergedPrCount === 0` (FR-008). |
| `trend` | `TrendPoint[]` | Consumption over time within the period. |

### TrendPoint (value object)

| Field | Type | Notes |
|-------|------|-------|
| `date` | string (ISO date) | Bucket start (daily by default). |
| `acu` | number | ACUs consumed in the bucket. |
| `cost` | `Money \| null` | Bucket cost when a rate is configured. |

**Reproducibility rule (Principle III)**: `acuPerMergedPr` MUST always be presentable alongside its
inputs (`acuTotal`, `mergedPrCount`); consumers never receive the ratio without the inputs.

## Entity: Enterprise (scope)

The top-level scope; exactly one per snapshot.

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | Enterprise identifier. |
| `name` | string | Display name (e.g., "codev"). |
| `host` | string | `codev.devinenterprise.com`. |
| `metrics` | `Metrics` | Enterprise totals shown in the persistent top summary (FR-001). |
| `organizationCount` | number | Number of organizations. |
| `userCount` | number | **Distinct** users (multi-org users counted once) (FR-010). |

## Entity: Organization (scope)

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | Organization identifier. |
| `name` | string | Display name. |
| `metrics` | `Metrics` | Org totals (sum of its members within this org). |
| `memberUserIds` | string[] | Users belonging to this org (FR-004). |

**Relationship**: Organization 1—* membership *—1 User (many-to-many via `UserOrgMembership`).

## Entity: User (scope)

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | User identifier. |
| `name` | string | Display name. |
| `email` | string \| null | Optional. |
| `organizationIds` | string[] | All orgs the user belongs to (length > 1 ⇒ multi-org, FR-005). |
| `metricsOrgWide` | `Metrics` | The user's **org-wide** totals across all their orgs (FR-005, SC-005). |
| `metricsByOrg` | `Record<orgId, Metrics>` | The user's contribution within each org (FR-004, FR-010). |

**Invariant (SC-005)**: `metricsOrgWide.acuTotal === sum(metricsByOrg[*].acuTotal)`.

## Entity: UserOrgMembership (relationship)

Represents the many-to-many membership powering multi-org handling.

| Field | Type | Notes |
|-------|------|-------|
| `userId` | string | — |
| `orgId` | string | — |

## Aggregate: ReportSnapshot (server → client payload)

The single object returned by `GET /api/report` and cached client-side by period.

| Field | Type | Notes |
|-------|------|-------|
| `period` | `ReportingPeriod` | Echoes the requested period. |
| `generatedAt` | string (ISO datetime) | When the snapshot was built (freshness display). |
| `currency` | string \| null | Currency code if a rate is configured, else `null`. |
| `enterprise` | `Enterprise` | Top-level scope + totals. |
| `organizations` | `Organization[]` | All orgs (ranked client-side by consumption, FR-012). |
| `users` | `User[]` | All users (each once; carries org-wide + per-org metrics). |
| `memberships` | `UserOrgMembership[]` | Flattened membership edges. |
| `dataQuality` | `DataQuality` | Completeness/partial-failure info (FR-014). |

### DataQuality (value object)

| Field | Type | Notes |
|-------|------|-------|
| `complete` | boolean | `true` if all upstream pages/resources loaded. |
| `warnings` | string[] | Human-readable English (US) notes (e.g., "sessions unavailable"). |
| `missingResources` | string[] | Machine keys for surfaced gaps. |

## Reconciliation rules (Principle II, FR-010, SC-003)

1. `sum(organizations[*].metrics.acuTotal)` MAY exceed `enterprise.metrics.acuTotal` when users
   belong to multiple orgs (their consumption appears in each org). The UI explains this using
   `enterprise.userCount` (distinct) vs. per-org member counts.
2. `enterprise.metrics.acuTotal === sum(users[*].metricsOrgWide.acuTotal)` — the authoritative
   enterprise total is computed over **distinct users** (no double counting).
3. For any org: `organizations[o].metrics.acuTotal === sum(users where org∈organizationIds of
   metricsByOrg[o].acuTotal)`.
4. Cost figures follow the same reconciliation when a rate is configured (SC-010).

## Client-side view state (local state management)

Held in the `ReportViewProvider` reducer (`src/client/features/report/state`), separate from the
cached server snapshot.

| Field | Type | Notes |
|-------|------|-------|
| `period` | `ReportingPeriod` | Selected period; part of the snapshot query key. |
| `drillPath` | `DrillNode[]` | Breadcrumb stack; last element = active scope. |
| `aspect` | `"organizations" \| "users"` | Active enterprise drill-down aspect (FR-003). |
| `sort` | `{ key: string; dir: "asc" \| "desc" }` | List sorting (default consumption desc, FR-012). |
| `filter` | `{ query: string }` | Search/filter for orgs/users (FR-018, SC-009). |
| `isDrilling` | boolean | `true` during the simulated delay; drives skeleton UI. |
| `pendingTarget` | `DrillNode \| null` | The scope being navigated to during the delay. |

### DrillNode (value object)

| Field | Type | Notes |
|-------|------|-------|
| `level` | `"enterprise" \| "organization" \| "user"` | Scope level. |
| `id` | string \| null | Entity id (`null` for enterprise root). |
| `label` | string | Breadcrumb label. |

**Selectors** derive the concrete view (list rows or detail) from `ReportSnapshot` + `drillPath` +
`aspect` + `sort` + `filter`. They are pure functions and unit-tested; they never mutate the snapshot.

**Simulated-delay transition** (`useDrilldown`):
`START_DRILL(target)` → `isDrilling=true`, `pendingTarget=target` → wait `VITE_DRILLDOWN_DELAY_MS`
(default 2000 ms, cancellable) → `COMMIT_DRILL` → push `target` onto `drillPath`, `isDrilling=false`,
`pendingTarget=null`. Navigating back or to a new target before commit cancels the pending timer.

## State transitions (drill-down)

```text
Enterprise (root)
  ├── aspect = organizations ──► Organization list ──► [select org] ──► Organization (users list)
  │                                                                       └── [select user] ──► User detail
  └── aspect = users ─────────► User list ───────────────────────────────► [select user] ──► User detail

User detail: if organizationIds.length > 1 → show org-wide metrics + per-org breakdown (FR-005)
Every ──► transition passes through the simulated loading delay (isDrilling=true).
Breadcrumbs allow jumping back to any ancestor (no delay required on back-navigation, configurable).
```
