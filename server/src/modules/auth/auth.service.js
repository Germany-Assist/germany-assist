import emailService from "../../services/email/email.service.js";
import verificationEmailTemplate from "../../services/email/templates/verificationEmailTemplate.js";
import crypto from "crypto";
import { Op } from "sequelize";
import { errorLogger } from "../../utils/loggers.js";
import { APP_DOMAIN, FRONTEND_URL } from "../../configs/serverConfig.js";
import userMapper from "../user/user.mapper.js";
import { AppError, codedAppError } from "../../utils/error.class.js";
import userRepository from "../user/user.repository.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import authRepository from "./auth.repository.js";
import { sequelize } from "../../configs/database.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import googleOAuthConfig from "../../configs/googleAuth.js";
import { OAuth2Client } from "google-auth-library";
import permissionServices from "../permission/permission.services.js";
import { v4 as uuid } from "uuid";
import { roleTemplates } from "../../database/templates.js";
import passwordResetTemplate from "../../services/email/templates/passwordResetTemplate.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import db from "../../database/index.js";
import { NOTIFICATION_EVENTS, TOKENS_CONSTANTS } from "../../configs/constants.js";
import providerSettingServices from "../providerSettings/providerSetting.services.js";
import adminTwoFactorService from "./adminTwoFactor.service.js";
import { getProviderAccess } from "../providerTeam/team.access.js";
import {
  clearCounter,
  consumeFixedWindow,
  getCounter,
  hashRateLimitPart,
  incrementCounter,
} from "../../middlewares/rateLimit.js";
const client = new OAuth2Client(googleOAuthConfig.clientId);
const generateNumericCode = (length = 5) => {
  return Math.floor(
    Math.pow(10, length - 1) +
      Math.random() * (Math.pow(10, length) - Math.pow(10, length - 1)),
  ).toString();
};

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];
const REMOVED_MEMBERSHIP_MESSAGE =
  "Your access to this team has been removed. Contact the account owner.";

// A valid cost-10 bcrypt hash used to equalise login timing when the account
// does not exist. Never matches a real password.
const DUMMY_PASSWORD_HASH =
  "$2b$10$t6TPHwQO8V6nj6vEZ8iHxORyEWeE5xy442oqu1tkaqKsm2wQJ6O7G";

const TOKEN_PATTERN = /^[a-f0-9]{32}$/;
const TOKEN_MAX_ATTEMPTS = 5;
const TOKEN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const TWO_FACTOR_MAX_ATTEMPTS = 5;
const TWO_FACTOR_ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
const TWO_FACTOR_LOCKED_MESSAGE =
  "Too many invalid authentication codes. Please sign in again.";
const RESET_GENERIC_SUCCESS = {
  success: true,
  message: "If an account exists for this email, a reset code has been sent.",
};

function assertMembershipActive(user) {
  const role = user?.UserRole?.role;
  if (
    PROVIDER_ROLES.includes(role) &&
    user.UserRole.isActive === false
  ) {
    throw new AppError(
      403,
      "Team membership is inactive",
      true,
      REMOVED_MEMBERSHIP_MESSAGE,
    );
  }
}

// ADR 0016: email verification gates every session-issuance point. The caller
// proved knowledge of the password (login) or holds a session token (refresh,
// 2FA), so revealing that the account exists but is unverified is safe here.
// The stable EMAIL_NOT_VERIFIED code lets the client offer a resend action
// instead of a generic failure.
function assertEmailVerified(user) {
  if (!user?.isVerified) {
    throw codedAppError(
      403,
      "EMAIL_NOT_VERIFIED",
      "email not verified",
      "Please verify your email address to continue. You can resend the verification email from the sign-in page.",
    );
  }
}

// 16 random bytes = 128 bits. Rendered as 32 lowercase hex characters.
const generateSecureToken = () => crypto.randomBytes(16).toString("hex");
const generateToken = (x = 32) => crypto.randomBytes(x).toString("hex");
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const normalizeToken = (token) => String(token ?? "").trim().toLowerCase();
const isValidTokenFormat = (token) => TOKEN_PATTERN.test(token);
const tokenAttemptKey = (token) =>
  `auth-token-attempt:${hashRateLimitPart(normalizeToken(token))}`;
