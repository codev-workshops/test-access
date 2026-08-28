// Client configuration read from Vite environment variables (VITE_*).

function readNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const clientConfig = {
  /** Simulated drill-down loading delay in ms (timing-only; never alters data). */
  drilldownDelayMs: readNumber(import.meta.env.VITE_DRILLDOWN_DELAY_MS as string | undefined, 2000),
  currency: (import.meta.env.VITE_ACU_CURRENCY as string | undefined)?.trim() || 'USD',
};
