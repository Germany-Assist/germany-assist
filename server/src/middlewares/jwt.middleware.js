import { expressjwt } from "express-jwt";
import {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRE_DURATION,
  REFRESH_TOKEN_EXPIRE_DURATION,
} from "../configs/serverConfig.js";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/error.class.js";
import db from "../database/index.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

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
  return next();
};

/**
 * A removed provider team member keeps a valid JWT until it expires. Check
 * membership state from the database on every authenticated request so
 * revocation takes effect immediately on every route, not only the ones that
 * call checkRoleAndPermission individually.
 */
const requireActiveProviderMembership = async (req, res, next) => {
  if (!req.auth || !PROVIDER_ROLES.includes(req.auth.role)) return next();
  try {
    const role = await db.UserRole.findOne({
      where: { userId: req.auth.id },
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

const authenticateJwt = [
  expressjwt({
    secret: ACCESS_TOKEN_SECRET,
    algorithms: ["HS256"],
    getToken: getBearerToken,
  }),
  rejectTwoFactorChallenge,
  requireActiveProviderMembership,
];

// Used by public endpoints that behave differently for signed-in users
// (e.g. event registration). A missing token is allowed; a bad token is not.
const optionalAuthenticateJwt = [
  expressjwt({
    secret: ACCESS_TOKEN_SECRET,
    algorithms: ["HS256"],
    credentialsRequired: false,
    getToken: getBearerToken,
  }),
  rejectTwoFactorChallenge,
  requireActiveProviderMembership,
];

function verifyRefreshToken(token) {
  try {
    const decode = jwt.verify(token, REFRESH_TOKEN_SECRET);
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
    return decode;
  } catch (error) {
    throw new AppError(401, error.message, true, "invalid token");
  }
}

function generateAccessToken(user) {
  const { id } = user;
  const { role, relatedType, relatedId } = user.UserRole;
  return jwt.sign({ id, role, relatedType, relatedId }, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRE_DURATION,
  });
}
function generateRefreshToken(user) {
  const { id } = user;
  const { role, relatedType, relatedId } = user.UserRole;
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

const jwtUtils = {
  generateTokens,
  generateRefreshToken,
  generateAccessToken,
  generateTwoFactorChallengeToken,
  verifyTwoFactorChallengeToken,
  verifyAccessToken,
  verifyRefreshToken,
  authenticateJwt,
  optionalAuthenticateJwt,
};

export default jwtUtils;
