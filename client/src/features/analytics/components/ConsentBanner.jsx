import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Cookie, X } from "lucide-react";
import { readConsent, setConsent } from "../../../utils/analytics";
import { useT } from "../../../i18n";

/**
 * Minimal, GDPR/TDDDG-compliant consent gate for non-essential analytics.
 * Rendered until the visitor makes a choice; tracking stays off until then.
 * Kept compact so it never hides the hero call to action or the plan panel.
 */
export default function AnalyticsConsentBanner() {
  const t = useT();
  const location = useLocation();
  const [visible, setVisible] = useState(() => !readConsent());
  // The public service profile has a fixed mobile booking bar (z-40) below
  // `lg`. Lift the banner above it so both remain visible and usable.
  const isServiceRoute = /^\/service\/[^/]+\/?$/.test(location.pathname);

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
      className={`fixed inset-x-3 z-50 rounded-2xl border border-paper-line bg-white p-3 text-ink-900 shadow-soft sm:inset-x-auto sm:right-4 sm:w-[min(24rem,calc(100vw-2rem))] sm:p-4 ${
        isServiceRoute
          ? "bottom-[calc(102px+0.75rem+env(safe-area-inset-bottom))] lg:bottom-[max(1rem,env(safe-area-inset-bottom))]"
          : "bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-[max(1rem,env(safe-area-inset-bottom))]"
      }`}
    >
      <button
        type="button"
        onClick={() => decide(false)}
        aria-label={t("common.close", "Close")}
        className="absolute end-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-paper-subtle hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <X size={18} aria-hidden="true" />
      </button>

      <div className="flex flex-col gap-1.5">
        <div className="flex min-h-9 flex-wrap items-center gap-x-3 pe-12">
          <p
            id="analytics-consent-title"
            className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink-950"
          >
            <Cookie
              size={15}
              aria-hidden="true"
              className="hidden shrink-0 text-ink-500 sm:block"
            />
            {t("analytics.consent.title", "Analytics cookies")}
          </p>
          <Link
            to="/legal/privacy"
            className="inline-flex min-h-9 items-center text-xs font-medium text-brand-800 underline decoration-brand-300 underline-offset-2 transition-colors hover:decoration-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("footer.privacy", "Privacy Policy")}
          </Link>
        </div>

        <p className="text-[12.5px] leading-snug text-ink-600 sm:text-[13px]">
          {t(
            "analytics.consent.bodyShort",
            "Nothing is tracked until you accept.",
          )}
        </p>

        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => decide(false)}
            className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-ink-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("analytics.consent.decline", "Decline")}
          </button>
          <button
            type="button"
            onClick={() => decide(true)}
            className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg bg-solid-strong px-3.5 py-2 text-xs font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("analytics.consent.accept", "Accept analytics")}
          </button>
        </div>
      </div>
    </div>
  );
}
