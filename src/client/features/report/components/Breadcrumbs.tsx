import { ChevronRight, Home } from 'lucide-react';
import { useDrilldown } from '../hooks/useDrilldown';

// Breadcrumb trail for the drill path. Clicking an ancestor navigates back (no delay).
export function Breadcrumbs() {
  const { drillPath, navigateToIndex } = useDrilldown();
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm">
      {drillPath.map((node, i) => {
        const isLast = i === drillPath.length - 1;
        return (
          <span key={`${node.level}-${node.id ?? 'root'}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-4 w-4 text-slate-300" />}
            <button
              type="button"
              onClick={() => navigateToIndex(i)}
              disabled={isLast}
              className={`flex items-center gap-1 rounded px-1.5 py-0.5 ${
                isLast
                  ? 'cursor-default font-semibold text-slate-800'
                  : 'text-brand-600 hover:bg-brand-50'
              }`}
            >
              {i === 0 && <Home className="h-3.5 w-3.5" />}
              {node.label}
            </button>
          </span>
        );
      })}
    </nav>
  );
}
