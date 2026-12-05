import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import { useT } from "../../i18n";

/**
 * Global light/dark switch. The choice is persisted in `ga_theme` and applied
 * on <html> before first paint (see the boot script in index.html), so it
 * survives reloads and stays consistent across every route.
 */
export default function ThemeToggle({ className = "", compact = false }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const t = useT();
  const isDark = resolvedTheme === "dark";
  const label = t(
    isDark ? "common.theme.toLight" : "common.theme.toDark",
    isDark ? "Switch to light mode" : "Switch to dark mode",
  );

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-theme-toggle="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-paper-line bg-white text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
        compact ? "h-10 w-10" : "h-11 w-11"
      } ${className}`}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}
