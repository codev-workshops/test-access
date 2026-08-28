// Typed client for the backend /api. The browser never handles the upstream Devin
// Enterprise API token; if an app access token is needed it is provided at deploy time
// via a reverse proxy. This client talks only to our own backend.

import type { ReportSnapshot, ApiError } from '@shared/types/report';
import type { ReportingPeriod } from '@shared/types/period';

function periodToQuery(period: ReportingPeriod): string {
  const params = new URLSearchParams({ preset: period.preset });
  if (period.preset === 'custom') {
    params.set('from', period.from);
    params.set('to', period.to);
  }
  return params.toString();
}

export async function fetchReport(period: ReportingPeriod): Promise<ReportSnapshot> {
  const res = await fetch(`/api/report?${periodToQuery(period)}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    let message = `Request failed with status ${res.status}.`;
    try {
      const body = (await res.json()) as ApiError;
      if (body?.error?.message) message = body.error.message;
    } catch {
      // Non-JSON error response; keep the default message.
    }
    throw new Error(message);
  }
  return (await res.json()) as ReportSnapshot;
}
