import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";
import ProfileAvatar from "./ProfileAvatar";
import BrandLogo from "./BrandLogo";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";

const NAV_ITEMS = [
  { to: "/", key: "nav.home" },
  { to: "/services", key: "nav.services" },
  { to: "/events", key: "nav.events" },
];

const NavigationBar = () => {
  const { profile } = useProfile();
  const t = useT();
  const location = useLocation();
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      menuButtonRef.current?.focus();
    }
  }, []);

  const isActivePath = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const getLinkStyles = (path) => {
    const baseStyles =
      "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700";
    if (isActivePath(path)) {
      return `${baseStyles} bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300`;
    }
    return `${baseStyles} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white`;
  };

  // Close on route change so the menu never survives navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close on Escape and on interaction outside the header.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeMenu(true);
    };
    const handlePointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        closeMenu();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen, closeMenu]);

  const renderNavLink = (item) => (
    <Link
      key={item.to}
      to={item.to}
      className={getLinkStyles(item.to)}
      aria-current={isActivePath(item.to) ? "page" : undefined}
    >
      {t(item.key)}
    </Link>
  );

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/95"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t("common.skipToContent")}
      </a>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-20">
        <Link
          to="/"
          className="flex shrink-0 items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700"
          aria-label={t("public.nav.homeAria", "Germany Assist home")}
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label={t("public.nav.primary", "Primary navigation")}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map(renderNavLink)}
          <Link
            to="/jobs"
            className={getLinkStyles("/jobs")}
            aria-current={isActivePath("/jobs") ? "page" : undefined}
          >
            {t("nav.jobs")}
            <span className="ml-2 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              {t("public.nav.soon", "Soon")}
            </span>
          </Link>
          <Link
            to="/about"
            className={getLinkStyles("/about")}
            aria-current={isActivePath("/about") ? "page" : undefined}
          >
            {t("nav.about")}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <div
            className="hidden h-6 w-px bg-slate-200 sm:block"
            aria-hidden="true"
          />

          {profile ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <NotificationBell />
              <ProfileAvatar
                navDir={
                  profile?.role === "service_provider_root" ||
                  profile?.role === "service_provider_rep"
                    ? "/updated-dashboard/profile"
                    : "/dashboard/profile"
                }
                className="relative h-11 w-11 max-w-11"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/signin"
                className="hidden min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:inline-flex dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-3 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:px-4"
              >
                {t("nav.signup")}
              </Link>
            </div>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={
              menuOpen
                ? t("public.nav.closeMenu", "Close navigation menu")
                : t("public.nav.openMenu", "Open navigation menu")
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        aria-label={t("public.nav.mobile", "Mobile navigation")}
        className={`${
          menuOpen ? "block" : "hidden"
        } absolute inset-x-0 top-full border-b border-slate-200 bg-white shadow-lg lg:hidden dark:border-slate-800 dark:bg-slate-950`}
      >
        <div className="mx-auto max-w-7xl space-y-1 px-4 py-3 sm:px-6">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => closeMenu()}
              className={`${getLinkStyles(item.to)} w-full justify-between`}
              aria-current={isActivePath(item.to) ? "page" : undefined}
            >
              {t(item.key)}
            </Link>
          ))}
          <Link
            to="/jobs"
            onClick={() => closeMenu()}
            className={`${getLinkStyles("/jobs")} w-full justify-between`}
          >
            {t("nav.jobs")}
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              {t("public.nav.soon", "Soon")}
            </span>
          </Link>
          <Link
            to="/about"
            onClick={() => closeMenu()}
            className={`${getLinkStyles("/about")} w-full justify-between`}
          >
            {t("nav.about")}
          </Link>

          <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 px-1 pt-3 dark:border-slate-800">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t("common.language", "Language")}
            </span>
            <LanguageSwitcher />
          </div>

          {!profile && (
            <Link
              to="/signin"
              onClick={() => closeMenu()}
              className="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default NavigationBar;
