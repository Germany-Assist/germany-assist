import { useLocation, matchRoutes } from "react-router-dom";
import { useMemo } from "react";
import { routesConfig } from "../config/routesConfig";

export const routeLabelKey = (label = "") =>
  `route.${String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

/**
 * Custom hook to get the metadata of the currently active route.
 * It uses matchRoutes and useLocation to find the deepest match that has metadata.
 * This is compatible with both standard BrowserRouter and Data Routers.
 */
export function useActiveRoute() {
  const location = useLocation();
  
  // matchRoutes returns the matches for the current location against the config
  const matches = useMemo(() => matchRoutes(routesConfig, location), [location]);
  
  const activeRoute = useMemo(() => {
    if (!matches) return { label: "General", labelKey: routeLabelKey("General") };

    // Reverse matches to find the deepest match first (the actual page)
    const match = [...matches].reverse().find((m) => m.route?.handle?.label);
    
    if (match) {
      return {
        label: match.route.handle.label,
        labelKey: routeLabelKey(match.route.handle.label),
        icon: match.route.handle.icon,
        ...match
      };
    }
    return { label: "General", labelKey: routeLabelKey("General") };
  }, [matches]);

  return activeRoute;
}

/**
 * Filters the routes based on the user's role.
 * Recursively filters children as well.
 */
export const filterRoutesByRole = (routes, role) => {
  return routes
    .map((route) => {
      const allowed = !route.roles || (role && route.roles.includes(role));
      if (!allowed) return null;
      return {
        ...route,
        children: route.children
          ? filterRoutesByRole(route.children, role)
          : undefined,
      };
    })
    .filter(Boolean);
};

const PRIVATE_PREFIXES = [
  "/dashboard",
  "/updated-dashboard",
  "/admin/service",
  "/provider/service",
  "/provider/timeline",
];

export const isPrivatePath = (pathname = "") =>
  PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

export const dashboardPathForRole = (role) =>
  role === "service_provider_root" || role === "service_provider_rep"
    ? "/updated-dashboard"
    : "/dashboard";
