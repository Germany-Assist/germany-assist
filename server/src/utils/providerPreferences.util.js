import db from "../database/index.js";

/**
 * Default provider notification preferences. Kept in one place so the settings
 * API, the settings UI and every notification producer agree on the keys.
 */
export const DEFAULT_PROVIDER_PREFERENCES = {
  disputeAlerts: true,
  orderUpdates: true,
  payoutNotifications: true,
  verificationReminders: true,
  clientMessages: true,
  performanceReports: false,
};

export async function getProviderNotificationPreferences(serviceProviderId) {
  if (!serviceProviderId) return { ...DEFAULT_PROVIDER_PREFERENCES };
  try {
    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId },
      attributes: ["notificationPreferences"],
    });
    return {
      ...DEFAULT_PROVIDER_PREFERENCES,
      ...(setting?.notificationPreferences || {}),
    };
  } catch {
    // A preference lookup must never drop an operational notification.
    return { ...DEFAULT_PROVIDER_PREFERENCES };
  }
}

/**
 * Returns true unless the provider explicitly turned this alert type off.
 * Providers without a settings row keep every default-on alert.
 */
export async function isProviderNotificationEnabled(serviceProviderId, key) {
  if (!serviceProviderId) return true;
  const preferences = await getProviderNotificationPreferences(serviceProviderId);
  return preferences[key] !== false;
}

export default {
  DEFAULT_PROVIDER_PREFERENCES,
  getProviderNotificationPreferences,
  isProviderNotificationEnabled,
};
