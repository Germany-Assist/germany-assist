import {
  STRIPE_MODE,
  STRIPE_PUBLISHABLE_KEY,
  STRIPE_SK,
  STRIPE_WEBHOOK_SECRET,
} from "../configs/serverConfig.js";
import {
  DEFAULT_PRESENTMENT_CURRENCY,
  SUPPORTED_PRESENTMENT_CURRENCIES,
} from "../configs/constants.js";
import Stripe from "stripe";
import { errorLogger, infoLogger } from "./loggers.js";

let stripe;

if (STRIPE_SK) {
  const keyMode = STRIPE_SK.startsWith("sk_live_") ? "live" : "test";
  if (keyMode !== STRIPE_MODE) {
    const message = `Stripe key mode (${keyMode}) does not match STRIPE_MODE (${STRIPE_MODE}).`;
    errorLogger(message);
    if (process.env.ALLOW_LIVE_STRIPE !== "true") {
      throw new Error(message);
    }
  }
  try {
    stripe = new Stripe(STRIPE_SK, {
      timeout: 20_000,
      maxNetworkRetries: 1,
    });
    if (keyMode === "live") {
      errorLogger("Stripe is configured with a LIVE secret key.");
    } else {
      infoLogger("Stripe is configured in test mode.");
    }
  } catch (error) {
    errorLogger("Failed to initialise Stripe:", error);
  }
} else {
  errorLogger("STRIPE_SK is not configured; payment endpoints will fail.");
}

export function isStripeConfigured() {
  return Boolean(stripe);
}

export function getStripe() {
  if (!stripe) {
    throw new Error("Stripe is not configured. Set STRIPE_SK.");
  }
  return stripe;
}

function stringifyMetadata(metadata = {}) {
  return Object.fromEntries(
    Object.entries(metadata)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)]),
  );
}

/**
 * Normalise a requested presentment currency to a supported lowercase ISO
 * code. Returns null for anything outside SUPPORTED_PRESENTMENT_CURRENCIES so
 * callers can reject it before any Stripe call is made.
 */
export function normalizePresentmentCurrency(value) {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_PRESENTMENT_CURRENCY;
  }
  const code = String(value).trim().toLowerCase();
  return SUPPORTED_PRESENTMENT_CURRENCIES.includes(code) ? code : null;
}

export async function createPaymentIntent({
  amount,
  currency = DEFAULT_PRESENTMENT_CURRENCY,
  metadata,
  idempotencyKey,
}) {
  const presentmentCurrency = normalizePresentmentCurrency(currency);
  if (!presentmentCurrency) {
    throw new Error(
      `Unsupported presentment currency: ${currency}. Supported: ${SUPPORTED_PRESENTMENT_CURRENCIES.join(", ")}`,
    );
  }
  const params = {
    amount: Math.round(Number(amount) * 100),
    currency: presentmentCurrency,
    metadata: stringifyMetadata(metadata),
    automatic_payment_methods: { enabled: true, allow_redirects: "never" },
  };
  const options = idempotencyKey ? { idempotencyKey } : undefined;
  return await getStripe().paymentIntents.create(params, options);
}

export async function createRefund({
  paymentIntentId,
  amount,
  reason = "requested_by_customer",
  metadata,
  idempotencyKey,
}) {
  const params = {
    payment_intent: paymentIntentId,
    reason,
    metadata: stringifyMetadata(metadata),
  };
  if (amount !== undefined && amount !== null) {
    params.amount = Math.round(Number(amount));
  }
  const options = idempotencyKey ? { idempotencyKey } : undefined;
  return await getStripe().refunds.create(params, options);
}

// verify Stripe webhook signature
export function verifyStripeWebhook(body, sig) {
  if (!stripe || !STRIPE_WEBHOOK_SECRET) return false;
  try {
    return stripe.webhooks.constructEvent(body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return false;
  }
}

const stripeUtils = {
  stripe,
  getStripe,
  isStripeConfigured,
  createPaymentIntent,
  createRefund,
  verifyStripeWebhook,
  normalizePresentmentCurrency,
  publishableKey: STRIPE_PUBLISHABLE_KEY,
};
export default stripeUtils;
