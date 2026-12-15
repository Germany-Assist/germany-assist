# Analytics Plan — Germany Assist

Status: proposal for review
Primary audience: Super Admin (`super_admin`)
Owner: Product + Engineering
Last updated: 2026-12-04

---

## 1. Executive summary

Germany Assist is a relocation marketplace with three data-producing surfaces:
the public site (demand + content), the client journey (registration, guided
paths, orders), and the provider portal (supply, listings, fulfilment). Today
the platform records the *transactions* well (users, orders, services, payouts,
disputes) but has almost no visibility into *behaviour before a transaction*:
who visits, from where, what they look at, where they drop off, and which
channels or countries actually convert.

This plan adds a first-party, GDPR-safe analytics layer on top of the existing
Postgres database and exposes it through a new Super Admin analytics area. It
covers:

1. The metric tree and North Star.
2. The event taxonomy and data model.
3. The geo/country visibility model.
4. Registration and activation dynamics.
5. The Super Admin dashboard set.
6. Alerting and reporting cadence.
7. 2026 analytics trends and what they mean for this business.
8. A phased delivery plan with acceptance criteria.

**Recommendation in one line:** keep Postgres as the system of record, add a
first-party `analytics_events` pipeline with server-side enrichment, build
rollups and dashboards in-repo (Chart.js is already installed), and use
daily/weekly digests plus threshold alerts rather than a noisy real-time feed.

---

## 2. What exists today (audit)

| Area | Current state | Gap |
| --- | --- | --- |
| Admin overview | `client/src/features/Dashboard/tabs/admin/AdminGeneral.jsx` shows counts for services, orders, users, revenue, verification backlog | No trends, no time comparison, no segmentation |
| Admin aggregates | `server/src/modules/admin/dashboard.services.js` computes totals, age groups, role mix, 30-day registrations, Stripe totals, popular categories, top services/providers | Not exposed as a coherent analytics product; some endpoints are unauthenticated/commented out |
| Finance/service stats | `server/src/modules/dashboard/*` with `analytics:view` permission on finance | Only totals; no funnel, cohort, or geography |
| Permission | `analytics:view` is already seeded (`permission_seed.js`) | No analytics module uses it |
| Identity data | `UserProfile.nationality`, `UserProfile.countryOfResidence`, `User.dob`, `UserProfile.dob` | No ISO normalisation, no visitor geography |
| Attribution | Legacy `ClientInvite` / `/join/:code` attribution was retired with the provider client-invite feature | No UTM, referrer, first-touch, or landing-page capture |
| Product behaviour | Service `views` counter incremented somewhere in service module | No pageviews, sessions, search, or scroll/dwell |
| Guided paths | Progress stored in `localStorage` only (`features/paths/pathProgress.js`) | Not measurable server-side; guests and users are invisible |
| Notifications | `Notification` model supports `isAdmin`, `type`, `metadata`; Resend email + BullMQ + cron exist | No scheduled digest or threshold alerting |
| Charts | `chart.js` + `react-chartjs-2` already in `client/package.json` | No analytics UI |
| Consent | Legal copy mentions consent but no CMP/consent record in code | Non-essential tracking would be non-compliant today |

**Implication:** most business events already exist as rows (`orders`,
`reviews`, `disputes`, `verification_requests`, `event_registrations`). The
missing layer is behavioural instrumentation + aggregation + presentation.

---

## 3. North Star and metric tree

### 3.1 North Star (recommended)

**Monthly Successful Relocation Journeys (MSRJ)** — distinct clients per month
who either:

- have a paid order reach `completed`, **or**
- complete a guided relocation path (all required steps), **or**
- receive a verified outcome recorded by a provider (document approved,
  appointment booked, etc. — once path progress is server-persisted).

Why this and not GMV: GMV can grow on a few large orders while the marketplace
is unhealthy. MSRJ measures the outcome the customer actually pays for and ties
the self-serve path product to the paid marketplace.

Alternative if the team prefers a simpler, revenue-first North Star:
**monthly completed paid orders** with GMV, dispute rate, and provider health as
guardrails. Decide once, write it in the metrics dictionary, and do not change
it for at least two quarters.

### 3.2 Metric tree

