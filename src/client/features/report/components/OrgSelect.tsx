import { Building2 } from 'lucide-react';
import type { ReportSnapshot } from '@shared/types/report';
import { Dropdown } from '@/components/common/Dropdown';
import { useDrilldown } from '../hooks/useDrilldown';

// Sidebar dropdown to jump directly to any organization.
export function OrgSelect({ snapshot }: { snapshot: ReportSnapshot }) {
  const { navigateToIndex, drillToOrganization } = useDrilldown();
  const options = [...snapshot.organizations]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((o) => ({ value: o.id, label: o.name }));

  return (
    <Dropdown
      label="Organization"
      icon={<Building2 className="h-3.5 w-3.5" />}
      value=""
      placeholder="Jump to organization…"
      options={options}
      onChange={(id) => {
        const org = snapshot.organizations.find((o) => o.id === id);
        if (!org) return;
        navigateToIndex(0);
        drillToOrganization(org.id, org.name);
      }}
    />
  );
}
