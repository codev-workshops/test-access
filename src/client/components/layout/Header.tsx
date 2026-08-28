import { PeriodPicker } from '@/components/common/PeriodPicker';

export function Header() {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-6 py-4 backdrop-blur">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">ACU Consumption &amp; Productivity</h1>
        <p className="text-xs text-slate-500">Enterprise usage and merged-PR productivity report</p>
      </div>
      <PeriodPicker />
    </header>
  );
}
