import assert from "node:assert/strict";
import { assertFilesExist, readText } from "../lib/checkUtils.mjs";

/**
 * Payments checks: multi-currency acceptance must keep the EUR ledger
 * authoritative, store what the client actually paid, and fail closed when a
 * charge cannot be reconciled to a EUR amount.
 */
export const paymentsChecks = {
  async "multi-currency-ledger-integrity"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/configs/constants.js",
        "server/src/utils/stripe.util.js",
        "server/src/modules/order/order.services.js",
        "server/src/jobs/processors/stripe.processor.js",
        "server/src/database/models/order.js",
        "server/src/database/migrations/versions/0019_order_presentment_columns.js",
        "server/tests/utils/stripeCurrency.test.js",
        "server/tests/routes/orderPresentment.e2e.test.js",
        "server/tests/migrations/orderPresentmentMigration.test.js",
      ],
      "multi-currency payments files",
    );

    const constants = readText(repoRoot, "server/src/configs/constants.js");
    for (const code of ["eur", "usd", "gbp", "pln", "chf"]) {
      assert.match(
        constants,
        new RegExp(`"${code}"`),
        `presentment currency ${code} must be allowlisted`,
      );
    }
    assert.match(constants, /SUPPORTED_PRESENTMENT_CURRENCIES/);
    for (const event of [
      "transfer.created",
      "transfer.reversed",
      "payout.paid",
      "payout.failed",
      "account.updated",
    ]) {
      assert.match(
        constants,
        new RegExp(`"${event.replace(".", "\\.")}"`),
        `staging webhook event ${event} must be wired`,
      );
    }

    const stripeUtil = readText(repoRoot, "server/src/utils/stripe.util.js");
    assert.match(
      stripeUtil,
      /normalizePresentmentCurrency/,
      "stripe util must normalize/validate the presentment currency",
    );
    assert.match(
      stripeUtil,
      /Unsupported presentment currency/,
      "unsupported currencies must be rejected before any Stripe call",
    );
    assert.match(
      stripeUtil,
      /currency:\s*presentmentCurrency/,
      "the PaymentIntent must carry the validated presentment currency",
    );

    const orderServices = readText(
      repoRoot,
      "server/src/modules/order/order.services.js",
    );
    assert.match(
      orderServices,
      /req\.query\.currency/,
      "checkout must accept an optional currency parameter",
    );
    assert.match(
      orderServices,
      /currency:\s*checkout\.presentmentCurrency/,
      "checkout must pass the presentment currency to createPaymentIntent",
    );
    assert.match(
      orderServices,
      /checkout\.presentmentCurrency\s*!==\s*"eur"\s*&&\s*checkout\.creditApplied\s*>\s*0/,
      "platform credit must not be combined with a non-EUR checkout",
    );

    const processor = readText(
      repoRoot,
      "server/src/jobs/processors/stripe.processor.js",
    );
    assert.match(
      processor,
      /presentmentAmount:/,
      "the webhook must store the presentment amount on the order",
    );
    assert.match(
      processor,
      /presentmentCurrency/,
      "the webhook must store the presentment currency on the order",
    );
    assert.match(
      processor,
      /cashCents:\s*cashCentsEur/,
      "the ledger must book the EUR cash amount, never presentment cents",
    );
    assert.match(
      processor,
      /presentment_currency_unverified/,
      "a non-EUR charge without a EUR order amount must be refunded",
    );
    assert.match(
      processor,
      /currency_mismatch/,
      "a non-EUR charge with platform credit must fail closed",
    );
    for (const eventConstant of [
      "TRANSFER_CREATED",
      "TRANSFER_REVERSED",
      "PAYOUT_PAID",
      "PAYOUT_FAILED",
      "ACCOUNT_UPDATED",
    ]) {
      assert.match(
        processor,
        new RegExp(`STRIPE_EVENTS\\.${eventConstant}`),
        `the processor must acknowledge ${eventConstant}`,
      );
    }

    const orderModel = readText(
      repoRoot,
      "server/src/database/models/order.js",
    );
    assert.match(orderModel, /presentmentAmount/);
    assert.match(orderModel, /presentmentCurrency/);

    const migration = readText(
      repoRoot,
      "server/src/database/migrations/versions/0019_order_presentment_columns.js",
    );
    assert.match(migration, /ADD COLUMN IF NOT EXISTS presentment_amount/);
    assert.match(migration, /ADD COLUMN IF NOT EXISTS presentment_currency/);
    assert.match(
      migration,
      /pi_\(dev\|test\)_/,
      "the backfill must normalise legacy euro-stored fixtures",
    );
  },
};
