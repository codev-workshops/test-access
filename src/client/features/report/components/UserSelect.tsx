import { User } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { Dropdown } from '@/components/common/Dropdown';
import { useDrilldown } from '../hooks/useDrilldown';

// Sidebar dropdown to jump directly to any user (org-wide view).
export function UserSelect({ snapshot }: { snapshot: ReportSnapshot }) {
  const { navigateToIndex, drillToUser } = useDrilldown();
  const options = [...snapshot.users]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((u) => ({ value: u.id, label: u.name }));

  return (
    <Dropdown
      label="User"
      icon={<User className="h-3.5 w-3.5" />}
      value=""
      placeholder="Jump to user…"
      options={options}
      onChange={(id) => {
        const user = snapshot.users.find((u) => u.id === id);
        if (!user) return;
        navigateToIndex(0);
        drillToUser(user.id, user.name);
      }}
    />
  );
}
