import { expressjwt } from "express-jwt";
import {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRE_DURATION,
  REFRESH_TOKEN_EXPIRE_DURATION,
} from "../configs/serverConfig.js";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/error.class.js";

const getBearerToken = (req) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.split(" ")[0] === "Bearer"
  ) {
    return req.headers.authorization.split(" ")[1];
  }
  return null;
};

const authenticateJwt = expressjwt({
  secret: ACCESS_TOKEN_SECRET,
  algorithms: ["HS256"],
  getToken: getBearerToken,
});

// Used by public endpoints that behave differently for signed-in users
// (e.g. event registration). A missing token is allowed; a bad token is not.
const optionalAuthenticateJwt = expressjwt({
  secret: ACCESS_TOKEN_SECRET,
  algorithms: ["HS256"],
  credentialsRequired: false,
  getToken: getBearerToken,
});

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
  return jwt.sign({ id, role, relatedType, relatedId }, REFRESH_TOKEN_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRE_DURATION,
  });
}

function generateTokens(user) {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  return { accessToken, refreshToken };
}
const jwtUtils = {
  generateTokens,
  generateRefreshToken,
  generateAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
  authenticateJwt,
  optionalAuthenticateJwt,
};

export default jwtUtils;
