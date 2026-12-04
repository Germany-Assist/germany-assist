# Analytics Orchestration — Agent Work Breakdown

Status: execution plan for the Super Admin analytics build
Owner: Orchestrator (main session)
Last updated: 2026-12-04

All analytics live on **one page**: `/dashboard/analytics`, visible only to
`super_admin`. The page contains internal tabs (Overview, Traffic & Geography,
Registrations, Marketplace, Revenue, Retention, Operations, Paths).

## Non-negotiable rules for every agent

1. **Only edit files in your assigned ownership list.** If you need a change in
   a shared file, report the exact change instead of editing it.
2. Do **not** run `npm install`, `npm run build`, Playwright, or any git command.
   The orchestrator verifies and commits centrally.
3. Match existing repo style (ESM on the server, JSX + Tailwind on the client).
4. No PII in analytics data. No raw IPs. No secrets.
5. Every user-facing string goes through `useT()` with a key under `analytics.*`.
   The orchestrator seeds the locale files; agents may add keys to their own
   `analyticsI18n` fragment file if needed.
6. Backend endpoints are `super_admin` only via
   `authUtil.checkRoleAndPermission(req.auth, ["super_admin"], true, "analytics", "view")`.

## Dependency graph

```
Orchestrator (contracts, models, routes, page shell)
   │
   ├── A · Ingestion        (collect, consent, geo, sessions, event registry)
   ├── B · Aggregation      (metric queries + controllers)   depends on models
   ├── C · Frontend screens (8 tab components)               depends on API contract
   ├── D · Rollups + alerts (cron, digests, thresholds)      depends on B signatures
   └── F · Paths            (server persistence + client sync)
           │
           └── E · i18n + tests (runs after C)
```

A, B, C, D, F may run concurrently because their file sets are disjoint.
E runs after C. The orchestrator integrates, runs checks, and deploys.

## API contract (fixed)

Base path: `/api/analytics`. All admin endpoints require `super_admin`.

Envelope:

```json
{ "success": true, "data": {}, "meta": { "from": "ISO", "to": "ISO", "generatedAt": "ISO" } }
```

### Public

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| POST | `/collect` | `{ events: [{ name, path, referrer, anonId, sessionId, occurredAt, props }], consent: { analytics: true } }` | `204` |
| POST | `/consent` | `{ anonId, analytics, marketing, version }` | `{ success, data: { recorded: true } }` |
| GET | `/config` | — | `{ enabled, consentRequired, sampleRate }` |

### Super Admin

| Method | Path | Query | Shape |
| --- | --- | --- | --- |
| GET | `/overview` | `from,to` | `{ northStar, cards[], guardrails{}, deltas[], series[] }` |
| GET | `/traffic` | `from,to,granularity` | `{ series[], channels[], countries[], landingPages[], devices[], languages[] }` |
| GET | `/geography` | `from,to` | `{ countries[], corridors[] }` |
| GET | `/registrations` | `from,to` | `{ series[], byRole[], byCountry[], byNationality[], funnel{}, cohorts[], timeToValue{}, quality{} }` |
| GET | `/marketplace` | `from,to` | `{ providers[], listings[], approval{}, acceptance{ rate }, fill{ rate }, response{}, concentration[], byCategory[], byCountry[] }` |
| GET | `/revenue` | `from,to` | `{ totals{}, series[], byCategory[], byCountry[], failures[] }` |
| GET | `/retention` | `from,to,cohort` | `{ cohorts[], repeatRate, repeatGmvShare, providerRetention[] }` |
| GET | `/operations` | `from,to` | `{ verification{}, disputes{}, reviews{}, support{} }` |
| GET | `/paths` | `from,to` | `{ starts, completed, completionRate, byPath[], steps[], byCountry[] }` |
| GET | `/alerts` | — | `{ alerts: [{ id, severity, title, detail, value, threshold, createdAt }] }` |
| GET | `/export` | `from,to,metric` | `text/csv` |

Every metric response must also expose `previous` (same-length prior period)
where a card is shown, so the UI can render change %.

### Card shape

```json
{
  "key": "visitors",
  "labelKey": "analytics.overview.cards.visitors",
  "value": 1234,
  "previous": 1100,
  "change": 12.2,
  "format": "number|money|percent|duration",
  "series": [1,2,3]
}
```

## File ownership

### Orchestrator (already written before agents start)

