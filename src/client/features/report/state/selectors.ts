// Pure selectors that derive views from a ReportSnapshot. No mutation, no side effects.

import type {
  ReportSnapshot,
  OrganizationScope,
  UserScope,
  Metrics,
  Money,
} from '@shared/types/report';
import type { ReportViewState, DrillNode, SortKey, SortDir } from './types';

export interface ScopeRow {
  id: string;
  name: string;
  acu: number;
  cost: Money | null;
  sessionCount: number;
  activeUserCount: number;
  mergedPrCount: number;
  acuPerMergedPr: number | null;
  avgAcuPerSession: number | null;
  /** Contextual subtitle (e.g., member count or organization membership). */
  secondary: string;
  multiOrg?: boolean;
}

export function activeScope(state: ReportViewState): DrillNode {
  return state.drillPath[state.drillPath.length - 1];
}

function rowFromMetrics(
  id: string,
  name: string,
  metrics: Metrics,
  secondary: string,
  multiOrg?: boolean,
): ScopeRow {
  return {
    id,
    name,
    acu: metrics.acuTotal,
    cost: metrics.cost,
    sessionCount: metrics.sessionCount,
    activeUserCount: metrics.activeUserCount,
    mergedPrCount: metrics.mergedPrCount,
    acuPerMergedPr: metrics.acuPerMergedPr,
    avgAcuPerSession: metrics.avgAcuPerSession,
    secondary,
    multiOrg,
  };
}

function compare(a: ScopeRow, b: ScopeRow, key: SortKey, dir: SortDir): number {
  const factor = dir === 'asc' ? 1 : -1;
  switch (key) {
    case 'name':
      return a.name.localeCompare(b.name) * factor;
    case 'cost':
      return ((a.cost?.amount ?? 0) - (b.cost?.amount ?? 0)) * factor;
    case 'mergedPr':
      return (a.mergedPrCount - b.mergedPrCount) * factor;
    case 'acuPerPr': {
      // Nulls (N/A) always sort last regardless of direction.
      if (a.acuPerMergedPr === null && b.acuPerMergedPr === null) return 0;
      if (a.acuPerMergedPr === null) return 1;
      if (b.acuPerMergedPr === null) return -1;
      return (a.acuPerMergedPr - b.acuPerMergedPr) * factor;
    }
    case 'acu':
    default:
      return (a.acu - b.acu) * factor;
  }
}

export function applySortAndFilter(rows: ScopeRow[], state: ReportViewState): ScopeRow[] {
  const query = state.filter.query.trim().toLowerCase();
  const filtered = query
    ? rows.filter((r) => r.name.toLowerCase().includes(query))
    : rows;
  return [...filtered].sort((a, b) => compare(a, b, state.sort.key, state.sort.dir));
}

export function organizationRows(snapshot: ReportSnapshot): ScopeRow[] {
  return snapshot.organizations.map((org: OrganizationScope) =>
    rowFromMetrics(
      org.id,
      org.name,
      org.metrics,
      `${org.memberUserIds.length} ${org.memberUserIds.length === 1 ? 'member' : 'members'}`,
    ),
  );
}

function orgNamesFor(snapshot: ReportSnapshot, user: UserScope): string {
  const names = user.organizationIds
    .map((id) => snapshot.organizations.find((o) => o.id === id)?.name ?? id)
    .join(', ');
  return names;
}

export function enterpriseUserRows(snapshot: ReportSnapshot): ScopeRow[] {
  return snapshot.users.map((user: UserScope) =>
    rowFromMetrics(
      user.id,
      user.name,
      user.metricsOrgWide,
      orgNamesFor(snapshot, user),
      user.organizationIds.length > 1,
    ),
  );
}

export function organizationUserRows(snapshot: ReportSnapshot, orgId: string): ScopeRow[] {
  return snapshot.users
    .filter((u) => u.organizationIds.includes(orgId))
    .map((user) =>
      rowFromMetrics(
        user.id,
        user.name,
        user.metricsByOrg[orgId] ?? user.metricsOrgWide,
        user.organizationIds.length > 1 ? 'Also in other organizations' : 'Single organization',
        user.organizationIds.length > 1,
      ),
    );
}

export function getOrganization(
  snapshot: ReportSnapshot,
  id: string,
): OrganizationScope | undefined {
  return snapshot.organizations.find((o) => o.id === id);
}

export function getUser(snapshot: ReportSnapshot, id: string): UserScope | undefined {
  return snapshot.users.find((u) => u.id === id);
}

export interface PieDatum {
  name: string;
  value: number;
}

/** Builds pie data from rows, grouping the long tail beyond `top` into "Others". */
export function toPieData(rows: ScopeRow[], top = 7): PieDatum[] {
  const sorted = [...rows].sort((a, b) => b.acu - a.acu);
  const head = sorted.slice(0, top).map((r) => ({ name: r.name, value: Math.round(r.acu * 10) / 10 }));
  const tail = sorted.slice(top);
  if (tail.length > 0) {
    const rest = tail.reduce((sum, r) => sum + r.acu, 0);
    head.push({ name: `Others (${tail.length})`, value: Math.round(rest * 10) / 10 });
  }
  return head;
}

export function topByAcu(rows: ScopeRow[], n = 5): ScopeRow[] {
  return [...rows].sort((a, b) => b.acu - a.acu).slice(0, n);
}
