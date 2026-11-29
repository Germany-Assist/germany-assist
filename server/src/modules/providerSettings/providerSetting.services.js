import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";

const DEFAULT_PREFERENCES = {
  disputeAlerts: true,
  orderUpdates: true,
  payoutNotifications: true,
  verificationReminders: true,
  clientMessages: true,
  performanceReports: false,
};

async function getOrCreate(serviceProviderId) {
  let setting = await db.ProviderSetting.findOne({
    where: { serviceProviderId },
  });
  if (!setting) {
    setting = await db.ProviderSetting.create({
      serviceProviderId,
      notificationPreferences: DEFAULT_PREFERENCES,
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
  return serialize(await getOrCreate(serviceProviderId));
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
    if (typeof payload.timezone !== "string" || payload.timezone.length > 64) {
      throw new AppError(422, "Invalid timezone", true, "Invalid timezone");
    }
    updates.timezone = payload.timezone;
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
  return serialize(setting);
}

export async function updateSecurity(serviceProviderId, payload) {
  const setting = await getOrCreate(serviceProviderId);
  const enabled = Boolean(payload.twoFactorEnabled);
  const method = payload.twoFactorMethod || (enabled ? "authenticator" : "none");
  if (!["none", "authenticator", "sms"].includes(method)) {
    throw new AppError(
      422,
      "Invalid two-factor method",
      true,
      "Invalid two-factor method",
    );
  }
  await setting.update({
    twoFactorEnabled: enabled,
    twoFactorMethod: enabled ? method : "none",
  });
  return serialize(setting);
}

const settingsService = { getSettings, updateSettings, updateSecurity };
export default settingsService;
