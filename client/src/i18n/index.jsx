/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import enMessages from "./locales/en/index.js";
import deMessages from "./locales/de/index.js";
import arMessages from "./locales/ar/index.js";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

const dictionaries = {
  en: enMessages,
  de: deMessages,
  ar: arMessages,
};

const STORAGE_KEY = "ga_language";

const LanguageContext = createContext(null);

function initialLanguage() {
  if (typeof window === "undefined") return "en";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return SUPPORTED_LANGUAGES.some((item) => item.code === stored)
    ? stored
    : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  const setLanguage = useCallback((code) => {
    if (!SUPPORTED_LANGUAGES.some((item) => item.code === code)) return;
    setLanguageState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Storage can be unavailable in private mode; language still changes.
    }
  }, []);

  useEffect(() => {
    const config =
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ||
      SUPPORTED_LANGUAGES[0];
    document.documentElement.lang = config.code;
    document.documentElement.dir = config.dir;

    const title = dictionaries[language]?.["meta.title"] ?? dictionaries.en["meta.title"];
    if (title) document.title = title;
    const description = document.querySelector('meta[name="description"]');
    const descriptionText =
      dictionaries[language]?.["meta.description"] ??
      dictionaries.en["meta.description"];
    if (description && descriptionText) {
      description.setAttribute("content", descriptionText);
    }
  }, [language]);

  const value = useMemo(() => {
    const t = (key, fallbackOrParams, maybeParams) => {
      let fallback = fallbackOrParams;
      let params = maybeParams;

      // Allow both t(key, "fallback", { name }) and the common shorthand
      // t(key, { name }). Several feature modules use the shorthand.
      if (
        fallbackOrParams &&
        typeof fallbackOrParams === "object" &&
        !Array.isArray(fallbackOrParams)
      ) {
        params = fallbackOrParams;
        fallback = undefined;
      }

      const text =
        dictionaries[language]?.[key] ??
        dictionaries.en[key] ??
        fallback ??
        key;
      if (!params || typeof params !== "object") return text;
      return String(text).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) =>
        params[name] === undefined ? match : String(params[name]),
      );
    };
    return { language, setLanguage, t, dir: language === "ar" ? "rtl" : "ltr" };
  }, [language, setLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

export function useT() {
  return useLanguage().t;
}
