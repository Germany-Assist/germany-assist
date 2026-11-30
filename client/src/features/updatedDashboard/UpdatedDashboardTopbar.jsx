import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Home, MessageSquare, HelpCircle, Menu } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import { useT } from "../../i18n";

const pageTitles = {
  "/updated-dashboard": "nav.dashboard",
  "/updated-dashboard/messages": "home.messages",
  "/updated-dashboard/notifications": "provider.nav.notifications",
  "/updated-dashboard/orders": "home.orders",
  "/updated-dashboard/services": "provider.myServices.title",
  "/updated-dashboard/events": "home.events",
  "/updated-dashboard/event-library": "provider.nav.eventLibrary",
  "/updated-dashboard/clients": "provider.nav.clients",
  "/updated-dashboard/finance": "home.finance",
  "/updated-dashboard/disputes": "provider.nav.disputes",
  "/updated-dashboard/profile": "provider.nav.profile",
  "/updated-dashboard/verification": "provider.nav.verificationCentre",
  "/updated-dashboard/settings": "provider.nav.settings",
  "/updated-dashboard/guide": "provider.nav.guide",
};

function pageTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/updated-dashboard/orders/"))
    return "provider.topbar.orderDetails";
  if (pathname.endsWith("/edit")) return "provider.topbar.editService";
  if (pathname.endsWith("/services/new")) return "provider.topbar.newService";
  return "nav.dashboard";
}

export default function UpdatedDashboardTopbar({
  onToggleSidebar,
  sidebarOpen,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const t = useT();

  const getInitials = (name) => {
    if (!name) return "GA";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const iconButton = {
    width: "44px",
    height: "44px",
    borderRadius: "10px",
    border: "1px solid rgba(10, 10, 10,0.10)",
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "#6c6c6c",
    transition: "all 0.13s",
    flexShrink: 0,
  };

  return (
    <header
      className="topbar"
      style={{
        background: "#fff",
        borderBottom: "1px solid rgba(10, 10, 10,0.10)",
        padding: "0 14px",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        height: "58px",
        position: "sticky",
        top: 0,
        zIndex: 20,
      }}
    >
      <button
        type="button"
        className="ga-portal-hamburger"
        onClick={onToggleSidebar}
        aria-label={
          sidebarOpen
            ? t("provider.portal.closeNav")
            : t("provider.portal.openNav")
        }
        aria-expanded={sidebarOpen}
        aria-controls="ga-portal-sidebar"
        style={{ ...iconButton, marginRight: "2px" }}
      >
        <Menu size={18} />
      </button>

      <div
        className="tb-title"
        style={{ fontSize: "14px", fontWeight: 600, color: "#0a0a0a" }}
      >
        {t(pageTitle(location.pathname))}
      </div>

      <div
        className="tb-right"
        style={{
          marginLeft: "auto",
          display: "flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <Link
          to="/"
          aria-label={t("provider.topbar.backToMain")}
          title={t("provider.topbar.backToMain")}
          className="ga-topbar-secondary"
          style={{
            ...iconButton,
            color: "#0a0a0a",
            background: "rgba(10, 10, 10,0.07)",
          }}
        >
          <Home size={16} aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="tb-icon-btn"
          aria-label={t("provider.topbar.openNotifications")}
          onClick={() => navigate("/updated-dashboard/notifications")}
          style={{ ...iconButton, position: "relative" }}
        >
          <Bell size={16} />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: "9px",
              right: "9px",
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              background: "#E53E3E",
              border: "1.5px solid #fff",
            }}
          ></span>
        </button>

        <button
          type="button"
          className="tb-icon-btn ga-hide-sm"
          aria-label={t("provider.topbar.openMessages")}
          onClick={() => navigate("/updated-dashboard/messages")}
          style={iconButton}
        >
          <MessageSquare size={16} />
        </button>

        <button
          type="button"
          className="tb-icon-btn ga-hide-sm"
          title={t("provider.topbar.helpGuide")}
          aria-label={t("provider.topbar.openHelpGuide")}
          onClick={() => navigate("/updated-dashboard/guide")}
          style={{
            ...iconButton,
            borderColor: "rgba(10, 10, 10,0.20)",
            background: "rgba(10, 10, 10,0.07)",
            color: "#0a0a0a",
          }}
        >
          <HelpCircle size={17} />
        </button>

        <button
          type="button"
          aria-label={t("provider.topbar.openProfile")}
          onClick={() => navigate("/updated-dashboard/profile")}
          style={{
            ...iconButton,
            background: "#0a0a0a",
            borderColor: "#0a0a0a",
            color: "#fff",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          {getInitials(profile?.name)}
        </button>
      </div>
    </header>
  );
}
