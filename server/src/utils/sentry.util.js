import * as Sentry from "@sentry/node";
import {
  pickSafeMetadata,
  sanitizeErrorMessage,
  scrubSentryEvent,
} from "./logSanitizer.js";

/**
 * Sentry options shared by runtime init and tests (which inject a mocked
 * transport). Request capture is disabled and events are scrubbed in
 * beforeSend so auth headers, cookies, bodies, tokens and IPs never leave the
 * process.
 */
export function buildSentryOptions(overrides = {}) {
  return {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    release: process.env.APP_COMMIT_SHA || undefined,
    sendDefaultPii: false,
    includeLocalVariables: false,
    maxBreadcrumbs: 20,
    integrations: [
      Sentry.requestDataIntegration({
        include: {
          cookies: false,
          data: false,
          headers: false,
          query_string: false,
          url: false,
          ip: false,
        },
      }),
    ],
    beforeSend(event) {
      return scrubSentryEvent(event);
    },
    ...overrides,
  };
}

Sentry.init(buildSentryOptions());

export const captureError = (error, context = {}) => {
  if (!process.env.SENTRY_DSN) return;

  let exception = error;
  let finalContext = context;

  if (
    typeof error === "string" &&
    context.extraArgs &&
    context.extraArgs[0] instanceof Error
  ) {
    exception = context.extraArgs[0];
    finalContext = { ...context, message: error };
  }

  if (!(exception instanceof Error)) {
    exception = new Error(sanitizeErrorMessage(exception));
  }

  // Only allowlisted scalar metadata is forwarded; raw objects/arrays never
  // become Sentry `extra` fields.
  const extra = pickSafeMetadata(finalContext.metadata, finalContext);

  Sentry.captureException(exception, {
    extra,
  });
};
