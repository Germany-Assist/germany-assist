import { SUPPORTED_LANGUAGES } from "../../i18n";

export const PROVIDER_LANGUAGE_STORAGE_KEY = "ga_language";

export function readStoredLanguage() {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(PROVIDER_LANGUAGE_STORAGE_KEY);
    return SUPPORTED_LANGUAGES.some((item) => item.code === stored)
      ? stored
      : null;
  } catch {
    return null;
  }
}

/**
 * Apply the language saved in the provider's account settings.
 *
 * `ga_language` is the explicit device choice written by the language switcher
 * and by the Settings selector. The provider setting fills in the language on
 * a device with no stored choice (for example after signing in on a new
 * browser). When the two differ, the explicit device choice wins so a provider
 * action or an in-progress unsaved selection is not overwritten; saving the
 * Settings region form persists the current choice back to the account.
 */
export function reconcileProviderLanguage(
  savedLanguage,
  currentLanguage,
  setLanguage,
) {
  const code = String(savedLanguage || "").toLowerCase();
  if (!SUPPORTED_LANGUAGES.some((item) => item.code === code)) return false;
  const stored = readStoredLanguage();
  if (stored && stored !== code) return false;
  if (stored && currentLanguage !== code) {
    setLanguage(code);
    return true;
  }
  if (!stored) {
    if (currentLanguage !== code) setLanguage(code);
    return true;
  }
  return true;
}

export default reconcileProviderLanguage;
