import React, { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Bell, Home, Loader2, Menu } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useProfile } from "../contexts/ProfileContext";
import DashboardSidebar from "../features/dashboard-shell/DashboardSidebar";
import { getNavGroups, findNavItem } from "../features/dashboard-shell/navConfig";
import LanguageSwitcher from "../components/ui/LanguageSwitcher";
import ThemeToggle from "../components/ui/ThemeToggle";
import { useActiveRoute, filterRoutesByRole } from "../utils/routeUtils";
import { routesConfig } from "../config/routesConfig";
import { Avatar, cx } from "../features/Dashboard/clientUi";
import { useT } from "../i18n/index.jsx";
import {
  fetchClientOrders,
  fetchClientWallet,
} from "../api/clientUserApis";
import { prefetchHomePage } from "../utils/routePrefetch";

const warmHome = () => {
  prefetchHomePage().catch(() => {});
};

export default function DashboardPage() {
  const t = useT();
  const { logOut } = useAuth();
  const { profile } = useProfile();
  const { label, labelKey } = useActiveRoute();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [activeOrders, setActiveOrders] = useState(null);
  const role = profile?.role;

  useEffect(() => {
    if (role !== "client") return;
    let cancelled = false;
    Promise.all([
      fetchClientWallet().catch(() => null),
      Promise.all(
        ["active", "pending_acceptance", "pending_completion"].map((status) =>
          fetchClientOrders({ status, limit: 1 }).catch(() => null),
        ),
      ),
    ]).then(([walletData, openOrderResponses]) => {
      if (cancelled) return;
      setWallet(walletData);
      if (openOrderResponses.some((response) => !response?.meta)) {
        setActiveOrders(null);
      } else {
        setActiveOrders(
          openOrderResponses.reduce(
            (total, response) =>
              total + (Number(response?.meta?.total) || 0),
            0,
          ),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [role]);

  const dashboardRoutes = useMemo(() => {
    const dashboardRoot = routesConfig.find(
      (route) => route.path === "/dashboard",
    );
    if (!dashboardRoot || !role) return [];
    return filterRoutesByRole(dashboardRoot.children, role);
  }, [role]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const profileRoute = useMemo(() => {
    const item = dashboardRoutes.find(
      (route) => route.handle?.label?.toLowerCase() === "profile",
    );
    return item
      ? item.path
        ? `/dashboard/${item.path}`
        : "/dashboard"
      : "/dashboard";
  }, [dashboardRoutes]);

  const notificationsRoute = useMemo(() => {
    const item = dashboardRoutes.find(
      (route) => route.handle?.label?.toLowerCase() === "notifications",
    );
    return item ? (item.path ? `/dashboard/${item.path}` : "/dashboard") : null;
  }, [dashboardRoutes]);

  const navGroups = useMemo(
    () => getNavGroups({ role, routes: dashboardRoutes }),
    [role, dashboardRoutes],
  );

  const helpRoute = useMemo(
    () => findNavItem(navGroups, (item) => item.label === "Report a Problem")?.to,
    [navGroups],
  );

  if (!profile?.role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div role="status" className="flex items-center gap-3 text-ink-600">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <span>{t("client.dashboard.loading")}</span>
        </div>
      </div>
    );
  }

  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    profile.email ||
    t("client.dashboard.accountFallback");

  return (
    <div className="flex min-h-screen bg-paper text-ink-950">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-soft"
      >
        {t("client.dashboard.skipToContent")}
      </a>

      <DashboardSidebar
        groups={navGroups}
        id="dashboard-sidebar"
        navLabel={t("client.sidebar.navigation")}
        sectionsLabel={t("client.sidebar.sections")}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onLogOut={() => logOut(true)}
        profileTo={profileRoute}
        helpTo={helpRoute}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-ink-200 bg-white">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t("client.dashboard.openMenu")}
              aria-expanded={mobileOpen}
              aria-controls="dashboard-sidebar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
            >
              <Menu size={22} aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="hidden text-xs font-medium text-ink-500 sm:block">
                {t("client.dashboard.eyebrow")}
              </p>
              <p className="truncate text-lg font-semibold text-ink-950 sm:text-xl">
                {t(labelKey, label)}
              </p>
            </div>

            {role === "client" && (
              <div className="hidden items-center gap-4 rounded-xl border border-paper-line bg-paper-subtle px-3 py-1.5 lg:flex">
                <div className="text-right">
                  <p className="text-xs font-medium text-ink-500">
                    {t("client.wallet.credit", "Account credit")}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-ink-950">
                    {wallet
                      ? new Intl.NumberFormat("de-DE", {
                          style: "currency",
                          currency: "EUR",
                        }).format(Number(wallet.balance) || 0)
                      : "—"}
                  </p>
                </div>
                <div className="h-8 w-px bg-paper-line" aria-hidden="true" />
                <div className="text-right">
                  <p className="text-xs font-medium text-ink-500">
                    {t("client.wallet.activeOrders", "Open orders")}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-ink-950">
                    {activeOrders === null ? "—" : activeOrders}
                  </p>
                </div>
                <div className="h-8 w-px bg-paper-line" aria-hidden="true" />
                <div className="text-right">
                  <p className="text-xs font-medium text-ink-500">
                    {t("client.wallet.totalSpent", "Total spent")}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-ink-950">
                    {wallet
                      ? new Intl.NumberFormat("de-DE", {
                          style: "currency",
                          currency: "EUR",
                        }).format(Number(wallet.totalSpent) || 0)
                      : "—"}
                  </p>
                </div>
              </div>
            )}

            <div className="flex shrink-0 items-center gap-1.5">
              <LanguageSwitcher compact className="hidden sm:inline-flex" />
              <ThemeToggle compact />
              <Link
                to="/"
                state={{ from: `${location.pathname}${location.search}` }}
                onMouseEnter={warmHome}
                onFocus={warmHome}
                aria-label={t("client.dashboard.backToSite")}
                title={t("client.dashboard.backToSite")}
                className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-2 text-ink-600 hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:justify-start sm:px-3"
              >
                <Home size={19} aria-hidden="true" />
                <span className="hidden text-sm font-semibold sm:inline">
                  {t("client.dashboard.mainSite")}
                </span>
              </Link>
              {notificationsRoute && (
                <Link
                  to={notificationsRoute}
                  aria-label={
                    profile.unReadNotifications
                      ? t("client.dashboard.notificationsUnread", null, {
                          count: profile.unReadNotifications,
                        })
                      : t("client.notifications.title")
                  }
                  className="relative flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <Bell size={20} aria-hidden="true" />
                  {Number(profile.unReadNotifications) > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-xs font-semibold leading-none text-white tabular-nums">
                      {Number(profile.unReadNotifications) > 9
                        ? "9+"
                        : profile.unReadNotifications}
                    </span>
                  )}
                </Link>
              )}
              <Link
                to={profileRoute}
                aria-label={t("client.dashboard.openProfile")}
                className={cx(
                  "flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-1.5 py-1 text-left hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                )}
              >
                <Avatar src={profile.image} name={displayName} size="sm" />
                <span className="hidden max-w-36 truncate text-sm font-semibold text-ink-700 md:block">
                  {displayName}
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main
          id="dashboard-main"
          tabIndex={-1}
          className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
