// Cost estimation: convert ACU counts to an estimated monetary cost.
// Returns null when no rate is configured (cost is hidden, never shown as zero).

import type { Money } from '../../shared/types/report';

export function computeCost(acu: number, rate: number | null, currency: string | null): Money | null {
  if (rate === null || currency === null) return null;
  return { amount: acu * rate, currency };
}
