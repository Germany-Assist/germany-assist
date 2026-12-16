import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, Menu } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useNotifications } from "../../contexts/NotificationContext";
import { Avatar, profileDisplayName, profileInitials } from "./ui";
import { useT } from "../../i18n";

const pageTitles = {
  "/dashboard": "nav.dashboard",
  "/dashboard/getting-started": "provider.onboarding.title",
  "/dashboard/messages": "home.messages",
  "/dashboard/notifications": "provider.nav.notifications",
  "/dashboard/orders": "home.orders",
  "/dashboard/services": "provider.myServices.title",
  "/dashboard/events": "home.events",
  "/dashboard/team": "provider.nav.team",
  "/dashboard/finance": "home.finance",
  "/dashboard/disputes": "provider.nav.disputes",
  "/dashboard/profile": "provider.nav.profile",
  "/dashboard/verification": "provider.nav.verificationCentre",
  "/dashboard/settings": "provider.nav.settings",
  "/dashboard/guide": "provider.nav.guide",
  "/dashboard/report": "provider.nav.reportProblem",
};

function localizedPageTitle(pathname, t) {
  if (pageTitles[pathname]) return t(pageTitles[pathname]);
  if (pathname.startsWith("/dashboard/orders/")) {
    const raw = pathname.split("/")[3] || "";
    let orderId = raw;
    try {
      orderId = decodeURIComponent(raw);
    } catch {
      orderId = raw;
    }
    return t("provider.orderDetail.title", { orderId }, `Order #${orderId}`);
  }
  if (pathname.includes("/timelines/")) return t("provider.timeline.title");
  if (pathname.endsWith("/timelines")) return t("provider.timeline.allTitle");
  if (pathname.endsWith("/edit")) return t("provider.topbar.editService");
  if (pathname.endsWith("/services/new")) return t("provider.topbar.newService");
  if (/^\/dashboard\/services\/[^/]+$/.test(pathname))
    return t("provider.myServices.title");
  return t("nav.dashboard");
}

export default function UpdatedDashboardTopbar({
  onToggleSidebar,
  sidebarOpen,
  menuButtonRef,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { unreadCount } = useNotifications();
  const t = useT();
  const [pageOverride, setPageOverride] = useState(null);

  useEffect(() => {
    setPageOverride(null);
  }, [location.pathname]);

  useEffect(() => {
    const onTitle = (event) => {
      const title = String(event?.detail?.title || "").trim();
      if (!title) return;
      setPageOverride({ pathname: location.pathname, title });
    };
    window.addEventListener("ga:topbar-title", onTitle);
    return () => window.removeEventListener("ga:topbar-title", onTitle);
  }, [location.pathname]);

  const displayName = profileDisplayName(profile);
  const initials = profileInitials(profile);
  const topbarTitle =
    pageOverride?.pathname === location.pathname
      ? pageOverride.title
      : localizedPageTitle(location.pathname, t);

  const iconButton = {
    width: "44px",
    height: "44px",
    borderRadius: "999px",
    border: "1px solid rgb(var(--ink-300))",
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
        borderBottom: "1px solid rgb(var(--ink-200))",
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
        ref={menuButtonRef}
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
        {topbarTitle}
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
                top: "2px",
                right: "2px",
                minWidth: "18px",
                height: "18px",
                padding: "0 4px",
                borderRadius: "999px",
                background: "rgb(var(--c-red-600))",
                border: "1.5px solid rgb(var(--white))",
                color: "rgb(var(--on-solid))",
                fontSize: "12px",
                fontWeight: 700,
                lineHeight: "15px",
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
          title={displayName || t("provider.topbar.openProfile")}
          onClick={() => navigate("/dashboard/profile")}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          style={{
            ...iconButton,
            background: "rgb(var(--solid))",
            borderColor: "rgb(var(--solid))",
            color: "rgb(var(--on-solid))",
            fontSize: "12px",
            fontWeight: 700,
            padding: 0,
            overflow: "hidden",
          }}
        >
          <Avatar
            src={profile?.image}
            name={displayName}
            size={44}
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "999px",
              background: "rgb(var(--solid))",
              color: "rgb(var(--on-solid))",
            }}
          />
          <span className="sr-only">{initials}</span>
        </button>
      </div>
    </header>
  );
}
