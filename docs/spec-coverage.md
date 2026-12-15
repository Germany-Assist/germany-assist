# Specification coverage — December 2026

This document records how the December 2026 handover specification maps to the
implementation, the product decisions taken, and the items that remain open.
It complements the audit that preceded the work; every "implemented" line is
covered by the API or browser suites unless noted.

## Decisions taken

| Topic | Decision |
| --- | --- |
| Client wallet | Internal ledger only. "Refunds & credit" is usable on future orders and cannot be withdrawn, so no e-money/stored-value licence is implied. |
| Escrow | Client is charged on purchase; provider has 3 days to accept. Declining or not answering refunds the card (when a real Stripe payment exists) and records a ledger credit. Stripe Connect is still out of scope. |
| Client verification | Passport/national ID plus a selfie, reviewed manually by an admin. No automated biometric matching. |
| Quality gates | Enforced on service creation and edits. Legacy approved categories without typed credentials keep working until the provider edits the listing. |
| Badges | All four performance badges are implemented from real order/chat metrics. Qualification badges are derived from approved credentials and awarded automatically, with a startup backfill; providers do not submit a separate badge request. |
| Files | 5 MB PDF/JPG/PNG allow-list for documents, evidence and chat attachments. Profile and feed images keep their image-only pipeline. OCR/document parsing was deferred. |

## Implemented

### Orders, money and trust

- 3-day provider **accept/decline** (`pending_acceptance`), with countdown,
  automatic cancellation and refund when the window expires.
- **Mutual cancellation**: client requests, provider agrees, money returns as
  credit.
- Order **completion deadline** from the variant's delivery time or the
  timeline end date, plus a 14-day review window anchored to delivery.
- **Enrollment guardrails**: capacity, registration deadline, archived cohort
  and duplicate enrollment are checked before payment and again in the webhook
  under a lock. A payment that cannot be enrolled is refunded automatically.
- **Client ledger** (`ledger_entries`) for payments, refunds, credit and credit
  used; balances and total spent are API-backed. Available credit is applied
  automatically at checkout before the card is charged.
- **Card refunds and credit refunds are separated.** A real card refund records
  a `refund_card` history entry; only internal refunds increase available
  credit, so a client is never refunded twice.
- **PDF invoices** generated on demand with a stable invoice number.
- Dispute refunds now fall back to ledger credit when no real Stripe payment is
  attached.

### Client experience

- `/onboarding` six-step questionnaire (background, objective, readiness,
  German, English, city) persisted on `user_profiles`; the client dashboard
  prompts until it is complete.
- `/dashboard/verification`: ID + selfie upload, status timeline, reviewer note,
  and a `identityVerified` user flag approved by an admin.
- `/dashboard/finance`: refunds/credit, total spent, signed transaction history,
  kind filter, invoice download.
- Dashboard topbar KPIs: credit, active orders, total spent.
- Order detail: acceptance/review deadlines, cancellation request, invoice.
- Completed orders send the client an in-app notification and email inviting a
  review, deep-linked to the service page review section. Reviews are allowed
  only for services ordered with a completed, cancelled or disputed order.

### Providers

- School account type, legal-entity fields (legal name, registration number,
  VAT ID, address), city/country/timezone.
- One category per category request; every category is a main category.
- Typed quality gates per category (`server/src/configs/qualityGates.js`) with
  credential selection in the Verification Centre.
- Badge catalogue and awards (`badges`, `provider_badges`), qualification
  badges derived automatically from approved credentials (with startup
  backfill, no separate badge submission), performance badges evaluated daily.
- Profile badge section, public badge chips, a service-page "Provided by"
  provider card with badge explanations, and a `me/profile` endpoint for
  editable private fields.
- Order accept/decline/cancel actions, delivery via POST, countdown and review
  dates.

### Communications and events

- Contact-info masking for chat, timeline posts/comments, dispute messages and
  event comments (email, phone, URLs, bare domains, obfuscated emails).
- Strict chat routing: general client→provider enquiries, order threads, and a
  shared timeline cohort thread. Arbitrary user-to-user DMs are blocked.
- Event capacity is capped at 1,000, recording is mandatory and publishable,
  and events have a comments-only thread (no live chat).

### Tests

- API E2E covers the new lifecycle: decline + ledger refund, timeline capacity,
  chat masking, provider own profile. Unit tests cover the masking rules.
- Browser E2E (desktop + mobile) passes 131/131 with 1 skipped.

## Still open

1. **Stripe Connect / segregated custody.** Funds settle to the platform Stripe
   balance and provider payouts are recorded manually. Legal copy should not
   claim a segregated account until Connect is implemented.
2. **Custom offers / price negotiation.** The `Variant.isOffer` flag remains
   unused; there is no offer lifecycle.
3. **Document parsing / OCR** (German, English, Arabic) is not implemented.
4. **Admin audit reader.** Audit rows are written but there is no read API/UI.
5. **Provider withdrawals** still require an admin to mark them paid; no Stripe
   transfer is executed.
6. **Cohort chat UI** opens the shared conversation in Messages instead of
   embedding a chat panel inside the timeline workspace.
7. **Chargeback/refund reconciliation** for `charge.refunded` and
   `charge.dispute.*` webhooks.
8. **Legacy client dashboard** and the newer provider dashboard still use two
   component systems; new client pages follow the legacy tab primitives.

## Operational notes

- Schema changes are applied by `server/src/bootstrap/startup.js` through
  `specMigrations.js` (idempotent) plus `sequelize.sync({ alter: true })`.
- The badge catalogue is upserted and qualification awards are backfilled at
  startup; performance evaluation runs daily at 03:00 and expiry is applied on
  the same run.
- Pending acceptances are expired every minute by `orderAcceptance.cron.js`.
