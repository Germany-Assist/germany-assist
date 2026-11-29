import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";

export const C = {
  blue: "#024CEE",
  sky: "#49B7DF",
  green: "#059669",
  red: "#DC2626",
  warn: "#D97706",
  text: "#0a0f1e",
  muted: "#6b7280",
  light: "#f7f9ff",
  white: "#fff",
  border: "rgba(2,76,238,0.10)",
  soft: "rgba(2,76,238,0.07)",
};

export function money(value, currency = "€") {
  const number = Number(value) || 0;
  return `${currency}${number.toLocaleString("en-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value) {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "12px",
        marginBottom: "18px",
        flexWrap: "wrap",
      }}
    >
      <div>
        <h1
          style={{
            margin: 0,
            fontSize: "21px",
            fontWeight: 700,
            color: C.text,
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "12.5px",
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {actions}
        </div>
      )}
    </div>
  );
}

export function Card({ children, style, className = "" }) {
  return (
    <div className={`ga-card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, actions }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "10px",
        padding: "14px 16px",
        borderBottom: `1px solid ${C.border}`,
      }}
    >
      <div>
        <div style={{ fontSize: "13.5px", fontWeight: 600, color: C.text }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: "11.5px", color: C.muted, marginTop: "2px" }}>
            {subtitle}
          </div>
        )}
      </div>
      {actions && <div style={{ display: "flex", gap: "6px" }}>{actions}</div>}
    </div>
  );
}

export function Button({
  variant = "primary",
  children,
  loading = false,
  icon: Icon,
  ...props
}) {
  return (
    <button
      type="button"
      className={`ga-btn ga-btn-${variant}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
      ) : (
        Icon && <Icon size={14} />
      )}
      {children}
    </button>
  );
}

const TONES = {
  green: { bg: "rgba(5,150,105,0.10)", color: C.green },
  red: { bg: "rgba(220,38,38,0.10)", color: C.red },
  blue: { bg: "rgba(2,76,238,0.09)", color: C.blue },
  warn: { bg: "rgba(217,119,6,0.12)", color: C.warn },
  gray: { bg: "rgba(107,114,128,0.10)", color: C.muted },
  sky: { bg: "rgba(73,183,223,0.14)", color: "#1a7fa3" },
};

export function Badge({ tone = "gray", children }) {
  const t = TONES[tone] || TONES.gray;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        background: t.bg,
        color: t.color,
        fontSize: "10.5px",
        fontWeight: 600,
        padding: "3px 8px",
        borderRadius: "99px",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = C.blue, onClick }) {
  return (
    <div
      className="ga-card"
      onClick={onClick}
      style={{
        padding: "14px 16px",
        cursor: onClick ? "pointer" : "default",
        display: "flex",
        gap: "10px",
        alignItems: "flex-start",
      }}
    >
      {Icon && (
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "9px",
            background: `${tone}14`,
            color: tone,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon size={16} />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            color: C.muted,
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: "20px",
            fontWeight: 700,
            color: C.text,
            marginTop: "3px",
            lineHeight: 1.1,
          }}
        >
          {value}
        </div>
        {hint && (
          <div style={{ fontSize: "11px", color: C.muted, marginTop: "3px" }}>
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

export function Tabs({ items, value, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        gap: "6px",
        flexWrap: "wrap",
        marginBottom: "14px",
      }}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className={`ga-tab ${value === item.value ? "active" : ""}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
          {item.count !== undefined ? ` (${item.count})` : ""}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, required, children, style }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "5px", ...style }}>
      <label
        style={{
          fontSize: "11.5px",
          fontWeight: 600,
          color: C.text,
          display: "flex",
          gap: "3px",
        }}
      >
        {label}
        {required && <span style={{ color: C.red }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: "10.5px", color: C.muted }}>{hint}</span>}
    </div>
  );
}

export function Input(props) {
  return <input className="ga-input" {...props} />;
}

export function Textarea(props) {
  return (
    <textarea
      className="ga-input"
      rows={4}
      style={{ resize: "vertical", ...props.style }}
      {...props}
    />
  );
}

export function Select({ children, ...props }) {
  return (
    <select className="ga-input" {...props}>
      {children}
    </select>
  );
}

export function Modal({ open, title, subtitle, onClose, children, width = 560 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(10,15,30,0.42)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "24px 14px",
        overflowY: "auto",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className="ga-card"
        style={{
          width: "100%",
          maxWidth: `${width}px`,
          boxShadow: "0 24px 60px rgba(10,15,30,0.22)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
            padding: "16px 18px",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{title}</div>
            {subtitle && (
              <div style={{ fontSize: "11.5px", color: C.muted, marginTop: "2px" }}>
                {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              border: "none",
              background: C.soft,
              borderRadius: "7px",
              width: "26px",
              height: "26px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: C.muted,
            }}
          >
            <X size={13} />
          </button>
        </div>
        <div style={{ padding: "16px 18px 20px" }}>{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div
      style={{
        padding: "34px 16px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "6px",
      }}
    >
      <div
        style={{
          width: "38px",
          height: "38px",
          borderRadius: "10px",
          background: C.soft,
          color: C.blue,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "4px",
        }}
      >
        <Info size={18} />
      </div>
      <div style={{ fontSize: "13px", fontWeight: 600 }}>{title}</div>
      {text && (
        <div style={{ fontSize: "12px", color: C.muted, maxWidth: "420px" }}>
          {text}
        </div>
      )}
      {action && <div style={{ marginTop: "8px" }}>{action}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "38px",
        color: C.muted,
        fontSize: "12.5px",
      }}
    >
      <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
      {label}
    </div>
  );
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div
      style={{
        display: "flex",
        gap: "8px",
        alignItems: "flex-start",
        background: "rgba(220,38,38,0.06)",
        border: "1px solid rgba(220,38,38,0.18)",
        color: C.red,
        borderRadius: "8px",
        padding: "9px 12px",
        fontSize: "12px",
        marginBottom: "12px",
      }}
    >
      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
      <div>{children}</div>
    </div>
  );
}

export function useSnack() {
  const [snack, setSnack] = useState(null);

  const showSnack = useCallback((message, tone = "success") => {
    setSnack({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!snack) return undefined;
    const timer = setTimeout(() => setSnack(null), 3200);
    return () => clearTimeout(timer);
  }, [snack]);

  const node = snack ? (
    <div
      style={{
        position: "fixed",
        bottom: "22px",
        left: "50%",
        transform: "translateX(-50%)",
        background: "#0a0f1e",
        color: "#fff",
        padding: "9px 16px",
        borderRadius: "8px",
        fontSize: "12px",
        fontWeight: 500,
        zIndex: 400,
        boxShadow: "0 8px 24px rgba(10,15,30,0.3)",
        display: "flex",
        alignItems: "center",
        gap: "7px",
        animation: "fadeUp 0.2s ease both",
        maxWidth: "90vw",
      }}
    >
      {snack.tone === "error" ? (
        <AlertCircle size={14} color="#fca5a5" />
      ) : (
        <CheckCircle2 size={14} color="#6ee7b7" />
      )}
      {snack.message}
    </div>
  ) : null;

  return { snack: node, showSnack };
}

export function errorText(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message?.errors)) {
    return message.errors.map((item) => item.msg).join(", ");
  }
  if (typeof message === "string") return message;
  if (message?.publicMessage) return message.publicMessage;
  if (typeof error?.message === "string") return error.message;
  return "Something went wrong";
}
