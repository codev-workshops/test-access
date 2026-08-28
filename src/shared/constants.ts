// Constants shared by the client and server.

import type { PeriodPreset } from './types/period';

export const PERIOD_PRESETS: { value: PeriodPreset; label: string; days: number | null }[] = [
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: 'custom', label: 'Custom range', days: null },
];

export const DEFAULT_PRESET: PeriodPreset = '30d';

export const DEFAULT_CURRENCY = 'USD';
