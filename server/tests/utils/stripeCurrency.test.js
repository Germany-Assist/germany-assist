import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import sinon from "sinon";
import stripeUtils, {
  createPaymentIntent,
  normalizePresentmentCurrency,
} from "../../src/utils/stripe.util.js";
import {
  DEFAULT_PRESENTMENT_CURRENCY,
  STRIPE_EVENTS,
  SUPPORTED_PRESENTMENT_CURRENCIES,
} from "../../src/configs/constants.js";

afterEach(() => {
  sinon.restore();
});

describe("presentment currency normalization", () => {
  it("defaults to eur when no currency is requested", () => {
    assert.equal(normalizePresentmentCurrency(undefined), "eur");
    assert.equal(normalizePresentmentCurrency(null), "eur");
    assert.equal(normalizePresentmentCurrency(""), "eur");
    assert.equal(DEFAULT_PRESENTMENT_CURRENCY, "eur");
  });

  it("normalizes case and whitespace for supported currencies", () => {
    assert.equal(normalizePresentmentCurrency("USD"), "usd");
    assert.equal(normalizePresentmentCurrency(" gbp "), "gbp");
    for (const code of SUPPORTED_PRESENTMENT_CURRENCIES) {
      assert.equal(normalizePresentmentCurrency(code), code);
    }
  });

  it("rejects unsupported or malformed currencies", () => {
    assert.equal(normalizePresentmentCurrency("xyz"), null);
    assert.equal(normalizePresentmentCurrency("eurr"), null);
    assert.equal(normalizePresentmentCurrency("usd;drop"), null);
    assert.equal(normalizePresentmentCurrency("u s d"), null);
    assert.equal(normalizePresentmentCurrency(123), null);
  });

  it("covers the staging test currencies", () => {
    for (const code of ["eur", "usd", "gbp", "pln", "chf"]) {
      assert.ok(
        SUPPORTED_PRESENTMENT_CURRENCIES.includes(code),
        `${code} must be supported`,
      );
    }
  });
});

describe("createPaymentIntent currency handling", () => {
  it("rejects an unsupported currency before any Stripe call", async () => {
    const createStub = sinon.stub(
      stripeUtils.stripe.paymentIntents,
      "create",
    );
    await assert.rejects(
      () => createPaymentIntent({ amount: 10, currency: "xyz" }),
      /Unsupported presentment currency/,
    );
    assert.equal(createStub.callCount, 0);
  });

  it("passes the requested presentment currency and cent amount to Stripe", async () => {
    const createStub = sinon
      .stub(stripeUtils.stripe.paymentIntents, "create")
      .resolves({ id: "pi_test_currency" });
    await createPaymentIntent({
      amount: 12.5,
      currency: "usd",
      metadata: { orderId: 7 },
    });
    assert.equal(createStub.callCount, 1);
    const params = createStub.firstCall.args[0];
    assert.equal(params.currency, "usd");
    assert.equal(params.amount, 1250);
    assert.deepEqual(params.metadata, { orderId: "7" });
  });

  it("defaults to eur when the currency is omitted", async () => {
    const createStub = sinon
      .stub(stripeUtils.stripe.paymentIntents, "create")
      .resolves({ id: "pi_test_default" });
    await createPaymentIntent({ amount: 5 });
    assert.equal(createStub.firstCall.args[0].currency, "eur");
    assert.equal(createStub.firstCall.args[0].amount, 500);
  });
});

describe("staging webhook event wiring", () => {
  it("lists the Connect/payout events for the staging endpoint", () => {
    assert.equal(STRIPE_EVENTS.TRANSFER_CREATED, "transfer.created");
    assert.equal(STRIPE_EVENTS.TRANSFER_REVERSED, "transfer.reversed");
    assert.equal(STRIPE_EVENTS.PAYOUT_PAID, "payout.paid");
    assert.equal(STRIPE_EVENTS.PAYOUT_FAILED, "payout.failed");
    assert.equal(STRIPE_EVENTS.ACCOUNT_UPDATED, "account.updated");
  });

  it("keeps the existing payment intent events unchanged", () => {
    assert.equal(STRIPE_EVENTS.PAYMENT_SUCCESS, "payment_intent.succeeded");
    assert.equal(STRIPE_EVENTS.PAYMENT_CREATED, "payment_intent.created");
    assert.equal(
      STRIPE_EVENTS.PAYMENT_FAILED,
      "payment_intent.payment_failed",
    );
    assert.equal(STRIPE_EVENTS.PAYMENT_CANCELED, "payment_intent.canceled");
  });
});
