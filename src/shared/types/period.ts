// Reporting period types shared by the client and server.

export type PeriodPreset = '7d' | '30d' | '90d' | 'custom';

export interface ReportingPeriod {
  /** Inclusive start date, ISO 8601 (YYYY-MM-DD). */
  from: string;
  /** Inclusive end date, ISO 8601 (YYYY-MM-DD). */
  to: string;
  preset: PeriodPreset;
}
