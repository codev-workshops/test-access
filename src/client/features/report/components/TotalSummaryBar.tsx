import { Cpu, DollarSign, Building2, Users, GitMerge, Gauge } from 'lucide-react';
import type { EnterpriseScope } from '@shared/types/report';
import { MetricCard } from './MetricCard';
import { formatAcu, formatCurrency, formatInt, formatRatio } from '../utils/format';

// Persistent total-consumption summary shown at the top of the page across all views.
export function TotalSummaryBar({ enterprise }: { enterprise: EnterpriseScope }) {
  const m = enterprise.metrics;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <MetricCard
        icon={<Cpu className="h-5 w-5" />}
        label="Total ACU"
        value={formatAcu(m.acuTotal)}
        sub="Enterprise-wide"
        tone="brand"
      />
      <MetricCard
        icon={<DollarSign className="h-5 w-5" />}
        label="Estimated cost"
        value={formatCurrency(m.cost)}
        sub={m.cost ? 'Based on configured rate' : 'Rate not configured'}
        tone="green"
      />
      <MetricCard
        icon={<Building2 className="h-5 w-5" />}
        label="Organizations"
        value={formatInt(enterprise.organizationCount)}
        tone="violet"
      />
      <MetricCard
        icon={<Users className="h-5 w-5" />}
        label="Users"
        value={formatInt(enterprise.userCount)}
        sub={`${formatInt(m.activeUserCount)} active`}
        tone="amber"
      />
      <MetricCard
        icon={<GitMerge className="h-5 w-5" />}
        label="Merged PRs"
        value={formatInt(m.mergedPrCount)}
        tone="slate"
      />
      <MetricCard
        icon={<Gauge className="h-5 w-5" />}
        label="ACU / merged PR"
        value={formatRatio(m.acuPerMergedPr)}
        sub="Lower is more efficient"
        tone="brand"
      />
    </div>
  );
}
