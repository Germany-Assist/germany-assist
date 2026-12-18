import { expressjwt } from "express-jwt";
import {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRE_DURATION,
  REFRESH_TOKEN_EXPIRE_DURATION,
} from "../configs/serverConfig.js";
import jwt from "jsonwebtoken";
import { AppError, codedAppError } from "../utils/error.class.js";
import db from "../database/index.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const EMPLOYER_ROLES = ["employer_root", "employer_rep"];
const MEMBERSHIP_ROLES = [...PROVIDER_ROLES, ...EMPLOYER_ROLES];
const VALID_ACCOUNT_ROLES = new Set([
  "service_provider_root",
  "service_provider_rep",
  "employer_root",
  "employer_rep",
  "client",
  "admin",
  "super_admin",
  "affiliate",
]);

function assertAccountRole(user) {
  const role = user?.UserRole?.role;
  if (!role || !VALID_ACCOUNT_ROLES.has(role)) {
    throw new AppError(
      403,
      "User role is required",
      true,
      "Choose an account role before continuing.",
    );
  }
  return role;
}

const getBearerToken = (req) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.split(" ")[0] === "Bearer"
  ) {
    return req.headers.authorization.split(" ")[1];
  }
  return null;
};

const rejectTwoFactorChallenge = (req, res, next) => {
  if (!req.auth) return next();
  // A first-factor challenge token proves the password only. It must never be
  // accepted as a normal bearer token by authenticated endpoints.
  if (req.auth?.type === "2fa") {
    return next(
      new AppError(
        401,
        "two-factor challenge token cannot be used as an access token",
        true,
        "Two-factor authentication required",
      ),
    );
  }
  // A Google signup ticket proves the Google identity only until a role and
  // account have been chosen; it is never a platform session token.
  if (req.auth.type === "google_signup") {
    return next(
      new AppError(
        401,
        "google signup ticket cannot be used as an access token",
        true,
        "Choose an account role to finish signing up.",
      ),
    );
  }
  if (!req.auth.role || !VALID_ACCOUNT_ROLES.has(req.auth.role)) {
    return next(
      new AppError(
        403,
        "Account role is required",
        true,
        "Choose an account role before continuing.",
      ),
    );
  }
  return next();
};

/**
 * A removed team member — provider OR employer (ADR 0015 review M1) — keeps a
 * valid JWT until it expires. Check membership state from the database on
 * every authenticated request so revocation takes effect immediately on every
 * route (including chat, which only uses authenticateJwt), not only the ones
 * that call checkRoleAndPermission individually.
 */
