# Stripe test-mode payments runbook

This is the current staging flow for money, escrow, withdrawals and disputes.
All payments run in **Stripe test mode**. Never put live keys in the staging
environment.

## Environment

- Webhook endpoint: `https://germany-assist.com/payments/webhook`
- Server secrets: `STRIPE_SK`, `STRIPE_WEBHOOK_SECRET` (GitHub `production`
  environment, written to `/var/www/germany-assist/.env` on deploy)
- Browser key: `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`, baked into the client as
  `VITE_STRIPE_PUBLISHABLE_KEY`)
- Platform fee: `PLATFORM_FEE_RATE` (default `0.20`)
- Escrow fallback window: `ESCROW_HOLD_DAYS` (default `14`)

## Test accounts

Use the locally generated credentials printed by `npm run seed:test` in your
terminal, or supply your own local values with `DEV_SEED_PASSWORD` /
`DEV_SEED_PASSWORD_<ACCOUNT>` before seeding. Passwords are never stored in
this runbook or the repository, and deployed environments must not reuse local
demo credentials.

| Role | Email |
|---|---|
| Client | `client@germanyassist.dev` |
| Provider (Berlin) | `provider@germanyassist.dev` |
| Provider (Munich) | `provider2@germanyassist.dev` |
| Admin | `admin@germanyassist.dev` |
| Super admin | `druid@germanyassist.dev` |

Some services belong to the Munich provider (`relatedId 145`); use
`provider2@germanyassist.dev` for the CV / career services.

## Payment and escrow

1. Sign in as a client, open an approved service and complete checkout with
   `4242 4242 4242 4242`.
2. The signed `payment_intent.succeeded` webhook creates the order as
   `pending_acceptance` and starts the provider's 3-day acceptance window. The
   provider is notified and the order appears under **Orders → Pending**; free
   and fully credit-funded orders go through the same path without Stripe.
3. Sign in as the provider that owns the service and open **Orders**. Accept
   the order; it moves to `active`. Declining refunds the client and closes it.
4. Click **Deliver** on an active order. It moves to `pending_completion`.
5. Sign in as the client, open the order and click **Confirm delivery**. This
   marks the order `completed` and creates the provider payout:
   - gross = order amount
   - platform fee = 20%
   - net = 80% available to the provider
6. If the client never confirms, the cron releases the order after
   `ESCROW_HOLD_DAYS` unless a dispute is open.

Completed orders keep their title and `completed` order status in the provider
feed; the payout record is additional data (`payoutId`, `payoutStatus`,
`amountToPay`) on the same row rather than a replacement order type.

## Withdrawals

1. Provider → **Settings → Billing** saves a payout method (bank / IBAN).
2. Provider → **Finance → Withdraw** requests an amount (minimum €50). The
   server derives the destination from the saved payout method; the client
   cannot point a withdrawal at an arbitrary IBAN.
3. Admin → **Withdrawals**:
   - **Approve** moves `requested → processing`.
   - **Mark paid** moves it to `paid`; record the Stripe test payout reference.
   - **Reject** moves it to `failed` and returns the balance.
4. Paid withdrawals stay deducted from the provider's available balance, so
   the same money cannot be withdrawn twice.

> Current limitation: this is a test-mode finance workflow. The admin records
> the Stripe payout reference; it is not yet an automatic Stripe Connect
> transfer + payout. That is the next phase.

## Disputes and refunds

1. Client opens a dispute from an active or `pending_completion` order.
2. Provider can respond from **Disputes**.
3. Admin → **Disputes**:
   - **Mark in review**
   - **Resolve**
     - **Buyer wins** → Stripe refund (real test refund) and order `refunded`.
       Any pending payout is marked failed. This requires a real Stripe test
       PaymentIntent; seeded fixture orders cannot be refunded automatically.
     - **Provider wins** → escrow release and provider payout. Only available
       once the order is `pending_completion`.
     - **Cancelled** → the dispute closes and the order keeps its current
       status, so the client can still confirm or the cron can release it.
4. If a Stripe refund or escrow release fails, the dispute stays actionable
   (`in_review`) so an admin can retry. A refund is never issued without a
   recorded Stripe refund id.

## Verification commands

```bash
curl -fsS https://germany-assist.com/health
stripe listen --forward-to https://germany-assist.com/payments/webhook
```

Check recent events:

```sql
select id, type, status, created_at
from stripe_events
order by created_at desc
limit 10;
```

Check a released payout:

```sql
select id, order_id, amount, amount_to_pay, status
from payouts
order by created_at desc
limit 10;
```

## Remaining implementation work

- Stripe Connect onboarding for providers.
- Automatic `transfer` + `payout` when an admin pays a withdrawal.
- Stripe chargeback (`charge.dispute.*`) intake and evidence handling.
- A ledger/reconciliation view that matches Stripe balance transactions.
- Partial refunds and refund reversal after a payout has been paid.
