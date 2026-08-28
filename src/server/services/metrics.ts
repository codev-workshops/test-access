// Shared helper to build a Metrics object from scope-level inputs.
// Used by both the sample and live data paths so cost/productivity/trend
// formatting stays consistent.

import type { Metrics, TrendPoint } from '../../shared/types/report';
import { computeCost } from './cost';
import { acuPerMergedPr, avgAcuPerSession } from './productivity';

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export interface MetricsInput {
  acuTotal: number;
  /** Consumption per day (ISO date). Will be sorted ascending. */
  trend: { date: string; acu: number }[];
  sessionCount: number;
  mergedPrCount: number;
  activeUserCount: number;
}

export function makeMetrics(
  input: MetricsInput,
  rate: number | null,
  currency: string | null,
): Metrics {
  const trend: TrendPoint[] = [...input.trend]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => ({ date: p.date, acu: round1(p.acu), cost: computeCost(p.acu, rate, currency) }));

  return {
    acuTotal: round1(input.acuTotal),
    cost: computeCost(input.acuTotal, rate, currency),
    sessionCount: input.sessionCount,
    activeUserCount: input.activeUserCount,
    avgAcuPerSession: avgAcuPerSession(input.acuTotal, input.sessionCount),
    mergedPrCount: input.mergedPrCount,
    acuPerMergedPr: acuPerMergedPr(input.acuTotal, input.mergedPrCount),
    trend,
  };
}
