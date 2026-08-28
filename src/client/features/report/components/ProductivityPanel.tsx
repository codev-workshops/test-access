import { GitMerge, Gauge, Cpu } from 'lucide-react';
import type { Metrics } from '@shared/types/report';
import { Card } from '@/components/common/Card';
import { formatAcu, formatInt, formatRatio } from '../utils/format';

// Transparent productivity measurement based on merged PRs. Always shows the inputs
// behind ACUs-per-merged-PR so the figure is reproducible; renders N/A when undefined.
export function ProductivityPanel({ metrics, scopeLabel }: { metrics: Metrics; scopeLabel: string }) {
  return (
    <Card title="Productivity" subtitle={`Merged-PR efficiency · ${scopeLabel}`} icon={<Gauge className="h-4 w-4" />}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-slate-500">
            <GitMerge className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">Merged PRs</span>
          </div>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{formatInt(metrics.mergedPrCount)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-slate-500">
            <Cpu className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">Total ACU</span>
          </div>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{formatAcu(metrics.acuTotal)}</p>
        </div>
        <div className="rounded-lg bg-brand-50 p-4 ring-1 ring-inset ring-brand-100">
          <div className="flex items-center gap-2 text-brand-600">
            <Gauge className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">ACU / merged PR</span>
          </div>
          <p className="mt-1 text-2xl font-semibold text-brand-700">
            {formatRatio(metrics.acuPerMergedPr)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {metrics.mergedPrCount > 0
              ? `${formatAcu(metrics.acuTotal)} ACU ÷ ${formatInt(metrics.mergedPrCount)} PRs`
              : 'No merged PRs in this period'}
          </p>
        </div>
      </div>
    </Card>
  );
}
