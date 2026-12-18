import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Multi-currency acceptance (staging test environment): store what the client
 * actually paid at the card next to the EUR-denominated ledger amount.
 *
 * Columns on orders:
 * - presentment_amount: INTEGER cents in the presentment currency (what
 *   Stripe charged, i.e. PaymentIntent.amount). NULL when no card charge
 *   happened (free or fully credit-covered orders).
 * - presentment_currency: ISO code of the presentment currency
 *   (PaymentIntent.currency). The orders.currency column stays the
 *   EUR ledger currency.
 *
 * Numbered 0019 to avoid colliding with in-flight 0018 work; the runner
 * applies migrations in lexical order and only requires unique ids, so the
 * numbering gap is safe.
 *
 * Idempotent: ADD COLUMN IF NOT EXISTS plus a backfill that only touches rows
 * whose presentment columns are still NULL. Existing card-paid rows
 * (stripe_payment_intent_id LIKE 'pi\_%') are backfilled with their EUR
 * presentment, replicating orderAmountCents(): legacy pi_dev_/pi_test_
 * fixtures stored euros, real Stripe orders store cents. Free/credit orders
 * keep NULL presentment columns because no card presentment occurred.
 */
export default {
  id: "0019_order_presentment_columns",
  name: "add order presentment amount and currency columns",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      ALTER TABLE IF EXISTS orders
        ADD COLUMN IF NOT EXISTS presentment_amount INTEGER,
        ADD COLUMN IF NOT EXISTS presentment_currency VARCHAR(8)
    `);
    await sequelize.query(`
      UPDATE orders
         SET presentment_currency = COALESCE(currency, 'eur'),
             presentment_amount = (
               CASE
                 WHEN stripe_payment_intent_id ~ '^pi_(dev|test)_'
                   THEN ROUND(amount * 100)
                 ELSE ROUND(amount)
               END
             )::integer
       WHERE presentment_amount IS NULL
         AND stripe_payment_intent_id ~ '^pi_'
    `);
  },
};
