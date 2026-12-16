import emailService from "../../services/email/email.service.js";
import verificationEmailTemplate from "../../services/email/templates/verificationEmailTemplate.js";
import crypto from "crypto";
import { errorLogger } from "../../utils/loggers.js";
import { APP_DOMAIN, FRONTEND_URL } from "../../configs/serverConfig.js";
import userMapper from "../user/user.mapper.js";
import { AppError } from "../../utils/error.class.js";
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
import db from "../../database/index.js";
import { TOKENS_CONSTANTS } from "../../configs/constants.js";
import providerSettingServices from "../providerSettings/providerSetting.services.js";
import adminTwoFactorService from "./adminTwoFactor.service.js";
import { getProviderAccess } from "../providerTeam/team.access.js";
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

const generateSecureToken = () => crypto.randomBytes(4).toString("hex");
const generateToken = (x = 32) => crypto.randomBytes(x).toString("hex");
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export async function googleAuthRetrieveInfo(body) {
  const { credential } = body;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleOAuthConfig.clientId,
    });
    const payload = ticket.getPayload();
    const email = payload.email;
    let user = await userRepository.getUserByEmail(email);
    if (user) {
      return {
        success: false,
        message: "User already exists",
      };
    }
    if (!user) {
      return {
        success: true,
        message: "registration",
        email: payload.email,
        firstName: payload.given_name || null,
        lastName: payload.family_name || null,
        profilePicture: {
          url: payload.picture,
        },
      };
    }
  } catch (error) {
    throw error;
  }
}
export async function googleAuthSignin(body) {
  const t = await sequelize.transaction();
  const { credential } = body;
  let status = 200;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleOAuthConfig.clientId,
    });
    const payload = ticket.getPayload();
    const email = payload.email;
    let user = await userRepository.getUserByEmail(email);
    if (!user) {
      throw new AppError(404, "User not found", true, "User not found");
    }
    assertMembershipActive(user);
    const { accessToken, refreshToken } = jwtUtils.generateTokens(user);
    const sanitizedUser = await userMapper.sanitizeUser(user);
    await t.commit();
    return { accessToken, user: sanitizedUser, refreshToken, status };
  } catch (error) {
    await t.rollback();
    throw error;
  }
}
export async function resendVerificationEmail(userEmail) {
  const RESEND_COOLDOWN_SECONDS = 180; // 3 minutes cooldown
  const t = await sequelize.transaction();

  try {
    // Check for recent verification tokens to enforce cooldown
    const recentTokens = await authRepository.getRecentTokensByEmail(
      userEmail,
      TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      RESEND_COOLDOWN_SECONDS,
    );

    if (recentTokens && recentTokens.length > 0) {
      const lastToken = recentTokens[0];
      const lastSentTime = new Date(lastToken.createdAt);
      const secondsSinceLastSent = (Date.now() - lastSentTime.getTime()) / 1000;
      const remainingSeconds = Math.ceil(
        RESEND_COOLDOWN_SECONDS - secondsSinceLastSent,
      );

      if (remainingSeconds > 0) {
        throw new AppError(
          429,
          `Please wait ${remainingSeconds} seconds before requesting a new code`,
          true,
          `Cooldown active. Try again in ${remainingSeconds} seconds`,
        );
      }
    }

    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    const user = await userRepository.getUserByEmail(userEmail);
    if (!user)
      throw new AppError(404, "User not found", true, "User not found");
    if (user.isVerified)
      throw new AppError(
        400,
        "User is already verified",
        true,
        "User is already verified",
      );
    const userId = user.id;
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      t,
    );
    const databaseToken = {
      token: tokenHash,
      userId: userId,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.EMAIL_VERIFICATION,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    await authRepository.createToken(databaseToken, t);
    const link = `${APP_DOMAIN}/api/auth/verifyAccount?token=${encodeURIComponent(
      token,
    )}`;

    await t.commit();
    const html = verificationEmailTemplate(link, token);
    emailQueue.add("sendEmail", {
      to: userEmail,
      subject: "Verification Email",
      html,
    });
    return { success: true, message: "Verification email sent successfully" };
  } catch (error) {
    await t.rollback();
    errorLogger(error);
    throw error;
  }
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
  const t = await sequelize.transaction();
  try {
    const hashedToken = hashToken(token);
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
    const user = await userRepository.getUserById(dbToken.userId, t);
    await dbToken.update({ isValid: false }, { transaction: t });
    await t.commit();
    return user;
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

export async function refreshUserToken(refreshToken) {
  const { id } = jwtUtils.verifyRefreshToken(refreshToken);
  const user = await userRepository.getUserById(id);
  assertMembershipActive(user);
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

export const loginUser = async (body) => {
  const { email, password } = body;
  const user = await userRepository.loginUser(email);
  if (!user)
    throw new AppError(401, "User not found", true, "invalid credentials");
  const compare = bcryptUtil.hashCompare(password, user.password);
  if (!compare)
    throw new AppError(401, "wrong password", true, "invalid credentials");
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
  return {
    user: sanitizedUser,
    accessToken,
    refreshToken,
  };
};

export async function loginWith2fa({ challengeToken, code }) {
  if (!challengeToken) {
    throw new AppError(401, "Missing challenge token", true, "Missing challenge token");
  }
  const decoded = jwtUtils.verifyTwoFactorChallengeToken(challengeToken);
  const user = await userRepository.getUserById(decoded.id);
  if (!user) {
    throw new AppError(401, "Invalid challenge token", true, "Invalid challenge token");
  }
  assertMembershipActive(user);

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
    throw new AppError(
      401,
      "Invalid authentication code",
      true,
      "Invalid authentication code",
    );
  }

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
  return {
    ...sanitizedUser,
    unReadNotifications: notifications,
    ...(providerAccess ? { providerAccess } : {}),
  };
}
export async function updatePassword({ userId, oldPassword, newPassword }) {
  const user = await userRepository.loginUserId(userId);
  const compare = bcryptUtil.hashCompare(oldPassword, user.password);
  if (!compare)
    throw new AppError(401, "wrong password", true, "invalid credentials");
  const password = bcryptUtil.hashPassword(newPassword);
  await user.update({ password });
}
export async function passwordReset(email) {
  const t = await sequelize.transaction();
  try {
    const user = await userRepository.getUserByEmail(email, t);
    if (!user)
      throw new AppError(404, "User not found", true, "User not found");
    const { id: userId, email: userEmail } = user;
    const recentToken = await authRepository.findRecentToken(
      userId,
      TOKENS_CONSTANTS.PASSWORD_RESET,
      180,
    );
    if (recentToken) {
      throw new AppError(
        429,
        "Please wait before requesting another reset email",
        true,
        `Please wait before requesting another reset email`,
      );
    }
    await authRepository.invalidateTokens(
      userId,
      TOKENS_CONSTANTS.PASSWORD_RESET,
      t,
    );

    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    const databaseToken = {
      token: tokenHash,
      userId: userId,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.PASSWORD_RESET,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    };
    await authRepository.createToken(databaseToken, t);
    const link = `${FRONTEND_URL}/auth/reset-password?token=${encodeURIComponent(
      token,
    )}`;
    const html = passwordResetTemplate({ resetLink: link, token });
    await emailQueue.add("sendEmail", {
      to: userEmail,
      subject: "Password Reset Email",
      html: html,
    });
    await t.commit();
    return true;
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

export async function verifyResetCode({ token }) {
  const t = await sequelize.transaction();
  try {
    const hashedToken = hashToken(token);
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
    const newTokenHash = hashToken(newToken);
    const databaseToken = {
      token: newTokenHash,
      userId: dbToken.userId,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.PASSWORD_CHANGE,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    };
    await authRepository.createToken(databaseToken, t);

    await t.commit();
    return { newToken };
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

export async function passwordResetConfirm({ token, password }) {
  const t = await sequelize.transaction();
  try {
    const hashedToken = hashToken(token);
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
    const user = await userRepository.getUserById(dbToken.userId, t);
    if (!user)
      throw new AppError(404, "User not found", true, "User not found");
    const passwordHash = bcryptUtil.hashPassword(password);
    user.update({ password: passwordHash });
    dbToken.update({ isValid: false });
    await user.save();
    await dbToken.save();
    await t.commit();
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

const authServices = {
  sendVerificationEmail,
  googleAuthRetrieveInfo,
  resendVerificationEmail,
  googleAuthSignin,
  loginUser,
  loginWith2fa,
  loginToken,
  refreshUserToken,
  verifyUserManual,
  getUserProfile,
  updatePassword,
  verifyAccountConfirm,
  passwordReset,
  passwordResetConfirm,
  verifyResetCode,
};
export default authServices;
