import db from "../database/index.js";
import { DEFAULT_PROVIDER_PREFERENCES } from "./providerPreferences.util.js";

export const DEFAULT_PROVIDER_TIMEZONE = "Europe/Berlin";

export function normalizeProviderTimezone(value) {
  if (typeof value !== "string") return "";
  return value.trim();
}

/**
 * Pick the saved timezone when the provider profile and the provider settings
 * disagree. A custom timezone always wins over the default so a user's saved
 * choice is never silently reset to Europe/Berlin.
 */
export function pickProviderTimezone(settingTimezone, providerTimezone) {
  const fromSettings = normalizeProviderTimezone(settingTimezone);
  const fromProfile = normalizeProviderTimezone(providerTimezone);
  if (fromSettings && fromSettings !== DEFAULT_PROVIDER_TIMEZONE) {
    return fromSettings;
  }
  if (fromProfile && fromProfile !== DEFAULT_PROVIDER_TIMEZONE) {
    return fromProfile;
  }
  return fromSettings || fromProfile || DEFAULT_PROVIDER_TIMEZONE;
}

/**
 * Make the provider profile timezone and the provider settings timezone agree.
 * The value is stored in both places because the public profile reads
 * ServiceProvider.timezone while the portal preferences read ProviderSetting.
 */
export async function resolveProviderTimezone(
  serviceProviderId,
  { setting = null, provider = null } = {},
) {
  const settingRow =
    setting ||
    (await db.ProviderSetting.findOne({ where: { serviceProviderId } }));
  const providerRow =
    provider ||
    (await db.ServiceProvider.findByPk(serviceProviderId, {
      attributes: ["id", "timezone"],
    }));
  const timezone = pickProviderTimezone(
    settingRow?.timezone,
    providerRow?.timezone,
  );

  if (
    settingRow &&
    normalizeProviderTimezone(settingRow.timezone) !== timezone
  ) {
    await settingRow.update({ timezone });
  }
  if (
    providerRow &&
    normalizeProviderTimezone(providerRow.timezone) !== timezone
  ) {
    await providerRow.update({ timezone });
  }
  return timezone;
}

/**
 * Persist an explicit timezone change to both stores. Creates the settings
 * row when it does not exist yet so a profile save is not lost on first load.
 */
export async function syncProviderTimezone(
  serviceProviderId,
  timezone,
  { setting = null, provider = null } = {},
) {
  const next =
    normalizeProviderTimezone(timezone) || DEFAULT_PROVIDER_TIMEZONE;
  let settingRow =
    setting ||
    (await db.ProviderSetting.findOne({ where: { serviceProviderId } }));
  if (!settingRow) {
    settingRow = await db.ProviderSetting.create({
      serviceProviderId,
      timezone: next,
      notificationPreferences: DEFAULT_PROVIDER_PREFERENCES,
    });
  } else if (normalizeProviderTimezone(settingRow.timezone) !== next) {
    await settingRow.update({ timezone: next });
  }

  const providerRow =
    provider ||
    (await db.ServiceProvider.findByPk(serviceProviderId, {
      attributes: ["id", "timezone"],
    }));
  if (
    providerRow &&
    normalizeProviderTimezone(providerRow.timezone) !== next
  ) {
    await providerRow.update({ timezone: next });
  }
  return next;
}

export default {
  DEFAULT_PROVIDER_TIMEZONE,
  normalizeProviderTimezone,
  pickProviderTimezone,
  resolveProviderTimezone,
  syncProviderTimezone,
};
