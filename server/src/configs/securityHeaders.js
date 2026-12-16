import { NODE_ENV } from "./serverConfig.js";

/**
 * Helmet/CSP configuration used by app.js and the header regression tests.
 *
 * - No `'unsafe-inline'`/`'unsafe-eval'` in script-src: the pre-paint scripts
 *   in client/index.html live in the same-origin /theme-init.js.
 * - Google sign-in opens a popup; `same-origin-allow-popups` keeps the opener
 *   relationship needed by Google Identity Services while still isolating
 *   cross-origin openers.
 * - HSTS is owned by nginx in staging/production; Helmet must not emit a second
 *   policy. `upgrade-insecure-requests` is enabled only for the HTTPS
 *   deployments so local dev/test over plain HTTP keeps working.
 * - Stripe, Google OAuth/Identity (including the Google Identity Services
 *   stylesheet) and Google Fonts hosts stay allowed.
 */
export const COOP_POLICY = "same-origin-allow-popups";

export function buildHelmetOptions(env = NODE_ENV) {
  const isHttpsDeployment = env === "production" || env === "staging";
  return {
    strictTransportSecurity: false,
    crossOriginOpenerPolicy: { policy: COOP_POLICY },
    crossOriginResourcePolicy: { policy: "same-origin" },
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": isHttpsDeployment ? [] : null,
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
          "https://accounts.google.com",
        ],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        scriptSrc: [
          "'self'",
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
        // Provider/event images may be stored as external https URLs.
        imgSrc: ["'self'", "data:", "blob:", "https:"],
      },
    },
  };
}

export default buildHelmetOptions;
