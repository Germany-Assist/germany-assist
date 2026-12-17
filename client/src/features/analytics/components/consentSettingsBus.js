export const PRIVACY_SETTINGS_EVENT = "ga:open-privacy-settings";

/**
 * Ask the always-mounted analytics consent component to open its settings
 * dialog. Used by the footer and any other persistent entry point.
 */
export const openPrivacySettings = () => {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.CustomEvent === "function") {
      window.dispatchEvent(new window.CustomEvent(PRIVACY_SETTINGS_EVENT));
    } else if (typeof Event === "function") {
      window.dispatchEvent(new Event(PRIVACY_SETTINGS_EVENT));
    }
  } catch {
    // Opening settings must never break navigation or footer rendering.
  }
};

export default openPrivacySettings;
