import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Heart, Home, LogOut, UserCircle, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { Avatar, cx, roleLabel } from "./clientUi";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import { useT } from "../../i18n/index.jsx";
import { routeLabelKey } from "../../utils/routeUtils";

function isRouteActive(pathname, item) {
  if (!item.path) return pathname === "/dashboard";
  return (
    pathname === `/dashboard/${item.path}` ||
    pathname.startsWith(`/dashboard/${item.path}/`)
  );
}

function childPathFor(item, child) {
  if (!item.path) return `/dashboard/${child.path}`;
  return `/dashboard/${item.path}/${child.path}`;
}

export default function DashboardSideBar({
  navElements = [],
  mobileOpen = false,
  onClose,
}) {
  const t = useT();
  const { logOut } = useAuth();
  const { profile } = useProfile();
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState({});

  const profileRoute = useMemo(() => {
    const profileItem = navElements.find(
      (item) => item.handle?.label?.toLowerCase() === "profile",
    );
    return profileItem
      ? profileItem.path
        ? `/dashboard/${profileItem.path}`
        : "/dashboard"
      : "/dashboard";
  }, [navElements]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onClose]);

  const displayName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.email ||
    t("client.profile.yourAccount");
  const favoritesRoute = navElements.find(
    (item) => item.handle?.label?.toLowerCase() === "favorite",
  );

  return (
    <>
      <div
        className={cx(
          "fixed inset-0 z-40 bg-ink-950/40 backdrop-blur-[2px] transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="dashboard-sidebar"
        aria-label={t("client.sidebar.navigation")}
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-ink-200 bg-white transition-transform duration-200 ease-out lg:visible lg:translate-x-0",
          mobileOpen
            ? "visible translate-x-0 shadow-2xl"
            : "invisible -translate-x-full lg:shadow-none",
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-100 px-5 py-4">
          <Link
            to={profileRoute}
            onClick={onClose}
            className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            aria-label={t("client.dashboard.openProfile")}
          >
            <Avatar src={profile?.image} name={displayName} size="md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink-950 group-hover:text-ink-900">
                {displayName}
              </span>
              <span className="block truncate text-xs text-ink-500">
                {profile?.email || t("client.dashboard.accountFallback")}
              </span>
              <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-900">
                {profile?.role
                  ? roleLabel(profile.role, t)
                  : t("client.sidebar.member")}
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("client.sidebar.closeMenu")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-100 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label={t("client.sidebar.sections")}
        >
          <ul className="space-y-1">
            {navElements.map((item) => {
              const Icon = item.handle?.icon;
              const label =
                item.handle?.label ||
                item.path ||
                t("client.dashboard.eyebrow");
              const labelText = t(routeLabelKey(label), label);
              const active = isRouteActive(location.pathname, item);
              const children = (item.children || []).filter(
                (child) =>
                  child.path &&
                  !child.path.includes(":") &&
                  child.handle?.label &&
                  child.handle.label !== label,
              );
              const expanded = expandedMenus[label] ?? active;
              const basePath = item.path
                ? `/dashboard/${item.path}`
                : "/dashboard";

              return (
                <li key={`${label}-${item.path || "home"}`}>
                  <div className="flex items-center gap-1">
                    <NavLink
                      to={basePath}
                      end={!item.path}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "flex min-h-11 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                        active
                          ? "bg-ink-50 text-ink-950"
                          : "text-ink-600 hover:bg-ink-50 hover:text-ink-950",
                      )}
                    >
                      {Icon ? (
                        <Icon
                          size={18}
                          aria-hidden="true"
                          className={active ? "text-ink-900" : "text-ink-500"}
                        />
                      ) : (
                        <span
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{labelText}</span>
                    </NavLink>
                    {children.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMenus((current) => ({
                            ...current,
                            [label]: !expanded,
                          }))
                        }
                        aria-label={
                          expanded
                            ? t("client.sidebar.collapseMenu", null, {
                                label: labelText,
                              })
                            : t("client.sidebar.expandMenu", null, {
                                label: labelText,
                              })
                        }
                        aria-expanded={expanded}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-50 hover:text-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className={cx(
                            "transition-transform",
                            expanded && "rotate-180",
                          )}
                        />
                      </button>
                    )}
                  </div>

                  {children.length > 0 && expanded && (
                    <ul className="mt-1 space-y-1 border-l border-ink-200 pl-3 ml-4">
                      {children.map((child) => {
                        const to = childPathFor(item, child);
                        const childActive =
                          location.pathname === to ||
                          location.pathname.startsWith(`${to}/`);
                        return (
                          <li key={to}>
                            <NavLink
                              to={to}
                              onClick={onClose}
                              aria-current={childActive ? "page" : undefined}
                              className={cx(
                                "block min-h-11 rounded-lg px-3 py-2.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                                childActive
                                  ? "font-semibold text-ink-900"
                                  : "text-ink-500 hover:bg-ink-50 hover:text-ink-950",
                              )}
                            >
                              {t(
                                routeLabelKey(child.handle.label),
                                child.handle.label,
                              )}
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
        </nav>

        <div className="border-t border-ink-100 p-3">
          <div className="mb-1 flex items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
              {t("common.language")}
            </span>
            <LanguageSwitcher compact />
          </div>
          <Link
            to="/"
            onClick={onClose}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <Home size={18} aria-hidden="true" />
            {t("client.dashboard.mainSite")}
          </Link>
          <Link
            to={profileRoute}
            onClick={onClose}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <UserCircle size={18} aria-hidden="true" />
            {t("client.sidebar.account")}
          </Link>
          {favoritesRoute && (
            <Link
              to={
                favoritesRoute.path
                  ? `/dashboard/${favoritesRoute.path}`
                  : "/dashboard"
              }
              onClick={onClose}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <Heart size={18} aria-hidden="true" />
              {t("home.savedServices")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              onClose?.();
              logOut(true);
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <LogOut size={18} aria-hidden="true" />
            {t("client.sidebar.logout")}
          </button>
        </div>
      </aside>
    </>
  );
}
