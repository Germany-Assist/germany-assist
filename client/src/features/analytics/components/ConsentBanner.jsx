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
      aria-labelledby="analytics-consent-title"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 rounded-2xl border border-paper-line bg-white p-4 text-ink-900 shadow-xl sm:left-auto sm:right-4 sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:w-[min(24rem,calc(100vw-2rem))] sm:max-w-sm"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-50 text-ink-900"
        >
          <Cookie size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p
              id="analytics-consent-title"
              className="min-w-0 pt-1 text-sm font-semibold text-ink-950"
            >
              {t("analytics.consent.title", "Analytics cookies")}
            </p>
            <button
              type="button"
              onClick={() => decide(false)}
              aria-label={t("common.close", "Close")}
              className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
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
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-solid-strong px-3.5 py-2 text-xs font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("analytics.consent.accept", "Accept analytics")}
            </button>
            <button
              type="button"
              onClick={() => decide(false)}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-paper-line bg-white px-3.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("analytics.consent.decline", "Decline")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
