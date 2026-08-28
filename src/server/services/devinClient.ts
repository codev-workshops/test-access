// Live Devin Enterprise API client and data provider.
//
// This module is the ONLY place that talks to the Devin Enterprise API. It holds the
// bearer token server-side, paginates, retries on 429/5xx honoring Retry-After, and maps
// verified v3 endpoints into a reconciled ReportSnapshot. No data is fabricated: if a
// resource is unavailable, it is recorded in dataQuality.warnings/missingResources.
//
// Verified endpoints (api.devin.ai, v3, service-user token):
//   GET /v3/enterprise/organizations                                  (orgs list, paginated)
//   GET /v3/enterprise/members/users                                  (users + memberships, paginated)
//   GET /v3/enterprise/consumption/daily                              (enterprise ACU + trend)
//   GET /v3/enterprise/metrics/usage                                  (sessions_count, prs_merged_count)
//   GET /v3/enterprise/metrics/active-users                           (active_users)
//   GET /v3/enterprise/consumption/daily/organizations/{org_id}       (org ACU + trend)
//   GET /v3/enterprise/organizations/{org_id}/metrics/usage           (org sessions/PRs)
//   GET /v3/enterprise/consumption/daily/users/{user_id}             (user org-wide ACU + trend)
//   GET /v3/organizations/{org_id}/consumption/daily/users/{user_id} (user-in-org ACU + trend)
//
// Known API limitation (surfaced, not faked): per-user merged-PR and session counts are not
// exposed, so user-level productivity shows N/A. The enterprise total also includes products
// not attributed to organizations (Cascade/Terminal/Review).

import { getConfig } from '../config/env';
import { logger } from '../lib/logger';
import { upstreamTimeout, upstreamUnavailable } from '../lib/errors';
import type { ReportingPeriod } from '../../shared/types/period';
import type {
  ReportSnapshot,
  Metrics,
  OrganizationScope,
  UserScope,
  UserOrgMembership,
} from '../../shared/types/report';
import type { DataProvider, BuildOptions } from './types';
import { makeMetrics, round1 } from './metrics';

const MAX_RETRIES = 4;
const BASE_BACKOFF_MS = 500;
const REQUEST_TIMEOUT_MS = 20_000;
const CONCURRENCY = 6;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url: string, token: string): Promise<Response> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        if (attempt === MAX_RETRIES) {
          throw upstreamUnavailable(`Upstream returned ${res.status} after ${MAX_RETRIES} retries.`);
        }
        const retryAfter = Number(res.headers.get('retry-after'));
        const wait =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : BASE_BACKOFF_MS * 2 ** attempt;
        await sleep(wait);
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        if (attempt === MAX_RETRIES) throw upstreamTimeout('Upstream request timed out.');
      } else if (attempt === MAX_RETRIES) {
        throw upstreamUnavailable('Could not reach the Devin Enterprise API.');
      }
      await sleep(BASE_BACKOFF_MS * 2 ** attempt);
    }
  }
  throw upstreamUnavailable('Unknown upstream error.');
}

async function getJson<T = Record<string, unknown>>(path: string): Promise<T> {
  const { devinBaseUrl, devinToken } = getConfig();
  const base = (devinBaseUrl ?? 'https://api.devin.ai').replace(/\/$/, '');
  const url = path.startsWith('http') ? path : `${base}${path}`;
  const res = await fetchWithRetry(url, devinToken!);
  if (!res.ok) throw upstreamUnavailable(`Upstream returned ${res.status} for ${path}.`);
  return (await res.json()) as T;
}

interface PagedResponse<T> {
  items?: T[];
  end_cursor?: string | null;
  has_next_page?: boolean;
}

