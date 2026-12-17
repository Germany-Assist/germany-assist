import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
// This module intentionally exports design tokens and helpers next to components.
/* eslint-disable react-refresh/only-export-components */
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import ModalPortal from "../../components/ui/ModalPortal";
import { useDialogA11y } from "../../components/ui/useDialogA11y";
import { useT } from "../../i18n";

// Theme-aware tokens for the provider portal. These resolve to CSS custom
// properties so the inline styles below follow light/dark automatically.
export const C = {
  blue: "rgb(var(--solid))",
  sky: "rgb(var(--c-blue-700))",
  green: "rgb(var(--c-emerald-700))",
  red: "rgb(var(--c-red-700))",
  warn: "rgb(var(--c-amber-700))",
  text: "rgb(var(--ink-900))",
  muted: "rgb(var(--ink-500))",
  light: "rgb(var(--paper-subtle))",
  white: "rgb(var(--white))",
  border: "rgb(var(--paper-line))",
  soft: "rgb(var(--paper-muted))",
};

// Canonical provider-portal type scale (ADR-DESIGN-PROVIDER-01 D3).
// Body copy is 13-14px, metadata/table headers at least 12px, and badges or
// eyebrows at least 11px bold. Never set informational text below 11px.
export const TYPE_SCALE = {
  pageTitle: 21,
  pageSubtitle: 13,
  sectionTitle: 14,
  cardTitle: 14,
  body: 13.5,
  meta: 12,
  badge: 12,
  lineHeight: 1.5,
};

const PROFILE_NAME_KEYS = ["firstName", "lastName"];

/** One shared display-name + initials source for the topbar and sidebar. */
export function profileDisplayName(profile, fallback = "") {
  if (!profile) return fallback;
  const fullFromParts = PROFILE_NAME_KEYS.map((key) =>
    String(profile[key] || "").trim(),
  )
    .filter(Boolean)
    .join(" ")
    .trim();
  const name = String(profile.name || "").trim();
  const email = String(profile.email || "").trim();
  return fullFromParts || name || email || fallback;
}

export function profileInitials(profile, fallback = "GA") {
  const name = profileDisplayName(profile);
  if (!name) return fallback;
  const words = name.includes("@")
    ? [name.split("@")[0]]
    : name.split(/\s+/).filter(Boolean);
  const letters = words.map((word) => word[0]).filter(Boolean);
  const initials = (letters.length > 1
    ? `${letters[0]}${letters[letters.length - 1]}`
    : `${letters[0] || ""}${words[0]?.[1] || ""}`
  ).toUpperCase();
  return initials || fallback;
}

export function money(value, currency = "EUR") {
  const number = Number(value) || 0;
  const code = /^[A-Z]{3}$/i.test(String(currency))
    ? String(currency).toUpperCase()
    : "EUR";
  try {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: code,
    }).format(number);
  } catch {
    return `€${number.toFixed(2)}`;
  }
}

const activeLocale = () => {
  if (typeof document === "undefined") return "en-GB";
  const language = document.documentElement.lang;
  return language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";
};


const DISPUTE_RESOLUTION_KEYS = {
  buyer_won: {
    key: "provider.disputes.resolution.buyerWon",
    fallback: "Client won",
  },
  provider_won: {
    key: "provider.disputes.resolution.providerWon",
    fallback: "Provider won",
  },
  partial_refund: {
    key: "client.resolution.partialRefund",
    fallback: "Partial refund",
  },
  cancelled: {
    key: "provider.disputes.resolution.cancelled",
    fallback: "Cancelled",
  },
};

export function disputeResolutionLabel(value, t) {
  if (!value) return "";
  const entry = DISPUTE_RESOLUTION_KEYS[String(value)];
  if (!entry) return String(value).replace(/_/g, " ");
  return t ? t(entry.key, entry.fallback) : entry.fallback;
}