- `docs/analytics-orchestration.md`
- `server/src/database/models/analyticsEvent.js`
- `server/src/database/models/analyticsSession.js`
- `server/src/database/models/analyticsDailyMetric.js`
- `server/src/database/models/analyticsConsent.js`
- `server/src/database/models/pathProgress.js`
- `server/src/database/index.js`
- `server/src/modules/analytics/analytics.constants.js`
- `server/src/modules/analytics/analytics.geo.js`
- `server/src/modules/analytics/analytics.routes.js`
- `server/src/modules/analytics/analytics.controller.js`
- `server/src/routes/index.routes.js`
- `client/src/config/routesConfig.js`
- `client/src/features/dashboard-shell/navConfig.js`
- `client/src/features/analytics/AnalyticsPage.jsx`
- `client/src/features/analytics/components/*`
- `client/src/api/analyticsApi.js`
- `client/src/utils/analytics.js`
- i18n base keys (`analytics.*`)

### Agent A — Ingestion

Owns:

- `server/src/modules/analytics/ingestion/event.registry.js`
- `server/src/modules/analytics/ingestion/ingestion.service.js`
- `server/src/modules/analytics/ingestion/ingestion.controller.js`
- `server/src/modules/analytics/ingestion/ingestion.validator.js`
- `server/src/middlewares/analyticsRateLimit.js` (new file only)

Exports: `collectController`, `consentController`, `configController`,
`recordServerEvent(name, payload)`.

### Agent B — Aggregation

Owns:

- `server/src/modules/analytics/aggregation/aggregation.repository.js`
- `server/src/modules/analytics/aggregation/aggregation.service.js`
- `server/src/modules/analytics/aggregation/aggregation.controller.js`

Exports one controller per endpoint matching the API contract.

### Agent C — Frontend screens

Owns:

- `client/src/features/analytics/screens/OverviewTab.jsx`
- `.../TrafficTab.jsx`
- `.../RegistrationsTab.jsx`
- `.../MarketplaceTab.jsx`
- `.../RevenueTab.jsx`
- `.../RetentionTab.jsx`
- `.../OperationsTab.jsx`
- `.../PathsTab.jsx`

Must use the shared components in `client/src/features/analytics/components/`
and `analyticsApi`. No routing edits.

### Agent D — Rollups + alerts

Owns:

- `server/src/modules/analytics/rollups/rollups.service.js`
- `server/src/modules/analytics/alerts/alerts.service.js`
- `server/src/cron/analytics.cron.js` (new file)
- `server/src/services/email/templates/analyticsDigest.js` (new file)

Must not edit `server/src/cron/index.js` (orchestrator wires it).

### Agent F — Paths persistence

Owns:

- `server/src/modules/analytics/paths/paths.service.js`
- `server/src/modules/analytics/paths/paths.controller.js`
- `client/src/features/paths/pathProgress.js` (add server sync, keep localStorage cache)
- `client/src/api/pathProgressApi.js`

Must not edit `pathEngine.js`, `gamification.js`, or any path data file.

### Agent E — i18n + tests

Owns:

- `client/src/i18n/locales/{en,de,ar}/analytics.js` (new files)
- `client/src/i18n/locales/{en,de,ar}/index.js` (register fragment) — or report the
  one-line change if the index is shared
- `server/tests/routes/analytics.e2e.test.js` (new file)
- `client/src/features/analytics/**/__tests__` if useful

## Integration wiring (orchestrator)

- Mount `analyticsRouter` at `/analytics` in `server/src/routes/index.routes.js`.
- Add `analyticsCron` to `server/src/cron/index.js` shutdown list.
- Add the `/dashboard/analytics` route with `roles: ["super_admin"]`.
- Add "Analytics" to the admin sidebar group.
- Register `AnalyticsPage` lazy import.
- Add locale fragments and verify `i18n:check`.
- Run eslint, build, Playwright, `node --check` on changed server files.
- Commit, push to `main`, watch the deploy workflow, verify production.

## Data definitions (must match)

- GMV = `SUM(orders.amount) / 100` for status in `active`, `pending_completion`, `completed`.
- Platform revenue = `SUM(payouts.amount - payouts.amountToPay) / 100`.
- Paid order = same statuses as GMV.
- Activated client = has an order, or a `path_started` / `enquiry_sent` event.
- Visitor = distinct `anonymous_id` in `analytics_sessions`.
- Registration = `users.created_at` in range (not soft-deleted).
- Corridor = `user_profiles.nationality -> user_profiles.country_of_residence`.
- Country codes are ISO 3166-1 alpha-2.
