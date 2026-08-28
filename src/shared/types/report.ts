// Domain types for the ACU Consumption & Productivity Report.
// These describe the internal ReportSnapshot returned by GET /api/report,
// not the upstream Devin Enterprise API shape.

import type { ReportingPeriod } from './period';

export interface Money {
  amount: number;
  currency: string;
}

export interface TrendPoint {
  /** Bucket start date, ISO 8601 (YYYY-MM-DD). */
  date: string;
  acu: number;
  cost: Money | null;
}

/** The common metric bundle attached to every scope. */
export interface Metrics {
  acuTotal: number;
  cost: Money | null;
  sessionCount: number;
  activeUserCount: number;
  /** acuTotal / sessionCount; null when sessionCount is 0. */
  avgAcuPerSession: number | null;
  mergedPrCount: number;
  /** acuTotal / mergedPrCount; null when mergedPrCount is 0 (rendered as N/A). */
  acuPerMergedPr: number | null;
  trend: TrendPoint[];
}

export interface EnterpriseScope {
  id: string;
  name: string;
  host: string;
  metrics: Metrics;
  organizationCount: number;
  /** Distinct users; multi-org users counted once. */
  userCount: number;
}

export interface OrganizationScope {
  id: string;
  name: string;
  metrics: Metrics;
  memberUserIds: string[];
}

export interface UserScope {
  id: string;
  name: string;
  email: string | null;
  /** All organizations the user belongs to; length > 1 indicates a multi-org user. */
  organizationIds: string[];
  /** The user's totals across all their organizations. */
  metricsOrgWide: Metrics;
  /** The user's contribution within each organization, keyed by orgId. */
  metricsByOrg: Record<string, Metrics>;
}

export interface UserOrgMembership {
  userId: string;
  orgId: string;
}

export interface DataQuality {
  complete: boolean;
  warnings: string[];
  missingResources: string[];
}

/** The single consolidated payload returned by GET /api/report. */
export interface ReportSnapshot {
  period: ReportingPeriod;
  /** When the snapshot was built, ISO 8601 datetime. */
  generatedAt: string;
  /** Currency code when a rate is configured; null disables cost display. */
  currency: string | null;
  /** Indicates whether this snapshot was produced from sample (demo) data. */
  sampleData: boolean;
  enterprise: EnterpriseScope;
  organizations: OrganizationScope[];
  users: UserScope[];
  memberships: UserOrgMembership[];
  dataQuality: DataQuality;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
