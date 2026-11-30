import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useProfile } from "../../contexts/ProfileContext";
import { useNotifications } from "../../contexts/NotificationContext";
import { getVerificationProfile } from "../../api/providerPortalApi";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import { useT } from "../../i18n";
import {
  LayoutDashboard,
  MessageSquare,
  Bell,
  ShoppingBag,
  Briefcase,
  Calendar,
  Users,
  Wallet,
  UserCircle,
  ShieldCheck,
  Settings,
  BookOpen,
  Home,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Video,
  X,
} from "lucide-react";

const navItems = [
  {
    sectionKey: "provider.nav.overview",
    items: [
      {
        path: "/updated-dashboard",
        icon: LayoutDashboard,
        labelKey: "nav.dashboard",
      },
      {
        path: "/updated-dashboard/messages",
        icon: MessageSquare,
        labelKey: "home.messages",
      },
      {
        path: "/updated-dashboard/notifications",
        icon: Bell,
        labelKey: "provider.nav.notifications",
        badge: "unread",
        badgeColor: "nb-red",
      },
    ],
  },
  {
    sectionKey: "provider.nav.work",
    items: [
      {
        path: "/updated-dashboard/orders",
        icon: ShoppingBag,
        labelKey: "home.orders",
      },
      {
        path: "/updated-dashboard/services",
        icon: Briefcase,
        labelKey: "home.myServices",
      },
      {
        path: "/updated-dashboard/disputes",
        icon: AlertCircle,
        labelKey: "provider.nav.disputes",
      },
      {
        path: "/updated-dashboard/events",
        icon: Calendar,
        labelKey: "home.events",
      },
      {
        path: "/updated-dashboard/event-library",
        icon: Video,
        labelKey: "provider.nav.eventLibrary",
      },
      {
        path: "/updated-dashboard/clients",
        icon: Users,
        labelKey: "provider.nav.clients",
      },
    ],
  },
  {
    sectionKey: "home.finance",
    items: [
      {
        path: "/updated-dashboard/finance",
        icon: Wallet,
        labelKey: "home.finance",
      },
    ],
  },
  {
    sectionKey: "provider.nav.account",
    items: [
      {
        path: "/updated-dashboard/profile",
        icon: UserCircle,
        labelKey: "provider.nav.profile",
      },
      {
        path: "/updated-dashboard/verification",
        icon: ShieldCheck,
        labelKey: "provider.nav.verificationCentre",
        badge: "verification",
        badgeColor: "nb-sky",
      },
      {
        path: "/updated-dashboard/settings",
        icon: Settings,
        labelKey: "provider.nav.settings",
      },
    ],
  },
  {
    sectionKey: "provider.nav.help",
    items: [
      {
        path: "/updated-dashboard/guide",
        icon: BookOpen,
        labelKey: "provider.nav.guide",
      },
    ],
  },
];

function verificationNeedsAction(requests) {
  if (!Array.isArray(requests) || requests.length === 0) return true;
  const latestByType = {};
  requests.forEach((request) => {
    if (!latestByType[request.type]) latestByType[request.type] = request;
  });
  if (!latestByType.identity) return true;
  return Object.values(latestByType).some((request) =>
    ["rejected", "adminRequest"].includes(request.status),
  );
}

