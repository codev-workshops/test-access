import { Loader2 } from 'lucide-react';

export function LoadingOverlay({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        {label}
      </div>
    </div>
  );
}
