# Feature Specification: ACU Consumption & Productivity Report

**Feature Branch**: `001-acu-consumption-report`

**Created**: 2026-08-28

**Status**: Draft

**Input**: User description: "generate an ACU consumption report of codev.devinenterprise.com — enterprise-level and org-level reporting with drill-down to the user level, plus a productivity measure based on merged PRs, sourced from the Devin Enterprise API. Define the application as a SPA. The Enterprise level drills down two ways: (1) by users and (2) by organizations. An organization drills down further by users. A user bound to multiple organizations may show org-wide consumption. A total consumption report sits at the top of the page."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enterprise-wide total consumption at a glance (Priority: P1)

An enterprise leader or administrator opens the report and immediately sees the total ACU
consumption for the whole enterprise pinned at the top of the page, alongside the most important
headline data points (number of active users, number of organizations, merged pull requests, and
overall efficiency). This is the landing view of the single-page report.

**Why this priority**: The total consumption figure is the primary reason the report exists and is
the anchor for every other view. It delivers value on its own even before any drill-down exists.

**Independent Test**: Open the report and confirm the enterprise total ACU consumption and headline
figures are displayed at the top of the page, sourced from live enterprise data, without any further
interaction.

**Acceptance Scenarios**:

1. **Given** the report is loaded, **When** the landing view is shown, **Then** the total ACU
   consumption for the enterprise is displayed prominently at the top of the page.
2. **Given** the report is loaded, **When** the landing view is shown, **Then** headline metrics
   (active users, organization count, merged PRs, and ACUs per merged PR) are shown next to the
   total.
3. **Given** source data is temporarily unavailable, **When** the landing view loads, **Then** the
   report clearly indicates the data could not be retrieved instead of showing a misleading zero.

---

### User Story 2 - Drill down the enterprise by organizations (Priority: P1)

From the enterprise level, a viewer breaks consumption down by organization to see which
organizations consume the most ACUs and how each performs on productivity, then selects an
organization to inspect it further.

**Why this priority**: Organization-level breakdown is the primary lens for cost attribution and is
required for the organization → user drill path.

**Independent Test**: From the enterprise view, switch to the "by organizations" breakdown and
confirm each organization's consumption is listed, ranked, and reconciles to the enterprise total.

**Acceptance Scenarios**:

1. **Given** the enterprise view, **When** the viewer selects the "by organizations" aspect,
   **Then** every organization is listed with its ACU consumption and productivity figures.
2. **Given** the organizations breakdown, **When** the viewer reads the list, **Then** organizations
   are ranked by consumption so top consumers are immediately visible.
3. **Given** the organizations breakdown, **When** the individual organization values are summed,
   **Then** the sum reconciles with the enterprise total shown at the top of the page.

---

### User Story 3 - Drill down the enterprise or an organization by users (Priority: P2)

A viewer breaks consumption down by user — either across the whole enterprise, or scoped to a single
organization — to identify individual usage and productivity.

**Why this priority**: User-level visibility is the deepest drill-down and is essential for the
productivity measurement, but it depends on the enterprise and organization views existing first.

**Independent Test**: From the enterprise "by users" aspect (and separately from within an
organization), confirm each user's consumption and merged-PR productivity are listed and reconcile
to their parent scope.

**Acceptance Scenarios**:

1. **Given** the enterprise view, **When** the viewer selects the "by users" aspect, **Then** each
   user across the enterprise is listed with consumption and productivity figures.
2. **Given** an organization view, **When** the viewer drills into "users", **Then** only the users
   belonging to that organization are listed with their consumption within that organization.
3. **Given** a user list, **When** the viewer selects a user, **Then** a detailed user view opens
   showing that user's consumption and productivity breakdown.

---

### User Story 4 - Productivity measured by merged pull requests (Priority: P2)

At every scope (enterprise, organization, user), a viewer sees productivity expressed through merged
pull requests, including a transparent efficiency measure of ACUs consumed per merged PR, with the
underlying counts visible so the figure can be verified.

**Why this priority**: Turning raw consumption into a productivity signal is a core goal of the
report, but it builds on the consumption views.

**Independent Test**: For any scope that has at least one merged PR, confirm the merged-PR count and
the ACUs-per-merged-PR value are displayed together with their input numbers.

**Acceptance Scenarios**:

