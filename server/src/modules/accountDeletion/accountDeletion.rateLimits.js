import {
  createRateLimitMiddleware,
  envInt,
} from "../../middlewares/rateLimit.js";

const HOUR_MS = 60 * 60 * 1000;

function buildAccountDeletionLimiter({
  action,
  userEnv,
  ipEnv,
  defaultUserLimit,
  defaultIpLimit,
  message,
}) {
  return createRateLimitMiddleware({
    action,
    resolveAccount: (req) =>
      req.auth?.id ? `user:${req.auth.id}` : null,
    rules: [
      {
        scope: "account",
        limit: () => envInt(userEnv, defaultUserLimit),
        windowMs: HOUR_MS,
      },
      {
        scope: "ip",
        limit: () => envInt(ipEnv, defaultIpLimit),
        windowMs: HOUR_MS,
      },
    ],
    message,
  });
}

export const accountDeletionSubmitRateLimit = buildAccountDeletionLimiter({
  action: "account-deletion-submit",
  userEnv: "ACCOUNT_DELETION_SUBMIT_RATE_LIMIT_USER",
  ipEnv: "ACCOUNT_DELETION_SUBMIT_RATE_LIMIT_IP",
  defaultUserLimit: 5,
  defaultIpLimit: 20,
  message:
    "Too many account deletion attempts. Please try again later.",
});

export const accountDeletionCancelRateLimit = buildAccountDeletionLimiter({
  action: "account-deletion-cancel",
  userEnv: "ACCOUNT_DELETION_CANCEL_RATE_LIMIT_USER",
  ipEnv: "ACCOUNT_DELETION_CANCEL_RATE_LIMIT_IP",
  defaultUserLimit: 10,
  defaultIpLimit: 30,
  message: "Too many cancellation attempts. Please try again later.",
});

export const accountDeletionReauthCodeRateLimit = buildAccountDeletionLimiter({
  action: "account-deletion-reauth-code",
  userEnv: "ACCOUNT_DELETION_REAUTH_CODE_RATE_LIMIT_USER",
  ipEnv: "ACCOUNT_DELETION_REAUTH_CODE_RATE_LIMIT_IP",
  defaultUserLimit: 5,
  defaultIpLimit: 20,
  message:
    "Too many verification code requests. Please try again later.",
});

export default {
  accountDeletionSubmitRateLimit,
  accountDeletionCancelRateLimit,
  accountDeletionReauthCodeRateLimit,
};
