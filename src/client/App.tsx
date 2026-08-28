import { AppProviders } from '@/app/providers/AppProviders';
import { AppShell } from '@/components/layout/AppShell';

export default function App() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
