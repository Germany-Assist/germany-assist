import React from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Menu } from "lucide-react";
import { useNotifications } from "../../contexts/NotificationContext";
import { useProfile } from "../../contexts/ProfileContext";
import AccountMenu from "../../components/ui/AccountMenu";
import { useT } from "../../i18n";
import { profileDisplayName } from "./ui";

export default function UpdatedDashboardTopbar({
  onToggleSidebar,
  sidebarOpen,
  menuButtonRef,
}) {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const { profile } = useProfile();
  const t = useT();

  // The topbar gives context, not a second page title (ADR-DESIGN-PROVIDER-
  // DASHBOARD-02 D2). The page content owns the single H1.
  const providerName = String(
    profile?.providerAccess?.provider?.name || "",
  ).trim();
  const topbarTitle =
    providerName || profileDisplayName(profile) || t("provider.portal.title");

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

        <AccountMenu />
      </div>
    </header>
  );
}
