import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Home, Menu } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useNotifications } from "../../contexts/NotificationContext";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { Avatar } from "./ui";
import { useT } from "../../i18n";
import { prefetchHomePage } from "../../utils/routePrefetch";

const warmHome = () => {
  prefetchHomePage().catch(() => {});
};

const pageTitles = {
  "/dashboard": "nav.dashboard",
  "/dashboard/messages": "home.messages",
  "/dashboard/notifications": "provider.nav.notifications",
  "/dashboard/orders": "home.orders",
  "/dashboard/services": "provider.myServices.title",
  "/dashboard/events": "home.events",
  "/dashboard/event-library": "provider.nav.eventLibrary",
  "/dashboard/clients": "provider.nav.clients",
  "/dashboard/finance": "home.finance",
  "/dashboard/disputes": "provider.nav.disputes",
  "/dashboard/profile": "provider.nav.profile",
  "/dashboard/verification": "provider.nav.verificationCentre",
  "/dashboard/settings": "provider.nav.settings",
  "/dashboard/guide": "provider.nav.guide",
  "/dashboard/report": "provider.nav.reportProblem",
};

function pageTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/dashboard/orders/"))
    return "provider.topbar.orderDetails";
  if (pathname.includes("/timelines/")) return "provider.timeline.title";
  if (pathname.endsWith("/timelines")) return "provider.timeline.allTitle";
  if (pathname.endsWith("/edit")) return "provider.topbar.editService";
  if (pathname.endsWith("/services/new")) return "provider.topbar.newService";
  if (/^\/dashboard\/services\/[^/]+$/.test(pathname))
    return "provider.myServices.title";
  return "nav.dashboard";
}

export default function UpdatedDashboardTopbar({
  onToggleSidebar,
  sidebarOpen,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { unreadCount } = useNotifications();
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
    borderRadius: "999px",
    border: "1px solid rgb(var(--ink-900) / 0.16)",
    background: "rgb(var(--white))",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "rgb(var(--ink-500))",
    transition: "all 0.13s",
    flexShrink: 0,
  };

  return (
    <header
      className="topbar"
      style={{
        background: "rgb(var(--white))",
        borderBottom: "1px solid rgb(var(--ink-900) / 0.16)",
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
        className="ga-portal-hamburger focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
        <Menu size={18} aria-hidden="true" />
      </button>

      <div
        className="tb-title"
        style={{
          fontSize: "14px",
          fontWeight: 600,
          color: "rgb(var(--ink-900))",
          minWidth: 0,
          flex: "0 1 auto",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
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
          flexShrink: 0,
        }}
      >
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <ThemeToggle compact />
        <Link
          to="/"
          state={{ from: `${location.pathname}${location.search}` }}
          onMouseEnter={warmHome}
          onFocus={warmHome}
          aria-label={t("provider.topbar.backToMain")}
          title={t("provider.topbar.backToMain")}
          className="ga-topbar-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          style={{
            ...iconButton,
            width: "auto",
            minWidth: "44px",
            padding: "0 10px",
            gap: "7px",
            color: "rgb(var(--ink-900))",
            background: "rgb(var(--ink-900) / 0.06)",
          }}
        >
          <Home size={16} aria-hidden="true" />
          <span
            className="hidden sm:inline"
            style={{
              fontSize: "12.5px",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            {t("provider.portal.mainSite")}
          </span>
        </Link>
        <button
          type="button"
          className="tb-icon-btn focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          aria-label={t("provider.topbar.openNotifications")}
          onClick={() => navigate("/dashboard/notifications")}
          style={{ ...iconButton, position: "relative" }}
        >
          <Bell size={16} aria-hidden="true" />
          {Number(unreadCount) > 0 && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: "5px",
                right: "5px",
                minWidth: "15px",
                height: "15px",
                padding: "0 4px",
                borderRadius: "999px",
                background: "rgb(var(--c-red-600))",
                border: "1.5px solid rgb(var(--paper))",
                color: "rgb(var(--paper))",
                fontSize: "9px",
                fontWeight: 700,
                lineHeight: "12px",
                textAlign: "center",
              }}
            >
              {Number(unreadCount) > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-label={t("provider.topbar.openProfile")}
          title={profile?.name || t("provider.topbar.openProfile")}
          onClick={() => navigate("/dashboard/profile")}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          style={{
            ...iconButton,
            background: "rgb(var(--solid))",
            borderColor: "rgb(var(--solid))",
            color: "rgb(var(--on-solid))",
            fontSize: "11px",
            fontWeight: 700,
            padding: 0,
            overflow: "hidden",
          }}
        >
          {profile?.image || profile?.name ? (
            <Avatar
              src={profile?.image}
              name={profile?.name}
              size={44}
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "999px",
                background: "rgb(var(--solid))",
                color: "rgb(var(--on-solid))",
              }}
            />
          ) : (
            getInitials(profile?.name)
          )}
        </button>
      </div>
    </header>
  );
}
