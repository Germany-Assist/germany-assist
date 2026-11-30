import { useLanguage } from "./index.jsx";

const LOCALES = {
  en: "en-GB",
  de: "de-DE",
  ar: "ar-DE",
};

/**
 * Locale-aware date/number helpers. Money deliberately stays in the existing
 * de-DE EUR format so prices look identical in every language.
 */
export function useFormatters() {
  const { language } = useLanguage();
  const locale = LOCALES[language] || LOCALES.en;

  const formatDate = (value, fallback = "—") => {
    if (!value) return fallback;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return fallback;
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  };

  const formatDateTime = (value, fallback = "—") => {
    if (!value) return fallback;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return fallback;
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const formatNumber = (value, options = {}) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return new Intl.NumberFormat(locale, options).format(number);
  };

  return { language, locale, formatDate, formatDateTime, formatNumber };
}

export default useFormatters;
