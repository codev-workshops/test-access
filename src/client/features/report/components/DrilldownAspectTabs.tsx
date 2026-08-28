import { Building2, Users } from 'lucide-react';
import { useDrilldown } from '../hooks/useDrilldown';
import type { DrilldownAspect } from '../state/types';

// Enterprise-level drill-down aspect selector: by organizations or by users.
export function DrilldownAspectTabs() {
  const { aspect, setAspect } = useDrilldown();
  const tabs: { value: DrilldownAspect; label: string; icon: typeof Building2 }[] = [
    { value: 'organizations', label: 'By organizations', icon: Building2 },
    { value: 'users', label: 'By users', icon: Users },
  ];
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
      {tabs.map((t) => {
        const isActive = aspect === t.value;
        const Icon = t.icon;
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => setAspect(t.value)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
