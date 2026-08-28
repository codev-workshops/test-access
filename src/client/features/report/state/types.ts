// Local state types for the report view (drill-down navigation + UI state).

import type { ReportingPeriod } from '@shared/types/period';

export type ScopeLevel = 'enterprise' | 'organization' | 'user';
export type DrilldownAspect = 'organizations' | 'users';
export type SortKey = 'name' | 'acu' | 'cost' | 'mergedPr' | 'acuPerPr';
export type SortDir = 'asc' | 'desc';

export interface DrillNode {
  level: ScopeLevel;
  id: string | null;
  label: string;
}

export interface ReportViewState {
  period: ReportingPeriod;
  drillPath: DrillNode[];
  aspect: DrilldownAspect;
  sort: { key: SortKey; dir: SortDir };
  filter: { query: string };
  isDrilling: boolean;
  pendingTarget: DrillNode | null;
}

export type ReportViewAction =
  | { type: 'SET_PERIOD'; period: ReportingPeriod }
  | { type: 'SET_ASPECT'; aspect: DrilldownAspect }
  | { type: 'SET_SORT'; key: SortKey }
  | { type: 'SET_FILTER'; query: string }
  | { type: 'START_DRILL'; target: DrillNode }
  | { type: 'COMMIT_DRILL'; target: DrillNode }
  | { type: 'CANCEL_DRILL' }
  | { type: 'NAVIGATE_TO_INDEX'; index: number }
  | { type: 'RESET' };

export const ENTERPRISE_ROOT: DrillNode = {
  level: 'enterprise',
  id: null,
  label: 'Enterprise',
};
