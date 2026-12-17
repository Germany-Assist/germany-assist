import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import totpUtil from "../../utils/totp.util.js";
import { DEFAULT_PROVIDER_PREFERENCES as DEFAULT_PREFERENCES } from "../../utils/providerPreferences.util.js";
import {
  DEFAULT_PROVIDER_TIMEZONE,
  normalizeProviderTimezone,
  resolveProviderTimezone,
  syncProviderTimezone,
} from "../../utils/providerTimezone.util.js";

async function getOrCreate(serviceProviderId) {
  let setting = await db.ProviderSetting.findOne({
    where: { serviceProviderId },
  });
  if (!setting) {
    const provider = await db.ServiceProvider.findByPk(serviceProviderId, {
      attributes: ["id", "timezone"],
    });
    setting = await db.ProviderSetting.create({
      serviceProviderId,
      notificationPreferences: DEFAULT_PREFERENCES,
      timezone:
        normalizeProviderTimezone(provider?.timezone) ||
        DEFAULT_PROVIDER_TIMEZONE,
    });
  }
  return setting;
}

function serialize(setting) {
  const plain = setting.toJSON();
  return {
    language: plain.language,
    timezone: plain.timezone,
    notificationPreferences: {
      ...DEFAULT_PREFERENCES,
      ...(plain.notificationPreferences || {}),
    },
    twoFactorEnabled: plain.twoFactorEnabled,
    twoFactorMethod: plain.twoFactorMethod,
    payoutMethod: plain.payoutMethod || {},
  };
}

export async function getSettings(serviceProviderId) {
  const setting = await getOrCreate(serviceProviderId);
  // The provider profile and settings share one timezone. Resolve any legacy
  // mismatch so both pages show the same saved value.
  const timezone = await resolveProviderTimezone(serviceProviderId, { setting });
  return { ...serialize(setting), timezone };
}

export async function updateSettings(serviceProviderId, payload) {
  const setting = await getOrCreate(serviceProviderId);
  const updates = {};

  if (payload.language !== undefined) {
    if (typeof payload.language !== "string" || payload.language.length > 8) {
      throw new AppError(422, "Invalid language", true, "Invalid language");
    }
    updates.language = payload.language;
  }
  if (payload.timezone !== undefined) {
    if (typeof payload.timezone !== "string") {
      throw new AppError(422, "Invalid timezone", true, "Invalid timezone");
    }
    const timezone = normalizeProviderTimezone(payload.timezone);
    if (!timezone || timezone.length > 64) {
      throw new AppError(422, "Invalid timezone", true, "Invalid timezone");
    }
    updates.timezone = timezone;
  }
  if (payload.notificationPreferences !== undefined) {
    const prefs = payload.notificationPreferences;
    if (typeof prefs !== "object" || Array.isArray(prefs) || prefs === null) {
      throw new AppError(
        422,
        "Notification preferences must be an object",
        true,
        "Notification preferences must be an object",
      );
    }
    const merged = { ...DEFAULT_PREFERENCES, ...(setting.notificationPreferences || {}) };
    Object.keys(DEFAULT_PREFERENCES).forEach((key) => {
      if (prefs[key] !== undefined) merged[key] = Boolean(prefs[key]);
    });
    updates.notificationPreferences = merged;
  }
  if (payload.payoutMethod !== undefined) {
    if (
      typeof payload.payoutMethod !== "object" ||
      Array.isArray(payload.payoutMethod)
    ) {
      throw new AppError(
        422,
        "Payout method must be an object",
        true,
        "Payout method must be an object",
      );
    }
    updates.payoutMethod = payload.payoutMethod;
  }

  await setting.update(updates);
  if (updates.timezone !== undefined) {
    await syncProviderTimezone(serviceProviderId, updates.timezone, { setting });
  }
  return serialize(setting);
}

/**
 * Two-factor authentication can only be changed through the dedicated
 * /2fa/setup, /2fa/enable and /2fa/disable endpoints (which require a valid
 * TOTP code). This endpoint is intentionally a no-op for 2FA fields and only
 * exists for unrelated security preferences.
 */
export async function updateSecurity(serviceProviderId, _payload = {}) {
  const setting = await getOrCreate(serviceProviderId);
  return serialize(setting);
}

export async function setupTwoFactor(serviceProviderId) {
  const setting = await getOrCreate(serviceProviderId);
  if (setting.twoFactorEnabled) {
    throw new AppError(
      409,
      "Two-factor authentication is already enabled. Disable it with a current code before setting it up again.",
      true,
      "Two-factor authentication is already enabled",
    );
  }
  const provider = await db.ServiceProvider.findByPk(serviceProviderId, {
    attributes: ["id", "email", "name"],
  });
  if (!provider) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }

  const secret = totpUtil.createSecret();
  const account = provider.email || provider.name || String(serviceProviderId);
  const otpauthUrl = totpUtil.buildOtpauthUrl(secret, account);

  // A secret is pending until the provider proves possession with /2fa/enable.
  await setting.update({
    twoFactorSecret: secret,
    twoFactorRecoveryCodes: null,
    twoFactorEnabled: false,
    twoFactorMethod: "none",
    twoFactorUpdatedAt: new Date(),
  });

  return { secret, otpauthUrl };
}

export async function enableTwoFactor(serviceProviderId, code) {
  const setting = await getOrCreate(serviceProviderId);
  if (!setting.twoFactorSecret) {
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
    twoFactorUpdatedAt: new Date(),
  });

  return { success: true, recoveryCodes };
}

export async function disableTwoFactor(serviceProviderId, code) {
  const setting = await getOrCreate(serviceProviderId);
  if (!setting.twoFactorEnabled || !setting.twoFactorSecret) {
    throw new AppError(
      422,
      "Two-factor authentication is not enabled",
      true,
      "Two-factor authentication is not enabled",
    );
  }

  const valid = await verifySecondFactor(serviceProviderId, code, {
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
    twoFactorUpdatedAt: new Date(),
  });

  return { success: true };
}

/**
 * Verifies a TOTP token or a one-time recovery code for a provider. Returns
 * true when the code is accepted and consumes the recovery code when used.
 */
export async function verifySecondFactor(
  serviceProviderId,
  code,
  { consumeRecoveryCode = false } = {},
) {
  if (!serviceProviderId) return false;
  const setting = await db.ProviderSetting.findOne({
    where: { serviceProviderId },
  });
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
    await setting.update({
      twoFactorRecoveryCodes: remaining,
      twoFactorUpdatedAt: new Date(),
    });
  }
  return true;
}

const settingsService = {
  getSettings,
  updateSettings,
  updateSecurity,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  verifySecondFactor,
};
export default settingsService;