1. **Given** any scope with merged PRs, **When** its view is shown, **Then** the merged-PR count and
   ACUs-per-merged-PR are displayed with the inputs used to compute them.
2. **Given** a scope with zero merged PRs, **When** its view is shown, **Then** the efficiency
   measure is shown as not applicable rather than as a misleading value.
3. **Given** two organizations, **When** their productivity figures are compared, **Then** the
   viewer can tell which organization is more efficient (fewer ACUs per merged PR).

---

### User Story 5 - Org-wide view for users in multiple organizations (Priority: P3)

When a viewer inspects a user who belongs to more than one organization, the report can show that
user's org-wide consumption — their total across all organizations they belong to — clearly labeled
as spanning multiple organizations, so multi-org users are not misread as single-org users.

**Why this priority**: This resolves an accuracy edge case for cross-org users; valuable but only
relevant once user-level views exist.

**Independent Test**: Select a user who belongs to multiple organizations and confirm the report can
present their combined consumption across all their organizations, with the multi-org membership
made explicit.

**Acceptance Scenarios**:

1. **Given** a user belonging to multiple organizations, **When** their detail view is shown,
   **Then** the report indicates the user belongs to multiple organizations and can show their
   org-wide (combined) consumption.
2. **Given** a multi-org user's org-wide total, **When** it is computed, **Then** it equals the sum
   of that user's consumption in each organization they belong to.
3. **Given** enterprise totals include multi-org users, **When** organization breakdowns are summed,
   **Then** the report avoids double-counting a multi-org user's consumption in the enterprise total.

---

### Edge Cases

- What happens when an organization or user has consumption but zero merged PRs (efficiency is
  undefined)?
- How does the report handle a user who belongs to multiple organizations so their consumption is
  not double-counted in the enterprise total?
- What happens when the source system returns partial data, times out, or rate-limits the request
  mid-load?
- How does the report display an organization or user with zero consumption in the selected period?
- What happens when a user or organization was removed or renamed during the reporting period?
- How does the report behave when the selected reporting period contains no data at all?
- How are very large enterprises (thousands of users) presented so the viewer can still find a
  specific user quickly?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The report MUST display the enterprise's total ACU consumption prominently and
  persistently at the top of the page across all views.
- **FR-002**: The report MUST present enterprise-level consumption as the default landing view.
- **FR-003**: The report MUST allow drilling down from the enterprise level in two aspects: (a) by
  organization and (b) by user.
- **FR-004**: The report MUST allow drilling down from an individual organization to the users who
  belong to that organization.
- **FR-005**: When viewing a user who belongs to multiple organizations, the report MUST be able to
  present that user's org-wide consumption (the sum across all organizations they belong to) and MUST
  clearly indicate the user spans multiple organizations.
- **FR-006**: The report MUST behave as a single-page experience: viewers navigate between enterprise,
  organization, and user levels (and back) without full-page reloads and without losing the total
  summary context.
- **FR-007**: For every scope (enterprise, organization, user), the report MUST display the number of
  merged pull requests attributed to that scope.
- **FR-008**: The report MUST compute and display a productivity measure based on merged pull requests,
  including a derived efficiency indicator of ACUs consumed per merged PR, and MUST show the input
  values used so the figure is reproducible.
- **FR-009**: All consumption and productivity figures MUST be sourced from the live Devin Enterprise
  data of `codev.devinenterprise.com`; the delivered report MUST NOT display mock, hardcoded, or
  estimated values.
- **FR-010**: Higher-level totals MUST reconcile with the aggregate of their children (enterprise
  total consistent with organization breakdown; organization total equal to the sum of its users),
  with cross-org users handled so they are not double-counted at the enterprise level.
- **FR-011**: The report MUST allow the data to be scoped to a reporting time period via both preset
  ranges (at minimum last 7, 30, and 90 days) and a custom date-range picker, defaulting to the last
  30 days. Changing the period MUST update every scope and figure consistently.
- **FR-012**: The report MUST rank organizations and users by consumption so the highest consumers
  are immediately visible.
- **FR-013**: The report MUST present additional valuable data points for each scope, including at
  minimum: number of sessions, count of active users, average ACUs per session, and a consumption
  trend over time.
- **FR-014**: The report MUST clearly communicate loading, empty, partial, and error states, and MUST
  NOT present incomplete data as if it were complete.
