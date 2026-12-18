import crypto from "node:crypto";
import { Op, UniqueConstraintError } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import totpUtil from "../../utils/totp.util.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import { AppError, codedAppError } from "../../utils/error.class.js";
import { errorLogger } from "../../utils/loggers.js";
import { TOKENS_CONSTANTS } from "../../configs/constants.js";
import {
  passwordSetupSubjectLine,
  passwordSetupCodeEmail,
} from "../../services/email/templates/passwordSetupEmailTemplate.js";
import {
  clearCounter,
  consumeFixedWindow,
  hashRateLimitPart,
} from "../../middlewares/rateLimit.js";

/**
 * First-time password setup for accounts that have no password yet
 * (Google-only signups). A six-digit one-time code is emailed to the account's
 * existing address; only its SHA-256 hash is persisted, as a purpose-bound
 * `passwordSetup` token that expires after 10 minutes. Requesting a newer code
 * invalidates every earlier one, and a successful setup consumes all of them.
 */

export const PASSWORD_SETUP_CODE_TTL_MS = 10 * 60 * 1000;
export const PASSWORD_SETUP_CODE_TTL_MINUTES = 10;
export const PASSWORD_SETUP_MAX_ATTEMPTS = 5;
export const PASSWORD_SETUP_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
// The token column is globally unique and six-digit codes are short, so two
// users can occasionally produce the same SHA-256 hash. Generation retries a
// bounded number of times before failing truthfully.
export const PASSWORD_SETUP_MAX_GENERATION_ATTEMPTS = 5;

const PASSWORD_SETUP_LOCALES = ["en", "de", "ar"];
const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const SETUP_CODE_PATTERN = /^\d{6}$/;

const INVALID_CODE_MESSAGE = "Invalid or already-used setup code. Please request a new code.";
const EXPIRED_CODE_MESSAGE = "This setup code has expired. Please request a new code.";
const ALREADY_SET_MESSAGE =
  "A password is already set for this account. Use change password instead.";
const TOTP_REQUIRED_MESSAGE =
  "Enter the two-factor authentication code to continue.";
const INVALID_TOTP_MESSAGE = "Invalid authentication code";
const REMOVED_MEMBERSHIP_MESSAGE =
  "Your access to this team has been removed. Contact the account owner.";
const EMAIL_FAILED_MESSAGE =
  "We could not send the setup code. Please try again.";
const CODE_GENERATION_FAILED_MESSAGE =
  "We could not create a setup code. Please try again.";
const ATTEMPT_CAP_MESSAGE =
  "Too many password setup attempts. Please try again later.";

const hashSetupCode = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

const generateSetupCode = () =>
  String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

const normalizeSetupCode = (value) =>
  typeof value === "string" ? value.trim() : "";

const attemptKey = (userId) =>
  `auth-password-setup-attempt:${hashRateLimitPart(`user:${userId}`)}`;

const userDisplayName = (user) => {
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  return name || user?.email || "there";
};

function validateLocale(value) {
  if (value === undefined || value === null) return "en";
  if (typeof value !== "string") {
    throw new AppError(422, "Invalid locale", true, "Invalid locale");
  }
  const trimmed = value.trim();
  if (!trimmed) return "en";
  if (!PASSWORD_SETUP_LOCALES.includes(trimmed)) {
    throw new AppError(422, "Invalid locale", true, "Invalid locale");
  }
  return trimmed;
}

async function getRoleRow(userId, transaction) {
  return db.UserRole.findOne({ where: { userId }, transaction });
}

function isProviderRoleRow(roleRow) {
  return Boolean(
    roleRow &&
      PROVIDER_ROLES.includes(roleRow.role) &&
      roleRow.relatedId !== undefined &&
      roleRow.relatedId !== null,
  );
}

/**
 * Whether the account must present a second factor: the provider setting for
 * provider roles, otherwise the per-user two-factor setting.
 */
async function findTwoFactorSetting(userId, roleRow, { transaction, lock } = {}) {
  if (isProviderRoleRow(roleRow)) {
    return db.ProviderSetting.findOne({
      where: { serviceProviderId: roleRow.relatedId },
      transaction,
      ...(lock ? { lock } : {}),
    });
  }
  return db.UserTwoFactorSetting.findOne({
    where: { userId },
    transaction,
    ...(lock ? { lock } : {}),
  });
}

const isEnrolled = (setting) =>
  Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);

/**
 * Removed provider team memberships stay blocked at the service layer too,
 * mirroring the membership guard used by the core auth flows.
 */
function assertMembershipActive(roleRow) {
  if (
    roleRow &&
    PROVIDER_ROLES.includes(roleRow.role) &&
    roleRow.isActive === false
  ) {
    throw new AppError(
      403,
      "Team membership is inactive",
      true,
      REMOVED_MEMBERSHIP_MESSAGE,
    );
  }
}

