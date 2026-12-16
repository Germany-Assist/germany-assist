import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import totpUtil from "../../utils/totp.util.js";

export const ADMIN_ROLES = ["admin", "super_admin"];

async function getSetting(userId) {
  return db.UserTwoFactorSetting.findOne({ where: { userId } });
}

export async function setupTwoFactor(userId) {
  const user = await db.User.findByPk(userId, {
    attributes: ["id", "email"],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }

  let setting = await getSetting(userId);
  if (!setting) {
    setting = await db.UserTwoFactorSetting.create({ userId });
  }
  if (setting.twoFactorEnabled) {
    throw new AppError(
      409,
      "Two-factor authentication is already enabled. Disable it with a current code before setting it up again.",
      true,
      "Two-factor authentication is already enabled",
    );
  }

  const secret = totpUtil.createSecret();
  const account = user.email || String(userId);
  const otpauthUrl = totpUtil.buildOtpauthUrl(secret, account);

  // Secret stays pending until /admin/2fa/enable proves possession.
  await setting.update({
    twoFactorSecret: secret,
    twoFactorRecoveryCodes: null,
    twoFactorEnabled: false,
    twoFactorMethod: "none",
  });

  return { secret, otpauthUrl };
}

export async function enableTwoFactor(userId, code) {
  const setting = await getSetting(userId);
  if (!setting || !setting.twoFactorSecret) {
    throw new AppError(
      422,
      "Two-factor setup has not been started",
      true,
      "Two-factor setup has not been started",
    );
  }
  if (setting.twoFactorEnabled) {
    throw new AppError(
      409,
      "Two-factor authentication is already enabled",
      true,
      "Two-factor authentication is already enabled",
    );
  }
  if (!totpUtil.verifyCode(setting.twoFactorSecret, code)) {
    throw new AppError(
      422,
      "Invalid authentication code",
      true,
      "Invalid authentication code",
    );
  }

  const recoveryCodes = totpUtil.generateRecoveryCodes();
  await setting.update({
    twoFactorEnabled: true,
    twoFactorMethod: "authenticator",
    twoFactorRecoveryCodes: await totpUtil.hashRecoveryCodes(recoveryCodes),
  });

  return { success: true, recoveryCodes };
}

export async function disableTwoFactor(userId, code) {
  const setting = await getSetting(userId);
  if (
    !setting ||
    !setting.twoFactorEnabled ||
    !setting.twoFactorSecret
  ) {
    throw new AppError(
      422,
      "Two-factor authentication is not enabled",
      true,
      "Two-factor authentication is not enabled",
    );
  }

  const valid = await verifySecondFactor(userId, code, {
    consumeRecoveryCode: true,
  });
  if (!valid) {
    throw new AppError(
      422,
      "Invalid authentication code",
      true,
      "Invalid authentication code",
    );
  }

  await setting.update({
    twoFactorEnabled: false,
    twoFactorMethod: "none",
    twoFactorSecret: null,
    twoFactorRecoveryCodes: null,
  });

  return { success: true };
}

export async function getStatus(userId) {
  const setting = await getSetting(userId);
  const enabled = Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);
  return {
    enabled,
    method: enabled ? setting.twoFactorMethod || "authenticator" : "none",
  };
}

export async function requiresTwoFactor(user) {
  const role = user?.UserRole?.role;
  if (!ADMIN_ROLES.includes(role)) return false;
  const setting = await getSetting(user.id);
  return Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);
}

export async function verifySecondFactor(
  userId,
  code,
  { consumeRecoveryCode = false } = {},
) {
  if (!userId) return false;
  const setting = await getSetting(userId);
  if (!setting || !setting.twoFactorEnabled || !setting.twoFactorSecret) {
    return false;
  }
  if (totpUtil.verifyCode(setting.twoFactorSecret, code)) return true;

  const { index } = await totpUtil.matchRecoveryCode(
    setting.twoFactorRecoveryCodes,
    code,
  );
  if (index < 0) return false;

  if (consumeRecoveryCode) {
    const remaining = [...setting.twoFactorRecoveryCodes];
    remaining.splice(index, 1);
    await setting.update({ twoFactorRecoveryCodes: remaining });
  }
  return true;
}

const adminTwoFactorService = {
  getStatus,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  requiresTwoFactor,
  verifySecondFactor,
};
export default adminTwoFactorService;
