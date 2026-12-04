import ingestionService from "./ingestion.service.js";
import { CONSENT_VERSION } from "../analytics.constants.js";
import {
  validateCollectBody,
  validateConsentBody,
} from "./ingestion.validator.js";
import { errorLogger } from "../../../utils/loggers.js";

/**
 * Public ingestion controllers.
 *
 * Response contract:
 * - `POST /collect` answers `204 No Content` for every well-formed or
 *   malformed-but-harmless batch. Browsers send this with `sendBeacon`, so it
 *   must stay cheap and must never trigger a client-side retry storm. The only
 *   non-204 answers come from middleware: `429` (rate limited) and `413`
 *   (oversized body). Persistence failures are logged and still answered 204.
 * - `POST /consent` is a real user action, so bad input returns a `400` with
 *   a short list of field errors.
 *
 * Privacy: this layer never reads or forwards the raw IP or user agent into a
 * response; both stay inside the service where they are reduced to a country
 * header and a device class.
 */

const ok = (res, data, meta) =>
  res.json({ success: true, data, ...(meta ? { meta } : {}) });

/** Public runtime config for the client tracker. */
export async function configController(req, res) {
  return ok(res, {
    enabled: process.env.ANALYTICS_ENABLED !== "false",
    consentRequired: process.env.ANALYTICS_CONSENT_REQUIRED !== "false",
    version: CONSENT_VERSION,
    sampleRate: Number(process.env.ANALYTICS_SAMPLE_RATE || 1),
  });
}

/** Persist a consent decision. */
export async function consentController(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { ok: valid, errors } = validateConsentBody(body);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Invalid consent payload",
        errors,
      });
    }

    const data = await ingestionService.recordConsent(req, body);
    return ok(res, data);
  } catch (error) {
    return next(error);
  }
}

/** Accept a batch of browser events. Always 204 to keep sendBeacon cheap. */
export async function collectController(req, res) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { ok: valid } = validateCollectBody(body);

  // Invalid batches are dropped, not rejected: a 4xx would make the browser
  // retry and would leak validation detail to third-party scripts.
  if (!valid) {
    return res.status(204).end();
  }

  try {
    await ingestionService.recordClientEvents(req, body.events, {
      consent: body.consent || {},
      anonId: body.anonId,
      sessionId: body.sessionId,
    });
  } catch (error) {
    // recordClientEvents already swallows storage errors; this is a final net.
    errorLogger("analytics: collect controller failure", error);
  }

  return res.status(204).end();
}

export default { configController, consentController, collectController };
