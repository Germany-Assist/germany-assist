import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home as HomeIcon,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";

function getInitials(profile) {
  const fromNameParts = `${profile?.firstName?.charAt(0) || ""}${
    profile?.lastName?.charAt(0) || ""
  }`.toUpperCase();
  if (fromNameParts) return fromNameParts;

  const fullName = String(profile?.name || "").trim();
  if (fullName) {
    const fromFullName = fullName
      .split(/\s+/)
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();
    if (fromFullName) return fromFullName;
  }

  return "GA";
}

const MENU_ITEM_STYLES =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-ink-700 transition-colors hover:bg-paper-subtle hover:text-ink-950 focus:bg-paper-subtle focus:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900";

const AccountMenu = () => {
  const { profile } = useProfile();
  const { logOut } = useAuth();
  const t = useT();
  const location = useLocation();
  const menuId = `${useId()}-account-menu`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const initialFocusRef = useRef("first");

  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageUrl(profile?.image || "");
    setImageError(false);
  }, [profile]);

  const getMenuItems = useCallback(() => {
    if (!menuRef.current) return [];
    return Array.from(
      menuRef.current.querySelectorAll('[role="menuitem"]'),
    ).filter((item) => !item.hasAttribute("disabled"));
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback((focusTarget = "first") => {
    initialFocusRef.current = focusTarget;
    setOpen(true);
  }, []);

  // Close on route change so a menu is never left open over new content.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  // Move focus into the menu as soon as it opens.
  useEffect(() => {
    if (!open) return;
    const items = getMenuItems();
    if (items.length === 0) return;
    const target =
      initialFocusRef.current === "last" ? items[items.length - 1] : items[0];
    target?.focus();
  }, [open, getMenuItems]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        closeMenu(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, {
      passive: true,
    });
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open, closeMenu]);

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu("last");
    }
  };

  const handleMenuKeyDown = (event) => {
    const items = getMenuItems();
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement);
    const focusAt = (index) => {
      event.preventDefault();
      items[(index + items.length) % items.length]?.focus();
    };

    switch (event.key) {
      case "ArrowDown":
        focusAt(currentIndex + 1);
        break;
      case "ArrowUp":
        focusAt(currentIndex < 0 ? items.length - 1 : currentIndex - 1);
        break;
      case "Home":
        focusAt(0);
        break;
      case "End":
        focusAt(items.length - 1);
        break;
      case "Tab":
        // Let Tab move focus naturally; the blur handler closes the menu.
        setOpen(false);
        break;
      default:
        break;
    }
  };

  const handleBlur = (event) => {
    const next = event.relatedTarget;
    if (
      !next ||
      !containerRef.current ||
      !containerRef.current.contains(next)
    ) {
      setOpen(false);
    }
  };

  const handleSignOut = () => {
    closeMenu(false);
    void logOut(true);
  };

  const triggerLabel = open
    ? t("common.accountMenu", "Account menu")
    : t("common.openAccountMenu", "Open account menu");

  const initials = getInitials(profile);
  const menuItems = [
    {
      to: "/dashboard/profile",
      label: t("common.profile", "Profile"),
      icon: UserIcon,
    },
    {
      to: "/dashboard",
      label: t("common.dashboard", "Dashboard"),
      icon: LayoutDashboard,
    },
    {
      to: "/",
      label: t("common.home", "Home"),
      icon: HomeIcon,
    },
  ];

  return (
    <div
      ref={containerRef}
      className="relative shrink-0"
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={triggerLabel}
        title={triggerLabel}
        onClick={() => (open ? closeMenu(false) : openMenu("first"))}
        onKeyDown={handleTriggerKeyDown}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-paper-line bg-white p-0.5 text-ink-700 transition-colors hover:border-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <span
          aria-hidden="true"
          className="block h-full w-full overflow-hidden rounded-full bg-ink-50"
        >
          {imageUrl && !imageError ? (
            <img
              alt=""
              src={imageUrl}
              onError={() => setImageError(true)}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-full font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-600">
              {initials}
            </span>
          )}
        </span>
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={t("common.accountMenu", "Account menu")}
          onKeyDown={handleMenuKeyDown}
          className="absolute end-0 top-full z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-paper-line bg-white p-1.5 shadow-soft"
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                role="menuitem"
                onClick={() => closeMenu(false)}
                className={MENU_ITEM_STYLES}
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-ink-500"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <div role="separator" className="my-1 h-px bg-paper-line" />

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className={`${MENU_ITEM_STYLES} hover:text-red-700 focus:text-red-700`}
          >
            <LogOut
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="truncate">{t("common.signOut", "Sign out")}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
