// Internal "raw" data shape produced by a DataProvider and consumed by the aggregator.
// This decouples data fetching (sample or live Devin Enterprise API) from aggregation.

import type { ReportingPeriod } from '../../shared/types/period';
import type { ReportSnapshot } from '../../shared/types/report';

export interface RawOrg {
  id: string;
  name: string;
}

export interface RawUser {
  id: string;
  name: string;
  email: string | null;
  orgIds: string[];
}

/** One usage bucket attributed to a (user, organization, date) triple. */
export interface RawUsageRecord {
  userId: string;
  orgId: string;
  /** ISO 8601 date (YYYY-MM-DD). */
  date: string;
  acu: number;
  sessions: number;
  mergedPrs: number;
}

export interface RawData {
  orgs: RawOrg[];
  users: RawUser[];
  records: RawUsageRecord[];
  warnings: string[];
  missingResources: string[];
}

export interface BuildOptions {
  rate: number | null;
  currency: string | null;
}

export interface DataProvider {
  /** Whether this provider returns sample (demo) data rather than live data. */
  readonly isSample: boolean;
  buildSnapshot(period: ReportingPeriod, opts: BuildOptions): Promise<ReportSnapshot>;
}
