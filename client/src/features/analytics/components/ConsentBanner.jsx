import React, { useState } from "react";
import { Cookie, X } from "lucide-react";
import { readConsent, setConsent } from "../../../utils/analytics";
import { useT } from "../../../i18n";

/**
 * Minimal, GDPR/TDDDG-compliant consent gate for non-essential analytics.
 * Rendered until the visitor makes a choice; tracking stays off until then.
 */
export default function AnalyticsConsentBanner() {
  const t = useT();
  const [visible, setVisible] = useState(() => !readConsent());

  if (!visible) return null;

  const decide = (analytics) => {
    setConsent({ analytics, marketing: false });
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label={t("analytics.consent.title", "Analytics cookies")}
      className="pointer-events-none fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-paper-line bg-white p-4 shadow-xl sm:inset-x-auto sm:right-5 sm:left-5"
    >
      <div className="pointer-events-auto flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-50 text-ink-900">
          <Cookie size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-950">
            {t("analytics.consent.title", "Analytics cookies")}
          </p>
          <p className="mt-1 text-sm text-ink-600">
            {t(
              "analytics.consent.body",
              "We use privacy-friendly, first-party analytics to understand which countries visit us and how people find help. Nothing is tracked until you accept.",
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => decide(true)}
              className="rounded-lg bg-solid-strong px-3 py-1.5 text-xs font-semibold text-white hover:bg-solid-hover"
            >
              {t("analytics.consent.accept", "Accept analytics")}
            </button>
            <button
              type="button"
              onClick={() => decide(false)}
              className="rounded-lg border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-50"
            >
              {t("analytics.consent.decline", "Decline")}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => decide(false)}
          aria-label={t("common.close", "Close")}
          className="rounded-lg p-1 text-ink-400 hover:bg-ink-50 hover:text-ink-700"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