export default function UpdatedDashboardSidebar({
  collapsed,
  open,
  onToggleCollapse,
  onCloseMobile,
}) {
  const location = useLocation();
  const t = useT();
  const { profile } = useProfile();
  const { unreadCount } = useNotifications();
  const [verificationBadge, setVerificationBadge] = useState(false);
  const [verificationTick, setVerificationTick] = useState(0);
  const sidebarRef = useRef(null);

  useEffect(() => {
    const handler = () => setVerificationTick((value) => value + 1);
    window.addEventListener("ga:verification-updated", handler);
    return () => window.removeEventListener("ga:verification-updated", handler);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      const firstLink = sidebarRef.current?.querySelector("a, button");
      firstLink?.focus?.({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    getVerificationProfile()
      .then((data) => {
        if (!cancelled) {
          setVerificationBadge(verificationNeedsAction(data?.data || []));
        }
      })
      .catch(() => {
        if (!cancelled) setVerificationBadge(false);
      });
    return () => {
      cancelled = true;
    };
  }, [location.pathname, verificationTick]);

  const getInitials = (name) => {
    if (!name) return "GA";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleLabel = (role) => {
    const roles = {
      service_provider_root: "provider.role.serviceProvider",
      admin: "provider.role.admin",
      super_admin: "provider.role.superAdmin",
      client: "provider.role.client",
    };
    return t(roles[role] || "provider.role.user");
  };

  const isActive = (path) =>
    location.pathname === path ||
    (path !== "/updated-dashboard" && location.pathname.startsWith(path));

  const badgeFor = (item) => {
    if (item.badge === "unread") {
      return unreadCount > 0 ? String(unreadCount) : null;
    }
    if (item.badge === "verification") {
      return verificationBadge ? "!" : null;
    }
    return item.badge || null;
  };

  const nav = useMemo(() => navItems, []);

  return (
    <aside
      ref={sidebarRef}
      id="ga-portal-sidebar"
      aria-label={t("provider.portal.navAria")}
      className={`ga-portal-sidebar ${collapsed ? "is-collapsed" : ""} ${open ? "is-open" : ""}`}
      style={{
        background: "#fff",
        borderRight: "1px solid rgba(10, 10, 10,0.10)",
        display: "flex",
        flexDirection: "column",
        position: "sticky",
        top: 0,
        height: "100vh",
        overflow: "hidden",
        zIndex: 100,
      }}
    >
      {/* Logo Area */}
      <div
        className="logo-area"
        style={{
          padding: "14px 12px 12px",
          borderBottom: "1px solid rgba(10, 10, 10,0.10)",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          minHeight: "60px",
        }}
      >
        <div
          className="ga-mark"
          aria-hidden="true"
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            background: "#fff",
            border: "1px solid rgba(10, 10, 10,0.10)",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.02em",
              color: "#fff",
              background: "#0a0a0a",
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            GA
          </span>
        </div>
        <div
          className="ga-logo-text"
          style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
        >
          <span
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#0a0a0a",
              lineHeight: 1.1,
            }}
          >
            Germany Assist
          </span>
          <span style={{ fontSize: "10px", color: "#6c6c6c" }}>
            {t("provider.portal.title")}
          </span>
        </div>
        <button
          type="button"
          className="ga-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={
            collapsed
              ? t("provider.portal.expandSidebar")
              : t("provider.portal.collapseSidebar")
          }
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "6px",
            border: "1px solid rgba(10, 10, 10,0.10)",
            background: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
            color: "#6c6c6c",
            marginLeft: "auto",
          }}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
        <button
          type="button"
          className="ga-portal-hamburger"
          onClick={onCloseMobile}
          aria-label={t("provider.portal.closeNav")}
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "10px",
            border: "1px solid rgba(10, 10, 10,0.10)",
            background: "#fff",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
            color: "#6c6c6c",
            marginLeft: "auto",
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}
      <nav
        className="nav"
        style={{
          flex: 1,
          padding: "10px 8px",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {nav.map((section) => (
          <div key={section.sectionKey}>
            <div
              className="ga-nav-label nav-label"
              style={{
                fontSize: "9.5px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                color: "#6c6c6c",
                textTransform: "uppercase",
                padding: "8px 8px 3px",
                whiteSpace: "nowrap",
              }}
            >
              {t(section.sectionKey)}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              const badgeValue = badgeFor(item);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  title={collapsed ? t(item.labelKey) : undefined}
                  className={`ga-portal-nav-item nav-item ${active ? "active" : ""}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    padding: "9px 9px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: active ? 600 : 400,
                    color: active ? "#0a0a0a" : "#6c6c6c",
                    transition: "all 0.13s",
                    marginBottom: "1px",
                    position: "relative",
                    whiteSpace: "nowrap",
                    background: active
                      ? "rgba(10, 10, 10,0.07)"
                      : "transparent",
                    textDecoration: "none",
                  }}
                >
                  <Icon
                    size={16}
                    style={{ flexShrink: 0 }}
                    aria-hidden="true"
                  />
                  <span className="ga-nav-text nav-text" style={{ flex: 1 }}>
                    {t(item.labelKey)}
                  </span>
                  {badgeValue && (
                    <span
                      className={`nb ${item.badgeColor}`}
                      aria-label={
                        item.badge === "verification"
                          ? t("provider.portal.verificationAction")
                          : undefined
                      }
                      style={{
                        marginLeft: "auto",
                        fontSize: "10px",
                        fontWeight: 700,
                        minWidth: "18px",
                        textAlign: "center",
                        padding: "1px 6px",
                        borderRadius: "20px",
                        color: "#fff",
                        background:
                          item.badgeColor === "nb-red"
                            ? "#E53E3E"
                            : item.badgeColor === "nb-blue"
                              ? "#0a0a0a"
                              : "#a0a0a0",
                      }}
                    >
                      {badgeValue}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer - Profile */}
      <div
        className="sidebar-footer"
        style={{
          padding: "10px 8px 14px",
          borderTop: "1px solid rgba(10, 10, 10,0.10)",
        }}
      >
        <Link
          to="/"
          onClick={onCloseMobile}
          className="ga-nav-item"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            padding: "9px",
            borderRadius: "8px",
            fontSize: "13px",
            color: "#6c6c6c",
            textDecoration: "none",
            marginBottom: "4px",
          }}
        >
          <Home size={16} aria-hidden="true" />
          <span className="ga-nav-text">{t("provider.portal.mainSite")}</span>
        </Link>
        <div
          className="ga-language-row"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            padding: "6px 9px 8px",
          }}
        >
          <span
            className="ga-nav-label"
            style={{ fontSize: "10px", color: "#6c6c6c" }}
          >
            {t("common.language")}
          </span>
          <LanguageSwitcher compact />
        </div>
        <NavLink
          to="/updated-dashboard/profile"
          onClick={onCloseMobile}
          className="sp-profile"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            padding: "9px",
            borderRadius: "9px",
            transition: "background 0.13s",
            textDecoration: "none",
            minHeight: "48px",
          }}
        >
          <div
            className="s-av"
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              background: "#0a0a0a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: "11px",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {getInitials(profile?.name)}
          </div>
          <div className="ga-profile-meta" style={{ flex: 1, minWidth: 0 }}>
            <div
              className="sp-nm"
              style={{
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#0a0a0a",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {profile?.name || "Germany Assist"}
            </div>
            <div
              className="sp-rl"
              style={{
                fontSize: "10.5px",
                color: "#6c6c6c",
                whiteSpace: "nowrap",
              }}
            >
              {getRoleLabel(profile?.role)}
            </div>
          </div>
          <div
            className="ga-profile-arrow pf-arrow"
            style={{ marginLeft: "auto", color: "#6c6c6c" }}
          >
            <ChevronRight size={13} />
          </div>
        </NavLink>
      </div>
    </aside>
  );
}