- **FR-015**: The report MUST be restricted to a single trusted internal audience of authorized
  viewers. All authorized viewers see the same full dataset (enterprise, all organizations, and all
  users); no per-viewer or per-role data scoping is required. Unauthorized users MUST NOT be able to
  access the report or its underlying data.
- **FR-016**: All user-visible text, labels, and figures MUST be presented in English (US).
- **FR-017**: The report MUST present consumption both as ACU counts and as an estimated monetary
  cost, derived by applying a configurable ACU-to-currency rate to the ACU counts. The cost MUST be
  shown for every scope (enterprise, organization, user) and MUST reconcile across levels the same
  way ACU counts do.
- **FR-018**: The report MUST let a viewer locate a specific organization or user quickly (e.g., via
  search or filtering) so drill-down remains usable at enterprise scale.

### Key Entities *(include if feature involves data)*

- **Enterprise**: The top-level scope (`codev.devinenterprise.com`); owns the total consumption
  figure and aggregates all organizations and users.
- **Organization**: A grouping within the enterprise; has its own consumption, merged-PR, and
  productivity figures; contains users.
- **User**: An individual member; may belong to one or more organizations; has consumption, merged-PR,
  and productivity figures. Multi-org membership is a first-class attribute.
- **Consumption Record**: A unit of ACU usage attributed to a user (and, through membership, to an
  organization and the enterprise) within a time period.
- **Merged Pull Request**: A completed, merged PR attributed to a user/organization/enterprise; the
  primary productivity signal.
- **Session**: A Devin work session that consumes ACUs; used for supporting data points (session
  count, average ACUs per session).
- **Reporting Period**: The time window the report is scoped to; bounds all displayed figures.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A viewer can see the enterprise total consumption within 3 seconds of the report
  finishing loading, without any interaction.
- **SC-002**: A viewer can reach any individual user's consumption from the landing view in no more
  than 3 interactions.
- **SC-003**: For every view, the displayed total reconciles exactly (zero discrepancy) with the sum
  of its breakdown, including correct handling of users who belong to multiple organizations.
- **SC-004**: 100% of displayed figures trace back to source enterprise data; no placeholder or
  fabricated values appear in the delivered report.
- **SC-005**: A multi-org user's org-wide consumption equals the sum of that user's consumption
  across each organization they belong to.
- **SC-006**: For every scope that has at least one merged PR, the productivity efficiency figure
  (ACUs per merged PR) is displayed together with its input values.
- **SC-007**: A viewer can identify the top 5 consuming organizations and the top 5 consuming users
  without performing any manual calculation.
- **SC-008**: When source data is unavailable or partial, 100% of affected views show an explicit
  status message rather than a misleading number.
- **SC-009**: A viewer can locate a specific named user or organization within the report in under
  10 seconds even in an enterprise with thousands of users.
- **SC-010**: When a rate is configured, every scope's monetary cost equals its ACU count multiplied
  by the configured rate, and organization/user costs sum to the enterprise cost with zero
  discrepancy.
- **SC-011**: Changing the reporting period updates 100% of displayed figures to that period with no
  stale values from a previous period remaining.

## Assumptions

- The Devin Enterprise data source for `codev.devinenterprise.com` exposes, per the reporting period,
  ACU consumption, organization membership (including multi-org membership), merged pull-request
  counts, and session information at the granularity needed for enterprise, organization, and user
  scopes.
- "Productivity" is defined primarily as merged pull requests, with ACUs-per-merged-PR as the derived
  efficiency indicator, consistent with the project constitution.
- The enterprise → organization → user hierarchy holds, and a user may belong to more than one
  organization.
- Consumption is expressed in ACUs and, in addition, as an estimated monetary cost computed from a
  configurable ACU-to-currency rate supplied to the reporting service; if no rate is configured, the
  monetary cost is hidden rather than shown as zero.
- The report is restricted to a single trusted internal audience; all authorized viewers see the full
  dataset, and no per-viewer or per-role data scoping is required.
- The report is a read-only, view-only tool; it does not modify any enterprise, organization, or user
  data.
- Credentials required to read the enterprise data are held by the reporting service and are never
  exposed to the viewer (per the project constitution).
- Reasonable data-freshness expectation is that figures reflect enterprise data no more than 24 hours
  old unless a stricter requirement is stated.
