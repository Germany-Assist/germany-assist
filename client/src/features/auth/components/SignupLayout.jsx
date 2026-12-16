import React, { useCallback, useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import SignupHeader from "./SignupHeader";
import SignupSidebar from "./SignupSidebar";
import { useT } from "../../../i18n";

const DESKTOP_QUERY = "(min-width: 1024px)";
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const PROVIDER_STEP_KEYS = [
  "auth.providerSignup.steps.accountTitle",
  "auth.providerSignup.steps.profileTitle",
  "auth.providerSignup.steps.emailTitle",
];
const DEFAULT_STEP_KEYS = [
  "auth.sidebar.quickQuestions",
  "auth.sidebar.basicInfo",
  "auth.sidebar.additionalInfo",
  "auth.sidebar.verification",
];

const SignupLayout = ({
  currentSidebarStep,
  children,
  sidebarOpen,
  setSidebarOpen,
  variant = "individual",
}) => {
  const t = useT();
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(DESKTOP_QUERY).matches;
  });
  const asideRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event) => setIsDesktop(event.matches);
    setIsDesktop(media.matches);
    if (media.addEventListener) {
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    }
    media.addListener(onChange);
    return () => media.removeListener(onChange);
  }, []);

  useEffect(() => {
    if (isDesktop && sidebarOpen) setSidebarOpen(false);
  }, [isDesktop, sidebarOpen, setSidebarOpen]);

  const focusToggle = useCallback(() => {
    window.setTimeout(() => {
      toggleRef.current?.focus({ preventScroll: true });
    }, 0);
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    focusToggle();
  }, [focusToggle, setSidebarOpen]);

  useEffect(() => {
    if (isDesktop || !sidebarOpen) return undefined;
    const aside = asideRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getFocusable = () =>
      aside
        ? Array.from(aside.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
            (node) =>
              node.getAttribute("aria-hidden") !== "true" &&
              node.getClientRects().length > 0,
          )
        : [];

    const timer = window.setTimeout(() => {
      const [first] = getFocusable();
      (first || aside)?.focus?.({ preventScroll: true });
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeSidebar();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        aside?.focus?.({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !aside?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !aside?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDesktop, sidebarOpen, closeSidebar]);

  const closedOnMobile = !isDesktop && !sidebarOpen;
  const stepKeys =
    variant === "provider" ? PROVIDER_STEP_KEYS : DEFAULT_STEP_KEYS;
  const totalSteps = stepKeys.length;
  const rawStep = Number.isFinite(Number(currentSidebarStep))
    ? Math.round(Number(currentSidebarStep))
    : 1;
  const activeStep = Math.min(Math.max(rawStep, 1), totalSteps);
  const activeLabel = t(stepKeys[activeStep - 1]);
  const mobileSummary = t("auth.progress.mobileLabel", {
    current: activeStep,
    total: totalSteps,
    label: activeLabel,
  });

  return (
    <div className="flex h-screen flex-col bg-paper font-sans text-ink-950">
      <SignupHeader />

      <div className="flex h-[calc(100vh-64px)] flex-1 overflow-hidden">
        <aside
          ref={asideRef}
          id="signup-progress"
          aria-label={t("auth.progress.label")}
          aria-hidden={closedOnMobile ? "true" : undefined}
          inert={closedOnMobile ? true : undefined}
          tabIndex={-1}
          className={`fixed inset-y-0 start-0 z-40 flex h-full w-[280px] max-w-[86vw] flex-shrink-0 flex-col overflow-y-auto border-e border-ink-200 bg-white px-6 py-8 outline-none transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:static lg:z-auto lg:h-full lg:w-[280px] lg:max-w-none lg:translate-x-0 ${
            closedOnMobile
              ? "pointer-events-none -translate-x-full rtl:translate-x-full"
              : "translate-x-0"
          }`}
        >
          {!isDesktop && sidebarOpen && (
            <button
              type="button"
              data-autofocus
              onClick={closeSidebar}
              aria-label={t("auth.progress.close")}
              className="mb-5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-700 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
          <SignupSidebar currentStep={currentSidebarStep} variant={variant} />
        </aside>

        {sidebarOpen && !isDesktop && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("auth.progress.close")}
            className="fixed inset-0 z-30 cursor-default bg-black/40"
            onClick={closeSidebar}
          />
        )}

        <main className="min-w-0 flex-1 overflow-y-auto bg-paper">
          <div className="flex min-h-full flex-col items-center px-4 pb-28 pt-10 sm:px-10 sm:pb-28 sm:pt-14 lg:pb-14 lg:pt-14">
            <div className="w-full max-w-xl">{children}</div>
          </div>
        </main>

        {!sidebarOpen && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex items-end justify-end pe-20 ps-4 lg:hidden">
            <p className="min-w-0 max-w-full break-words rounded-full border border-paper-line bg-white px-3.5 py-2 text-[12px] font-medium leading-snug text-ink-700">
              {mobileSummary}
            </p>
          </div>
        )}

        <button
          ref={toggleRef}
          type="button"
          aria-label={
            sidebarOpen ? t("auth.progress.close") : t("auth.progress.open")
          }
          aria-expanded={sidebarOpen}
          aria-controls="signup-progress"
          onClick={() => {
            if (sidebarOpen) {
              closeSidebar();
            } else {
              setSidebarOpen(true);
            }
          }}
          className="fixed bottom-6 end-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-solid text-on-solid shadow-lift transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
        >
          {sidebarOpen ? (
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
};

export default SignupLayout;
