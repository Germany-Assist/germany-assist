import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Home, MessageSquare, HelpCircle, Menu } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";

const pageTitles = {
  "/updated-dashboard": "Dashboard",
  "/updated-dashboard/messages": "Messages",
  "/updated-dashboard/notifications": "Notifications",
  "/updated-dashboard/orders": "Orders",
  "/updated-dashboard/services": "My Services",
  "/updated-dashboard/events": "Events",
  "/updated-dashboard/event-library": "Event Library",
  "/updated-dashboard/clients": "Clients",
  "/updated-dashboard/finance": "Finance",
  "/updated-dashboard/disputes": "Disputes",
  "/updated-dashboard/profile": "Profile",
  "/updated-dashboard/verification": "Verification Centre",
  "/updated-dashboard/settings": "Settings",
  "/updated-dashboard/guide": "Guide",
};

function pageTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/updated-dashboard/orders/")) return "Order details";
  if (pathname.endsWith("/edit")) return "Edit service";
  if (pathname.endsWith("/services/new")) return "New service";
  return "Dashboard";
}

export default function UpdatedDashboardTopbar({ onToggleSidebar, sidebarOpen }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useProfile();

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
    border: "1px solid rgba(2,76,238,0.10)",
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "#6b7280",
    transition: "all 0.13s",
    flexShrink: 0,
  };

  return (
    <header
      className="topbar"
      style={{
        background: "#fff",
        borderBottom: "1px solid rgba(2,76,238,0.10)",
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
        aria-label={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={sidebarOpen}
        aria-controls="ga-portal-sidebar"
        style={{ ...iconButton, marginRight: "2px" }}
      >
        <Menu size={18} />
      </button>

      <div
        className="tb-title"
        style={{ fontSize: "14px", fontWeight: 600, color: "#0a0f1e" }}
      >
        {pageTitle(location.pathname)}
      </div>

      <div
        className="tb-right"
        style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "6px" }}
      >
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <Link
          to="/"
          aria-label="Back to main site"
          title="Back to main site"
          className="ga-topbar-secondary"
          style={{ ...iconButton, color: "#024CEE", background: "rgba(2,76,238,0.07)" }}
        >
          <Home size={16} aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="tb-icon-btn"
          aria-label="Open notifications"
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
          aria-label="Open messages"
          onClick={() => navigate("/updated-dashboard/messages")}
          style={iconButton}
        >
          <MessageSquare size={16} />
        </button>

        <button
          type="button"
          className="tb-icon-btn ga-hide-sm"
          title="Help & Guide"
          aria-label="Open help and guide"
          onClick={() => navigate("/updated-dashboard/guide")}
          style={{ ...iconButton, borderColor: "rgba(2,76,238,0.20)", background: "rgba(2,76,238,0.07)", color: "#024CEE" }}
        >
          <HelpCircle size={17} />
        </button>

        <button
          type="button"
          aria-label="Open your profile"
          onClick={() => navigate("/updated-dashboard/profile")}
          style={{
            ...iconButton,
            background: "#024CEE",
            borderColor: "#024CEE",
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
