import { Building2 } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { useReportView } from '../state/ReportViewProvider';
import { useDrilldown } from '../hooks/useDrilldown';
import { organizationRows, applySortAndFilter } from '../state/selectors';
import { ScopeTable } from './ScopeTable';
import { SearchBox } from '@/components/common/SearchBox';

// Enterprise → organizations list (ranked, searchable, drillable).
export function OrganizationList({ snapshot }: { snapshot: ReportSnapshot }) {
  const { state, dispatch } = useReportView();
  const { drillToOrganization } = useDrilldown();
  const rows = applySortAndFilter(organizationRows(snapshot), state);

  return (
    <div className="space-y-3">
      <SearchBox
        value={state.filter.query}
        onChange={(query) => dispatch({ type: 'SET_FILTER', query })}
        placeholder="Search organizations…"
      />
      <ScopeTable
        rows={rows}
        currencyEnabled={Boolean(snapshot.currency)}
        sort={state.sort}
        onSort={(key) => dispatch({ type: 'SET_SORT', key })}
        onRowClick={(row) => drillToOrganization(row.id, row.name)}
        rowIcon={() => <Building2 className="h-4 w-4" />}
        emptyMessage="No organizations match your search."
      />
    </div>
  );
}