```
North Star: Monthly Successful Relocation Journeys
├── Demand
│   ├── Visitors / sessions / unique visitors
│   ├── New registrations (client, provider, invitee)
│   ├── Activated users (first meaningful action)
│   └── Qualified demand (service views, searches, quote requests)
├── Conversion
│   ├── Visit → signup
│   ├── Signup → profile complete
│   ├── Profile complete → first order
│   ├── Checkout start → paid
│   └── Paid → completed
├── Supply
│   ├── Active providers / live listings
│   ├── Time to first listing approval
│   ├── Acceptance rate, response time
│   ├── Fill rate (orders fulfilled / requests)
│   └── Provider retention and concentration
├── Revenue
│   ├── GMV, net revenue, take rate, AOV
│   ├── Refunds, failed payments, escrow, payouts
│   └── LTV, CAC, payback by channel/country
├── Quality & Trust
│   ├── Ratings, review rate
│   ├── Dispute and refund rate
│   ├── Verification pass rate
│   └── Support SLA
└── Retention
    ├── Client repeat rate (90d)
    ├── Cohort retention curves
    └── Provider churn by cohort
```

### 3.3 Guardrail metrics

Never report the North Star without these: dispute rate, refund rate, payment
failure rate, median provider response time, verification backlog age, and
share of GMV from the top 10 providers.

---

## 4. Priority metrics and definitions

Every metric below needs one definition, one owner, and one source of truth.
Put this table in a `docs/metrics-dictionary.md` and reference it from the
dashboard tooltips.

| Metric | Definition | Source |
| --- | --- | --- |
| Visitor | Distinct `anonymous_id` with ≥1 pageview in period; bots excluded | `analytics_sessions` |
| Session | 30-minute inactivity window | `analytics_sessions` |
| New registration | `User.createdAt` in period, not soft-deleted | `users` |
| Verified registration | `User.isVerified = true` | `users` |
| Activated client | First of: order created, path started, service enquiry sent | events + orders |
| Activated provider | First listing `approved`, or first order accepted | `services`, `orders` |
| Activation rate | Activated / registered in cohort, by D7 / D30 | rollup |
| Paid conversion | Paid orders / activated clients | `orders` |
| GMV | Sum of `Order.amount` in `active`, `pending_completion`, `completed` | `orders` |
| Net revenue | Platform take (define rate) minus refunds | `orders`, `payouts` |
| Take rate | Net revenue / GMV | derived |
| AOV | GMV / paid orders | derived |
| Repeat rate | Clients with ≥2 paid orders in 90 days / clients with ≥1 | `orders` |
| Dispute rate | Orders with an open dispute / paid orders | `disputes` |
| Time to first order | `first order createdAt − User.createdAt`, median | derived |
| Fill rate | Orders accepted / valid order requests | `orders` |
| Provider concentration | GMV from top 10 providers / GMV | derived |
| Corridor | `nationality → countryOfResidence` (or destination) pair | `user_profiles` |
| Visitor country | Coarse country from IP at request time (never raw IP) | request headers |
| Registration quality | Verified % × profile completeness % × (1 − duplicate/fraud rate) | derived |

**Naming rule:** `object_action`, snake_case, past tense for completed facts
(`order_completed`), present for intent (`checkout_started`).

---

## 5. Country and geography model (the explicit ask)

There are three different "countries" and mixing them produces wrong insights:

1. **Visitor country** — where the browser is when browsing. Captured from
   Cloudflare's `CF-IPCountry` header (preferred, no lookup cost, no raw IP
   storage) or MaxMind GeoLite2 as fallback. Store country + region only;
   discard city unless needed, and never store the raw IP.
2. **Nationality** — who the person is. Already captured on signup in
   `UserProfile.nationality` (currently a free-text/react-select country label).
   Normalise to ISO 3166-1 alpha-2 at write time.
3. **Country of residence** — where the person lives now, from
   `UserProfile.countryOfResidence`. This is the strongest demand signal for
   relocation intent.

The most valuable view is the **corridor matrix**: nationality × residence ×
destination (Germany, by default) with visitors, registrations, activation, and
paid conversion in each cell. It answers:

- Which nationalities are researching Germany but never register?
- Which residence countries produce high-value clients?
- Where do we have demand but no provider supply (whitespace)?
- Which languages/landing pages should we invest in?

**Data quality tasks before launch:**

