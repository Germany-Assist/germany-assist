import { PLATFORM_FEE_RATE } from "../configs/serverConfig.js";

/**
 * Older dev/test fixtures stored order amounts in euros. Real Stripe orders
 * store integer cents. Keep this conversion in one place.
 */
export function orderAmountCents(order) {
  const amount = Number(order?.amount) || 0;
  const paymentIntentId = String(order?.stripePaymentIntentId || "");
  if (/^pi_(dev|test)_/.test(paymentIntentId)) {
    return Math.round(amount * 100);
  }
  return Math.round(amount);
}

export function splitPayout(grossCents, rate = PLATFORM_FEE_RATE) {
  const gross = Math.max(Math.round(Number(grossCents) || 0), 0);
  const feeRate = Number.isFinite(Number(rate))
    ? Math.min(Math.max(Number(rate), 0), 1)
    : 0.2;
  const net = Math.round(gross * (1 - feeRate));
  return { gross, fee: gross - net, net };
}

const moneyUtil = { orderAmountCents, splitPayout };
export default moneyUtil;
