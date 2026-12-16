import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";
import AccountMenu from "./AccountMenu";
import BrandLogo from "./BrandLogo";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";

// Guests get the full marketing nav. Signed-in members get their working
// destinations instead: Jobs is a placeholder and About is guest copy, while
// the dashboard is where their day starts.
const GUEST_NAV_ITEMS = [
  { to: "/services", key: "nav.services" },
  { to: "/paths", key: "nav.paths" },
  { to: "/events", key: "nav.events" },
  { to: "/about", key: "nav.about" },
];

const MEMBER_NAV_ITEMS = [
  { to: "/services", key: "nav.services" },
  { to: "/paths", key: "nav.paths", roles: ["client"] },
  { to: "/events", key: "nav.events" },
  { to: "/dashboard", key: "nav.dashboard" },
];

const NavigationBar = () => {
  const { profile } = useProfile();
  const t = useT();
  const location = useLocation();
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = profile
    ? MEMBER_NAV_ITEMS.filter(
        (item) => !item.roles || item.roles.includes(profile.role),
      )
    : GUEST_NAV_ITEMS;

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
      "inline-flex min-h-11 items-center rounded-full px-3.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";
    if (isActivePath(path)) {
      return `${baseStyles} font-medium text-brand-800`;
    }
    return `${baseStyles} text-ink-500 hover:text-brand-800`;
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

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
      className="sticky top-0 z-50 w-full border-b border-ink-200 bg-white/90 backdrop-blur-xl"
    >
      <a
        href="#main-content"
        className="absolute left-4 top-3 z-[60] inline-flex min-h-11 -translate-y-24 items-center whitespace-nowrap rounded-full bg-solid px-4 py-2 text-sm font-medium text-white transition-transform focus:translate-y-0 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 motion-reduce:transition-none"
      >
        {t("common.skipToContent")}
      </a>

      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px]">
        <Link
          to="/"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900 sm:min-w-0 sm:justify-start"
          aria-label={t("public.nav.homeAria", "Germany Assist home")}
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label={t("public.nav.primary", "Primary navigation")}
          className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex"
        >
          {renderNavLink({ to: "/", key: "nav.home" })}
          {navItems.map(renderNavLink)}
          {!profile && (
            <Link
              to="/jobs"
              className={getLinkStyles("/jobs")}
              aria-current={isActivePath("/jobs") ? "page" : undefined}
            >
              {t("nav.jobs")}
              <span className="ms-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
                {t("public.nav.soon", "Soon")}
              </span>
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher className="hidden md:inline-flex" compact />
          <ThemeToggle compact />

          {profile ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <NotificationBell />
              <AccountMenu />
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/signin"
                className="hidden min-h-11 items-center rounded-full px-3 text-sm text-ink-500 transition-colors hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:inline-flex"
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-11 items-center rounded-full px-2 text-sm font-medium text-brand-800 underline decoration-brand-300 underline-offset-[6px] transition-colors hover:decoration-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-paper-line text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 xl:hidden"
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
        } absolute inset-x-0 top-full border-b border-ink-200 bg-white xl:hidden`}
      >
        <div className="mx-auto max-w-[1240px] px-4 py-4 sm:px-6">
          <div className="flex flex-col">
            {[{ to: "/", key: "nav.home" }, ...navItems].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => closeMenu()}
                className={`${getLinkStyles(item.to)} w-full justify-between rounded-none border-b border-ink-200/70 px-1`}
                aria-current={isActivePath(item.to) ? "page" : undefined}
              >
                {t(item.key)}
              </Link>
            ))}
            {!profile && (
              <Link
                to="/jobs"
                onClick={() => closeMenu()}
                className={`${getLinkStyles("/jobs")} w-full justify-between rounded-none border-b border-ink-200/70 px-1`}
              >
                {t("nav.jobs")}
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
                  {t("public.nav.soon", "Soon")}
                </span>
              </Link>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="meta">{t("common.language", "Language")}</span>
            <LanguageSwitcher compact />
          </div>

          {!profile && (
            <Link
              to="/signin"
              onClick={() => closeMenu()}
              className="btn-secondary mt-3 w-full"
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
