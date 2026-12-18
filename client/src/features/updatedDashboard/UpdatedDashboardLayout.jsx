import React, { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import DashboardSidebar from "../dashboard-shell/DashboardSidebar";
import {
  affiliateNavGroups,
  getEmployerNavGroups,
  getProviderNavGroups,
  isAffiliateRole,
  isEmployerRole,
} from "../dashboard-shell/navConfig";
import { providerFlags } from "../../utils/providerAccess";
import UpdatedDashboardTopbar from "./UpdatedDashboardTopbar";
import { useMediaQuery } from "./ui";
import { useLanguage, useT } from "../../i18n";
import { reconcileProviderLanguage } from "./providerLanguage";
import { getProviderSettings } from "../../api/providerPortalApi";
import { scheduleHomePrefetch } from "../../utils/routePrefetch";
import AccountDeletionBanner from "../profile/AccountDeletionBanner";

export default function UpdatedDashboardLayout() {
  const t = useT();
  const { language, setLanguage } = useLanguage();
  const { logOut, user } = useAuth();
  const { profile } = useProfile();
  // The shell is shared by the provider, affiliate and employer portals
  // (ADR 0014 D4, ADR 0015): each role family gets its own nav groups.
  const role = user?.role || profile?.role;
  const isAffiliate = isAffiliateRole(role);
  const isEmployer = isEmployerRole(role);
  const navGroups = useMemo(() => {
    if (isAffiliate) return affiliateNavGroups;
    if (isEmployer) {
      return getEmployerNavGroups({ isRoot: role === "employer_root" });
    }
    return getProviderNavGroups(providerFlags(profile));
  }, [isAffiliate, isEmployer, role, profile]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const location = useLocation();
  const languageRef = useRef(language);
  const hydratedLanguageRef = useRef(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    // Affiliates and employers have no provider settings row; skip the
    // provider language hydration for them (ADR 0014 D4, ADR 0015).
    if (isAffiliate || isEmployer) return undefined;
    let cancelled = false;
    getProviderSettings()
      .then((settings) => {
        if (cancelled || hydratedLanguageRef.current) return;
        hydratedLanguageRef.current = true;
        reconcileProviderLanguage(
          settings?.language,
          languageRef.current,
          setLanguage,
        );
      })
      .catch(() => {
        // Profile and Settings still load; language hydration is best-effort.
      });
    return () => {
      cancelled = true;
    };
  }, [setLanguage, isAffiliate, isEmployer]);

  const toggleSidebar = () => setSidebarOpen((value) => !value);
  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    if (isDesktop) setSidebarOpen(false);
  }, [isDesktop]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Remember the last provider dashboard screen so the report form can fall
  // back to it as the report origin when no explicit source is passed.
  useEffect(() => {
    const path = location.pathname;
    if (!path.startsWith("/dashboard")) return;
    if (path.replace(/\/+$/, "") === "/dashboard/report") return;
    try {
      sessionStorage.setItem(
        "ga_last_dashboard_path",
        `${location.pathname}${location.search}`,
      );
    } catch {
      // Storage may be unavailable (private mode); the origin is optional.
    }
  }, [location.pathname, location.search]);

  useEffect(() => scheduleHomePrefetch(), []);

  return (
    <div
      className="ga-portal-shell flex min-h-screen bg-paper-subtle font-sans text-ink-900"
    >
      <style>{`
 .ga-portal-hamburger { display: none !important; }
 .ga-portal-shell .ga-btn { min-height: 44px; }
 @media (max-width: 639px) {
 .ga-hide-sm { display: none !important; }
 }
 @media (max-width: 1023px) {
 .ga-portal-hamburger { display: inline-flex !important; }
 .ga-portal-shell .ga-btn { min-height: 44px; }
 .ga-portal-content { padding: 16px 14px 28px !important; }
 }
 @media (max-width: 620px) {
 .ga-portal-content { padding: 14px 12px 26px !important; }
 }
 `}</style>

      <DashboardSidebar
        groups={navGroups}
        id="ga-portal-sidebar"
        navLabel={
          isAffiliate
            ? t("affiliate.portal.navAria")
            : isEmployer
              ? t("employer.portal.navAria")
              : t("provider.portal.navAria")
        }
        sectionsLabel={t("client.sidebar.sections")}
        mobileOpen={sidebarOpen}
        onClose={closeSidebar}
        onLogOut={() => logOut(true)}
        profileTo={isAffiliate ? "/dashboard" : "/dashboard/profile"}
        helpTo={isAffiliate || isEmployer ? null : "/dashboard/guide"}
        returnFocusRef={menuButtonRef}
        mobileA11y
      />

      <a
        href="#provider-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-soft"
      >
        {t("client.dashboard.skipToContent")}
      </a>

      <main
        id="provider-main"
        tabIndex={-1}
        className="ga-portal-main isolate min-w-0 flex-1 overflow-x-clip bg-paper-subtle"
      >
        <UpdatedDashboardTopbar
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
          menuButtonRef={menuButtonRef}
        />
        <div
          className="ga-portal-content"
          style={{ padding: "22px 24px 32px" }}
        >
          <AccountDeletionBanner role={profile?.role} className="mb-4" />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