const twoFactorAttemptKey = (challengeToken) =>
  `auth-2fa-attempt:${hashRateLimitPart(challengeToken)}`;

function assertTokenFormat(token, message = "Invalid or expired code") {
  if (!isValidTokenFormat(token)) {
    throw new AppError(403, message, true, message);
  }
}

async function assertTokenAttemptsRemaining(token) {
  const failures = await getCounter(tokenAttemptKey(token));
  if (failures >= TOKEN_MAX_ATTEMPTS) {
    const error = new AppError(
      429,
      "Too many invalid attempts",
      true,
      "Too many invalid code attempts. Please request a new code.",
    );
    error.retryAfterSeconds = 60;
    throw error;
  }
}

async function recordTokenFailure(token) {
  await incrementCounter(tokenAttemptKey(token), TOKEN_ATTEMPT_WINDOW_MS);
}

async function clearTokenAttempts(token) {
  await clearCounter(tokenAttemptKey(token));
}

function validateGoogleCredentialBody(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.credential !== "string" ||
    !body.credential.trim()
  ) {
    throw new AppError(
      422,
      "Google credential is required",
      true,
      "Google credential is required",
    );
  }
  return body.credential.trim();
}

function extractVerifiedGoogleProfile(payload) {
  if (
    !payload ||
    payload.email_verified !== true ||
    typeof payload.email !== "string" ||
    !payload.email.trim() ||
    typeof payload.sub !== "string" ||
    !payload.sub.trim()
  ) {
    throw new AppError(
      401,
      "Google account email is not verified",
      true,
      "Google sign-in failed",
    );
  }
  return {
    email: payload.email.trim(),
    sub: payload.sub,
    firstName: payload.given_name || null,
    lastName: payload.family_name || null,
    picture: payload.picture || null,
  };
}

async function verifyGoogleProfileFromBody(body) {
  const credential = validateGoogleCredentialBody(body);
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleOAuthConfig.clientId,
    });
  } catch {
    throw new AppError(
      401,
      "invalid google credential",
      true,
      "Google sign-in failed",
    );
  }
  return extractVerifiedGoogleProfile(ticket.getPayload());
}

function googleProfilePayload(profile) {
  return {
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
    profilePicture: {
      url: profile.picture,
    },
  };
}

async function linkGoogleAccount(user, profile) {
  if (user.googleId && user.googleId !== profile.sub) {
    throw new AppError(
      409,
      "Google account mismatch",
      true,
      "This email is linked to a different Google account.",
    );
  }
  if (!user.googleId) {
    const otherAccount = await db.User.findOne({
      where: { googleId: profile.sub },
      attributes: ["id"],
    });
    if (otherAccount && Number(otherAccount.id) !== Number(user.id)) {
      throw new AppError(
        409,
        "Google account already linked",
        true,
        "This Google account is already linked to another account.",
      );
    }
  }
  const needsGoogleId = !user.googleId;
  // Google has proven the email is verified. For a legacy unverified
  // password signup, clear the unproven password and revoke old sessions so a
  // previous registrant cannot keep access once Google proves ownership.
  const needsVerification = !user.isVerified;
  if (!needsGoogleId && !needsVerification) return user;

  const updates = {};
  if (needsGoogleId) updates.googleId = profile.sub;
  if (needsVerification) {
    updates.isVerified = true;
    updates.password = null;
    updates.tokenVersion = Number(user.tokenVersion ?? 0) + 1;
  }
  await db.User.update(updates, { where: { id: user.id } });
  return (await userRepository.getUserByEmail(profile.email)) || user;
}

export function resolveGoogleSignupIdentity(body = {}) {
  const ticketValue = body?.googleSignupTicket;
  const ticket =
    typeof ticketValue === "string" ? ticketValue.trim() : "";
  if (!ticket) return null;
  const payload = jwtUtils.verifyGoogleSignupTicket(ticket);
  return {
    googleId: payload.sub,
    email: String(payload.email).trim(),
    firstName:
      typeof payload.firstName === "string" ? payload.firstName.trim() : null,
    lastName:
      typeof payload.lastName === "string" ? payload.lastName.trim() : null,
    picture:
      typeof payload.picture === "string" && payload.picture.trim()
        ? payload.picture.trim()
        : null,
  };
}

