import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronRight, HelpCircle, Home, LogOut, ShieldCheck, X } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useNotifications } from "../../contexts/NotificationContext";
import { useUnreadMessages } from "../../contexts/UnreadMessagesContext";
import { openPrivacySettings } from "../analytics/components/consentSettingsBus";
import { getVerificationProfile, getAdminRecordingsPendingCount } from "../../api/providerPortalApi";
import { getSafetyUnreadCount } from "../../api/adminSafetyApi";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { useT } from "../../i18n";
import {
  Avatar,
  profileDisplayName,
  useMediaQuery,
} from "../updatedDashboard/ui";
import { findNavItem, navItemLabel } from "./navConfig";
import { prefetchHomePage } from "../../utils/routePrefetch";

const warmHome = () => {
  prefetchHomePage().catch(() => {});
};

const ROLE_KEYS = {
  service_provider_root: "provider.role.serviceProvider",
  service_provider_rep: "provider.role.serviceProvider",
  admin: "provider.role.admin",
  super_admin: "provider.role.superAdmin",
  client: "provider.role.client",
  affiliate: "affiliate.role.affiliate",
  employer_root: "employer.role.employer",
  employer_rep: "employer.role.employer",
};

const verifiableRequests = (requests) => {
  if (!Array.isArray(requests) || requests.length === 0) return true;
  const latestByType = {};
  requests.forEach((request) => {
    if (!latestByType[request.type]) latestByType[request.type] = request;
  });
  if (!latestByType.identity) return true;
  return Object.values(latestByType).some((request) =>
    ["rejected", "adminRequest"].includes(request.status),
  );
};

