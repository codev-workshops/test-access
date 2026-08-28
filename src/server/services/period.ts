// Resolves and validates the reporting period from request query parameters.

import { z } from 'zod';
import type { ReportingPeriod, PeriodPreset } from '../../shared/types/period';
import { PERIOD_PRESETS, DEFAULT_PRESET } from '../../shared/constants';
import { badRequest } from '../lib/errors';

const querySchema = z.object({
  preset: z.enum(['7d', '30d', '90d', 'custom']).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function daysForPreset(preset: PeriodPreset): number | null {
  return PERIOD_PRESETS.find((p) => p.value === preset)?.days ?? null;
}

export function resolvePeriod(query: unknown): ReportingPeriod {
  const parsed = querySchema.safeParse(query);
  if (!parsed.success) {
    throw badRequest('Invalid period parameters.', 'INVALID_PERIOD');
  }
  const { preset = DEFAULT_PRESET, from, to } = parsed.data;

  if (preset === 'custom') {
    if (!from || !to || !DATE_RE.test(from) || !DATE_RE.test(to)) {
      throw badRequest('A custom period requires valid "from" and "to" dates (YYYY-MM-DD).', 'INVALID_PERIOD');
    }
    if (from > to) {
      throw badRequest('"from" must be on or before "to".', 'INVALID_PERIOD');
    }
    return { from, to, preset: 'custom' };
  }

  const days = daysForPreset(preset) ?? 30;
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { from: toIsoDate(start), to: toIsoDate(end), preset };
}
