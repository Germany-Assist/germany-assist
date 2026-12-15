import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import DashboardSidebar from "../dashboard-shell/DashboardSidebar";
import { providerNavGroups } from "../dashboard-shell/navConfig";
import UpdatedDashboardTopbar from "./UpdatedDashboardTopbar";
import { useMediaQuery } from "./ui";
import { useT } from "../../i18n";

export default function UpdatedDashboardLayout() {
  const t = useT();
  const { logOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const location = useLocation();

  const toggleSidebar = () => setSidebarOpen((value) => !value);
  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    if (isDesktop) setSidebarOpen(false);
  }, [isDesktop]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div
      className="ga-portal-shell flex min-h-screen bg-paper-subtle font-sans text-ink-900"
    >
      <style>{`
 .ga-portal-hamburger { display: none !important; }
 .ga-portal-shell .ga-btn { min-height: 38px; }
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
        groups={providerNavGroups}
        id="ga-portal-sidebar"
        navLabel={t("provider.portal.navAria")}
        sectionsLabel={t("client.sidebar.sections")}
        mobileOpen={sidebarOpen}
        onClose={closeSidebar}
        onLogOut={() => logOut(true)}
        profileTo="/dashboard/profile"
        helpTo="/dashboard/guide"
      />

      <a
        href="#provider-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-lg"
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
        />
        <div
          className="ga-portal-content"
          style={{ padding: "22px 24px 32px" }}
        >
          <Outlet />
        </div>
      </main>
    </div>
  );
}
