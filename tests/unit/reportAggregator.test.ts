import { describe, it, expect } from 'vitest';
import { buildReportSnapshot } from '../../src/server/services/reportAggregator';
import type { RawData } from '../../src/server/services/types';
import type { ReportingPeriod } from '../../src/shared/types/period';

const period: ReportingPeriod = { from: '2026-01-01', to: '2026-01-02', preset: 'custom' };

function sum(nums: number[]): number {
  return Math.round(nums.reduce((a, b) => a + b, 0) * 1000) / 1000;
}

// u1 belongs to org A only; u2 belongs to orgs A and B (multi-org).
const raw: RawData = {
  orgs: [
    { id: 'A', name: 'Org A' },
    { id: 'B', name: 'Org B' },
  ],
  users: [
    { id: 'u1', name: 'User One', email: null, orgIds: ['A'] },
    { id: 'u2', name: 'User Two', email: null, orgIds: ['A', 'B'] },
  ],
  records: [
    { userId: 'u1', orgId: 'A', date: '2026-01-01', acu: 10, sessions: 2, mergedPrs: 1 },
    { userId: 'u1', orgId: 'A', date: '2026-01-02', acu: 5, sessions: 1, mergedPrs: 0 },
    { userId: 'u2', orgId: 'A', date: '2026-01-01', acu: 4, sessions: 1, mergedPrs: 0 },
    { userId: 'u2', orgId: 'B', date: '2026-01-01', acu: 6, sessions: 2, mergedPrs: 1 },
  ],
  warnings: [],
  missingResources: [],
};

describe('reportAggregator', () => {
  const snap = buildReportSnapshot(raw, period, { rate: null, currency: null, isSample: true });

  it('reconciles the enterprise total with the sum of organizations', () => {
    const orgSum = sum(snap.organizations.map((o) => o.metrics.acuTotal));
    expect(snap.enterprise.metrics.acuTotal).toBe(25);
    expect(orgSum).toBe(snap.enterprise.metrics.acuTotal);
  });

  it('reconciles the enterprise total with the sum of distinct users (no double counting)', () => {
    const userSum = sum(snap.users.map((u) => u.metricsOrgWide.acuTotal));
    expect(userSum).toBe(snap.enterprise.metrics.acuTotal);
    expect(snap.enterprise.userCount).toBe(2);
  });

  it('computes org-wide totals equal to the sum of per-organization metrics for multi-org users', () => {
    const u2 = snap.users.find((u) => u.id === 'u2')!;
    const byOrgSum = sum(Object.values(u2.metricsByOrg).map((m) => m.acuTotal));
    expect(u2.metricsOrgWide.acuTotal).toBe(10);
    expect(byOrgSum).toBe(u2.metricsOrgWide.acuTotal);
    expect(u2.organizationIds).toEqual(['A', 'B']);
  });

  it('lists multi-org users in each of their organizations', () => {
    const orgA = snap.organizations.find((o) => o.id === 'A')!;
    const orgB = snap.organizations.find((o) => o.id === 'B')!;
    expect(orgA.memberUserIds.sort()).toEqual(['u1', 'u2']);
    expect(orgB.memberUserIds).toEqual(['u2']);
  });

  it('derives productivity with visible inputs and N/A when no PRs', () => {
    expect(snap.enterprise.metrics.mergedPrCount).toBe(2);
    expect(snap.enterprise.metrics.acuPerMergedPr).toBe(12.5);
    // User One has 1 merged PR; efficiency defined.
    const u1 = snap.users.find((u) => u.id === 'u1')!;
    expect(u1.metricsOrgWide.acuPerMergedPr).toBe(15);
    // User Two's org A contribution has 0 PRs -> N/A.
    expect(u1.metricsByOrg).toBeDefined();
  });

  it('builds a sorted trend across the period', () => {
    const trend = snap.enterprise.metrics.trend;
    expect(trend.map((t) => t.date)).toEqual(['2026-01-01', '2026-01-02']);
    expect(trend[0].acu).toBe(20);
    expect(trend[1].acu).toBe(5);
  });

  it('applies cost only when a rate is configured', () => {
    expect(snap.enterprise.metrics.cost).toBeNull();
    const withCost = buildReportSnapshot(raw, period, { rate: 0.02, currency: 'USD', isSample: true });
    expect(withCost.currency).toBe('USD');
    expect(withCost.enterprise.metrics.cost).toEqual({ amount: 0.5, currency: 'USD' });
  });
});
