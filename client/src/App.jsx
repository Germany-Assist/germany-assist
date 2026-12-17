import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Navigate,
  matchRoutes,
  useLocation,
  useRoutes,
} from "react-router-dom";
import "./App.css";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary.jsx";
import RequireAuth from "./components/auth/RequireAuth.jsx";
import { useAuth } from "./contexts/AuthContext.jsx";
import { useProfile } from "./contexts/ProfileContext.jsx";
import { routesConfig } from "./config/routesConfig";
import { filterRoutesByRole, isPrivatePath } from "./utils/routeUtils";
import { useT } from "./i18n";
import { trackPageView } from "./utils/analytics";
import AnalyticsConsentBanner from "./features/analytics/components/ConsentBanner";

const PULSE_BLOCK =
  "animate-pulse motion-reduce:animate-none rounded bg-ink-100";

function RouteFallback() {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full overflow-x-hidden bg-paper"
    >
      <span className="sr-only">{t("common.loading", "Loading…")}</span>
      <div
        aria-hidden="true"
        className="w-full border-b border-paper-line bg-white"
      >
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="h-5 w-28 animate-pulse rounded-md bg-ink-100 motion-reduce:animate-none" />
          <div className="hidden items-center gap-5 sm:flex">
            <div className={`${PULSE_BLOCK} h-4 w-14`} />
            <div className={`${PULSE_BLOCK} h-4 w-16`} />
            <div className={`${PULSE_BLOCK} h-4 w-12`} />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-full bg-ink-100 motion-reduce:animate-none" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 sm:py-16"
      >
        <div className={`${PULSE_BLOCK} h-4 w-24`} />
        <div
          className={`${PULSE_BLOCK} mt-4 h-10 w-full max-w-sm rounded-lg`}
        />
        <div className={`${PULSE_BLOCK} mt-3 h-4 w-full max-w-xl`} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="min-w-0 rounded-2xl border border-paper-line bg-white p-5"
            >
              <div className={`${PULSE_BLOCK} h-32 w-full rounded-xl`} />
              <div className={`${PULSE_BLOCK} mt-4 h-5 w-3/4`} />
              <div className={`${PULSE_BLOCK} mt-3 h-4 w-full`} />
              <div className={`${PULSE_BLOCK} mt-2 h-4 w-2/3`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function App() {
  const { profile } = useProfile();
  const { isAuthenticated, googleSignupIntent } = useAuth();
  const location = useLocation();
  const t = useT();
  const role = profile?.role;

  const [routeAnnouncement, setRouteAnnouncement] = useState("");
  const previousPathRef = useRef(location.pathname);
  const filteredRoutes = useMemo(
    () => filterRoutesByRole(routesConfig, role),
    [role],
  );

  const routeLabel = useMemo(() => {
    if (location.pathname === "/dashboard") {
      return t("common.dashboard", "Dashboard");
    }
    const matches = matchRoutes(filteredRoutes, location.pathname);
    if (matches) {
      const match = [...matches]
        .reverse()
        .find((item) => item.route?.handle?.label);
      if (match) return match.route.handle.label;
    }
    return t("common.home", "Home");
  }, [filteredRoutes, location.pathname, t]);

  const pageTitle = useMemo(() => {
    if (location.pathname === "/") {
      return t("meta.title", "Germany Assist");
    }
    return `${routeLabel} · ${t("meta.brandShort", "Germany Assist")}`;
  }, [location.pathname, routeLabel, t]);

  // The LanguageProvider also resets document.title on language changes, so
  // re-apply our route title after its effect has run in the same task.
  useEffect(() => {
    let cancelled = false;
    const applyTitle = () => {
      if (!cancelled) document.title = pageTitle;
    };
    applyTitle();
    queueMicrotask(applyTitle);
    return () => {
      cancelled = true;
    };
  }, [pageTitle]);

  // On client-side route changes, reset scroll, move focus to the new main
  // landmark (retrying briefly while a lazy route mounts), and announce it.
  useEffect(() => {
    if (previousPathRef.current === location.pathname) return undefined;
    previousPathRef.current = location.pathname;

    window.scrollTo(0, 0);
    setRouteAnnouncement(
      t("common.pageLoaded", "Navigated to {title}", { title: routeLabel }),
    );

    let cancelled = false;
    let frameId = null;
    const startedAt = performance.now();

    const tryFocusMain = () => {
      if (cancelled) return;
      const main = document.querySelector("main");
      if (main) {
        if (!main.hasAttribute("tabindex")) {
          main.setAttribute("tabindex", "-1");
        }
        main.focus({ preventScroll: true });
        return;
      }
      if (performance.now() - startedAt < 600) {
        frameId = requestAnimationFrame(tryFocusMain);
      }
    };
    frameId = requestAnimationFrame(tryFocusMain);

    return () => {
      cancelled = true;
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [location.pathname, routeLabel, t]);

  // The consent banner is a public-site surface. Auth screens and the
  // authenticated portals keep their own layout and are covered by the
  // privacy policy; tracking still honours any consent stored earlier.
  const showConsentBanner = ![
    /^\/dashboard(\/|$)/,
    /^\/admin(\/|$)/,
    /^\/provider(\/|$)/,
    /^\/signin(\/|$)/,
    /^\/signup(\/|$)/,
    /^\/forgot-password(\/|$)/,
    /^\/reset-password(\/|$)/,
    /^\/join(\/|$)/,
    /^\/timeline(\/|$)/,
  ].some((pattern) => pattern.test(location.pathname));

  // Routes are filtered by role, but private paths still redirect cleanly when
  // there is no session instead of falling through to a 404 or a blank shell.
  const finalRoutes = useMemo(() => {
    const prepareRoutes = (routes) =>
      routes.map((route) => {
        const Component = route.element;
        const content = (
          <Suspense fallback={<RouteFallback />}>
            <Component />
          </Suspense>
        );
        return {
          ...route,
          element: route.roles ? (
            <RequireAuth roles={route.roles}>{content}</RequireAuth>
          ) : (
            content
          ),
          children: route.children ? prepareRoutes(route.children) : undefined,
        };
      });
    return prepareRoutes(filteredRoutes);
  }, [filteredRoutes]);
  const element = useRoutes(finalRoutes);

  // Consent-gated, first-party page view tracking.
  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname, location.search]);

  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  if (!isAuthenticated && isPrivatePath(location.pathname)) {
    return (
      <Navigate
        to={googleSignupIntent ? "/signup" : `/signin?next=${next}`}
        replace
      />
    );
  }

  return (
    <ErrorBoundary>
      <div
        aria-live="polite"
        aria-atomic="true"
        data-route-announcer="true"
        className="sr-only"
      >
        {routeAnnouncement}
      </div>
      {element}
      {showConsentBanner && <AnalyticsConsentBanner />}
    </ErrorBoundary>
  );
}

export default App;