/**
 * Verify the required second factor inside the caller's transaction while
 * holding the 2FA setting row lock. A recovery code is consumed in the same
 * locked transaction as the setup-code consumption.
 */
async function verifySecondFactorLocked({ userId, roleRow, totpCode, transaction }) {
  const setting = await findTwoFactorSetting(userId, roleRow, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!isEnrolled(setting)) return;

  const code = typeof totpCode === "string" ? totpCode.trim() : "";
  if (!code) {
    throw codedAppError(
      422,
      "TOTP_CODE_REQUIRED",
      "two-factor authentication code is required",
      TOTP_REQUIRED_MESSAGE,
    );
  }
  if (totpUtil.verifyCode(setting.twoFactorSecret, code)) return;

  const { index } = await totpUtil.matchRecoveryCode(
    setting.twoFactorRecoveryCodes,
    code,
  );
  if (index < 0) {
    throw codedAppError(
      403,
      "INVALID_TOTP_CODE",
      "invalid two-factor authentication code",
      INVALID_TOTP_MESSAGE,
    );
  }
  const remaining = [...(setting.twoFactorRecoveryCodes || [])];
  remaining.splice(index, 1);
  const updates = { twoFactorRecoveryCodes: remaining };
  if (isProviderRoleRow(roleRow)) updates.twoFactorUpdatedAt = new Date();
  await setting.update(updates, { transaction });
}

/**
 * POST /api/auth/password-setup/code
 * Sends a fresh six-digit setup code to the account email and reports whether
 * a second factor will be required at submission time.
 */