- Migrate `nationality` and `countryOfResidence` to ISO alpha-2 codes; keep a
  display label. Backfill from existing rows where possible, flag unmapped.
- Add a `country` dimension to the analytics event table and to daily rollups.
- Resolve visitor country from the edge header; fall back to a GeoLite2 lookup;
  if neither is available, store `unknown` (do not guess).
- Provide a "country data coverage" widget: % of registrations with a valid
  nationality and residence code.

**Dashboard treatment:** choropleth map for visitors, ranked bar for
registrations by nationality, a corridor table with conversion, and a
"demand vs supply" heatmap by country/category.

---

## 6. Registration dynamics

Track registrations as a flow, not a count:

1. **Volume and momentum** — daily/weekly new users with WoW and MoM, split by
   role (`client`, `client_invite`, `service_provider_root`,
   `service_provider_rep`) and by source.
2. **Funnel** — `signup_started → signup_submitted → email_verified →
   profile_completed → verified → first_action → first_order`. Show absolute
   counts and step conversion.
3. **Quality** — verified %, profile completeness %, duplicate-email attempts,
   abandoned signups, provider verification rejection rate, spam/bot signals.
4. **Cohorts** — signup month × country (and × channel), with D7/D30/D90
   activation and retention. This is the single most useful table for judging
   whether growth is real.
5. **Attribution** — first-touch and last-touch UTM, referrer, landing page
   and path hand-off (`ga:pending-path`). Store the winning attribution on the
   user record at signup and keep the raw touch in events. Provider staff
   invitations use `/join/team/:token`; provider–client referral attribution
   (`ClientInvite`) is retired and historical rows remain read-only.
6. **Time-to-value** — median time from signup to profile complete, to first
   order, and to first completed order, by country and role.

**Instrumentation needed:** add `utm_*`, `referrer`, `landing_path`, and
`invite_code` columns or event props at signup; persist the pending path
selection server-side when the user registers (currently it lives only in
localStorage).

---

## 7. Event taxonomy and data model

### 7.1 Core events (v1)

**Traffic / acquisition**
`page_viewed`, `session_started`, `search_performed`, `filter_applied`,
`language_switched`, `cta_clicked`.

**Signup / activation**
`signup_started`, `signup_submitted`, `email_verified`, `profile_completed`,
`role_selected`, `path_selected`, `path_step_completed`, `path_completed`,
`onboarding_completed`.

**Marketplace demand**
`service_viewed`, `service_favorited`, `provider_profile_viewed`,
`enquiry_started`, `enquiry_sent`, `checkout_started`, `order_created`,
`order_paid`, `order_accepted`, `order_completed`, `order_cancelled`,
`review_submitted`, `dispute_opened`.

**Supply**
`provider_signup_started`, `provider_verification_submitted`,
`provider_verified`, `service_draft_created`, `service_submitted`,
`service_approved`, `service_rejected`, `service_paused`, `order_declined`,
`withdrawal_requested`.

**Content / events**
`event_viewed`, `event_registered` (signed-in and visitor),
`event_attended`, `post_viewed`, `comment_created`.

**Ops**
`payment_failed`, `refund_issued`, `notification_opened`, `support_ticket_created`.

### 7.2 Event envelope

```json
{
  "id": "uuid",
  "name": "order_completed",
  "occurred_at": "2026-12-04T09:31:00Z",
  "received_at": "2026-12-04T09:31:02Z",
  "anonymous_id": "uuid (consented cookie/localStorage)",
  "session_id": "uuid",
  "user_id": 1234,
  "role": "client",
  "country": "DE",
  "region": "BE",
  "locale": "de",
  "path": "/services/visa",
  "referrer": "https://google.com/",
  "utm": { "source": "google", "medium": "cpc", "campaign": "visa-de" },
  "device": "mobile",
  "props": { "order_id": 88, "service_id": 12, "amount_eur": 249 },
  "schema_version": 1
}
```

Rules: no PII in props (no names, emails, phone, documents), no raw IP, no
free-text user content, capped prop size, whitelisted event names.

### 7.3 Tables

