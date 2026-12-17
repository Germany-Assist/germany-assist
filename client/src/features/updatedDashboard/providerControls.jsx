import React from "react";
import { useMediaQuery } from "./ui";

/**
 * Shared provider-portal controls (ADR-DESIGN-PROVIDER-01 D3/D5).
 *
 * FilterBar keeps at most one control row above a data region. StatusTabs is
 * a single-line, horizontally scrollable tab group on desktop; below 640px it
 * collapses to a labelled native select so long status sets never clip a tab
 * label. Both expose 44px hit targets and visible focus rings.
 */
export function FilterBar({
  children,
  label,
  actions,
  style,
  className = "",
  role = "search",
}) {
  return (
    <div
      className={`ga-filter-bar ${className}`}
      role={role}
      aria-label={label}
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: "10px",
        flexWrap: "wrap",
        padding: "12px 14px",
        borderBottom: "1px solid rgb(var(--paper-line))",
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
  const compact = useMediaQuery("(max-width: 639px)");

  if (compact) {
    return (
      <div
        className="ga-status-tabs-select"
        style={{ width: "100%", minWidth: 0, marginBottom: "12px" }}
      >
        <select
          className="ga-input focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          aria-label={ariaLabel}
          value={value ?? ""}
          onChange={(event) => onChange?.(event.target.value)}
          style={{ width: "100%", maxWidth: "100%", minHeight: "44px" }}
        >
          {items.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
              {item.count !== undefined && item.count !== null
                ? ` (${item.count})`
                : ""}
            </option>
          ))}
        </select>
      </div>
    );
  }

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
