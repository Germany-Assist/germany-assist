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

const STEP_LABEL_KEYS = [
  "auth.sidebar.steps.account",
  "auth.sidebar.steps.verify",
  "auth.sidebar.steps.finish",
];

const SignupLayout = ({
  currentSidebarStep = 1,
  children,
  sidebarOpen,
  setSidebarOpen,
  roleConfig = null,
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
  const hasStep = currentSidebarStep >= 1;
  const activeStep = Math.min(
    Math.max(Math.round(Number(currentSidebarStep) || 1), 1),
    STEP_LABEL_KEYS.length,
  );
  const mobileSummary = hasStep
    ? t("auth.progress.mobileLabel", {
        current: activeStep,
        total: STEP_LABEL_KEYS.length,
        label: t(STEP_LABEL_KEYS[activeStep - 1]),
      })
    : t("auth.progress.eyebrow", "Sign up");

  return (
    <div className="flex h-dvh flex-col bg-paper font-sans text-ink-950">
      <SignupHeader />

      <div className="flex h-[calc(100dvh-64px)] flex-1 overflow-hidden">
        <aside
          ref={asideRef}
          id="signup-progress"
          role={isDesktop ? undefined : "dialog"}
          aria-modal={!isDesktop && sidebarOpen ? "true" : undefined}
          aria-label={t("auth.progress.label")}
          aria-hidden={closedOnMobile ? "true" : undefined}
          inert={closedOnMobile ? true : undefined}
          tabIndex={-1}
          className={`fixed inset-y-0 start-0 z-40 flex h-full w-[280px] max-w-[86vw] flex-shrink-0 flex-col overflow-y-auto border-e border-ink-200 bg-white px-6 py-8 outline-none transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:static lg:z-auto lg:visible lg:h-full lg:w-[280px] lg:max-w-none lg:translate-x-0 ${
            closedOnMobile
              ? "pointer-events-none invisible -translate-x-full rtl:translate-x-full"
              : "visible translate-x-0"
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
          <SignupSidebar
            currentStep={hasStep ? activeStep : 0}
            roleConfig={roleConfig}
          />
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
          <div className="flex min-h-full flex-col items-center px-4 pb-12 pt-4 sm:px-10 sm:pb-16 sm:pt-8 lg:pt-10">
            <div className="w-full max-w-xl">
              <div className="mb-5 flex items-center gap-3 lg:hidden">
                <button
                  ref={toggleRef}
                  type="button"
                  aria-label={
                    sidebarOpen
                      ? t("auth.progress.close")
                      : t("auth.progress.open")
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
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-800 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {sidebarOpen ? (
                    <X
                      className="h-5 w-5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  ) : (
                    <Menu
                      className="h-5 w-5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  )}
                </button>
                <p className="min-w-0 text-[12px] font-medium leading-snug text-ink-700">
                  {mobileSummary}
                </p>
              </div>
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SignupLayout;