async function fetchAllItems<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const sep = path.includes('?') ? '&' : '?';
    const url: string = `${path}${sep}limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const body: PagedResponse<T> = await getJson<PagedResponse<T>>(url);
    items.push(...(body.items ?? []));
    cursor = body.has_next_page ? (body.end_cursor ?? null) : null;
  } while (cursor);
  return items;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length || 1) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

function toUnix(dateStr: string, endOfDay = false): number {
  return Math.floor(Date.parse(`${dateStr}T${endOfDay ? '23:59:59' : '00:00:00'}Z`) / 1000);
}

function toIsoDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

// --- Upstream response shapes (only the fields we use) ---
interface ConsumptionResponse {
  total_acus?: number;
  consumption_by_date?: { date: number; acus: number }[];
}
interface UsageResponse {
  sessions_count?: number;
  prs_merged_count?: number;
}
interface ActiveUsersResponse {
  active_users?: number;
}
interface OrgItem {
  org_id: string;
  name: string;
}
interface RoleAssignment {
  org_id: string | null;
}
interface UserItem {
  user_id: string;
  name?: string | null;
  email?: string | null;
  role_assignments?: RoleAssignment[];
}

function trendOf(c: ConsumptionResponse | null): { date: string; acu: number }[] {
  return (c?.consumption_by_date ?? []).map((d) => ({ date: toIsoDate(d.date), acu: d.acus ?? 0 }));
}

async function buildLiveSnapshot(period: ReportingPeriod, opts: BuildOptions): Promise<ReportSnapshot> {
  const { rate, currency } = opts;
  const tq = `time_after=${toUnix(period.from)}&time_before=${toUnix(period.to, true)}`;
  const warnings: string[] = [];
  const missing: string[] = [];

  async function safe<T>(fn: () => Promise<T>, label: string, resourceKey: string): Promise<T | null> {
    try {
      return await fn();
    } catch (err) {
      logger.warn('Upstream resource unavailable', { label, message: (err as Error).message });
      warnings.push(`Could not load ${label}.`);
      if (!missing.includes(resourceKey)) missing.push(resourceKey);
      return null;
    }
  }

  logger.info('Fetching live data from the Devin Enterprise API');

  const [orgItems, userItems, entCons, entUsage, entActive] = await Promise.all([
    fetchAllItems<OrgItem>('/v3/enterprise/organizations'),
    fetchAllItems<UserItem>('/v3/enterprise/members/users'),
    safe(() => getJson<ConsumptionResponse>(`/v3/enterprise/consumption/daily?${tq}`), 'enterprise consumption', 'enterprise_consumption'),
    safe(() => getJson<UsageResponse>(`/v3/enterprise/metrics/usage?${tq}`), 'enterprise usage metrics', 'enterprise_usage'),
    safe(() => getJson<ActiveUsersResponse>(`/v3/enterprise/metrics/active-users?${tq}`), 'enterprise active users', 'enterprise_active_users'),
  ]);

  const orgIdSet = new Set(orgItems.map((o) => o.org_id));
  const users = userItems.map((u) => {
    const orgIds = [
      ...new Set(
        (u.role_assignments ?? [])
          .map((r) => r.org_id)
          .filter((id): id is string => Boolean(id) && orgIdSet.has(id as string)),
      ),
    ];
    return {
      id: u.user_id,
      name: u.name ?? u.email ?? u.user_id,
      email: u.email ?? null,
      orgIds,
    };
  });

  // Per-user org-wide consumption.
  const userConsList = await mapLimit(users, CONCURRENCY, async (u) => ({
    id: u.id,
    cons: await safe(
      () => getJson<ConsumptionResponse>(`/v3/enterprise/consumption/daily/users/${encodeURIComponent(u.id)}?${tq}`),
      `consumption for ${u.name}`,
      'user_consumption',
    ),
  }));
  const userConsById = new Map(userConsList.map((x) => [x.id, x.cons]));

  // Per-(user, org) consumption for attribution and per-org breakdown.
  const userOrgPairs = users.flatMap((u) => u.orgIds.map((org) => ({ userId: u.id, org })));
  const userOrgConsList = await mapLimit(userOrgPairs, CONCURRENCY, async (p) => ({
    ...p,
    cons: await safe(
      () => getJson<ConsumptionResponse>(`/v3/organizations/${p.org}/consumption/daily/users/${encodeURIComponent(p.userId)}?${tq}`),
      `per-organization consumption`,
      'user_org_consumption',
    ),
  }));
  const userOrgConsMap = new Map<string, ConsumptionResponse | null>();
  for (const p of userOrgConsList) userOrgConsMap.set(`${p.userId}::${p.org}`, p.cons);

  // Per-org consumption + usage.
  const orgDataList = await mapLimit(orgItems, CONCURRENCY, async (o) => {
    const [cons, usage] = await Promise.all([
      safe(() => getJson<ConsumptionResponse>(`/v3/enterprise/consumption/daily/organizations/${o.org_id}?${tq}`), `consumption for ${o.name}`, 'org_consumption'),
      safe(() => getJson<UsageResponse>(`/v3/enterprise/organizations/${o.org_id}/metrics/usage?${tq}`), `usage metrics for ${o.name}`, 'org_usage'),
    ]);
    return { org: o, cons, usage };
  });

  // Assemble users.
  const usersScope: UserScope[] = users.map((u) => {
    const uc = userConsById.get(u.id) ?? null;
    const orgWideAcu = uc?.total_acus ?? 0;
    const metricsOrgWide = makeMetrics(
      { acuTotal: orgWideAcu, trend: trendOf(uc), sessionCount: 0, mergedPrCount: 0, activeUserCount: orgWideAcu > 0 ? 1 : 0 },
      rate,
      currency,
    );
    const metricsByOrg: Record<string, Metrics> = {};
    for (const org of u.orgIds) {
      const c = userOrgConsMap.get(`${u.id}::${org}`) ?? null;
      const acu = c?.total_acus ?? 0;
      metricsByOrg[org] = makeMetrics(
        { acuTotal: acu, trend: trendOf(c), sessionCount: 0, mergedPrCount: 0, activeUserCount: acu > 0 ? 1 : 0 },
        rate,
        currency,
      );
    }
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      organizationIds: u.orgIds,
      metricsOrgWide,
      metricsByOrg,
    };
  });

  // Assemble organizations.
  const organizations: OrganizationScope[] = orgDataList.map(({ org, cons, usage }) => {
    const memberUserIds = users.filter((u) => u.orgIds.includes(org.org_id)).map((u) => u.id);
    let activeUserCount = 0;
    for (const mid of memberUserIds) {
      const acu = userOrgConsMap.get(`${mid}::${org.org_id}`)?.total_acus ?? 0;
      if (acu > 0) activeUserCount++;
    }
    return {
      id: org.org_id,
      name: org.name,
      metrics: makeMetrics(
        {
          acuTotal: cons?.total_acus ?? 0,
          trend: trendOf(cons),
          sessionCount: usage?.sessions_count ?? 0,
          mergedPrCount: usage?.prs_merged_count ?? 0,
          activeUserCount,
        },
        rate,
        currency,
      ),
      memberUserIds,
    };
  });

  const memberships: UserOrgMembership[] = users.flatMap((u) =>
    u.orgIds.map((orgId) => ({ userId: u.id, orgId })),
  );

  const enterpriseMetrics = makeMetrics(
    {
      acuTotal: entCons?.total_acus ?? 0,
      trend: trendOf(entCons),
      sessionCount: entUsage?.sessions_count ?? 0,
      mergedPrCount: entUsage?.prs_merged_count ?? 0,
      activeUserCount: entActive?.active_users ?? 0,
    },
    rate,
    currency,
  );

  // Honest data-scope notes.
  warnings.push(
    'Per-user merged-PR and session counts are not provided by the Devin Enterprise API; user-level productivity is shown as N/A.',
  );
  const orgSum = organizations.reduce((a, o) => a + o.metrics.acuTotal, 0);
  const unattributed = enterpriseMetrics.acuTotal - orgSum;
  if (unattributed > 0.5) {
    warnings.push(
      `Organization totals cover ${round1(orgSum)} ACU attributed to organizations; the enterprise total (${round1(enterpriseMetrics.acuTotal)} ACU) also includes ${round1(unattributed)} ACU from products not attributed to any organization (e.g., Cascade, Terminal, Review).`,
    );
  }

  return {
    period,
    generatedAt: new Date().toISOString(),
    currency,
    sampleData: false,
    enterprise: {
      id: 'ent_codev',
      name: 'codev',
      host: 'codev.devinenterprise.com',
      metrics: enterpriseMetrics,
      organizationCount: organizations.length,
      userCount: users.length,
    },
    organizations,
    users: usersScope,
    memberships,
    dataQuality: {
      complete: missing.length === 0,
      warnings,
      missingResources: missing,
    },
  };
}

export const devinDataProvider: DataProvider = {
  isSample: false,
  buildSnapshot: buildLiveSnapshot,
};