```sql
-- append-only raw events
analytics_events (
  id bigserial primary key,
  name text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  anonymous_id uuid,
  session_id uuid,
  user_id integer,
  country char(2),
  region text,
  locale text,
  path text,
  referrer text,
  utm_source text, utm_medium text, utm_campaign text,
  device text,
  props jsonb not null default '{}',
  schema_version smallint not null default 1
);
create index on analytics_events (occurred_at);
create index on analytics_events (name, occurred_at);
create index on analytics_events (user_id, occurred_at);
create index on analytics_events (country, occurred_at);

-- sessions for traffic metrics
analytics_sessions (
  id uuid primary key,
  anonymous_id uuid not null,
  user_id integer,
  started_at timestamptz not null,
  ended_at timestamptz,
  entry_path text,
  exit_path text,
  country char(2),
  referrer text,
  utm jsonb,
  device text,
  pageviews integer default 0
);

-- nightly rollups (one row per day per dimension set)
analytics_daily_metrics (
  day date not null,
  metric text not null,
  dimension_key text not null default 'all',
  dimension_value text not null default 'all',
  value numeric not null,
  primary key (day, metric, dimension_key, dimension_value)
);
```

Retention: raw events 13 months, sessions 13 months, daily rollups kept
indefinitely, consent records 3 years, IPs never stored.

### 7.4 Collection path

- **Client beacon** → `POST /api/analytics/collect` using `navigator.sendBeacon`,
  with `keepalive`, gated on consent. Returns `204` immediately.
- **Server enrichment** on receipt: resolve `CF-IPCountry`, parse UA into
  device, normalise UTM, validate event name/props, attach `user_id` from the
  JWT when present.
- **Server-side domain events** emitted directly from services (order paid,
  order completed, provider verified, service approved) so ad blockers and
  client-side failures do not lose revenue-critical facts. These are the
  authoritative events; pageviews are best-effort.
- **Identity stitching:** on login/signup, merge the current `anonymous_id` and
  `session_id` into the user's event stream (no PII, just ID linkage).
- **Rollups:** nightly cron (existing `server/src/cron/` pattern or a BullMQ
  job) writes `analytics_daily_metrics`; dashboards read rollups first, raw
  events only for ad-hoc queries and recent hours.

---

## 8. Super Admin analytics area

Add a new route `/dashboard/analytics` (nav item, `analytics:view`, default
visible to `super_admin`; admin read-only optional), built in
`client/src/features/Dashboard/tabs/admin/` with Chart.js.

### Screen 1 — Executive overview

- North Star (current month, vs previous month, vs same month last year).
- Cards: visitors, new registrations, activated users, paid orders, GMV, net
  revenue, dispute rate, verification backlog.
- Sparklines for each card and a 30/90-day toggle.
- "What changed" strip: largest positive/negative metric movements vs the
  previous period.
- Guardrail row always visible.

### Screen 2 — Traffic & geography

- Visitors and sessions over time.
- World map by visitor country; top 15 countries with trend.
- Channel table: UTM source/medium, referrer, direct, invite.
- Landing pages and top entry paths.
- Device and language split.
- Toggle: visitors vs registrations vs paid orders by country (three layers on
  the same map to expose leaks).

### Screen 3 — Registrations & activation

- Registration funnel with absolute counts and conversion.
- New users by role and source, with WoW/MoM.
- Cohort heatmap: signup month × D7/D30/D90 activation and retention.
- Time-to-first-order distribution.
- Registration quality panel: verified %, profile completeness, duplicates,
  abandoned signups.
- Country/nationality breakdown and corridor matrix.

### Screen 4 — Marketplace & supply

- Active providers, live listings, listings pending review.
- Time to listing approval, acceptance rate, median response time.
- Fill rate and unfulfilled demand by category and country.
- Provider concentration (top 10 share of GMV).
- Provider cohort retention and churn risk list.
- Category × country coverage heatmap (demand vs supply).

### Screen 5 — Revenue & payments

- GMV, net revenue, take rate, AOV over time.
- Orders by status, refunds, failed payments, escrow, payouts.
- Revenue by category, country, provider.
- Payment failure reasons and recovery rate.
- LTV/CAC by channel and country (once attribution is stable).

### Screen 6 — Retention & cohorts

- Client cohort retention heatmap (week/month).
- Repeat purchase rate (90d) and repeat GMV share.
- Provider retention by cohort.
- Resurrection and churn segments.

