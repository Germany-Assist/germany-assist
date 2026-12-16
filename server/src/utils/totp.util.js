import crypto from "crypto";
import {
  generateSecret as generateTotpSecret,
  generateSync as generateTotpCode,
  generateURI as generateTotpUri,
  verifySync as verifyTotpCode,
} from "otplib";
import bcryptUtil from "./bcrypt.util.js";

const ISSUER = "Germany Assist";
const RECOVERY_CODE_COUNT = 8;

function normalizeRecoveryCode(code) {
  return String(code || "")
    .replace(/[\s-]/g, "")
    .toUpperCase();
}

export function createSecret() {
  return generateTotpSecret();
}

export function buildOtpauthUrl(secret, account) {
  return generateTotpUri({
    secret,
    issuer: ISSUER,
    label: account || ISSUER,
  });
}

export function generateCode(secret) {
  return generateTotpCode({ secret });
}

export function verifyCode(secret, token) {
  const normalized = String(token || "").replace(/\s/g, "");
  if (!secret || !/^\d{6}$/.test(normalized)) return false;
  try {
    return verifyTotpCode({ token: normalized, secret }).valid === true;
  } catch {
    return false;
  }
}

export function generateRecoveryCodes() {
  return Array.from({ length: RECOVERY_CODE_COUNT }, () => {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

export async function hashRecoveryCodes(codes) {
  return Promise.all(
    codes.map((code) =>
      bcryptUtil.hashPasswordAsync(normalizeRecoveryCode(code)),
    ),
  );
}

export async function matchRecoveryCode(hashedCodes, code) {
  const normalized = normalizeRecoveryCode(code);
  if (!normalized || !Array.isArray(hashedCodes)) return { index: -1 };
  for (let index = 0; index < hashedCodes.length; index += 1) {
    if (await bcryptUtil.hashCompareAsync(normalized, hashedCodes[index])) {
      return { index };
    }
  }
  return { index: -1 };
}

const totpUtil = {
  createSecret,
  buildOtpauthUrl,
  generateCode,
  verifyCode,
  generateRecoveryCodes,
  hashRecoveryCodes,
  matchRecoveryCode,
  normalizeRecoveryCode,
};

export default totpUtil;