function itemIsActive(pathname, item) {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

/**
 * The one dashboard rail used by providers, admins and clients.
 *
 * Header: the signed-in account. Body: unlabelled groups of rows separated by
 * hairlines, one rounded active pill. Footer: the quiet exits (home,
 * help, language, sign out).
 */
export default function DashboardSidebar({
  groups = [],
  id = "dashboard-sidebar",
  navLabel,
  sectionsLabel,
  mobileOpen = false,
  onClose,
  onLogOut,
  profileTo,
  helpTo,
  returnFocusRef,
  mobileA11y = false,
}) {
  const t = useT();
  const location = useLocation();
  const { profile } = useProfile();
  const notifications = useNotifications();
  const messages = useUnreadMessages();
  const unreadNotifications = Math.max(
    0,
    Math.floor(Number(notifications?.unreadCount) || 0),
  );
  const unreadMessages = Math.max(
    0,
    Math.floor(Number(messages?.unreadCount) || 0),
  );
  const [expanded, setExpanded] = useState({});
  const [verificationBadge, setVerificationBadge] = useState(false);
  const [verificationTick, setVerificationTick] = useState(0);
  const [safetyCount, setSafetyCount] = useState(0);
  const [safetyTick, setSafetyTick] = useState(0);
  const [recordingsCount, setRecordingsCount] = useState(0);
  const [recordingsTick, setRecordingsTick] = useState(0);
  const sidebarRef = useRef(null);
  const navRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const closedHidden = Boolean(mobileA11y && !isDesktop && !mobileOpen);

  const resolvedProfileTo =
    profileTo || findNavItem(groups, (item) => item.label === "Profile")?.to;

  const resolvedHelpTo =
    helpTo ||
    findNavItem(
      groups,
      (item) => item.labelKey === "provider.nav.guide" || item.label === "Guide",
    )?.to;

  const needsVerificationBadge = useMemo(
    () => groups.some((group) => group.some((item) => item.badge === "verification")),
    [groups],
  );

  const needsSafetyBadge = useMemo(
    () => groups.some((group) => group.some((item) => item.badge === "safety")),
    [groups],
  );

  const needsRecordingsBadge = useMemo(
    () =>
      groups.some((group) => group.some((item) => item.badge === "recordings")),
    [groups],
  );

  useEffect(() => {
    const handler = () => setRecordingsTick((value) => value + 1);
    window.addEventListener("ga:recordings-updated", handler);
    return () => window.removeEventListener("ga:recordings-updated", handler);
  }, []);

  useEffect(() => {
    if (!needsRecordingsBadge) return undefined;
    let cancelled = false;
    getAdminRecordingsPendingCount()
      .then((data) => {
        if (!cancelled) {
          setRecordingsCount(Math.max(0, Math.floor(Number(data?.count) || 0)));
        }
      })
      .catch(() => {
        if (!cancelled) setRecordingsCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [needsRecordingsBadge, recordingsTick, location.pathname]);

  useEffect(() => {
    const handler = () => setSafetyTick((value) => value + 1);
    window.addEventListener("ga:safety-updated", handler);
    return () => window.removeEventListener("ga:safety-updated", handler);
  }, []);

  useEffect(() => {
    if (!needsSafetyBadge) return undefined;
    let cancelled = false;
    getSafetyUnreadCount()
      .then((data) => {
        if (!cancelled) {
          setSafetyCount(Math.max(0, Math.floor(Number(data?.count) || 0)));
        }
      })
      .catch(() => {
        if (!cancelled) setSafetyCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [needsSafetyBadge, safetyTick]);

  useEffect(() => {
    const handler = () => setVerificationTick((value) => value + 1);
    window.addEventListener("ga:verification-updated", handler);
    return () => window.removeEventListener("ga:verification-updated", handler);
  }, []);

  useEffect(() => {
    if (!needsVerificationBadge) return undefined;
    let cancelled = false;
    getVerificationProfile()
      .then((data) => {
        if (!cancelled) {
          setVerificationBadge(verifiableRequests(data?.data || []));
        }
      })
      .catch(() => {
        if (!cancelled) setVerificationBadge(false);
      });
    return () => {
      cancelled = true;
    };
  }, [location.pathname, needsVerificationBadge, verificationTick]);

  // Keep the active row fully inside the scrollable nav without scrolling the
  // page. This mirrors scrollIntoView({ block: "nearest" }) scoped to the nav.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const activeRows = nav.querySelectorAll('a[aria-current="page"]');
    const active = activeRows[activeRows.length - 1];
    if (!active) return;
    const navRect = nav.getBoundingClientRect();
    const rowRect = active.getBoundingClientRect();
    const pad = 8;
    if (rowRect.top < navRect.top) {
      nav.scrollTop -= navRect.top - rowRect.top + pad;
    } else if (rowRect.bottom > navRect.bottom) {
      nav.scrollTop += rowRect.bottom - navRect.bottom + pad;
    }
  }, [location.pathname, groups, mobileOpen]);

  useEffect(() => {
    if (!mobileOpen || isDesktop) return undefined;
    const sidebar = sidebarRef.current;
    const trigger =
      returnFocusRef?.current ||
      document.querySelector(".ga-portal-hamburger") ||
      document.activeElement;
    previousFocusRef.current = trigger;
    const focusable = () =>
      sidebar
        ? Array.from(
            sidebar.querySelectorAll(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter(
            (node) =>
              node.getAttribute("aria-hidden") !== "true" &&
              node.getClientRects().length > 0,
          )
        : [];
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !sidebar?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !sidebar?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      (closeButtonRef.current || focusable()[0])?.focus?.({
        preventScroll: true,
      });
    }, 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      const restore = previousFocusRef.current;
      if (restore && typeof restore.focus === "function" && restore.isConnected) {
        restore.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    };
  }, [mobileOpen, isDesktop, onClose, returnFocusRef]);

  const displayName = profileDisplayName(
    profile,
    t("client.dashboard.accountFallback"),
  );

  const roleLabel = profile?.role
    ? t(ROLE_KEYS[profile.role] || "provider.role.user")
    : t("client.sidebar.member");

  const unreadBadgeFor = (count) => {
    if (count <= 0) return null;
    return {
      kind: "unread",
      value: count > 99 ? "99+" : String(count),
      count,
    };
  };

  const badgeFor = (item) => {
    if (item.badge === "notifications" || item.badge === "unread") {
      return unreadBadgeFor(unreadNotifications);
    }
    if (item.badge === "messages") {
      return unreadBadgeFor(unreadMessages);
    }
    if (item.badge === "safety") {
      return unreadBadgeFor(safetyCount);
    }
    if (item.badge === "recordings") {
      // Recordings pending admin escalation (ADR-ENG-EVENTS-RECORDING-01 D2).
      if (recordingsCount <= 0) return null;
      return {
        kind: "recordings",
        value: recordingsCount > 99 ? "99+" : String(recordingsCount),
        count: recordingsCount,
      };
    }
    if (item.badge === "verification") {
      return verificationBadge
        ? { kind: "verification", value: "!" }
        : null;
    }
    return item.badge ? { kind: "plain", value: String(item.badge) } : null;
  };

  const closeOverlay = () => onClose?.();

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-ink-950/35 transition-opacity duration-200 lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeOverlay}
        aria-hidden="true"
      />

      <aside
        ref={sidebarRef}
        id={id}
        aria-label={navLabel}
        aria-hidden={closedHidden ? true : undefined}
        inert={closedHidden ? true : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-[276px] max-w-[86vw] flex-col border-r border-ink-200 bg-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:w-[272px] lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          mobileOpen
            ? "visible translate-x-0 shadow-lift"
            : closedHidden
              ? "invisible -translate-x-full lg:visible lg:shadow-none"
              : "-translate-x-full lg:shadow-none"
        }`}
      >
        <div className="flex items-center gap-1 px-3 pb-4 pt-5">
          <NavLink
            to={resolvedProfileTo || "/dashboard"}
            onClick={onClose}
            aria-label={t("client.dashboard.openProfile")}
            className="flex min-h-11 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <Avatar
              src={profile?.image}
              name={displayName}
              size={36}
              style={{ borderRadius: "999px", background: "rgb(var(--solid))", color: "rgb(var(--on-solid))" }}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold tracking-[-0.01em] text-ink-950">
                {displayName}
              </span>
              <span className="block truncate text-[12px] text-ink-500">
                {roleLabel}
              </span>
            </span>
          </NavLink>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("client.sidebar.closeMenu")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav
          ref={navRef}
          aria-label={sectionsLabel}
          className="ga-sidebar-nav flex-1 overflow-y-auto px-3 pb-4"
        >
          {groups.map((group, groupIndex) => (
            <div
              key={groupIndex}
              className={
                groupIndex === 0
                  ? ""
                  : "mt-3 border-t border-paper-line pt-3"
              }
            >
              <ul className="space-y-0.5">
                {group.map((item) => {
                  const Icon = item.icon;
                  const active = itemIsActive(location.pathname, item);
                  const children = item.children || [];
                  const childActive = children.some((child) =>
                    location.pathname.startsWith(child.to),
                  );
                  const open = expanded[item.to] ?? (active || childActive);
                  const badge = badgeFor(item);

                  return (
                    <li key={item.to}>
                      <div className="flex items-center gap-0.5">
                        <NavLink
                          to={item.to}
                          end={item.end}
                          onClick={onClose}
                          aria-current={active ? "page" : undefined}
                          aria-label={
                            badge?.kind === "unread"
                              ? `${navItemLabel(item, t)} ${t(
                                  "common.notif.counts.unread",
                                  "{count} unread",
                                  { count: badge.count },
                                )}`
                              : undefined
                          }
                          className={`flex min-h-12 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink-900 ${
                            active
                              ? "bg-brand-50 font-medium text-brand-800"
                              : "text-ink-600 hover:bg-paper-muted hover:text-ink-950"
                          }`}
                        >
                          {Icon ? (
                            <Icon
                              size={19}
                              strokeWidth={1.75}
                              aria-hidden="true"
                              className={`shrink-0 ${
                                active ? "text-brand-800" : "text-ink-500"
                              }`}
                            />
                          ) : (
                            <span className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{navItemLabel(item, t)}</span>
                          {badge && (
                            <span
                              data-unread-badge={
                                badge.kind === "unread" ? "true" : undefined
                              }
                              aria-live={
                                badge.kind === "unread" ||
                                badge.kind === "recordings"
                                  ? "polite"
                                  : undefined
                              }
                              aria-label={
                                badge.kind === "verification"
                                  ? t("provider.portal.verificationAction")
                                  : badge.kind === "unread"
                                    ? t(
                                        "common.notif.counts.unread",
                                        "{count} unread",
                                        { count: badge.count },
                                      )
                                    : badge.kind === "recordings"
                                      ? t(
                                          "common.notif.counts.recordingsPending",
                                          "{count} recordings pending",
                                          { count: badge.count },
                                        )
                                      : undefined
                              }
                              className={`ms-auto inline-flex min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-semibold leading-4 tabular-nums ${
                                badge.kind === "verification"
                                  ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
                                  : "bg-solid text-on-solid"
                              }`}
                            >
                              {badge.value}
                            </span>
                          )}
                        </NavLink>

                        {children.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpanded((current) => ({
                                ...current,
                                [item.to]: !open,
                              }))
                            }
                            aria-expanded={open}
                            aria-label={t(
                              open
                                ? "client.sidebar.collapseMenu"
                                : "client.sidebar.expandMenu",
                              null,
                              { label: navItemLabel(item, t) },
                            )}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            <ChevronRight
                              size={14}
                              aria-hidden="true"
                              className={`transition-transform ${open ? "rotate-90" : ""}`}
                            />
                          </button>
                        )}
                      </div>

                      {children.length > 0 && open && (
                        <ul className="mb-1 mt-0.5 space-y-0.5 pl-11">
                          {children.map((child) => {
                            const activeChild =
                              location.pathname === child.to ||
                              location.pathname.startsWith(`${child.to}/`);
                            return (
                              <li key={child.to}>
                                <NavLink
                                  to={child.to}
                                  onClick={onClose}
                                  aria-current={activeChild ? "page" : undefined}
                                  className={`flex min-h-11 items-center rounded-lg px-3 py-1.5 text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                                    activeChild
                                      ? "bg-brand-50 font-medium text-brand-800"
                                      : "text-ink-500 hover:bg-paper-muted hover:text-ink-950"
                                  }`}
                                >
                                  <span className="truncate">
                                    {navItemLabel(child, t)}
                                  </span>
                                </NavLink>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-ink-200 px-3 py-2.5">
          <NavLink
            to="/"
            state={{ from: `${location.pathname}${location.search}` }}
            onMouseEnter={warmHome}
            onFocus={warmHome}
            onClick={onClose}
            aria-label={t("provider.portal.mainSite")}
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-paper-muted hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <Home size={17} strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{t("provider.portal.mainSite")}</span>
          </NavLink>

          <div className="mt-0.5 grid gap-0.5">
            {resolvedHelpTo && (
              <NavLink
                to={resolvedHelpTo}
                onClick={onClose}
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-paper-muted hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <HelpCircle size={17} strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">
                  {t("provider.topbar.helpGuide")}
                </span>
              </NavLink>
            )}

            <button
              type="button"
              onClick={() => {
                onClose?.();
                openPrivacySettings();
              }}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-paper-muted hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">
                {t("analytics.consent.settingsEntry", "Privacy settings")}
              </span>
            </button>

            {onLogOut && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onLogOut();
                }}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-paper-muted hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{t("client.sidebar.logout")}</span>
              </button>
            )}
          </div>

          <div className="mt-1 flex min-h-11 items-center gap-1 border-t border-paper-line pt-1">
            <LanguageSwitcher compact />
            <ThemeToggle compact />
          </div>
        </div>
      </aside>
    </>
  );
}
