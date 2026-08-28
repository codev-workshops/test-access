import { Cpu, DollarSign, Activity, GitMerge, Gauge, Mail, Building2, Info } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { getUser } from '../state/selectors';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { MetricCard } from './MetricCard';
import { ProductivityPanel } from './ProductivityPanel';
import { TrendChart } from '@/components/charts/TrendChart';
import { formatAcu, formatCurrency, formatInt, formatRatio } from '../utils/format';

// User detail. Shows org-wide totals and, for multi-org users, the per-organization
// breakdown plus a reconciliation note (org-wide = sum of per-org; enterprise counts once).
export function UserDetail({ snapshot, userId }: { snapshot: ReportSnapshot; userId: string }) {
  const user = getUser(snapshot, userId);
  if (!user) return <EmptyState message="This user is no longer available in the report." />;

  const m = user.metricsOrgWide;
  const orgName = (id: string) => snapshot.organizations.find((o) => o.id === id)?.name ?? id;
  const isMultiOrg = user.organizationIds.length > 1;

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{user.name}</h2>
            {user.email && (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isMultiOrg && <Badge tone="amber">Belongs to {user.organizationIds.length} organizations</Badge>}
            {user.organizationIds.map((id) => (
              <Badge key={id} tone="brand" icon={<Building2 className="h-3 w-3" />}>
                {orgName(id)}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <MetricCard icon={<Cpu className="h-5 w-5" />} label="Total ACU" value={formatAcu(m.acuTotal)} sub="Org-wide" tone="brand" />
        <MetricCard icon={<DollarSign className="h-5 w-5" />} label="Cost" value={formatCurrency(m.cost)} tone="green" />
        <MetricCard icon={<Activity className="h-5 w-5" />} label="Sessions" value={formatInt(m.sessionCount)} sub={`${formatRatio(m.avgAcuPerSession)} ACU/session`} tone="violet" />
        <MetricCard icon={<GitMerge className="h-5 w-5" />} label="Merged PRs" value={formatInt(m.mergedPrCount)} tone="slate" />
        <MetricCard icon={<Gauge className="h-5 w-5" />} label="ACU / merged PR" value={formatRatio(m.acuPerMergedPr)} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Consumption trend" subtitle="Org-wide, over the selected period">
          <TrendChart data={m.trend} />
        </Card>
        <ProductivityPanel metrics={m} scopeLabel="Org-wide" />
      </div>

      {isMultiOrg && (
        <Card
          title="Per-organization breakdown"
          subtitle="This user's consumption within each organization"
          icon={<Building2 className="h-4 w-4" />}
        >
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-3 py-2 font-medium">Organization</th>
                  <th className="px-3 py-2 text-right font-medium">ACU</th>
                  <th className="px-3 py-2 text-right font-medium">Cost</th>
                  <th className="px-3 py-2 text-right font-medium">Merged PRs</th>
                  <th className="px-3 py-2 text-right font-medium">ACU / PR</th>
                </tr>
              </thead>
              <tbody>
                {user.organizationIds.map((id) => {
                  const om = user.metricsByOrg[id];
                  if (!om) return null;
                  return (
                    <tr key={id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-slate-700">{orgName(id)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatAcu(om.acuTotal)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(om.cost)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatInt(om.mergedPrCount)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatRatio(om.acuPerMergedPr)}</td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-slate-200 font-semibold">
                  <td className="px-3 py-2 text-slate-800">Org-wide total</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatAcu(m.acuTotal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(m.cost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatInt(m.mergedPrCount)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatRatio(m.acuPerMergedPr)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Org-wide totals equal the sum of the per-organization rows. At the enterprise level this
            user is counted once, so summing organization member counts can exceed the distinct user
            count while ACU totals still reconcile exactly.
          </p>
        </Card>
      )}
    </div>
  );
}