### Screen 7 — Trust & operations

- Verification queue age and pass/reject rates.
- Disputes: open, aging, resolution time, refund rate.
- Review rate, average rating, low-rating services.
- Support ticket volume and response SLA.

### Screen 8 — Guided paths

- Path starts by profession/nationality/goal.
- Step completion and drop-off (needs server-side path persistence).
- Path completion → signup → paid conversion.
- Most/least completed steps, by country.

Cross-cutting: date-range picker with comparison, saved views, CSV export,
per-widget loading/error states, i18n keys for all labels (repo requires
`i18n:check` to pass), and responsive layouts.

---

## 9. Alerting and reporting cadence

Do not ship a firehose. Three layers with different jobs:

### Real-time / threshold alerts (minutes)

Delivered in-app (`Notification` with `isAdmin`) and optionally Slack/email.
Only for things that need action now:

- Payment failure rate above baseline for 15 min.
- Checkout or signup error spike (5xx rate, event drop > 50%).
- Zero orders or zero signups in a usually-active window (data-pipeline or
  product outage).
- Dispute opened on a high-value order.
- Verification backlog age > SLA (e.g. 48h).
- Traffic spike consistent with bot activity.

Each alert needs an owner, a runbook link, and a cooldown to prevent fatigue.
Start with 6–8 alerts; add only after the baseline is trusted.

### Daily pulse (08:00 CET, email + in-app)

10 numbers, 30-second read, with yesterday vs 7-day average:

- Visitors, new registrations, activated users.
- Paid orders, GMV, net revenue.
- Failed payments, new disputes, verification backlog.
- One "anomaly of the day" and one recommended action.

### Weekly business review (Monday 09:00 CET)

- WoW growth for North Star, GMV, registrations, activation.
- Funnel conversion changes and the biggest drop-off.
- Top corridors and top channels with conversion.
- Supply gaps and provider health.
- Cohort movement and retention.
- Three decisions/actions for the week.

### Monthly pack (first business day)

- North Star trend and progress vs target.
- GMV, revenue, take rate, AOV, LTV/CAC by channel/country.
- Retention cohorts and repeat rate.
- Marketplace liquidity, fill rate, concentration.
- Country mix and corridor expansion opportunities.
- Data-quality score and instrumentation coverage.

### Quarterly deep dive

- Cohort retention and churn drivers.
- Attribution model review (first vs last vs multi-touch).
- Pricing/take-rate analysis.
- Corridor expansion and supply investment cases.
- Experiment results and forecast.

**Preferences:** each super admin can choose channels and frequency;
defaults on for daily/weekly, off for real-time unless on-call. Every digest
links to the relevant dashboard with the date range pre-applied.

---

## 10. 2026 analytics trends relevant to this business

These are the trends worth adopting now; ignore the rest.

1. **Server-side / first-party tracking is the baseline.** Browser-only
   tracking loses a material share of events to ad blockers, privacy modes, and
   cookie restrictions. For a relocation business with high-value conversions,
   emit revenue-critical events server-side (order paid/completed) and treat
   client beacons as best-effort. This also improves GDPR posture because the
   server controls what is stored.
2. **Privacy-first, cookieless measurement.** EU enforcement (GDPR + TDDDG
   §25) makes consent a product requirement, not a footer. Prefer aggregate,
   anonymised measurement by default, store no raw IP, and keep a consent
   record. Plausible/Matomo/PostHog-EU are the common alternatives; a
   first-party Postgres pipeline is viable at this scale and avoids a new
   processor.
3. **Consent Mode v2/v3 and consent propagation.** If Google Ads/Meta are used,
   propagate consent signals server-side so conversion modelling does not
   silently break. Keep marketing tags out of the core analytics path.
4. **North Star + metric tree, not vanity dashboards.** The mature pattern is a
   small set of decision-linked metrics with guardrails and a written
   definition, not 40 charts. This plan follows that.
5. **Activation and time-to-value as the leading indicators.** Marketplace
   benchmarks consistently show users who complete a first meaningful action
   within 7 days retain at multiples of those who only browse. Instrument
   activation explicitly and report it weekly.
6. **Supply-side and liquidity analytics.** Two-sided marketplaces increasingly
   track fill rate, acceptance rate, time-to-first-transaction, and supplier
   concentration alongside demand. A healthy GMV number can hide supply decay.
