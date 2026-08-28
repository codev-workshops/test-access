// Builds a reconciled ReportSnapshot from raw data.
//
// Attribution model: every usage record belongs to exactly one (user, organization, date).
// Therefore:
//   - enterprise.acuTotal === sum(organization.acuTotal)         (exact reconciliation)
//   - user.metricsOrgWide.acuTotal === sum(user.metricsByOrg[*]) (exact reconciliation)
//   - enterprise.userCount counts each user once (multi-org users are not double-counted),
//     while the sum of per-organization member counts may exceed it.

import type {
  ReportSnapshot,
  Metrics,
  EnterpriseScope,
  OrganizationScope,
  UserScope,
  UserOrgMembership,
  TrendPoint,
} from '../../shared/types/report';
import type { ReportingPeriod } from '../../shared/types/period';
import type { RawData, RawUsageRecord } from './types';
import { computeCost } from './cost';
import { acuPerMergedPr, avgAcuPerSession } from './productivity';

interface AggregatorOptions {
  rate: number | null;
  currency: string | null;
  isSample: boolean;
}

function buildTrend(
  records: RawUsageRecord[],
  rate: number | null,
  currency: string | null,
): TrendPoint[] {
  const byDate = new Map<string, number>();
  for (const r of records) {
    byDate.set(r.date, (byDate.get(r.date) ?? 0) + r.acu);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, acu]) => ({ date, acu, cost: computeCost(acu, rate, currency) }));
}

function buildMetrics(records: RawUsageRecord[], opts: AggregatorOptions): Metrics {
  let acuTotal = 0;
  let sessionCount = 0;
  let mergedPrCount = 0;
  const activeUsers = new Set<string>();

  for (const r of records) {
    acuTotal += r.acu;
    sessionCount += r.sessions;
    mergedPrCount += r.mergedPrs;
    if (r.acu > 0) activeUsers.add(r.userId);
  }

  return {
    acuTotal,
    cost: computeCost(acuTotal, opts.rate, opts.currency),
    sessionCount,
    activeUserCount: activeUsers.size,
    avgAcuPerSession: avgAcuPerSession(acuTotal, sessionCount),
    mergedPrCount,
    acuPerMergedPr: acuPerMergedPr(acuTotal, mergedPrCount),
    trend: buildTrend(records, opts.rate, opts.currency),
  };
}

export function buildReportSnapshot(
  raw: RawData,
  period: ReportingPeriod,
  opts: AggregatorOptions,
): ReportSnapshot {
  const { rate, currency, isSample } = opts;

  const recordsByOrg = new Map<string, RawUsageRecord[]>();
  const recordsByUser = new Map<string, RawUsageRecord[]>();
  const recordsByUserOrg = new Map<string, RawUsageRecord[]>();

  for (const r of raw.records) {
    (recordsByOrg.get(r.orgId) ?? recordsByOrg.set(r.orgId, []).get(r.orgId)!).push(r);
    (recordsByUser.get(r.userId) ?? recordsByUser.set(r.userId, []).get(r.userId)!).push(r);
    const key = `${r.userId}::${r.orgId}`;
    (recordsByUserOrg.get(key) ?? recordsByUserOrg.set(key, []).get(key)!).push(r);
  }

  // Organizations
  const organizations: OrganizationScope[] = raw.orgs.map((org) => {
    const orgRecords = recordsByOrg.get(org.id) ?? [];
    const memberUserIds = raw.users.filter((u) => u.orgIds.includes(org.id)).map((u) => u.id);
    return {
      id: org.id,
      name: org.name,
      metrics: buildMetrics(orgRecords, opts),
      memberUserIds,
    };
  });

  // Users (each once; org-wide + per-org metrics)
  const users: UserScope[] = raw.users.map((user) => {
    const userRecords = recordsByUser.get(user.id) ?? [];
    const metricsByOrg: Record<string, Metrics> = {};
    for (const orgId of user.orgIds) {
      const key = `${user.id}::${orgId}`;
      metricsByOrg[orgId] = buildMetrics(recordsByUserOrg.get(key) ?? [], opts);
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      organizationIds: user.orgIds,
      metricsOrgWide: buildMetrics(userRecords, opts),
      metricsByOrg,
    };
  });

  // Memberships (flattened edges)
  const memberships: UserOrgMembership[] = raw.users.flatMap((u) =>
    u.orgIds.map((orgId) => ({ userId: u.id, orgId })),
  );

  // Enterprise (distinct users; totals over all records)
  const enterpriseMetrics = buildMetrics(raw.records, opts);
  const enterprise: EnterpriseScope = {
    id: 'ent_codev',
    name: 'codev',
    host: 'codev.devinenterprise.com',
    metrics: enterpriseMetrics,
    organizationCount: raw.orgs.length,
    userCount: raw.users.length,
  };

  return {
    period,
    generatedAt: new Date().toISOString(),
    currency,
    sampleData: isSample,
    enterprise,
    organizations,
    users,
    memberships,
    dataQuality: {
      complete: raw.missingResources.length === 0,
      warnings: raw.warnings,
      missingResources: raw.missingResources,
    },
  };
}
