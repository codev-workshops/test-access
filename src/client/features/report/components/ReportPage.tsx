import { AlertTriangle, FlaskConical, Info } from 'lucide-react';
import { useReportSnapshot } from '../hooks/useReportSnapshot';
import { useReportView } from '../state/ReportViewProvider';
import { useDrilldown } from '../hooks/useDrilldown';
import { activeScope } from '../state/selectors';
import { TotalSummaryBar } from './TotalSummaryBar';
import { Breadcrumbs } from './Breadcrumbs';
import { EnterpriseOverview } from './EnterpriseOverview';
import { OrganizationDetail } from './OrganizationDetail';
import { UserDetail } from './UserDetail';
import { LoadingOverlay } from '@/components/common/LoadingOverlay';
import { ErrorState } from '@/components/common/ErrorState';
import { SkeletonRows, Skeleton } from '@/components/common/Skeleton';
import { formatDate, formatDateTime } from '../utils/format';

export function ReportPage() {
  const { data: snapshot, isLoading, isError, error, refetch, isFetching } = useReportSnapshot();
  const { state } = useReportView();
  const { isDrilling, pendingTarget } = useDrilldown();
  const active = activeScope(state);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
        <Skeleton className="h-6 w-64" />
        <SkeletonRows rows={6} />
      </div>
    );
  }

  if (isError || !snapshot) {
    return (
      <ErrorState
        title="Could not load the report"
        message={error instanceof Error ? error.message : 'The report data could not be retrieved.'}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      {snapshot.sampleData && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <FlaskConical className="h-4 w-4 shrink-0" />
          <span>
            <strong>Sample data.</strong> These figures are generated demo data, not live Devin
            Enterprise data. Set <code className="rounded bg-amber-100 px-1">DATA_SOURCE=live</code> with
            valid credentials to load the real report.
          </span>
        </div>
      )}

      {snapshot.dataQuality.warnings.length > 0 && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-4 py-2.5 text-sm ${
            snapshot.dataQuality.complete
              ? 'border-slate-200 bg-slate-50 text-slate-600'
              : 'border-orange-200 bg-orange-50 text-orange-800'
          }`}
        >
          {snapshot.dataQuality.complete ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            <strong>{snapshot.dataQuality.complete ? 'Data notes' : 'Partial data'}</strong>
            <ul className="mt-1 list-inside list-disc">
              {snapshot.dataQuality.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <TotalSummaryBar enterprise={snapshot.enterprise} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Breadcrumbs />
        <p className="text-xs text-slate-400">
          {formatDate(snapshot.period.from)} – {formatDate(snapshot.period.to)} · Updated{' '}
          {formatDateTime(snapshot.generatedAt)}
          {isFetching && ' · refreshing…'}
        </p>
      </div>

      <div className="relative min-h-[24rem]">
        {isDrilling && (
          <LoadingOverlay label={pendingTarget ? `Loading ${pendingTarget.label}…` : 'Loading…'} />
        )}
        {active.level === 'enterprise' && <EnterpriseOverview snapshot={snapshot} />}
        {active.level === 'organization' && active.id && (
          <OrganizationDetail snapshot={snapshot} orgId={active.id} />
        )}
        {active.level === 'user' && active.id && (
          <UserDetail snapshot={snapshot} userId={active.id} />
        )}
      </div>
    </div>
  );
}
