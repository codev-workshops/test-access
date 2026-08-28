import { User } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { useReportView } from '../state/ReportViewProvider';
import { useDrilldown } from '../hooks/useDrilldown';
import { enterpriseUserRows, organizationUserRows, applySortAndFilter } from '../state/selectors';
import { ScopeTable } from './ScopeTable';
import { SearchBox } from '@/components/common/SearchBox';

// Users list, either enterprise-wide (org-wide metrics) or scoped to one organization.
export function UserList({ snapshot, orgId }: { snapshot: ReportSnapshot; orgId?: string }) {
  const { state, dispatch } = useReportView();
  const { drillToUser } = useDrilldown();
  const baseRows = orgId
    ? organizationUserRows(snapshot, orgId)
    : enterpriseUserRows(snapshot);
  const rows = applySortAndFilter(baseRows, state);

  return (
    <div className="space-y-3">
      <SearchBox
        value={state.filter.query}
        onChange={(query) => dispatch({ type: 'SET_FILTER', query })}
        placeholder="Search users…"
      />
      <ScopeTable
        rows={rows}
        currencyEnabled={Boolean(snapshot.currency)}
        sort={state.sort}
        onSort={(key) => dispatch({ type: 'SET_SORT', key })}
        onRowClick={(row) => drillToUser(row.id, row.name)}
        rowIcon={() => <User className="h-4 w-4" />}
        emptyMessage="No users match your search."
      />
    </div>
  );
}
