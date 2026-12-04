import React, { Suspense, useEffect, useMemo } from "react";
import { Navigate, useLocation, useRoutes } from "react-router-dom";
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

function RouteFallback() {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-3 text-ink-500"
    >
      <div className="w-8 h-8 border-4 border-ink-900 border-t-transparent rounded-full animate-spin" />
      <span className="text-sm">{t("common.loading", "Loading…")}</span>
    </div>
  );
}

function App() {
  const { profile } = useProfile();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const role = profile?.role;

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
  const filteredRoutes = useMemo(() => {
    return filterRoutesByRole(routesConfig, role);
  }, [role]);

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
    return <Navigate to={`/signin?next=${next}`} replace />;
  }

  return (
    <ErrorBoundary>
      {element}
      {showConsentBanner && <AnalyticsConsentBanner />}
    </ErrorBoundary>
  );
}

export default App;
