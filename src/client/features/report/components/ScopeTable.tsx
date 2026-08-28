import { ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ScopeRow } from '../state/selectors';
import type { SortKey, SortDir } from '../state/types';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatAcu, formatCurrency, formatInt, formatRatio } from '../utils/format';

interface Column {
  key: SortKey;
  label: string;
  align: 'left' | 'right';
}

export function ScopeTable({
  rows,
  currencyEnabled,
  sort,
  onSort,
  onRowClick,
  rowIcon,
  emptyMessage,
}: {
  rows: ScopeRow[];
  currencyEnabled: boolean;
  sort: { key: SortKey; dir: SortDir };
  onSort: (key: SortKey) => void;
  onRowClick: (row: ScopeRow) => void;
  rowIcon?: (row: ScopeRow) => ReactNode;
  emptyMessage: string;
}) {
  const columns: Column[] = [
    { key: 'name', label: 'Name', align: 'left' },
    { key: 'acu', label: 'ACU', align: 'right' },
    ...(currencyEnabled ? [{ key: 'cost' as SortKey, label: 'Cost', align: 'right' as const }] : []),
    { key: 'mergedPr', label: 'Merged PRs', align: 'right' },
    { key: 'acuPerPr', label: 'ACU / PR', align: 'right' },
  ];

  if (rows.length === 0) return <EmptyState message={emptyMessage} />;

  return (
    <div className="max-h-[28rem] overflow-auto scroll-thin">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-[1] bg-slate-50">
          <tr>
            {columns.map((col) => {
              const isActive = sort.key === col.key;
              return (
                <th
                  key={col.key}
                  className={`px-4 py-2.5 font-medium text-slate-500 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className={`inline-flex items-center gap-1 hover:text-slate-800 ${
                      col.align === 'right' ? 'flex-row-reverse' : ''
                    } ${isActive ? 'text-slate-800' : ''}`}
                  >
                    {col.label}
                    {isActive &&
                      (sort.dir === 'desc' ? (
                        <ArrowDown className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUp className="h-3.5 w-3.5" />
                      ))}
                  </button>
                </th>
              );
            })}
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onRowClick(row)}
              className="group cursor-pointer border-t border-slate-100 hover:bg-brand-50/40"
            >
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  {rowIcon && <span className="text-slate-400">{rowIcon(row)}</span>}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-800">{row.name}</span>
                      {row.multiOrg && <Badge tone="amber">Multi-org</Badge>}
                    </div>
                    <p className="truncate text-xs text-slate-400">{row.secondary}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                {formatAcu(row.acu)}
              </td>
              {currencyEnabled && (
                <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                  {formatCurrency(row.cost)}
                </td>
              )}
              <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                {formatInt(row.mergedPrCount)}
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                {formatRatio(row.acuPerMergedPr)}
              </td>
              <td className="pr-3 text-right">
                <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-brand-500" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
