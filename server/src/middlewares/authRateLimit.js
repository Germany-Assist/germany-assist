import jwt from "jsonwebtoken";
import {
  createRateLimitMiddleware,
  envBool,
  envInt,
  envSeconds,
  normalizeAccountIdentifier,
} from "./rateLimit.js";

/**
 * Redis-backed (with bounded in-memory fallback) rate limits for
 * authentication-sensitive endpoints.
 *
 * Defaults (all overridable through env; windows are in seconds):
 *   login                 IP 30 / 15m, account 10 / 15m
 *   login/2fa             IP 10 / 15m, account 10 / 15m
 *   refresh-token         IP 120 / 15m, account(token) 120 / 15m
 *   password-reset        IP 5 / 15m, account(email) 5 / 15m
 *   password-reset/confirm IP 5 / 15m, account(token/email) 5 / 15m
 *   verify-reset-code     IP 5 / 15m, account(code/email) 5 / 15m
 *   resendVerificationEmail IP 5 / 15m, account(email) 5 / 15m
 *   verifyAccount         IP 10 / 15m, account(email/token) 10 / 15m
 *   check-email           IP 30 / 15m, account(email) 30 / 15m
 *   google/signin         IP 30 / 15m
 *   signup (POST /api/user/) IP 10 / hour
 *
 * Environment variable names follow the pattern below:
 *   AUTH_RATE_LIMIT_ENABLED=false            (emergency kill switch)
 *   AUTH_RL_<ACTION>_LIMIT / AUTH_RL_<ACTION>_WINDOW_SECONDS
 *   AUTH_RL_LOGIN_IP_LIMIT / AUTH_RL_LOGIN_ACCOUNT_LIMIT
 *   AUTH_RL_2FA_IP_LIMIT / AUTH_RL_2FA_ACCOUNT_LIMIT
 *   AUTH_RL_PASSWORD_RESET_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_RESET_CONFIRM_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_VERIFY_RESET_CODE_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_RESEND_VERIFICATION_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_REFRESH_TOKEN_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_VERIFY_ACCOUNT_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_CHECK_EMAIL_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_GOOGLE_SIGNIN_LIMIT / _WINDOW_SECONDS
 *   AUTH_RL_SIGNUP_LIMIT / _WINDOW_SECONDS
 */

const authEnabled = () => envBool("AUTH_RATE_LIMIT_ENABLED", true);

function rule(scope, limitVar, defaultLimit, windowVar, defaultWindowSeconds) {
  return {
    scope,
    limit: () => envInt(limitVar, defaultLimit),
    windowMs: () => envSeconds(windowVar, defaultWindowSeconds) * 1000,
  };
}

const emailOf = (req) => {
  const value = normalizeAccountIdentifier(
    req.body?.email || req.body?.identifier || req.body?.username,
  );
  return value || null;
};

const tokenOrEmail = (...keys) => (req) => {
  const email = emailOf(req);
  if (email) return email;
  for (const key of keys) {
    const value = req.body?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return null;
};

const challengeAccount = (req) => {
  const email = emailOf(req);
  if (email) return email;
  const challengeToken = req.body?.challengeToken;
  if (!challengeToken) return null;
  try {
    const decoded = jwt.decode(challengeToken);
    if (decoded?.id !== undefined && decoded?.id !== null) {
      return `user:${decoded.id}`;
    }
  } catch {
    // Malformed tokens fall through to a digest of the token itself.
  }
  return `challenge:${String(challengeToken).trim()}`;
};

export const loginRateLimit = createRateLimitMiddleware({
  action: "login",
  message: "Too many login attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_LOGIN_IP_LIMIT",
      30,
      "AUTH_RL_LOGIN_IP_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_LOGIN_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_LOGIN_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: emailOf,
});

export const twoFactorRateLimit = createRateLimitMiddleware({
  action: "login_2fa",
  message: "Too many verification attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_2FA_IP_LIMIT",
      10,
      "AUTH_RL_2FA_IP_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_2FA_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_2FA_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: challengeAccount,
});

export const refreshTokenRateLimit = createRateLimitMiddleware({
  action: "refresh_token",
  message: "Too many token refresh attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_REFRESH_TOKEN_LIMIT",
      120,
      "AUTH_RL_REFRESH_TOKEN_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_REFRESH_TOKEN_LIMIT",
      120,
      "AUTH_RL_REFRESH_TOKEN_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: (req) => {
    const token = req.cookies?.refreshToken;
    return token ? `token:${String(token).trim()}` : null;
  },
});

export const passwordResetRateLimit = createRateLimitMiddleware({
  action: "password_reset",
  message: "Too many password reset requests. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_PASSWORD_RESET_LIMIT",
      5,
      "AUTH_RL_PASSWORD_RESET_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_PASSWORD_RESET_LIMIT",
      5,
      "AUTH_RL_PASSWORD_RESET_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: emailOf,
});

export const passwordResetConfirmRateLimit = createRateLimitMiddleware({
  action: "password_reset_confirm",
  message: "Too many password reset attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_RESET_CONFIRM_LIMIT",
      5,
      "AUTH_RL_RESET_CONFIRM_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_RESET_CONFIRM_LIMIT",
      5,
      "AUTH_RL_RESET_CONFIRM_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: tokenOrEmail("token"),
});

export const verifyResetCodeRateLimit = createRateLimitMiddleware({
  action: "verify_reset_code",
  message: "Too many verification attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_VERIFY_RESET_CODE_LIMIT",
      5,
      "AUTH_RL_VERIFY_RESET_CODE_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_VERIFY_RESET_CODE_LIMIT",
      5,
      "AUTH_RL_VERIFY_RESET_CODE_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: tokenOrEmail("code", "token"),
});

