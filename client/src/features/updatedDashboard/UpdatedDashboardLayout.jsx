import React, { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import UpdatedDashboardSidebar from "./UpdatedDashboardSidebar";
import UpdatedDashboardTopbar from "./UpdatedDashboardTopbar";
import { useMediaQuery } from "./ui";
import { useT } from "../../i18n";

export default function UpdatedDashboardLayout() {
  const t = useT();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const location = useLocation();
  const overlayRef = useRef(null);

  const toggleCollapse = () => setSidebarCollapsed((value) => !value);
  const toggleSidebar = () => setSidebarOpen((value) => !value);
  const closeSidebar = () => setSidebarOpen(false);

  // Keep the mobile drawer and desktop collapse state independent.
  useEffect(() => {
    if (isDesktop) setSidebarOpen(false);
  }, [isDesktop]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  return (
    <div
      className="ga-portal-shell"
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily: "'Outfit', sans-serif",
        background: "#fff",
        color: "#0a0f1e",
      }}
    >
      <style>{`
        .ga-portal-sidebar {
          width: 220px;
          flex-shrink: 0;
          transition: width 0.25s ease, transform 0.25s ease;
        }
        .ga-portal-sidebar.is-collapsed { width: 56px; }
        .ga-portal-sidebar.is-collapsed .ga-nav-text,
        .ga-portal-sidebar.is-collapsed .ga-nav-label,
        .ga-portal-sidebar.is-collapsed .ga-logo-text,
        .ga-portal-sidebar.is-collapsed .ga-profile-meta,
        .ga-portal-sidebar.is-collapsed .ga-profile-arrow { display: none !important; }
        .ga-portal-sidebar.is-collapsed .ga-language-row { display: none !important; }
        .ga-portal-hamburger { display: none; }
        .ga-portal-overlay { display: none; }
        .ga-portal-nav-item { min-height: 40px; }
        .ga-portal-shell .ga-btn { min-height: 38px; }
        @media (max-width: 639px) {
          .ga-hide-sm { display: none !important; }
        }
        @media (max-width: 1023px) {
          .ga-portal-sidebar {
            position: fixed !important;
            top: 0;
            left: 0;
            bottom: 0;
            width: min(280px, 86vw) !important;
            transform: translateX(-104%);
            z-index: 220 !important;
            box-shadow: 0 20px 60px rgba(10, 15, 30, 0.24);
          }
          .ga-portal-sidebar.is-open { transform: translateX(0); }
          .ga-portal-sidebar.is-collapsed { width: min(280px, 86vw) !important; }
          .ga-portal-sidebar.is-collapsed .ga-nav-text,
          .ga-portal-sidebar.is-collapsed .ga-nav-label,
          .ga-portal-sidebar.is-collapsed .ga-logo-text,
          .ga-portal-sidebar.is-collapsed .ga-profile-meta,
          .ga-portal-sidebar.is-collapsed .ga-profile-arrow { display: initial !important; }
          .ga-portal-sidebar.is-collapsed .ga-nav-text { display: inline !important; }
          .ga-portal-sidebar.is-collapsed .ga-nav-label { display: block !important; }
          .ga-portal-sidebar.is-collapsed .ga-logo-text { display: flex !important; }
          .ga-portal-sidebar.is-collapsed .ga-profile-meta { display: block !important; }
          .ga-portal-sidebar.is-collapsed .ga-profile-arrow { display: block !important; }
          .ga-portal-sidebar .ga-collapse-btn { display: none !important; }
          .ga-portal-overlay {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(10, 15, 30, 0.42);
            z-index: 210;
            border: 0;
            padding: 0;
          }
          .ga-portal-hamburger { display: inline-flex !important; }
          .ga-portal-nav-item { min-height: 44px; }
          .ga-portal-shell .ga-btn { min-height: 44px; }
          .ga-portal-content { padding: 16px 14px 28px !important; }
        }
        @media (max-width: 620px) {
          .ga-portal-content { padding: 14px 12px 26px !important; }
        }
      `}</style>

      {sidebarOpen && (
        <button
          ref={overlayRef}
          type="button"
          className="ga-portal-overlay"
          aria-label={t("provider.portal.closeNav")}
          onClick={closeSidebar}
        />
      )}

      <UpdatedDashboardSidebar
        collapsed={isDesktop && sidebarCollapsed}
        open={sidebarOpen}
        onToggleCollapse={toggleCollapse}
        onCloseMobile={closeSidebar}
      />

      <main
        className="ga-portal-main"
        style={{
          flex: 1,
          overflow: "auto",
          background: "#f7f9ff",
          minWidth: 0,
        }}
      >
        <UpdatedDashboardTopbar
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
        />
        <div className="ga-portal-content" style={{ padding: "22px 24px 32px" }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
