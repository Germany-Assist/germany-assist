import React, { useId } from "react";
import { Languages } from "lucide-react";
import { SUPPORTED_LANGUAGES, useLanguage } from "../../i18n";

/**
 * Global language picker. Native <select> keeps keyboard, screen-reader and
 * mobile behaviour correct without a custom popover.
 */
export default function LanguageSwitcher({
  className = "",
  compact = false,
  label,
  tone = "light",
}) {
  const { language, setLanguage, t } = useLanguage();
  const id = useId();
  const resolvedLabel = label ?? t("common.language", "Language");
  const isDarkSurface = tone === "dark";

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl border ${
        isDarkSurface
          ? "border-white/15 bg-white/10 text-white"
          : "border-slate-200 bg-white text-slate-700"
      } ${className}`}
    >
      <label htmlFor={id} className="sr-only">
        {resolvedLabel}
      </label>
      <Languages
        aria-hidden="true"
        className={`ml-2.5 h-4 w-4 shrink-0 ${
          isDarkSurface ? "text-white/70" : "text-slate-400"
        }`}
      />
      <select
        id={id}
        name="language"
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={resolvedLabel}
        className={`h-11 cursor-pointer rounded-xl bg-transparent pr-2 text-sm font-semibold outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDarkSurface
            ? "text-white focus-visible:outline-white"
            : "text-slate-700 focus-visible:outline-sky-700"
        } ${compact ? "w-[4.9rem]" : "w-[7.2rem]"}`}
      >
        {SUPPORTED_LANGUAGES.map((item) => (
          <option
            key={item.code}
            value={item.code}
            className="bg-white text-slate-900"
          >
            {compact ? item.code.toUpperCase() : item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
