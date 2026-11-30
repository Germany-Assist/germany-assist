import React, { Suspense, useMemo } from "react";
import { Navigate, useLocation, useRoutes } from "react-router-dom";
import "./App.css";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary.jsx";
import RequireAuth from "./components/auth/RequireAuth.jsx";
import { useAuth } from "./contexts/AuthContext.jsx";
import { useProfile } from "./contexts/ProfileContext.jsx";
import { routesConfig } from "./config/routesConfig";
import { filterRoutesByRole, isPrivatePath } from "./utils/routeUtils";
import { useT } from "./i18n";

function RouteFallback() {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-500"
    >
      <div className="w-8 h-8 border-4 border-sky-700 border-t-transparent rounded-full animate-spin" />
      <span className="text-sm">{t("common.loading", "Loading…")}</span>
    </div>
  );
}

function App() {
  const { profile, loading: profileLoading } = useProfile();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const role = profile?.role;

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

  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  if (!isAuthenticated && isPrivatePath(location.pathname)) {
    return <Navigate to={`/signin?next=${next}`} replace />;
  }

  if (
    isAuthenticated &&
    !profileLoading &&
    profile &&
    location.pathname.startsWith("/updated-dashboard") &&
    !["service_provider_root", "service_provider_rep"].includes(profile.role)
  ) {
    return <Navigate to="/forbidden" replace />;
  }

  return <ErrorBoundary>{element}</ErrorBoundary>;
}

export default App;
