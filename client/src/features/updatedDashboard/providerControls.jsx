import React from "react";

/**
 * Shared provider-portal controls (ADR-DESIGN-PROVIDER-01 D3/D5).
 *
 * FilterBar keeps at most one control row above a data region. StatusTabs is
 * a single-line, horizontally scrollable tab group that works in LTR and RTL.
 * Both expose 44px hit targets and visible focus rings from index.css.
 */
export function FilterBar({
  children,
  label,
  actions,
  style,
  className = "",
}) {
  return (
    <div
      className={`ga-filter-bar ${className}`}
      role="search"
      aria-label={label}
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: "10px",
        flexWrap: "wrap",
        padding: "12px 14px",
        borderBottom: "1px solid rgb(var(--ink-900) / 0.10)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "10px",
          flexWrap: "wrap",
          flex: "1 1 320px",
          minWidth: 0,
        }}
      >
        {children}
      </div>
      {actions && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

export function StatusTabs({ items = [], value, onChange, ariaLabel }) {
  return (
    <div
      className="ga-status-tabs"
      role="group"
      aria-label={ariaLabel}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        flexWrap: "nowrap",
        overflowX: "auto",
        paddingBottom: "3px",
        marginBottom: "12px",
        WebkitOverflowScrolling: "touch",
      }}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            className={`ga-tab ${active ? "active" : ""}`}
            aria-pressed={active}
            onClick={() => onChange?.(item.value)}
            style={{ flexShrink: 0 }}
          >
            {item.label}
            {item.count !== undefined && item.count !== null
              ? ` (${item.count})`
              : ""}
          </button>
        );
      })}
    </div>
  );
}

/** 44px switch with a compact 38x22 visual track. */
export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  style,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`ga-toggle ${checked ? "is-on" : ""}`}
      style={style}
    >
      <span className="ga-toggle__thumb" aria-hidden="true" />
    </button>
  );
}