export async function requestPasswordSetupCode({ userId, locale: rawLocale } = {}) {
  const locale = validateLocale(rawLocale);
  const user = await db.User.findByPk(userId, {
    include: [{ model: db.UserRole, required: false }],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  if (user.password) {
    throw codedAppError(
      409,
      "PASSWORD_ALREADY_SET",
      "password already set",
      ALREADY_SET_MESSAGE,
    );
  }

  const roleRow = user.UserRole || (await getRoleRow(user.id));
  assertMembershipActive(roleRow);
  const setting = await findTwoFactorSetting(user.id, roleRow);
  const requiresTotp = isEnrolled(setting);

  // The token column is globally unique and codes are only six digits, so two
  // users can occasionally produce the same SHA-256 hash. Each attempt runs in
  // its own transaction: a collision rolls back completely (prior codes stay
  // valid) and a fresh code is generated, up to a bounded number of tries.
  let createdCode = null;
  for (
    let attempt = 1;
    attempt <= PASSWORD_SETUP_MAX_GENERATION_ATTEMPTS;
    attempt += 1
  ) {
    const code = generateSetupCode();
    const expiresAt = new Date(Date.now() + PASSWORD_SETUP_CODE_TTL_MS);
    try {
      await sequelize.transaction(async (transaction) => {
        // Lock and re-read the user so a concurrent successful setup cannot
        // leave a fresh valid code on an account that already has a password.
        const lockedUser = await db.User.findByPk(user.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!lockedUser) {
          throw new AppError(404, "User not found", true, "User not found");
        }
        if (lockedUser.password) {
          throw codedAppError(
            409,
            "PASSWORD_ALREADY_SET",
            "password already set",
            ALREADY_SET_MESSAGE,
          );
        }

        // Latest-code invalidation: every earlier setup code stops working.
        await db.Token.update(
          { isValid: false },
          {
            where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
            transaction,
          },
        );
        await db.Token.create(
          {
            token: hashSetupCode(code),
            userId: user.id,
            oneTime: true,
            isValid: true,
            type: TOKENS_CONSTANTS.PASSWORD_SETUP,
            expiresAt,
          },
          {
            transaction,
            // The project-wide sequelize retry option repeats every failed
            // query, which would retry this doomed insert inside the aborted
            // transaction and mask the unique violation as a generic
            // aborted-transaction error. Disable retry here so the
            // UniqueConstraintError above stays catchable.
            retry: { max: 0 },
          },
        );
      });
      createdCode = code;
      break;
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error;
      if (attempt === PASSWORD_SETUP_MAX_GENERATION_ATTEMPTS) {
        throw codedAppError(
          503,
          "PASSWORD_SETUP_CODE_GENERATION_FAILED",
          "password setup code generation exhausted after repeated hash collisions",
          CODE_GENERATION_FAILED_MESSAGE,
        );
      }
      // Hash collided with an existing token row: the attempt rolled back,
      // so regenerate and retry.
    }
  }

  try {
    await emailQueue.add("sendEmail", {
      to: user.email,
      subject: passwordSetupSubjectLine({ locale }),
      html: passwordSetupCodeEmail({
        locale,
        name: userDisplayName(user),
        code: createdCode,
        expiresInMinutes: PASSWORD_SETUP_CODE_TTL_MINUTES,
      }),
    });
  } catch (error) {
    // The code was never handed to the queue, so no delivery retry can be
    // claimed: invalidate it and fail truthfully instead of reporting success.
    await db.Token.update(
      { isValid: false },
      { where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP } },
    ).catch((invalidateError) => errorLogger(invalidateError));
    errorLogger("password setup email queue failed", {
      errorName: error?.name || "Error",
    });
    throw codedAppError(
      503,
      "PASSWORD_SETUP_EMAIL_FAILED",
      "password setup email delivery failed",
      EMAIL_FAILED_MESSAGE,
    );
  }

  return { success: true, requiresTotp };
}

/**
 * PUT /api/auth/password-setup
 * Consumes a setup code and stores the first password. The final transaction
 * locks the user row, re-checks that the account is still passwordless, locks
 * the matching token and 2FA setting rows, verifies the email code plus any
 * required TOTP/recovery factor, then updates the password, increments
 * tokenVersion and invalidates reset/change/setup tokens.
 */
export async function setupPassword({
  userId,
  code: rawCode,
  newPassword,
  totpCode,
} = {}) {
  const code = normalizeSetupCode(rawCode);

  // Atomic fixed-window cap at service entry: every submission consumes one
  // attempt, so concurrent submissions cannot race past the limit. The
  // window's own TTL drives Retry-After.
  const attempt = await consumeFixedWindow({
    key: attemptKey(userId),
    limit: PASSWORD_SETUP_MAX_ATTEMPTS,
    windowMs: PASSWORD_SETUP_ATTEMPT_WINDOW_MS,
  });
  if (!attempt.allowed) {
    const error = new AppError(
      429,
      "Too many password setup attempts",
      true,
      ATTEMPT_CAP_MESSAGE,
    );
    error.retryAfterSeconds = attempt.retryAfterSeconds;
    throw error;
  }

  if (!SETUP_CODE_PATTERN.test(code)) {
    throw codedAppError(
      403,
      "INVALID_PASSWORD_SETUP_CODE",
      "malformed password setup code",
      INVALID_CODE_MESSAGE,
    );
  }

  await sequelize.transaction(async (transaction) => {
    // Lock the user row on its own (no join) so FOR UPDATE stays valid.
    const user = await db.User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user) {
      throw new AppError(404, "User not found", true, "User not found");
    }
    // Re-check under the row lock: setup is only for passwordless accounts.
    if (user.password) {
      throw codedAppError(
        409,
        "PASSWORD_ALREADY_SET",
        "password already set",
        ALREADY_SET_MESSAGE,
      );
    }

    // Removed provider memberships are rejected before any code verification.
    const roleRow = await getRoleRow(user.id, transaction);
    assertMembershipActive(roleRow);

    const token = await db.Token.findOne({
      where: {
        userId: user.id,
        type: TOKENS_CONSTANTS.PASSWORD_SETUP,
        token: hashSetupCode(code),
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!token || !token.isValid) {
      throw codedAppError(
        403,
        "INVALID_PASSWORD_SETUP_CODE",
        "unknown or already-used password setup code",
        INVALID_CODE_MESSAGE,
      );
    }
    if (
      !token.expiresAt ||
      new Date(token.expiresAt).getTime() <= Date.now()
    ) {
      throw codedAppError(
        403,
        "EXPIRED_PASSWORD_SETUP_CODE",
        "password setup code expired",
        EXPIRED_CODE_MESSAGE,
      );
    }

    await verifySecondFactorLocked({
      userId: user.id,
      roleRow,
      totpCode,
      transaction,
    });

    const passwordHash = await bcryptUtil.hashPasswordAsync(newPassword);
    await user.update(
      {
        password: passwordHash,
        tokenVersion: Number(user.tokenVersion ?? 0) + 1,
      },
      { transaction },
    );

    // Atomic consumption: success invalidates every setup code plus any
    // outstanding reset/change tokens, matching the change-password boundary.
    await db.Token.update(
      { isValid: false },
      {
        where: {
          userId: user.id,
          type: {
            [Op.in]: [
              TOKENS_CONSTANTS.PASSWORD_SETUP,
              TOKENS_CONSTANTS.PASSWORD_RESET,
              TOKENS_CONSTANTS.PASSWORD_CHANGE,
            ],
          },
        },
        transaction,
      },
    );
  });

  await clearCounter(attemptKey(userId));
  return { success: true };
}

const passwordSetupService = {
  requestPasswordSetupCode,
  setupPassword,
};

export default passwordSetupService;