const DISPUTE_REASON_KEYS = {
  service_not_delivered: "client.disputeReason.serviceNotDelivered",
  not_delivered: "client.disputeReason.serviceNotDelivered",
  poor_quality: "client.disputeReason.poorQuality",
  late_delivery: "client.disputeReason.lateDelivery",
  other: "client.disputeReason.other",
};

export function disputeReasonLabel(reason, t) {
  if (!reason) return "";
  const key = DISPUTE_REASON_KEYS[String(reason)];
  if (key && t) {
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return t
    ? t("client.disputeReason.generic")
    : String(reason).replace(/_/g, " ");
}

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse a YYYY-MM-DD calendar date without converting it through UTC. */
export function parseDateOnly(value) {
  if (typeof value !== "string") return null;
  const match = DATE_ONLY_PATTERN.exec(value.trim());
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  if (
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) {
    return null;
  }
  return date;
}

export function formatDateOnly(value, fallback = "—") {
  if (!value) return fallback;
  const date = parseDateOnly(value) || new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDate(value, fallback = "—") {
  if (!value) return fallback;
  const date =
    typeof value === "string" && DATE_ONLY_PATTERN.test(value.trim())
      ? parseDateOnly(value)
      : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  const date =
    typeof value === "string" && DATE_ONLY_PATTERN.test(value.trim())
      ? parseDateOnly(value)
      : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value, t) {
  if (!value) return "";
  const tr = t || ((key, fallback) => fallback);
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return tr("provider.time.justNow", "just now");
  if (mins < 60)
    return tr("provider.time.minutesAgo", "{count}m ago", { count: mins });
  const hours = Math.round(mins / 60);
  if (hours < 24)
    return tr("provider.time.hoursAgo", "{count}h ago", { count: hours });
  const days = Math.round(hours / 24);
  if (days < 30)
    return tr("provider.time.daysAgo", "{count}d ago", { count: days });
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
            fontSize: `${TYPE_SCALE.pageTitle}px`,
            fontWeight: 700,
            color: C.text,
            letterSpacing: "-0.01em",
            lineHeight: 1.25,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: "4px 0 0",
              fontSize: `${TYPE_SCALE.pageSubtitle}px`,
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            flexWrap: "wrap",
            minWidth: 0,
            maxWidth: "100%",
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

export function Card({ children, style, className = "", ...rest }) {
  return (
    <div className={`ga-card ${className}`} style={style} {...rest}>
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
        <h2
          style={{
            margin: 0,
            fontSize: `${TYPE_SCALE.cardTitle}px`,
            fontWeight: 600,
            color: C.text,
            lineHeight: 1.35,
          }}
        >
          {title}
        </h2>
        {subtitle && (
          <div
            style={{
              fontSize: `${TYPE_SCALE.meta}px`,
              color: C.muted,
              marginTop: "2px",
              lineHeight: 1.45,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
      {actions && (
        <div
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

export function Avatar({ src, name = "", size = 36, style }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials =
    String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";

  return (
    <span
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        borderRadius: "999px",
        background: C.soft,
        color: C.text,
        fontSize: Math.max(12, Math.round(size * 0.34)),
        fontWeight: 700,
        ...style,
      }}
      aria-hidden={!name ? true : undefined}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

export function Button({
  variant = "primary",
  children,
  loading = false,
  icon: Icon,
  iconClassName = "",
  to,
  ...props
}) {
  const content = (
    <>
      {loading ? (
        <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
      ) : (
        Icon && (
          <Icon
            size={14}
            aria-hidden="true"
            className={iconClassName || undefined}
          />
        )
      )}
      {children}
    </>
  );
  if (to) {
    return (
      <Link
        to={to}
        {...props}
        className={`ga-btn ga-btn-${variant}`}
        aria-disabled={loading || props.disabled || undefined}
        tabIndex={loading || props.disabled ? -1 : props.tabIndex}
      >
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      {...props}
      className={`ga-btn ga-btn-${variant}`}
      disabled={loading || props.disabled}
    >
      {content}
    </button>
  );
}

export const TONES = {
  green: {
    bg: "rgb(var(--c-emerald-50))",
    color: "rgb(var(--c-emerald-700))",
    border: "rgb(var(--c-emerald-200))",
  },
  red: {
    bg: "rgb(var(--c-red-50))",
    color: "rgb(var(--c-red-700))",
    border: "rgb(var(--c-red-200))",
  },
  blue: {
    bg: "rgb(var(--c-blue-50))",
    color: "rgb(var(--c-blue-700))",
    border: "rgb(var(--c-blue-200))",
  },
  warn: {
    bg: "rgb(var(--c-amber-50))",
    color: "rgb(var(--c-amber-700))",
    border: "rgb(var(--c-amber-200))",
  },
  gray: {
    bg: "rgb(var(--ink-50))",
    color: "rgb(var(--ink-700))",
    border: "rgb(var(--ink-200))",
  },
  sky: {
    bg: "rgb(var(--c-blue-50))",
    color: "rgb(var(--c-blue-700))",
    border: "rgb(var(--c-blue-200))",
  },
  purple: {
    bg: "rgb(var(--c-violet-50))",
    color: "rgb(var(--c-violet-700))",
    border: "rgb(var(--c-violet-200))",
  },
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
        border: `1px solid ${t.border}`,
        fontSize: `${TYPE_SCALE.badge}px`,
        fontWeight: 700,
        lineHeight: 1.4,
        padding: "3px 8px",
        borderRadius: "99px",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = C.blue,
  onClick,
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      className="ga-card"
      onClick={onClick}
      type={onClick ? "button" : undefined}
      aria-label={onClick ? label : undefined}
      style={{
        padding: "14px 16px",
        cursor: onClick ? "pointer" : "default",
        display: "flex",
        gap: "10px",
        alignItems: "flex-start",
        width: "100%",
        textAlign: "left",
        fontFamily: "inherit",
        color: "inherit",
        border: onClick ? `1px solid ${C.border}` : undefined,
      }}
    >
      {Icon && (
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "9px",
            background: `color-mix(in srgb, ${tone} 12%, transparent)`,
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
            fontSize: `${TYPE_SCALE.meta}px`,
            fontWeight: 600,
            color: C.muted,
            lineHeight: 1.4,
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: "20px",
            fontWeight: 600,
            color: C.text,
            marginTop: "3px",
            lineHeight: 1.2,
            fontVariantNumeric: "tabular-nums",
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </div>
        {hint && (
          <div
            style={{
              fontSize: `${TYPE_SCALE.meta}px`,
              color: C.muted,
              marginTop: "3px",
              lineHeight: 1.45,
            }}
          >
            {hint}
          </div>
        )}
      </div>
    </Wrapper>
  );
}

export function Tabs({ items, value, onChange, ariaLabel = "Tabs" }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="ga-status-tabs"
      style={{
        display: "flex",
        gap: "6px",
        flexWrap: "wrap",
        marginBottom: "14px",
        paddingBottom: "2px",
      }}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={value === item.value}
          className={`ga-tab ${value === item.value ? "active" : ""}`}
          onClick={() => onChange(item.value)}
          style={{ flexShrink: 0, maxWidth: "100%" }}
        >
          {item.label}
          {item.count !== undefined ? ` (${item.count})` : ""}
        </button>
      ))}
    </div>
  );
}

const FieldContext = React.createContext(null);

export function Field({ label, hint, error, required, children, style }) {
  const controlId = useId();
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "5px", ...style }}
    >
      <label
        htmlFor={controlId}
        style={{
          fontSize: `${TYPE_SCALE.meta}px`,
          fontWeight: 600,
          color: C.text,
          display: "flex",
          gap: "3px",
          lineHeight: 1.4,
        }}
      >
        {label}
        {required && <span style={{ color: C.red }}>*</span>}
      </label>
      <FieldContext.Provider
        value={{
          id: controlId,
          "aria-required": required || undefined,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          ...(required ? { required: true } : {}),
        }}
      >
        {children}
      </FieldContext.Provider>
      {hint && (
        <span
          id={hintId}
          style={{
            fontSize: `${TYPE_SCALE.meta}px`,
            color: C.muted,
            lineHeight: 1.45,
          }}
        >
          {hint}
        </span>
      )}
      {error && (
        <span
          id={errorId}
          role="alert"
          style={{
            fontSize: `${TYPE_SCALE.meta}px`,
            color: C.red,
            fontWeight: 600,
            lineHeight: 1.45,
          }}
        >
          {error}
        </span>
      )}
    </div>
  );
}

export function useFieldProps() {
  return React.useContext(FieldContext);
}

export function Input(props) {
  const field = React.useContext(FieldContext);
  return <input className="ga-input" {...field} {...props} />;
}

export function Textarea({ style, ...props }) {
  const field = React.useContext(FieldContext);
  return (
    <textarea
      className="ga-input"
      rows={4}
      {...field}
      {...props}
      style={{ resize: "vertical", ...style }}
    />
  );
}

export function Select({ children, ...props }) {
  const field = React.useContext(FieldContext);
  return (
    <select className="ga-input" {...field} {...props}>
      {children}
    </select>
  );
}

export function Pagination({
  page = 1,
  pages = 1,
  onPrevious,
  onNext,
  loading = false,
  style,
}) {
  const t = useT();
  if (!pages || pages <= 1) return null;
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 14px",
        borderTop: `1px solid ${C.border}`,
        fontSize: `${TYPE_SCALE.meta}px`,
        color: C.muted,
        gap: "8px",
        flexWrap: "wrap",
        ...style,
      }}
    >
      <span>{t("provider.common.pageOf", { page, pages })}</span>
      <div style={{ display: "flex", gap: "6px" }}>
        <Button
          variant="secondary"
          disabled={loading || page <= 1}
          onClick={onPrevious}
        >
          {t("provider.common.previous")}
        </Button>
        <Button
          variant="secondary"
          loading={loading}
          disabled={loading || page >= pages}
          onClick={onNext}
        >
          {t("provider.common.next")}
        </Button>
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  width = 560,
  preventClose = false,
  footer,
  headerExtra,
  dialogClassName = "",
}) {
  const t = useT();
  const dialogRef = useRef(null);
  const titleId = useId();
  const requestClose = useCallback(() => {
    if (!preventClose) onClose?.();
  }, [onClose, preventClose]);
  useDialogA11y(open, requestClose, dialogRef);

  if (!open) return null;
  return (
    <ModalPortal>
      <div
        className="ga-modal-overlay"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 200,
          background: "rgb(var(--scrim) / 0.42)",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "24px 14px",
          overflowY: "auto",
        }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          tabIndex={-1}
          className={["ga-card ga-modal-dialog", dialogClassName]
            .filter(Boolean)
            .join(" ")}
          style={{
            width: "100%",
            maxWidth: `${width}px`,
            border: `1px solid ${C.border}`,
            background: C.white,
            boxShadow:
              "0 2px 4px rgb(4 18 12 / 0.10), 0 18px 44px rgb(4 18 12 / 0.14)",
            outline: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "flex-start",
              padding: "16px 18px",
              borderBottom: `1px solid ${C.border}`,
              flexShrink: 0,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                id={titleId}
                style={{
                  fontSize: `${TYPE_SCALE.sectionTitle + 1}px`,
                  fontWeight: 700,
                  lineHeight: 1.35,
                }}
              >
                {title}
              </div>
              {subtitle && (
                <div
                  style={{
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.muted,
                    marginTop: "2px",
                    lineHeight: 1.45,
                  }}
                >
                  {subtitle}
                </div>
              )}
              {headerExtra && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                    marginTop: "6px",
                  }}
                >
                  {headerExtra}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={preventClose}
              aria-label={t("provider.ui.closeDialog")}
              style={{
                border: "none",
                background: C.soft,
                borderRadius: "7px",
                width: "44px",
                height: "44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: preventClose ? "not-allowed" : "pointer",
                opacity: preventClose ? 0.45 : 1,
                color: C.muted,
              }}
            >
              <X size={15} />
            </button>
          </div>
          <div
            className="ga-modal-body"
            style={{ padding: "16px 18px 20px" }}
          >
            {children}
          </div>
          {footer && <div className="ga-modal-footer">{footer}</div>}
        </div>
      </div>
    </ModalPortal>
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
      <div style={{ fontSize: `${TYPE_SCALE.sectionTitle}px`, fontWeight: 600 }}>
        {title}
      </div>
      {text && (
        <div
          style={{
            fontSize: `${TYPE_SCALE.body}px`,
            color: C.muted,
            maxWidth: "420px",
            lineHeight: 1.5,
          }}
        >
          {text}
        </div>
      )}
      {action && <div style={{ marginTop: "8px" }}>{action}</div>}
    </div>
  );
}

export function Loading({ label }) {
  const t = useT();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "38px",
        color: C.muted,
        fontSize: `${TYPE_SCALE.body}px`,
      }}
    >
      <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
      {label || t("common.loading")}
    </div>
  );
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        gap: "8px",
        alignItems: "flex-start",
        background: "rgb(var(--c-red-50))",
        border: "1px solid rgb(var(--c-red-200))",
        color: C.red,
        borderRadius: "8px",
        padding: "9px 12px",
        fontSize: `${TYPE_SCALE.body}px`,
        lineHeight: 1.5,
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
    <ModalPortal>
      <div
        role="status"
        aria-live="polite"
        style={{
          position: "fixed",
          bottom: "22px",
          left: "50%",
          transform: "translateX(-50%)",
          background: "rgb(var(--ink-900))",
          color: "rgb(var(--on-solid))",
          padding: "9px 16px",
          borderRadius: "8px",
          fontSize: `${TYPE_SCALE.body}px`,
          fontWeight: 500,
          zIndex: 400,
          boxShadow: "0 12px 32px rgb(4 18 12 / 0.30)",
          display: "flex",
          alignItems: "center",
          gap: "7px",
          animation: "fadeIn 0.2s ease",
          maxWidth: "90vw",
        }}
      >
        {snack.tone === "error" ? (
          <AlertCircle size={14} color={C.red} />
        ) : (
          <CheckCircle2 size={14} color={C.green} />
        )}
        {snack.message}
      </div>
    </ModalPortal>
  ) : null;

  return { snack: node, showSnack };
}

export function errorText(error, t) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message?.errors)) {
    return message.errors.map((item) => item.msg).join(", ");
  }
  if (typeof message === "string") return message;
  if (message?.publicMessage) return message.publicMessage;
  if (typeof error?.message === "string") return error.message;
  return t ? t("provider.ui.genericError") : "Something went wrong";
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia(query);
    const onChange = (event) => setMatches(event.matches);
    setMatches(media.matches);
    if (media.addEventListener) {
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    }
    media.addListener(onChange);
    return () => media.removeListener(onChange);
  }, [query]);

  return matches;
}

export function isNotFoundError(error) {
  return error?.response?.status === 404;
}

export function isUnavailableError(error) {
  const status = error?.response?.status;
  if (status === 404 || status === 405 || status === 501 || status === 503) {
    return true;
  }
  const text = String(
    error?.response?.data?.message || error?.message || "",
  ).toLowerCase();
  return (
    text.includes("not available") ||
    text.includes("not implemented") ||
    text.includes("cannot post") ||
    text.includes("cannot get")
  );
}
