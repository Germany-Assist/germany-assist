import { NODE_ENV } from "./serverConfig.js";

/**
 * Helmet/CSP configuration used by app.js.
 *
 * CSP review (security hardening T8, 2026-12-16):
 * - `'unsafe-eval'` removed. The React/Vite production bundle has no runtime
 *   eval/new Function, `@stripe/stripe-js` (loaded from js.stripe.com) and
 *   Google Identity Services (`accounts.google.com/gsi/client`) do not require
 *   eval under this directive set, and analytics is first-party only. Keeping
 *   `'unsafe-inline'` in scriptSrc is still required because client/index.html
 *   ships two small inline bootstrap scripts (language direction + theme) to
 *   avoid a first-paint flash.
 * - Stripe (`js.stripe.com`, `hooks.stripe.com`, `api.stripe.com`), Google
 *   OAuth/Identity (`accounts.google.com`, `apis.google.com`) and Google Fonts
 *   hosts stay allowed.
 * - `upgrade-insecure-requests` is emitted only for production/staging, which
 *   are served behind nginx HTTPS. Local dev/test run on plain HTTP, so the
 *   directive is disabled there to avoid breaking assets/API calls.
 * - HSTS stays disabled in Helmet (`strictTransportSecurity: false`) because
 *   nginx owns the `Strict-Transport-Security` header for both environments.
 */
export function buildHelmetOptions(nodeEnv = NODE_ENV) {
  const isHttpsDeployment = nodeEnv === "production" || nodeEnv === "staging";

  return {
    strictTransportSecurity: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": isHttpsDeployment ? [] : null,
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://js.stripe.com",
          "https://accounts.google.com",
          "https://apis.google.com",
        ],
        frameSrc: [
          "'self'",
          "https://js.stripe.com",
          "https://hooks.stripe.com",
          "https://accounts.google.com",
        ],
        connectSrc: [
          "'self'",
          "https://api.stripe.com",
          "https://accounts.google.com",
          "https://restcountries.com",
        ],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
      },
    },
  };
}

export default buildHelmetOptions;
