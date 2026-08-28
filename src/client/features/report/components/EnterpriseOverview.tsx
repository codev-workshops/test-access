import { TrendingUp, PieChart, Building2, Users } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { Card } from '@/components/common/Card';
import { TrendChart } from '@/components/charts/TrendChart';
import { ConsumptionBreakdownPie } from '@/components/charts/ConsumptionBreakdownPie';
import { DrilldownAspectTabs } from './DrilldownAspectTabs';
import { OrganizationList } from './OrganizationList';
import { UserList } from './UserList';
import { ProductivityPanel } from './ProductivityPanel';
import { TopConsumers } from './TopConsumers';
import { useReportView } from '../state/ReportViewProvider';
import { useDrilldown } from '../hooks/useDrilldown';
import { organizationRows, enterpriseUserRows, toPieData } from '../state/selectors';

export function EnterpriseOverview({ snapshot }: { snapshot: ReportSnapshot }) {
  const { state } = useReportView();
  const { drillToOrganization, drillToUser } = useDrilldown();
  const orgRows = organizationRows(snapshot);
  const userRows = enterpriseUserRows(snapshot);
  const byOrgPie = toPieData(orgRows);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Consumption trend" subtitle="ACU over the selected period" icon={<TrendingUp className="h-4 w-4" />}>
          <TrendChart data={snapshot.enterprise.metrics.trend} />
        </Card>
        <Card title="Consumption by organization" subtitle="Category breakdown" icon={<PieChart className="h-4 w-4" />}>
          <ConsumptionBreakdownPie data={byOrgPie} />
        </Card>
      </div>

      <ProductivityPanel metrics={snapshot.enterprise.metrics} scopeLabel="Enterprise" />

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-700">Drill down</h3>
        <DrilldownAspectTabs />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card
            title={state.aspect === 'organizations' ? 'Organizations' : 'Users'}
            subtitle="Ranked by consumption · click a row to drill in"
            icon={state.aspect === 'organizations' ? <Building2 className="h-4 w-4" /> : <Users className="h-4 w-4" />}
          >
            {state.aspect === 'organizations' ? (
              <OrganizationList snapshot={snapshot} />
            ) : (
              <UserList snapshot={snapshot} />
            )}
          </Card>
        </div>
        <div>
          {state.aspect === 'organizations' ? (
            <TopConsumers
              rows={orgRows}
              title="Top organizations"
              icon={<Building2 className="h-4 w-4" />}
              onSelect={(row) => drillToOrganization(row.id, row.name)}
            />
          ) : (
            <TopConsumers
              rows={userRows}
              title="Top users"
              icon={<Users className="h-4 w-4" />}
              onSelect={(row) => drillToUser(row.id, row.name)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