7. **Cohort retention as the primary growth lens.** Channel-level CAC without
   cohort retention is misleading. Report signup-month cohorts by country and
   channel, and judge acquisition on D30/D90 retained value.
8. **Warehouse-native / semantic layer.** Keep raw events and modelled metrics
   separate (events → rollups → metric definitions) so dashboards and ad-hoc
   queries agree. At this scale Postgres + materialised views is enough; a
   dedicated warehouse can wait.
9. **AI-assisted analysis and anomaly detection.** LLM natural-language
   querying over a governed metric layer, and statistical anomaly detection on
   key series, are becoming standard. Start with simple z-score/EWMA alerts;
   add NL querying only after the metric definitions are clean.
10. **Incrementality over last-click.** As privacy limits tracking, mature teams
    move from last-click attribution to geo holdouts, incrementality tests, and
    marketing-mix modelling. Not phase 1, but design the event data so it is
    possible later.
11. **Embedded analytics for supply.** Provider-facing mini-dashboards (views,
    enquiries, conversion, earnings) improve supply retention. Reuse the same
    rollups later; do not build a second pipeline.
12. **Data quality and event governance.** Schema versioning, event registry,
    validation, and bot filtering are now table stakes; bad events are worse
    than no events. Budget for this explicitly.

Relocation-specific trends worth borrowing: **corridor analytics**
(nationality × destination), **document-funnel drop-off** (the step where
relocation journeys die), **time-to-settle**, **trust/verification conversion**,
and **lead quality scoring** (which enquiries become paid, not just how many).

---

## 11. Architecture options

### Option A — First-party pipeline in Postgres (recommended)

- New `server/src/modules/analytics/` (routes, controllers, services,
  repository, validators, swagger).
- `POST /api/analytics/collect` (public, rate-limited, consent-aware, `204`).
- `GET /api/analytics/overview|traffic|registrations|marketplace|revenue|
  retention|operations|paths` (super admin, `analytics:view`).
- Nightly rollup job in `server/src/cron/` plus optional BullMQ queue.
- Dashboards with existing Chart.js.
- Pros: one database, full control, no new processor/DPA, cheapest, GDPR
  friendly, joins directly to orders/users. Cons: you build and maintain the
  pipeline; no session replay/feature flags.

### Option B — Product analytics SaaS (PostHog EU / Plausible / Matomo)

- Fastest to first chart, built-in funnels/cohorts/session replay.
- Cons: second source of truth, cost at volume, another DPA, double-counting
  risk, less control over business-metric joins.

### Recommendation

**Option A for business metrics and the Super Admin dashboards**, because the
value is in joining behaviour to orders, providers, and countries that already
live in Postgres. If session replay or experimentation becomes a near-term
need, add PostHog EU later as a *behavioural* tool while Postgres remains the
system of record for all reported numbers. Never report the same KPI from two
systems.

---

## 12. Privacy and compliance (Germany/EU)

- **Legal basis:** consent for non-essential cookies/tracking (TDDDG §25);
  legitimate interest only for strictly necessary, aggregate, anonymised
  security/ops metrics. Confirm with counsel before launch.
- **Data minimisation:** no raw IP storage; geolocate at the edge and keep
  country/region. No names, emails, phone numbers, documents, or free-text in
  event props. Hash or drop anything that could re-identify.
- **Consent:** banner/CMP with accept/reject, granular categories, persistent
  record of consent version and timestamp, easy withdrawal. Analytics must not
  fire before consent where required.
- **Retention:** raw events 13 months, sessions 13 months, aggregates
  indefinitely, consent records 3 years. Automated purge job.
- **Processors:** if any third party is added, update the privacy policy
  processor list and sign a DPA. The current legal copy contains placeholders
  (`[Processor names and purposes]`) that must be filled before launch.
- **Access:** analytics endpoints restricted to `super_admin` (and optionally
  `admin` read-only); all exports logged; no PII in exports.
- **DSAR support:** be able to delete/anonymise a user's events by `user_id`
  and document the process.

---

## 13. Phased delivery plan

### Phase 0 — Foundations (week 1–2)

