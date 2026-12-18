import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, X } from "lucide-react";
import ModalPortal from "../../../components/ui/ModalPortal";
import { useDialogA11y } from "../../../components/ui/useDialogA11y";
import { useT } from "../../../i18n";
import {
  readConsent,
  setConsent,
} from "../../../utils/analytics";
import { PRIVACY_SETTINGS_EVENT } from "./consentSettingsBus";

const NO_FOOTER_ROUTES = [
  /^\/dashboard(\/|$)/,
  /^\/admin(\/|$)/,
  /^\/provider(\/|$)/,
  /^\/signin(\/|$)/,
  /^\/signup(\/|$)/,
  /^\/forgot-password(\/|$)/,
  /^\/reset-password(\/|$)/,
  /^\/join(\/|$)/,
  /^\/timeline(\/|$)/,
  /^\/jobs(\/|$)/,
  /^\/onboarding(\/|$)/,
];

/**
 * Consent gate and privacy settings for first-party analytics.
 *
 * - Banner is rendered on every route where collection can occur until the
 *   visitor makes a choice; declining persists and is not re-prompted.
 * - A persistent "Privacy settings" entry point is available from the public
 *   footer and from every dashboard sidebar footer. Other routes without the
 *   public footer (auth, legacy admin/provider views, join, timeline, jobs,
 *   onboarding) use a compact fixed trigger rendered here.
 * - The settings dialog reopens with the current choice, offers an analytics
 *   toggle, records a new consent row on change and clears local identifiers
 *   on withdrawal.
 */
