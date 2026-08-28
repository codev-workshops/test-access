import { Inbox } from 'lucide-react';

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center text-slate-500">
      <Inbox className="h-7 w-7 text-slate-400" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
