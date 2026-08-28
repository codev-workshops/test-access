import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ReportPage } from '@/features/report/components/ReportPage';

export function AppShell() {
  return (
    <div className="flex h-full min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-7xl">
            <ReportPage />
          </div>
        </main>
      </div>
    </div>
  );
}