const requireActiveMembership = async (req, res, next) => {
  if (!req.auth || !MEMBERSHIP_ROLES.includes(req.auth.role)) return next();
  try {
    const role = await db.UserRole.findOne({
      where: { userId: req.auth.id, role: req.auth.role },
      attributes: ["id", "isActive", "role"],
    });
    if (!role || role.isActive === false) {
      return next(
        new AppError(
          403,
          "Team membership is inactive",
          true,
          "Your access to this team has been removed",
        ),
      );
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const requestPathname = (req) => {
  const raw = String(req.originalUrl || req.url || "");
  const path = raw.split("?")[0] || "/";
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
};

// Deactivated accounts may still sign in and read status/finance/settings,
// cancel deletion and withdraw their remaining balance, but must not create
// orders, chats, bookings, events or other new content while the grace period
// runs.
const isAllowedDeactivatedMutation = (method, pathname) => {
  if (method === "POST") {
    if (
      pathname === "/api/user/account-deletion" ||
      pathname === "/api/user/account-deletion/cancel" ||
      pathname === "/api/user/account-deletion/reauth-code" ||
      pathname === "/api/analytics/consent" ||
      pathname === "/api/payouts/provider/withdrawals" ||
      /^\/api\/payouts\/provider\/withdrawals\/[^/]+\/cancel$/.test(pathname)
    ) {
      return true;
    }
  }
  return pathname === "/api/auth/logout";
};

const enforceDeactivationGuard = async (req, res, next) => {
  if (!req.auth || !req.auth.id) return next();
  // Admin accounts cannot enter the self-service deletion flow.
  if (req.auth.role === "admin" || req.auth.role === "super_admin") {
    return next();
  }
  const method = String(req.method || "").toUpperCase();
  try {
    const user = await db.User.findOne({
      where: { id: req.auth.id },
      attributes: ["id", "isDeactivated", "deletedAt"],
      paranoid: false,
    });
    // Fail closed for every method once the account is missing or has
    // completed deletion (anonymized + soft-deleted); stale access tokens must
    // not keep reading data.
    if (!user || user.deletedAt) {
      return next(
        new AppError(
          403,
          "Account is no longer active",
          true,
          "This account is no longer active.",
        ),
      );
    }
    if (!MUTATING_METHODS.has(method)) return next();
    if (isAllowedDeactivatedMutation(method, requestPathname(req))) {
      return next();
    }
    if (user.isDeactivated === true) {
      return next(
        new AppError(
          403,
          "Account is deactivated pending deletion",
          true,
          "Account is deactivated pending deletion",
        ),
      );
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

// ADR 0016: email verification gates every authenticated route centrally, not
// only the ones that call checkRoleAndPermission, so a future route that
// forgets the per-route check can no longer leak access to unverified users.
// The allowlist keeps only what an unverified account legitimately needs with
// a legacy session: reading its own profile for the verification-pending
// screen. Verification and resend endpoints are unauthenticated token/email
// flows and are unaffected by this guard.
const VERIFIED_USER_ALLOWLIST = new Set([
  "GET /api/auth/profile",
  "GET /api/auth/login",
]);

const requireVerifiedUser = async (req, res, next) => {
  if (!req.auth || !req.auth.id) return next();
  const method = String(req.method || "").toUpperCase();
  if (VERIFIED_USER_ALLOWLIST.has(`${method} ${requestPathname(req)}`)) {
    return next();
  }
  try {
    const user = await db.User.findOne({
      where: { id: req.auth.id },
      attributes: ["id", "isVerified"],
      paranoid: false,
    });
    // Fail closed: a missing or soft-deleted account and an unverified account
    // are both rejected. Deleted accounts are already stopped by
    // enforceDeactivationGuard earlier in the chain.
    if (!user || !user.isVerified) {
      return next(
        codedAppError(
          403,
          "EMAIL_NOT_VERIFIED",
          "Unverified User",
          "Please verify your email address to continue.",
        ),
      );
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

const authenticateJwt = [
  expressjwt({
    secret: ACCESS_TOKEN_SECRET,
    algorithms: ["HS256"],
    getToken: getBearerToken,
  }),
  rejectTwoFactorChallenge,
  requireActiveMembership,
  enforceDeactivationGuard,
  requireVerifiedUser,
];

// Used by public endpoints that behave differently for signed-in users
// (e.g. event registration). A missing token is allowed; a bad token is not.
// A presented token that belongs to an unverified account is rejected too:
// anonymous access still works, but an unverified session gains nothing.
const optionalAuthenticateJwt = [
  expressjwt({
    secret: ACCESS_TOKEN_SECRET,
    algorithms: ["HS256"],
    credentialsRequired: false,
    getToken: getBearerToken,
  }),
  rejectTwoFactorChallenge,
  requireActiveMembership,
  enforceDeactivationGuard,
  requireVerifiedUser,
];

function verifyRefreshToken(token) {
  try {
    const decode = jwt.verify(token, REFRESH_TOKEN_SECRET);
    if (decode?.type === "2fa" || decode?.type === "google_signup") {
      throw new AppError(401, "invalid token", true, "invalid token");
    }
    return decode;
  } catch (error) {
    throw new AppError(401, "invalid token", true, "invalid token");
  }
}
function verifyAccessToken(token) {
  try {
    const decode = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (decode?.type === "2fa") {
      throw new AppError(
        401,
        "two-factor challenge token cannot be used as an access token",
        true,
        "Two-factor authentication required",
      );
    }
    if (decode?.type === "google_signup") {
      throw new AppError(
        401,
        "google signup ticket cannot be used as an access token",
        true,
        "Choose an account role to finish signing up.",
      );
    }
    if (
      typeof decode?.role !== "string" ||
      !VALID_ACCOUNT_ROLES.has(decode.role)
    ) {
      throw new AppError(
        401,
        "account role is required",
        true,
        "invalid token",
      );
    }
    return decode;
  } catch (error) {
    throw new AppError(401, error.message, true, "invalid token");
  }
}

function generateAccessToken(user) {
  const { id } = user;
  const role = assertAccountRole(user);
  const { relatedType, relatedId } = user.UserRole;
  return jwt.sign({ id, role, relatedType, relatedId }, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRE_DURATION,
  });
}
function generateRefreshToken(user) {
  const { id } = user;
  const role = assertAccountRole(user);
  const { relatedType, relatedId } = user.UserRole;
  const tokenVersion = Number(user.tokenVersion ?? 0);
  return jwt.sign(
    { id, role, relatedType, relatedId, tv: tokenVersion },
    REFRESH_TOKEN_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRE_DURATION,
    },
  );
}

function generateTokens(user) {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  return { accessToken, refreshToken };
}

// Short-lived token proving the first factor (password) succeeded. It is not an
// access token: it carries type "2fa" and is rejected by authenticateJwt,
// optionalAuthenticateJwt and verifyAccessToken.
function generateTwoFactorChallengeToken(user) {
  return jwt.sign({ id: user.id, type: "2fa" }, ACCESS_TOKEN_SECRET, {
    expiresIn: "5m",
  });
}

function verifyTwoFactorChallengeToken(token) {
  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (decoded.type !== "2fa" || !decoded.id) {
      throw new AppError(401, "invalid challenge token", true, "invalid challenge token");
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, "invalid challenge token", true, "invalid challenge token");
  }
}

function generateGoogleSignupTicket(profile) {
  const sub = typeof profile?.sub === "string" ? profile.sub.trim() : "";
  const email = typeof profile?.email === "string" ? profile.email.trim() : "";
  if (!sub || !email) {
    throw new AppError(
      401,
      "Google account email is not verified",
      true,
      "Google sign-in failed",
    );
  }
  return jwt.sign(
    {
      type: "google_signup",
      sub,
      email,
      firstName: profile.firstName || null,
      lastName: profile.lastName || null,
      picture: profile.picture || null,
    },
    ACCESS_TOKEN_SECRET,
    { expiresIn: "15m" },
  );
}

function verifyGoogleSignupTicket(token) {
  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (
      decoded?.type !== "google_signup" ||
      typeof decoded.sub !== "string" ||
      !decoded.sub.trim() ||
      typeof decoded.email !== "string" ||
      !decoded.email.trim()
    ) {
      throw new AppError(
        401,
        "invalid google signup ticket",
        true,
        "Google sign-up expired. Continue with Google again.",
      );
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      401,
      "invalid google signup ticket",
      true,
      "Google sign-up expired. Continue with Google again.",
    );
  }
}

const jwtUtils = {
  generateTokens,
  generateRefreshToken,
  generateAccessToken,
  generateTwoFactorChallengeToken,
  verifyTwoFactorChallengeToken,
  generateGoogleSignupTicket,
  verifyGoogleSignupTicket,
  verifyAccessToken,
  verifyRefreshToken,
  authenticateJwt,
  optionalAuthenticateJwt,
};

export default jwtUtils;
