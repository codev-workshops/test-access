import { TrendingUp, PieChart, Users } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { TrendChart } from '@/components/charts/TrendChart';
import { ConsumptionBreakdownPie } from '@/components/charts/ConsumptionBreakdownPie';
import { UserList } from './UserList';
import { ProductivityPanel } from './ProductivityPanel';
import { TopConsumers } from './TopConsumers';
import { useDrilldown } from '../hooks/useDrilldown';
import { getOrganization, organizationUserRows, toPieData } from '../state/selectors';

export function OrganizationDetail({ snapshot, orgId }: { snapshot: ReportSnapshot; orgId: string }) {
  const { drillToUser } = useDrilldown();
  const org = getOrganization(snapshot, orgId);
  if (!org) return <EmptyState message="This organization is no longer available in the report." />;

  const userRows = organizationUserRows(snapshot, orgId);
  const pie = toPieData(userRows);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Consumption trend" subtitle={`${org.name} · over the selected period`} icon={<TrendingUp className="h-4 w-4" />}>
          <TrendChart data={org.metrics.trend} />
        </Card>
        <Card title="Consumption by user" subtitle="Category breakdown" icon={<PieChart className="h-4 w-4" />}>
          <ConsumptionBreakdownPie data={pie} />
        </Card>
      </div>

      <ProductivityPanel metrics={org.metrics} scopeLabel={org.name} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title="Users" subtitle={`Members of ${org.name} · click a row to drill in`} icon={<Users className="h-4 w-4" />}>
            <UserList snapshot={snapshot} orgId={orgId} />
          </Card>
        </div>
        <div>
          <TopConsumers
            rows={userRows}
            title="Top users"
            icon={<Users className="h-4 w-4" />}
            onSelect={(row) => drillToUser(row.id, row.name)}
          />
        </div>
      </div>
    </div>
  );
}
