import type { ReactNode } from 'react';
import { Card } from '@/components/common/Card';
import type { ScopeRow } from '../state/selectors';
import { topByAcu } from '../state/selectors';
import { formatAcu } from '../utils/format';

// Top 5 consumers for the current scope, with proportional bars.
export function TopConsumers({
  rows,
  title,
  icon,
  onSelect,
}: {
  rows: ScopeRow[];
  title: string;
  icon?: ReactNode;
  onSelect?: (row: ScopeRow) => void;
}) {
  const top = topByAcu(rows, 5);
  const max = top.length > 0 ? top[0].acu : 0;

  return (
    <Card title={title} icon={icon}>
      <ul className="space-y-3">
        {top.map((row, i) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onSelect?.(row)}
              className="block w-full text-left"
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500">
                    {i + 1}
                  </span>
                  <span className="truncate font-medium text-slate-700">{row.name}</span>
                </span>
                <span className="shrink-0 tabular-nums text-slate-500">{formatAcu(row.acu)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: max > 0 ? `${(row.acu / max) * 100}%` : '0%' }}
                />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
