import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  orderAmountCents,
  splitPayout,
} from "../../src/utils/money.util.js";

describe("money util", () => {
  it("splits a Stripe amount into platform fee and provider net", () => {
    assert.deepEqual(splitPayout(12900, 0.2), {
      gross: 12900,
      fee: 2580,
      net: 10320,
    });
    assert.deepEqual(splitPayout(8900, 0.2), {
      gross: 8900,
      fee: 1780,
      net: 7120,
    });
  });

  it("clamps the fee rate and rounds provider net", () => {
    assert.deepEqual(splitPayout(100, 2), { gross: 100, fee: 100, net: 0 });
    assert.deepEqual(splitPayout(100, -1), { gross: 100, fee: 0, net: 100 });
    assert.deepEqual(splitPayout(101, 0.2), {
      gross: 101,
      fee: 20,
      net: 81,
    });
  });

  it("normalises legacy dev and test fixtures stored in euros", () => {
    assert.equal(
      orderAmountCents({ amount: 129, stripePaymentIntentId: "pi_dev_123" }),
      12900,
    );
    assert.equal(
      orderAmountCents({ amount: 129, stripePaymentIntentId: "pi_test_123" }),
      12900,
    );
    assert.equal(
      orderAmountCents({ amount: 12900, stripePaymentIntentId: "pi_3abc" }),
      12900,
    );
  });

  it("never returns a negative payout", () => {
    assert.deepEqual(splitPayout(-100, 0.2), { gross: 0, fee: 0, net: 0 });
  });
});