export const resendVerificationRateLimit = createRateLimitMiddleware({
  action: "resend_verification",
  message: "Too many verification email requests. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_RESEND_VERIFICATION_LIMIT",
      5,
      "AUTH_RL_RESEND_VERIFICATION_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_RESEND_VERIFICATION_LIMIT",
      5,
      "AUTH_RL_RESEND_VERIFICATION_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: emailOf,
});

export const verifyAccountRateLimit = createRateLimitMiddleware({
  action: "verify_account",
  message: "Too many account verification attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_VERIFY_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_VERIFY_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_VERIFY_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_VERIFY_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: tokenOrEmail("token"),
});

export const checkEmailRateLimit = createRateLimitMiddleware({
  action: "check_email",
  message: "Too many requests. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_CHECK_EMAIL_LIMIT",
      30,
      "AUTH_RL_CHECK_EMAIL_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_CHECK_EMAIL_LIMIT",
      30,
      "AUTH_RL_CHECK_EMAIL_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: emailOf,
});

export const googleSigninRateLimit = createRateLimitMiddleware({
  action: "google_signin",
  message: "Too many sign-in attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_GOOGLE_SIGNIN_LIMIT",
      30,
      "AUTH_RL_GOOGLE_SIGNIN_WINDOW_SECONDS",
      900,
    ),
  ],
});

export const googleRetrieveRateLimit = createRateLimitMiddleware({
  action: "google_retrieve_info",
  message: "Too many sign-in attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_GOOGLE_RETRIEVE_LIMIT",
      60,
      "AUTH_RL_GOOGLE_RETRIEVE_WINDOW_SECONDS",
      900,
    ),
  ],
});

export const verifyAccountLinkRateLimit = createRateLimitMiddleware({
  action: "verify_account_link",
  message: "Too many verification attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_VERIFY_LINK_LIMIT",
      60,
      "AUTH_RL_VERIFY_LINK_WINDOW_SECONDS",
      900,
    ),
  ],
});

export const changePasswordRateLimit = createRateLimitMiddleware({
  action: "change_password",
  message: "Too many password change attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_CHANGE_PASSWORD_IP_LIMIT",
      30,
      "AUTH_RL_CHANGE_PASSWORD_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_CHANGE_PASSWORD_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_CHANGE_PASSWORD_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: (req) =>
    req.auth?.id !== undefined && req.auth?.id !== null
      ? `user:${req.auth.id}`
      : null,
});

// First-time password setup for passwordless (Google-only) accounts. Both
// routes are authenticated, so the per-user scope keys on the JWT user id and
// every key is stored as a SHA-256 digest (see rateLimit.js).
const setupAccount = (req) =>
  req.auth?.id !== undefined && req.auth?.id !== null
    ? `user:${req.auth.id}`
    : null;

export const passwordSetupCodeRateLimit = createRateLimitMiddleware({
  action: "password_setup_code",
  message: "Too many password setup code requests. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_PASSWORD_SETUP_CODE_IP_LIMIT",
      10,
      "AUTH_RL_PASSWORD_SETUP_CODE_IP_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_PASSWORD_SETUP_CODE_ACCOUNT_LIMIT",
      5,
      "AUTH_RL_PASSWORD_SETUP_CODE_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: setupAccount,
});

export const passwordSetupSubmitRateLimit = createRateLimitMiddleware({
  action: "password_setup_submit",
  message: "Too many password setup attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_PASSWORD_SETUP_SUBMIT_IP_LIMIT",
      10,
      "AUTH_RL_PASSWORD_SETUP_SUBMIT_IP_WINDOW_SECONDS",
      900,
    ),
    rule(
      "account",
      "AUTH_RL_PASSWORD_SETUP_SUBMIT_ACCOUNT_LIMIT",
      10,
      "AUTH_RL_PASSWORD_SETUP_SUBMIT_ACCOUNT_WINDOW_SECONDS",
      900,
    ),
  ],
  resolveAccount: setupAccount,
});

export const signupRateLimit = createRateLimitMiddleware({
  action: "signup",
  message: "Too many signup attempts. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_SIGNUP_LIMIT",
      10,
      "AUTH_RL_SIGNUP_WINDOW_SECONDS",
      3600,
    ),
  ],
});

// Public affiliate referral/invite validation (ADR 0014). Codes are
// high-entropy, but the endpoints still get an IP-scoped limit so they cannot
// be abused for enumeration or scraping.
export const affiliatePublicRateLimit = createRateLimitMiddleware({
  action: "affiliate_public",
  message: "Too many requests. Please try again later.",
  enabled: authEnabled,
  rules: [
    rule(
      "ip",
      "AUTH_RL_AFFILIATE_PUBLIC_LIMIT",
      60,
      "AUTH_RL_AFFILIATE_PUBLIC_WINDOW_SECONDS",
      900,
    ),
  ],
});

const authRateLimit = {
  loginRateLimit,
  twoFactorRateLimit,
  refreshTokenRateLimit,
  passwordResetRateLimit,
  passwordResetConfirmRateLimit,
  verifyResetCodeRateLimit,
  resendVerificationRateLimit,
  verifyAccountRateLimit,
  checkEmailRateLimit,
  googleSigninRateLimit,
  googleRetrieveRateLimit,
  verifyAccountLinkRateLimit,
  changePasswordRateLimit,
  passwordSetupCodeRateLimit,
  passwordSetupSubmitRateLimit,
  signupRateLimit,
  affiliatePublicRateLimit,
};

export default authRateLimit;
