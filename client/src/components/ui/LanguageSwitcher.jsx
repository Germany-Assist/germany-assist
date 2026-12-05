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
      className={`inline-flex items-center gap-1 rounded-full border ${
        isDarkSurface
          ? "border-fixed-white/15 bg-fixed-white/10 text-fixed-white"
          : "border-paper-line bg-white text-ink-600"
      } ${className}`}
    >
      <label htmlFor={id} className="sr-only">
        {resolvedLabel}
      </label>
      <Languages
        aria-hidden="true"
        className={`ml-3 h-3.5 w-3.5 shrink-0 ${
          isDarkSurface ? "text-fixed-white/70" : "text-ink-500"
        }`}
      />
      <select
        id={id}
        name="language"
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={resolvedLabel}
        className={`h-10 cursor-pointer rounded-full bg-transparent pr-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDarkSurface
            ? "text-fixed-white focus-visible:outline-fixed-white"
            : "text-ink-600 focus-visible:outline-ink-900"
        } ${compact ? "w-[4.4rem]" : "w-[7rem]"}`}
      >
        {SUPPORTED_LANGUAGES.map((item) => (
          <option
            key={item.code}
            value={item.code}
            className="bg-white font-sans text-ink-900"
          >
            {compact ? item.code.toUpperCase() : item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