- Write `docs/metrics-dictionary.md`; lock North Star and guardrails.
- Legal review of consent + retention; choose CMP approach.
- Define event registry and envelope; add `schema_version`.
- Add tables and indexes; migration script follows the existing idempotent
  pattern in `server/src/database/migrations/`.
- Add `POST /api/analytics/collect` with validation, rate limiting, consent
  check, bot filtering, geo enrichment, and `204`.
- Backfill historical users/orders/services into daily rollups so dashboards
  are not empty on day one.
- Acceptance: events land with country and no PII; a test user can be deleted
  from the stream; rollups match raw counts for a sample day.

### Phase 1 — Core visibility (week 3–5)

- Instrument pageviews, sessions, signup funnel, checkout/order funnel, UTM and
  invite attribution.
- Build Executive Overview, Traffic & Geography, Registrations & Activation.
- Add `GET` endpoints backed by rollups; enforce `analytics:view`.
- Daily pulse digest (cron + Resend + in-app notification).
- Acceptance: Super Admin can answer "who visited from where, how many
  registered, and where they dropped off" for any 30/90-day range; daily digest
  arrives at 08:00 CET; numbers reconcile with existing admin counts.

### Phase 2 — Marketplace, retention, alerts (week 6–8)

- Persist guided-path progress server-side (replace localStorage-only) and
  emit step events.
- Supply metrics, cohorts/retention, provider scorecards, corridor matrix.
- Weekly business review automation and 6–8 threshold alerts with runbooks.
- CSV export, saved views, comparison periods.
- Acceptance: weekly digest sent; alerts fire on synthetic test data; path
  funnel visible end-to-end; cohort retention matches a manual SQL check.

### Phase 3 — Advanced (quarter 2)

- Attribution (first/last/multi-touch) and LTV/CAC by channel/country.
- Experiment analysis (A/B) and feature-flag-aware reporting.
- Anomaly detection and forecasting; optional NL query over the metric layer.
- Provider-facing embedded mini-analytics.
- Acceptance: attribution documented and reproducible; LTV/CAC reviewed
  monthly; provider dashboards live for a pilot cohort.

**Effort guide:** Phase 0 ~1.5 engineer-weeks + legal; Phase 1 ~3 engineer-weeks
+ design; Phase 2 ~3 engineer-weeks; Phase 3 ~4–6 engineer-weeks. One
full-stack engineer plus part-time design/legal is realistic.

---

## 14. Acceptance criteria for the whole initiative

1. A Super Admin can see, for any date range: visitors by country, registrations
   by nationality/residence, activation and conversion funnels, GMV and
   retention — all from one consistent metric layer.
2. Every reported metric matches its written definition and reconciles with the
   transactional tables (within a documented tolerance).
3. Revenue-critical events are server-side and survive ad blockers.
4. No raw IP, email, name, phone, or document content exists in analytics data.
5. Consent is recorded, withdrawal is honoured, and retention/purge jobs run.
6. Daily, weekly, and monthly reports arrive on schedule with working dashboard
   links; alerts have owners and runbooks.
7. Dashboards pass `npm run i18n:check`, `npx eslint src`, `npm run build`, and
   the Playwright suite, per repo policy.

---

## 15. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Vanity metrics / dashboard sprawl | Metric tree + dictionary; every widget must map to a decision |
| Double counting (client + server events) | Server event is authoritative; client duplicates deduped by event id |
| Consent blocks data / legal ambiguity | Consent-aware collection, aggregate fallback, legal review in Phase 0 |
| Free-text country fields | ISO normalisation + backfill + coverage widget |
| Path data trapped in localStorage | Persist server-side in Phase 2; emit step events |
| Alert fatigue | Start with few, high-signal alerts; cooldowns and owners |
| Performance impact on Postgres | Append-only writes, nightly rollups, indexes, retention purge, read from rollups |
| Provider privacy concerns | Aggregate provider-facing metrics only; no client PII |

---

## 16. Immediate next decisions

1. Confirm the North Star (MSRJ vs completed paid orders).
2. Confirm build-vs-buy (recommended: first-party Postgres, add PostHog EU only
   if session replay becomes necessary).
3. Approve the consent/CMP approach and retention windows.
4. Assign an owner for the metrics dictionary and one for the pipeline.
5. Pick the first three Super Admin questions the dashboards must answer, and
   ship only those in Phase 1.
