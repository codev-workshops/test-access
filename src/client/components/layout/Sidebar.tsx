import { Gauge, LayoutDashboard, ServerCog, FlaskConical } from 'lucide-react';
import { useReportSnapshot } from '@/features/report/hooks/useReportSnapshot';
import { useReportView } from '@/features/report/state/ReportViewProvider';
import { useDrilldown } from '@/features/report/hooks/useDrilldown';
import { activeScope } from '@/features/report/state/selectors';
import { OrgSelect } from '@/features/report/components/OrgSelect';
import { UserSelect } from '@/features/report/components/UserSelect';

export function Sidebar() {
  const { data: snapshot } = useReportSnapshot();
  const { state } = useReportView();
  const { reset } = useDrilldown();
  const atEnterprise = activeScope(state).level === 'enterprise';

  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-300 md:flex">
      <div className="flex items-center gap-2.5 border-b border-slate-800 px-5 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white">
          <Gauge className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-white">ACU Report</p>
          <p className="text-xs text-slate-400">codev.devinenterprise.com</p>
        </div>
      </div>

      <nav className="px-3 py-4">
        <button
          type="button"
          onClick={reset}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
            atEnterprise ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          Enterprise overview
        </button>
      </nav>

      {snapshot && (
        <div className="space-y-4 border-t border-slate-800 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jump to</p>
          <OrgSelect snapshot={snapshot} />
          <UserSelect snapshot={snapshot} />
        </div>
      )}

      <div className="mt-auto border-t border-slate-800 px-5 py-4 text-xs text-slate-400">
        {snapshot?.sampleData ? (
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <FlaskConical className="h-3.5 w-3.5" />
            Sample data
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <ServerCog className="h-3.5 w-3.5" />
            Live data
          </span>
        )}
      </div>
    </aside>
  );
}