export async function googleAuthRetrieveInfo(body) {
  // Google has proven ownership of this verified email, so revealing that it
  // already has a Germany Assist account only to the inbox owner is not an
  // arbitrary-email enumeration oracle.
  const profile = await verifyGoogleProfileFromBody(body);
  const user = await userRepository.getUserByEmail(profile.email);
  if (user) {
    return {
      success: false,
      message: "User already exists",
    };
  }
  return {
    success: true,
    message: "registration",
    ...googleProfilePayload(profile),
    signupTicket: jwtUtils.generateGoogleSignupTicket(profile),
  };
}

export async function googleAuthSignin(body = {}) {
  const profile = await verifyGoogleProfileFromBody(body);
  const accountLimit = await consumeFixedWindow({
    key: `auth-google-account:10:900000:${hashRateLimitPart(profile.email)}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!accountLimit.allowed) {
    const error = new AppError(
      429,
      "Too many sign-in attempts",
      true,
      "Too many sign-in attempts. Please try again later.",
    );
    error.retryAfterSeconds = accountLimit.retryAfterSeconds;
    throw error;
  }

  const existingUser = await userRepository.getUserByEmail(profile.email);
  if (!existingUser) {
    // Do not create an account or issue a session before the person has
    // explicitly chosen a role on the signup role chooser.
    return {
      needsSignup: true,
      signupTicket: jwtUtils.generateGoogleSignupTicket(profile),
      profile: googleProfilePayload(profile),
    };
  }

  const user = await linkGoogleAccount(existingUser, profile);
  assertMembershipActive(user);

  if (await requiresTwoFactor(user)) {
    return {
      requires2fa: true,
      challengeToken: jwtUtils.generateTwoFactorChallengeToken(user),
      email: user.email,
    };
  }

  const { accessToken, refreshToken } = jwtUtils.generateTokens(user);
  const sanitizedUser = await userMapper.sanitizeUser(user);
  return { accessToken, user: sanitizedUser, refreshToken, status: 200 };
}
export async function resendVerificationEmail(userEmail) {
  const RESEND_COOLDOWN_SECONDS = 180; // 3 minutes cooldown
  const email = String(userEmail || "").trim();
  const genericResult = { success: true, message: "Email sent" };
  const user = email ? await userRepository.getUserByEmail(email) : null;
  if (!user || user.isVerified) {
    // Same response whether the account is missing, already verified, or in
    // cooldown — resend must not be an account-existence oracle.
    return genericResult;
  }

  const mailPayload = await sequelize.transaction(async (t) => {
    // Check for recent verification tokens to enforce cooldown
    const recentTokens = await authRepository.getRecentTokensByEmail(
      user.email,
      TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      RESEND_COOLDOWN_SECONDS,
      t,
    );
    if (recentTokens && recentTokens.length > 0) {
      return null;
    }

    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    await authRepository.invalidateTokens(
      user.id,
      TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      t,
    );
    await authRepository.createToken(
      {
        token: tokenHash,
        userId: user.id,
        oneTime: true,
        isValid: true,
        type: TOKENS_CONSTANTS.EMAIL_VERIFICATION,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      t,
    );
    const link = `${APP_DOMAIN}/api/auth/verifyAccount?token=${encodeURIComponent(
      token,
    )}`;
    return {
      to: user.email || email,
      subject: "Verification Email",
      html: verificationEmailTemplate(link, token),
    };
  });

  if (mailPayload) {
    try {
      await emailQueue.add("sendEmail", mailPayload);
    } catch (error) {
      errorLogger(error);
    }
  }
  return genericResult;
}
export async function sendVerificationEmail(userEmail, userId, t) {
  const useExternalTransaction = t !== undefined;
  const transaction = useExternalTransaction
    ? t
    : await sequelize.transaction();

  try {
    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      transaction,
    );
    const databaseToken = {
      token: tokenHash.trim(),
      userId: userId,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    await authRepository.createToken(databaseToken, transaction);
    const link = `${APP_DOMAIN}/api/auth/verifyAccount?token=${encodeURIComponent(
      token,
    )}`;
    const html = verificationEmailTemplate(link, token);
    await emailQueue.add("sendEmail", {
      to: userEmail,
      subject: "Verification Email",
      html,
    });

    if (!useExternalTransaction) {
      await transaction.commit();
    }
    return { success: true };
  } catch (error) {
    if (!useExternalTransaction) {
      await transaction.rollback();
    }
    errorLogger(error);
    throw error;
  }
}

/**
 * Verify an account from an email verification token.
 * `email` is optional: the signup screen verifies a code with the address,
 * while the link inside the email only carries the token.
 * Returns the verified user (without password) so callers can redirect by role.
 */
export async function verifyAccountConfirm(token, email) {
  const normalizedToken = normalizeToken(token);
  assertTokenFormat(normalizedToken);
  await assertTokenAttemptsRemaining(normalizedToken);
  try {
    const hashedToken = hashToken(normalizedToken);
    const user = await sequelize.transaction(async (t) => {
      const dbToken = email
        ? await authRepository.retrieveToken(hashedToken, email, t)
        : await authRepository.retrieveTokenByHash(hashedToken, t);
      if (!dbToken)
        throw new AppError(
          404,
          "failed to fine token",
          false,
          "failed to fine token",
        );
      if (dbToken.type !== TOKENS_CONSTANTS.EMAIL_VERIFICATION)
        throw new AppError(
          400,
          "invalid token type",
          false,
          "invalid token type",
        );
      if (!dbToken.isValid)
        throw new AppError(
          400,
          "token is not valid",
          false,
          "token is not valid",
        );
      if (dbToken.expiresAt < new Date())
        throw new AppError(400, "token is expired", false, "token is expired");
      await userRepository.alterUserVerification(dbToken.userId, true, t);
      const verifiedUser = await userRepository.getUserById(dbToken.userId, t);
      await dbToken.update({ isValid: false }, { transaction: t });
      return verifiedUser;
    });
    await clearTokenAttempts(normalizedToken);
    // Affiliate welcome email (ADR 0014 D8): sent once the affiliate verifies
    // their email. Google signups are verified at creation and get it from
    // registerAffiliate instead.
    if (user?.UserRole?.role === "affiliate") {
      await notificationQueue
        .add(NOTIFICATION_EVENTS.AFFILIATE.WELCOME, { userId: user.id })
        .catch((err) => errorLogger("Failed to queue affiliate welcome:", err));
    }
    return user;
  } catch (error) {
    await recordTokenFailure(normalizedToken).catch(() => {});
    throw error;
  }
}

export async function refreshUserToken(refreshToken) {
  const decoded = jwtUtils.verifyRefreshToken(refreshToken);
  const user = await userRepository.getUserById(decoded.id);
  assertMembershipActive(user);
  // ADR 0016: a refresh token minted before email verification (e.g. at
  // signup) stops working until the account is verified.
  assertEmailVerified(user);
  if (Number(decoded.tv ?? 0) !== Number(user.tokenVersion ?? 0)) {
    throw new AppError(401, "invalid token", true, "invalid token");
  }
  const accessToken = jwtUtils.generateAccessToken(user);
  return accessToken;
}

async function providerRequiresTwoFactor(user) {
  const role = user.UserRole?.role;
  if (!PROVIDER_ROLES.includes(role) || !user.UserRole?.relatedId) return false;
  const setting = await db.ProviderSetting.findOne({
    where: { serviceProviderId: user.UserRole.relatedId },
  });
  return Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);
}

async function requiresTwoFactor(user) {
  const role = user.UserRole?.role;
  if (PROVIDER_ROLES.includes(role)) return providerRequiresTwoFactor(user);
  if (ADMIN_ROLES.includes(role)) {
    return adminTwoFactorService.requiresTwoFactor(user);
  }
  return false;
}

export const loginUser = async (body = {}) => {
  const email = String(body?.email || "").trim().toLowerCase();
  const password = typeof body?.password === "string" ? body.password : "";
  const user = await userRepository.loginUser(email);
  // Always run a real bcrypt comparison, even for unknown accounts, so the
  // response timing does not reveal whether an email is registered.
  const storedHash = user?.password || DUMMY_PASSWORD_HASH;
  const compare = await bcryptUtil.hashCompareAsync(password, storedHash);
  if (!user || !user.password || !compare)
    throw new AppError(401, "invalid credentials", true, "invalid credentials");
  assertMembershipActive(user);
  // ADR 0016: reject unverified accounts after the credential check so an
  // abandoned signup cannot sign in later. No 2FA challenge is issued either.
  assertEmailVerified(user);

  if (await requiresTwoFactor(user)) {
    return {
      requires2fa: true,
      challengeToken: jwtUtils.generateTwoFactorChallengeToken(user),
      email: user.email,
    };
  }

  const { accessToken, refreshToken } = jwtUtils.generateTokens(user);
  const sanitizedUser = await userMapper.sanitizeUser(user);
  return {
    user: sanitizedUser,
    accessToken,
    refreshToken,
  };
};

export async function loginWith2fa({ challengeToken, code } = {}) {
  if (typeof challengeToken !== "string" || !challengeToken.trim()) {
    throw new AppError(401, "Missing challenge token", true, "Missing challenge token");
  }
  const decoded = jwtUtils.verifyTwoFactorChallengeToken(challengeToken);
  const attemptKey = twoFactorAttemptKey(challengeToken);
  const failures = await getCounter(attemptKey);
  if (failures >= TWO_FACTOR_MAX_ATTEMPTS) {
    const error = new AppError(
      429,
      "Too many invalid authentication codes",
      true,
      TWO_FACTOR_LOCKED_MESSAGE,
    );
    error.retryAfterSeconds = 60;
    throw error;
  }
  const user = await userRepository.getUserById(decoded.id);
  if (!user) {
    throw new AppError(401, "Invalid challenge token", true, "Invalid challenge token");
  }
  assertMembershipActive(user);
  // ADR 0016: defense in depth — never complete a session for an unverified
  // account, even with a valid second factor.
  assertEmailVerified(user);

  const role = user.UserRole?.role;
  let valid = false;
  if (PROVIDER_ROLES.includes(role)) {
    valid = await providerSettingServices.verifySecondFactor(
      user.UserRole.relatedId,
      code,
      { consumeRecoveryCode: true },
    );
  } else if (ADMIN_ROLES.includes(role)) {
    valid = await adminTwoFactorService.verifySecondFactor(user.id, code, {
      consumeRecoveryCode: true,
    });
  } else {
    throw new AppError(401, "Invalid challenge token", true, "Invalid challenge token");
  }

  if (!valid) {
    await incrementCounter(attemptKey, TWO_FACTOR_ATTEMPT_WINDOW_MS);
    if (failures + 1 >= TWO_FACTOR_MAX_ATTEMPTS) {
      const error = new AppError(
        429,
        "Too many invalid authentication codes",
        true,
        TWO_FACTOR_LOCKED_MESSAGE,
      );
      error.retryAfterSeconds = 60;
      throw error;
    }
    throw new AppError(
      401,
      "Invalid authentication code",
      true,
      "Invalid authentication code",
    );
  }
  await clearCounter(attemptKey);

  const { accessToken, refreshToken } = jwtUtils.generateTokens(user);
  const sanitizedUser = await userMapper.sanitizeUser(user);
  return { user: sanitizedUser, accessToken, refreshToken };
}
export async function loginToken(auth) {
  const user = await userRepository.getUserById(auth.id);
  assertMembershipActive(user);
  const sanitizedUser = await userMapper.sanitizeUser(user);
  return sanitizedUser;
}
export async function verifyUserManual(hashedId) {
  const userId = hashIdUtil.hashIdDecode(hashedId);
  await userRepository.alterUserVerification(userId, true);
}
export async function getUserProfile(id) {
  const { user, notifications } = await userRepository.getUserProfile(id);
  assertMembershipActive(user);
  const sanitizedUser = await userMapper.sanitizeUser(user.toJSON());
  const providerAccess = PROVIDER_ROLES.includes(user.UserRole?.role)
    ? await getProviderAccess(id)
    : null;
  // Derived credential state only: count matching rows so the bcrypt hash is
  // never loaded into memory; the hash itself (and googleId) is never exposed,
  // and the shared sanitizer stays unchanged for other surfaces.
  const usersWithPassword = await db.User.count({
    where: { id, password: { [Op.ne]: null } },
  });
  return {
    ...sanitizedUser,
    hasPassword: usersWithPassword > 0,
    unReadNotifications: notifications,
    ...(providerAccess ? { providerAccess } : {}),
  };
}

const CURRENT_PASSWORD_MESSAGE = "Current password is incorrect";
const PASSWORD_SETUP_REQUIRED_MESSAGE =
  "This account does not have a password yet. Set up a password instead.";

export async function updatePassword({ userId, oldPassword, newPassword }) {
  const existing = await userRepository.loginUserId(userId);
  if (!existing) {
    throw new AppError(401, "wrong password", true, "invalid credentials");
  }
  if (!existing.password) {
    // Passwordless (Google-only) accounts must use the setup flow instead.
    throw codedAppError(
      409,
      "PASSWORD_SETUP_REQUIRED",
      "password setup required",
      PASSWORD_SETUP_REQUIRED_MESSAGE,
    );
  }
  const compare = await bcryptUtil.hashCompareAsync(oldPassword, existing.password);
  if (!compare) {
    throw codedAppError(
      401,
      "INVALID_CURRENT_PASSWORD",
      "wrong password",
      CURRENT_PASSWORD_MESSAGE,
    );
  }
  const password = await bcryptUtil.hashPasswordAsync(newPassword);

  await sequelize.transaction(async (t) => {
    const user = await db.User.findByPk(userId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!user) {
      throw new AppError(401, "wrong password", true, "invalid credentials");
    }
    if (!user.password) {
      throw codedAppError(
        409,
        "PASSWORD_SETUP_REQUIRED",
        "password setup required",
        PASSWORD_SETUP_REQUIRED_MESSAGE,
      );
    }
    if (user.password !== existing.password) {
      throw codedAppError(
        401,
        "INVALID_CURRENT_PASSWORD",
        "wrong password",
        CURRENT_PASSWORD_MESSAGE,
      );
    }
    await user.update(
      {
        password,
        tokenVersion: Number(user.tokenVersion ?? 0) + 1,
      },
      { transaction: t },
    );
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.PASSWORD_RESET,
      t,
    );
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.PASSWORD_CHANGE,
      t,
    );
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.PASSWORD_SETUP,
      t,
    );
  });
}

export async function logout(refreshToken) {
  if (!refreshToken) return false;
  let decoded;
  try {
    decoded = jwtUtils.verifyRefreshToken(refreshToken);
  } catch {
    return false;
  }
  if (!decoded?.id) return false;
  const user = await userRepository.loginUserId(decoded.id);
  if (!user) return false;
  // Only the currently valid token version may revoke sessions; an already
  // revoked/stolen refresh token must not let a caller force repeated logouts.
  if (Number(decoded.tv ?? 0) !== Number(user.tokenVersion ?? 0)) {
    return false;
  }
  await user.increment("tokenVersion", { by: 1 });
  return true;
}

export async function passwordReset(email) {
  const lookupEmail = String(email || "").trim();
  if (!lookupEmail) return RESET_GENERIC_SUCCESS;
  const user = await userRepository.getUserByEmail(lookupEmail);
  // Always report the same generic success whether the account exists or not.
  if (!user) return RESET_GENERIC_SUCCESS;

  const mailPayload = await sequelize.transaction(async (t) => {
    const { id: userId, email: userEmail } = user;
    const recentToken = await authRepository.findRecentToken(
      userId,
      TOKENS_CONSTANTS.PASSWORD_RESET,
      180,
      t,
    );
    if (recentToken) return null;

    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.PASSWORD_RESET,
      t,
    );

    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    await authRepository.createToken(
      {
        token: tokenHash,
        userId: userId,
        oneTime: true,
        isValid: true,
        type: TOKENS_CONSTANTS.PASSWORD_RESET,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      t,
    );
    const frontendBase = String(FRONTEND_URL || "").replace(/\/+$/, "");
    const link = `${frontendBase}/forgot-password?token=${encodeURIComponent(
      token,
    )}`;
    return {
      to: userEmail,
      subject: "Password Reset Email",
      html: passwordResetTemplate({ resetLink: link, token }),
    };
  });

  if (mailPayload) {
    try {
      await emailQueue.add("sendEmail", mailPayload);
    } catch (error) {
      errorLogger(error);
    }
  }
  return RESET_GENERIC_SUCCESS;
}

export async function verifyResetCode({ token } = {}) {
  const normalizedToken = normalizeToken(token);
  assertTokenFormat(normalizedToken, "Invalid code");
  await assertTokenAttemptsRemaining(normalizedToken);
  try {
    const result = await sequelize.transaction(async (t) => {
      const hashedToken = hashToken(normalizedToken);
      const dbToken = await authRepository.retrieveTokenByHash(hashedToken, t);
      if (!dbToken)
        throw new AppError(403, "Invalid code", false, "Invalid code");
      if (dbToken.type !== TOKENS_CONSTANTS.PASSWORD_RESET)
        throw new AppError(403, "Invalid code", false, "Invalid code");
      if (!dbToken.isValid)
        throw new AppError(403, "Code already used", false, "Code already used");
      if (dbToken.expiresAt < new Date())
        throw new AppError(403, "Code expired", false, "Code expired");

      await authRepository.invalidateTokens(
        dbToken.userId,
        TOKENS_CONSTANTS.PASSWORD_RESET,
        t,
      );

      const newToken = generateSecureToken();
      await authRepository.createToken(
        {
          token: hashToken(newToken),
          userId: dbToken.userId,
          oneTime: true,
          isValid: true,
          type: TOKENS_CONSTANTS.PASSWORD_CHANGE,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
        t,
      );
      return { newToken };
    });
    await clearTokenAttempts(normalizedToken);
    return result;
  } catch (error) {
    await recordTokenFailure(normalizedToken).catch(() => {});
    throw error;
  }
}

export async function passwordResetConfirm({ token, password } = {}) {
  const normalizedToken = normalizeToken(token);
  assertTokenFormat(normalizedToken, "failed to fined token");
  await assertTokenAttemptsRemaining(normalizedToken);
  try {
    await sequelize.transaction(async (t) => {
      const hashedToken = hashToken(normalizedToken);
      const dbToken = await authRepository.retrieveTokenByHash(hashedToken, t);
      if (!dbToken)
        throw new AppError(
          403,
          "failed to fined token",
          false,
          "failed to fined token",
        );
      if (dbToken.type !== TOKENS_CONSTANTS.PASSWORD_CHANGE)
        throw new AppError(
          403,
          "invalid token type",
          false,
          "invalid token type",
        );
      if (!dbToken.isValid)
        throw new AppError(
          403,
          "token is not valid",
          false,
          "token is not valid",
        );
      if (dbToken.expiresAt < new Date())
        throw new AppError(403, "token is expired", false, "token is expired");
      const user = await db.User.findByPk(dbToken.userId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!user)
        throw new AppError(404, "User not found", true, "User not found");
      const passwordHash = await bcryptUtil.hashPasswordAsync(password);
      await user.update(
        {
          password: passwordHash,
          tokenVersion: Number(user.tokenVersion ?? 0) + 1,
        },
        { transaction: t },
      );
      await dbToken.update({ isValid: false }, { transaction: t });
      await authRepository.invalidateTokens(
        dbToken.userId,
        TOKENS_CONSTANTS.PASSWORD_RESET,
        t,
      );
      await authRepository.invalidateTokens(
        dbToken.userId,
        TOKENS_CONSTANTS.PASSWORD_CHANGE,
        t,
      );
    });
    await clearTokenAttempts(normalizedToken);
  } catch (error) {
    await recordTokenFailure(normalizedToken).catch(() => {});
    throw error;
  }
}

const authServices = {
  sendVerificationEmail,
  googleAuthRetrieveInfo,
  resolveGoogleSignupIdentity,
  resendVerificationEmail,
  googleAuthSignin,
  loginUser,
  loginWith2fa,
  loginToken,
  refreshUserToken,
  verifyUserManual,
  getUserProfile,
  updatePassword,
  logout,
  verifyAccountConfirm,
  passwordReset,
  passwordResetConfirm,
  verifyResetCode,
};
export default authServices;
