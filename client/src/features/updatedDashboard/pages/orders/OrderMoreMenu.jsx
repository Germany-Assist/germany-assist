import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import ModalPortal from "../../../../components/ui/ModalPortal";
import { C } from "../../ui";

const MENU_WIDTH = 204;
const ITEM_HEIGHT = 44;

/**
 * Accessible overflow menu for a provider order row/card.
 *
 * The menu is portaled with fixed positioning so a horizontally scrollable
 * table wrapper never clips it. Opening moves focus to the first (or last)
 * item, Arrow keys/Home/End move between items, Escape closes and returns
 * focus to the trigger, and an outside pointer press closes it.
 */
export default function OrderMoreMenu({ items = [], label, triggerLabel }) {
  const menuId = `${useId()}-order-menu`;
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const initialFocusRef = useRef("first");
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return null;
    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(MENU_WIDTH, Math.max(160, viewportWidth - 16));
    const rtl = document.documentElement.dir === "rtl";
    let left = rtl ? rect.left : rect.right - width;
    left = Math.max(8, Math.min(left, viewportWidth - width - 8));
    const estimatedHeight = items.length * (ITEM_HEIGHT + 2) + 12;
    let top = rect.bottom + 4;
    if (top + estimatedHeight > viewportHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 4);
    }
    return { top, left, width };
  }, [items.length]);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  const openMenu = useCallback(
    (focusTarget = "first") => {
      initialFocusRef.current = focusTarget;
      setPosition(computePosition());
      setOpen(true);
    },
    [computePosition],
  );

  // Move focus into the menu as soon as it mounts.
  useEffect(() => {
    if (!open) return;
    const nodes = Array.from(
      menuRef.current?.querySelectorAll('[role="menuitem"]') || [],
    ).filter((node) => !node.hasAttribute("disabled"));
    if (nodes.length === 0) return;
    const target =
      initialFocusRef.current === "last" ? nodes[nodes.length - 1] : nodes[0];
    target?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (containerRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, closeMenu]);

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu("last");
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleMenuKeyDown = (event) => {
    const nodes = Array.from(
      menuRef.current?.querySelectorAll('[role="menuitem"]') || [],
    ).filter((node) => !node.hasAttribute("disabled"));
    if (nodes.length === 0) return;
    const currentIndex = nodes.indexOf(document.activeElement);
    const focusAt = (index) => {
      event.preventDefault();
      nodes[(index + nodes.length) % nodes.length]?.focus();
    };
    switch (event.key) {
      case "ArrowDown":
        focusAt(currentIndex < 0 ? 0 : currentIndex + 1);
        break;
      case "ArrowUp":
        focusAt(currentIndex <= 0 ? nodes.length - 1 : currentIndex - 1);
        break;
      case "Home":
        focusAt(0);
        break;
      case "End":
        focusAt(nodes.length - 1);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  const selectItem = (item) => {
    setOpen(false);
    // Return focus to the trigger before an action opens a dialog so the
    // dialog's focus-return target is the trigger rather than a removed item.
    triggerRef.current?.focus();
    item.onClick?.();
  };

  if (items.length === 0) return null;

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel || label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? closeMenu(false) : openMenu("first"))}
        onKeyDown={handleTriggerKeyDown}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        style={{
          width: "44px",
          height: "44px",
          minWidth: "44px",
          minHeight: "44px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "999px",
          border: "1px solid rgb(var(--ink-300))",
          background: C.white,
          color: C.muted,
          cursor: "pointer",
          padding: 0,
          flexShrink: 0,
        }}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {open && position && (
        <ModalPortal>
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: "fixed",
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
              maxWidth: "calc(100vw - 16px)",
              padding: "4px",
              borderRadius: "10px",
              border: `1px solid ${C.border}`,
              background: C.white,
              boxShadow: "0 10px 28px rgb(4 18 12 / 0.16)",
              zIndex: 320,
              display: "grid",
              gap: "2px",
              boxSizing: "border-box",
            }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              const itemStyle = {
                display: "flex",
                alignItems: "center",
                gap: "8px",
                minHeight: `${ITEM_HEIGHT}px`,
                width: "100%",
                padding: "8px 10px",
                border: "none",
                borderRadius: "8px",
                background: "transparent",
                color: item.tone === "danger" ? C.red : C.text,
                fontSize: "13px",
                fontWeight: 600,
                textAlign: "start",
                textDecoration: "none",
                cursor: "pointer",
                boxSizing: "border-box",
              };
              const className =
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";
              if (item.to) {
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={className}
                    style={itemStyle}
                  >
                    {Icon && <Icon size={15} aria-hidden="true" />}
                    {item.label}
                  </Link>
                );
              }
              return (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  onClick={() => selectItem(item)}
                  className={className}
                  style={itemStyle}
                >
                  {Icon && <Icon size={15} aria-hidden="true" />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
