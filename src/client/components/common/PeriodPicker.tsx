import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { PERIOD_PRESETS } from '@shared/constants';
import type { PeriodPreset } from '@shared/types/period';
import { useReportingPeriod } from '@/features/report/hooks/useReportingPeriod';

// Reporting period control: presets (7/30/90 days) plus a custom date range.
export function PeriodPicker() {
  const { period, setPreset, setCustomRange } = useReportingPeriod();
  const [showCustom, setShowCustom] = useState(period.preset === 'custom');
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);

  function handlePreset(preset: PeriodPreset) {
    if (preset === 'custom') {
      setShowCustom(true);
      setPreset('custom');
    } else {
      setShowCustom(false);
      setPreset(preset);
    }
  }

  function applyCustom() {
    if (from && to && from <= to) setCustomRange(from, to);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
        {PERIOD_PRESETS.map((p) => {
          const activeState = period.preset === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => handlePreset(p.value)}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                activeState
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p.value === 'custom' && <CalendarDays className="h-3.5 w-3.5" />}
              {p.value === 'custom' ? 'Custom' : p.label.replace('Last ', '')}
            </button>
          );
        })}
      </div>

      {showCustom && (
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 shadow-sm">
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 outline-none focus:border-brand-400"
            aria-label="Start date"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 outline-none focus:border-brand-400"
            aria-label="End date"
          />
          <button
            type="button"
            onClick={applyCustom}
            disabled={!from || !to || from > to}
            className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
