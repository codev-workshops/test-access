# Backend API Contract

The Node/Express service exposes a small REST surface under `/api`. The browser never receives the
Devin Enterprise API token; the server injects it. All responses are JSON, English (US). All `/api`
routes are protected by `middleware/auth.ts` (single trusted audience, FR-015).

Base URL (dev): `http://localhost:8787` (Vite proxies `/api` here). In production the same service
serves the SPA and `/api` on one origin.

Authentication: every `/api/*` request MUST present the configured access credential
(e.g., `Authorization: Bearer <APP_ACCESS_TOKEN>` or a reverse-proxy identity header). Requests
without it receive `401`. This is distinct from the upstream Devin Enterprise token, which stays
server-side only.

---

## GET /api/health

Liveness/readiness probe. No auth required.

**200 OK**

```json
{ "status": "ok", "generatedAt": "2026-08-28T12:00:00.000Z" }
```

---

## GET /api/report

Returns a single consolidated `ReportSnapshot` for the requested reporting period. This is the
primary endpoint; the SPA loads it once per period and drills down client-side.

### Query parameters

| Param | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `preset` | `7d \| 30d \| 90d \| custom` | no | `30d` | If `custom`, `from` and `to` are required. |
| `from` | ISO date (`YYYY-MM-DD`) | conditionally | — | Required when `preset=custom`. |
| `to` | ISO date (`YYYY-MM-DD`) | conditionally | — | Required when `preset=custom`. |

Validation (`zod`): `from <= to`; dates well-formed; unknown params ignored. On invalid input →
`400` with an error body.

### 200 OK

Body conforms to [`report-snapshot.schema.json`](./report-snapshot.schema.json). Abbreviated example:

```json
{
  "period": { "from": "2026-07-29", "to": "2026-08-28", "preset": "30d" },
  "generatedAt": "2026-08-28T12:00:00.000Z",
  "currency": "USD",
  "enterprise": {
    "id": "ent_codev",
    "name": "codev",
    "host": "codev.devinenterprise.com",
    "organizationCount": 12,
    "userCount": 480,
    "metrics": {
      "acuTotal": 15342.5,
      "cost": { "amount": 15342.5, "currency": "USD" },
      "sessionCount": 5210,
      "activeUserCount": 431,
      "avgAcuPerSession": 2.945,
      "mergedPrCount": 1290,
      "acuPerMergedPr": 11.893,
      "trend": [{ "date": "2026-07-29", "acu": 512.0, "cost": { "amount": 512.0, "currency": "USD" } }]
    }
  },
  "organizations": [
    {
      "id": "org_payments",
      "name": "Payments",
      "memberUserIds": ["usr_1", "usr_2"],
      "metrics": { "acuTotal": 4200.0, "cost": { "amount": 4200.0, "currency": "USD" }, "sessionCount": 1400, "activeUserCount": 60, "avgAcuPerSession": 3.0, "mergedPrCount": 350, "acuPerMergedPr": 12.0, "trend": [] }
    }
  ],
  "users": [
    {
      "id": "usr_1",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "organizationIds": ["org_payments", "org_platform"],
      "metricsOrgWide": { "acuTotal": 320.0, "cost": { "amount": 320.0, "currency": "USD" }, "sessionCount": 110, "activeUserCount": 1, "avgAcuPerSession": 2.9, "mergedPrCount": 28, "acuPerMergedPr": 11.43, "trend": [] },
      "metricsByOrg": {
        "org_payments": { "acuTotal": 200.0, "cost": { "amount": 200.0, "currency": "USD" }, "sessionCount": 70, "activeUserCount": 1, "avgAcuPerSession": 2.86, "mergedPrCount": 18, "acuPerMergedPr": 11.11, "trend": [] },
        "org_platform": { "acuTotal": 120.0, "cost": { "amount": 120.0, "currency": "USD" }, "sessionCount": 40, "activeUserCount": 1, "avgAcuPerSession": 3.0, "mergedPrCount": 10, "acuPerMergedPr": 12.0, "trend": [] }
      }
    }
  ],
  "memberships": [
    { "userId": "usr_1", "orgId": "org_payments" },
    { "userId": "usr_1", "orgId": "org_platform" }
  ],
  "dataQuality": { "complete": true, "warnings": [], "missingResources": [] }
}
```

### Partial data (200 OK with warnings)

When some upstream resources fail but core figures are available, return `200` with
`dataQuality.complete = false` and populated `warnings`/`missingResources` (FR-014). The UI shows a
non-blocking banner and marks affected figures.

### Error responses

| Status | When | Body |
|--------|------|------|
| `400` | Invalid query params | `{ "error": { "code": "INVALID_PERIOD", "message": "..." } }` |
| `401` | Missing/invalid app access credential | `{ "error": { "code": "UNAUTHORIZED", "message": "..." } }` |
| `502` | Upstream Devin Enterprise API unreachable / non-recoverable after retries | `{ "error": { "code": "UPSTREAM_UNAVAILABLE", "message": "..." } }` |
| `504` | Upstream timed out after retry budget | `{ "error": { "code": "UPSTREAM_TIMEOUT", "message": "..." } }` |

Error bodies never include the upstream token or raw upstream error details that could leak secrets
(Principle V).

---

## Optional escape-hatch endpoints (large enterprises)

Provided for future scale; the default flow uses only `GET /api/report`. Same auth and error rules.

- `GET /api/organizations?preset=&from=&to=` → `Organization[]` only.
- `GET /api/organizations/:orgId/users?preset=&from=&to=` → users within one org.
- `GET /api/users/:userId?preset=&from=&to=` → a single `User` (org-wide + per-org metrics).

---

## Server → upstream contract (internal, `devinClient.ts`)

Not exposed to the browser. Documented so implementers know the guarantees the client relies on:

- Reads `DEVIN_ENTERPRISE_BASE_URL` and `DEVIN_ENTERPRISE_TOKEN` from server env.
- Follows pagination to completion; never returns a partial page as complete.
- Retries `429`/`5xx` with exponential backoff, honoring `Retry-After`, up to a bounded budget.
- Validates upstream payloads with `zod`; on shape mismatch, records a `dataQuality` warning rather
  than emitting fabricated values.
- Exact upstream endpoint paths/fields are confirmed during implementation and isolated to this
  module; the `ReportSnapshot` contract above does not change if the upstream shape differs.