export default function AnalyticsConsentBanner() {
  const t = useT();
  const location = useLocation();
  const [currentDecision, setCurrentDecision] = useState(() => readConsent());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analyticsChoice, setAnalyticsChoice] = useState(
    () => readConsent()?.analytics === true,
  );
  const dialogRef = useRef(null);

  useDialogA11y(
    settingsOpen,
    () => setSettingsOpen(false),
    dialogRef,
  );

  useEffect(() => {
    const handleOpen = () => {
      const stored = readConsent();
      setCurrentDecision(stored);
      setAnalyticsChoice(stored?.analytics === true);
      setSettingsOpen(true);
    };
    window.addEventListener(PRIVACY_SETTINGS_EVENT, handleOpen);
    return () =>
      window.removeEventListener(PRIVACY_SETTINGS_EVENT, handleOpen);
  }, []);

  // Routes with a sticky bottom action bar (service booking, event detail) keep
  // the consent surfaces offset above the bar so both stay reachable.
  const isServiceRoute =
    /^\/service\/[^/]+\/?$/.test(location.pathname) ||
    /^\/events\/[^/]+\/?$/.test(location.pathname);
  const isFooterlessRoute = NO_FOOTER_ROUTES.some((pattern) =>
    pattern.test(location.pathname),
  );
  const sidebarOwnsPrivacySettings = /^\/dashboard(\/|$)/.test(
    location.pathname,
  );
  // Private/auth routes have no public footer, so the full banner would cover
  // forms and dashboard actions. Keep them unobstructed with a compact
  // persistent "Privacy settings" entry instead; public routes keep the
  // first-visit banner. Dashboard routes render that entry in the shared
  // sidebar footer so it never floats over the sidebar controls.
  const bannerVisible = !currentDecision && !isFooterlessRoute;
  const floatingTriggerVisible =
    isFooterlessRoute && !sidebarOwnsPrivacySettings;

  const openSettings = () => {
    const stored = readConsent();
    setCurrentDecision(stored);
    setAnalyticsChoice(stored?.analytics === true);
    setSettingsOpen(true);
  };

  const decide = (analytics) => {
    const decision = setConsent({ analytics, marketing: false });
    setCurrentDecision(decision);
    setAnalyticsChoice(decision.analytics);
    setSettingsOpen(false);
  };

  const saveSettings = () => {
    const stored = readConsent();
    if (stored && stored.analytics === analyticsChoice) {
      setCurrentDecision(stored);
      setSettingsOpen(false);
      return;
    }
    decide(analyticsChoice);
  };

  const choiceLabel = currentDecision
    ? t(
        currentDecision.analytics
          ? "analytics.consent.choiceAccepted"
          : "analytics.consent.choiceDeclined",
        currentDecision.analytics ? "Accepted" : "Declined",
      )
    : t("analytics.consent.choiceUndecided", "Not decided");

  return (
    <>
      {bannerVisible && (
        <div
          role="region"
          aria-live="polite"
          aria-labelledby="analytics-consent-title"
          className={`fixed inset-x-3 z-50 rounded-2xl border border-paper-line bg-white p-3 text-ink-900 shadow-soft sm:inset-x-auto sm:right-4 sm:w-[min(25rem,calc(100vw-2rem))] sm:p-4 ${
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
            <p
              id="analytics-consent-title"
              className="flex min-h-11 min-w-0 items-center gap-2 pe-12 text-sm font-semibold text-ink-950"
            >
              <ShieldCheck
                size={15}
                aria-hidden="true"
                className="hidden shrink-0 text-ink-500 sm:block"
              />
              {t("analytics.consent.title", "Analytics storage")}
            </p>

            <p className="text-[12.5px] leading-snug text-ink-600 sm:text-[13px]">
              {t(
                "analytics.consent.bodyShort",
                "Nothing is tracked until you accept. First-party analytics is stored in localStorage.",
              )}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => decide(false)}
                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-ink-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("analytics.consent.decline", "Decline")}
              </button>
              <button
                type="button"
                onClick={() => decide(true)}
                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-ink-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-800 transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("analytics.consent.accept", "Accept analytics")}
              </button>
            </div>
          </div>
        </div>
      )}

      {!bannerVisible && floatingTriggerVisible && (
        <button
          type="button"
          onClick={openSettings}
          aria-label={t(
            "analytics.consent.openSettingsAria",
            "Open privacy settings",
          )}
          className={`fixed start-3 z-40 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3 py-2 text-xs font-semibold text-ink-700 shadow-soft transition-colors hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
            isServiceRoute
              ? "bottom-[calc(102px+0.75rem+env(safe-area-inset-bottom))] lg:bottom-4"
              : "bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4"
          }`}
        >
          <ShieldCheck size={15} aria-hidden="true" />
          <span>{t("analytics.consent.settingsEntry", "Privacy settings")}</span>
        </button>
      )}

      {settingsOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-ink-950/50 p-3 sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSettingsOpen(false);
              }
            }}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="analytics-privacy-settings-title"
              tabIndex={-1}
              className="w-full max-w-lg rounded-2xl border border-paper-line bg-white p-4 text-start text-ink-900 shadow-soft sm:p-6 max-h-[calc(100vh-1.5rem)] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="analytics-privacy-settings-title"
                    className="text-base font-semibold text-ink-950"
                  >
                    {t("analytics.consent.dialogTitle", "Privacy settings")}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-ink-500">
                    {t(
                      "analytics.consent.currentChoice",
                      "Current choice: {choice}",
                      { choice: choiceLabel },
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label={t("common.close", "Close")}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-paper-subtle hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-600">
                {t(
                  "analytics.consent.dialogIntro",
                  "Choose whether Germany Assist may store analytics identifiers on this device and send first-party usage data. Declining or withdrawing is as easy as accepting.",
                )}
              </p>

              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-paper-line bg-paper-subtle p-3">
                  <label
                    htmlFor="analytics-necessary"
                    className="flex min-h-11 cursor-default items-start gap-3"
                  >
                    <input
                      id="analytics-necessary"
                      type="checkbox"
                      checked
                      readOnly
                      disabled
                      className="mt-1 h-5 w-5 shrink-0 accent-solid-strong"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">
                        {t(
                          "analytics.consent.necessary",
                          "Strictly necessary storage",
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-ink-600">
                        {t(
                          "analytics.consent.necessaryBody",
                          "Sign-in, language and security preferences stored on this device. Always active.",
                        )}
                      </span>
                    </span>
                  </label>
                </div>

                <div className="rounded-xl border border-paper-line bg-white p-3">
                  <label
                    htmlFor="analytics-storage-toggle"
                    className="flex min-h-11 cursor-pointer items-start gap-3"
                  >
                    <input
                      id="analytics-storage-toggle"
                      type="checkbox"
                      checked={analyticsChoice}
                      onChange={(event) =>
                        setAnalyticsChoice(event.target.checked)
                      }
                      className="mt-1 h-5 w-5 shrink-0 accent-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">
                        {t(
                          "analytics.consent.analyticsLabel",
                          "Analytics storage",
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink-600">
                        {t(
                          "analytics.consent.analyticsBody",
                          "Stores random anonymous and session IDs in localStorage and sends page paths (never query strings or fragments), coarse device class, referring site, UTM parameters, coarse country and — when signed in — your account link. Raw events and sessions are kept for up to 13 months; consent records for up to 3 years.",
                        )}
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-600">
                {t(
                  "analytics.consent.noCookies",
                  "No analytics cookies are set; we use browser localStorage instead.",
                )}{" "}
                {t(
                  "analytics.consent.noMarketing",
                  "We do not use marketing or advertising storage.",
                )}
              </p>

              <p className="mt-2 text-xs leading-relaxed text-ink-600">
                {t(
                  "analytics.consent.withdrawNote",
                  "Turning analytics off withdraws your consent, deletes the analytics identifiers stored in this browser and stops future collection. Withdrawal does not affect earlier lawful processing.",
                )}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  to="/legal/privacy"
                  onClick={() => setSettingsOpen(false)}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-brand-800 underline decoration-brand-300 underline-offset-2 transition-colors hover:decoration-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("footer.privacy", "Privacy Policy")}
                </Link>
                <span className="text-xs text-ink-500">
                  {t(
                    "analytics.consent.retention",
                    "Retention: raw analytics up to 13 months; consent records up to 3 years.",
                  )}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-ink-300 bg-white px-4 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("analytics.consent.cancel", "Cancel")}
                </button>
                <button
                  type="button"
                  onClick={saveSettings}
                  data-autofocus
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-solid-strong px-4 py-2 text-xs font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("analytics.consent.save", "Save choices")}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
