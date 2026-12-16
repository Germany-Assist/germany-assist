/* eslint-disable react-refresh/only-export-components */
import React, { useId, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, FileText, Inbox, Loader2, RefreshCw } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

export const cx = (...parts) => parts.filter(Boolean).join(" ");

const BUTTON_VARIANTS = {
  primary:
    "bg-solid text-white border border-solid hover:bg-solid-strong hover:border-solid-strong",
  secondary:
    "border border-ink-300 bg-white text-ink-700 hover:border-brand-600 hover:text-ink-950",
  ghost:
    "bg-transparent text-ink-600 border border-transparent hover:bg-ink-100 hover:text-ink-950",
  danger:
    "bg-rose-600 text-white border border-rose-600 hover:bg-rose-700 hover:border-rose-700",
  "danger-outline":
    "border border-rose-600 bg-white text-rose-700 hover:border-rose-700 hover:bg-rose-50",
};

export function buttonClasses(variant = "primary", extra = "") {
  return cx(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50",
    BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary,
    extra,
  );
}

export function Button({
  variant = "primary",
  loading = false,
  icon: Icon,
  children,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      {...props}
      className={buttonClasses(variant, className)}
      disabled={loading || props.disabled}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={16} aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function LinkButton({
  to,
  variant = "secondary",
  icon: Icon,
  children,
  className = "",
  ...props
}) {
  return (
    <Link to={to} className={buttonClasses(variant, className)} {...props}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </Link>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-950 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-ink-500">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap gap-2 sm:max-w-full sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export function Card({ children, className = "", as = "section" }) {
  const Element = as;
  return (
    <Element
      className={cx("rounded-2xl border border-paper-line bg-white", className)}
    >
      {children}
    </Element>
  );
}

export function CardHeader({ title, description, actions, className = "" }) {
  return (
    <div
      className={cx(
        "flex flex-col gap-3 border-b border-paper-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold text-ink-950">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[12.5px] text-ink-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  sky: "border-paper-line bg-white text-ink-700",
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  red: "border-rose-200 bg-rose-50 text-rose-700",
  slate: "border-paper-line bg-paper-subtle text-ink-600",
  indigo: "border-blue-200 bg-blue-50 text-blue-700",
};

export function Badge({ tone = "slate", children, className = "" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
        TONES[tone] || TONES.slate,
        className,
      )}
    >
      {children}
    </span>
  );
}

export const STATUS_KEYS = {
  active: "client.status.active",
  pending_acceptance: "client.status.pendingAcceptance",
  pending_completion: "client.status.pendingCompletion",
  completed: "client.status.completed",
  cancelled: "client.status.cancelled",
  refunded: "client.status.refunded",
  paid: "client.status.paid",
  pending: "client.status.pending",
  in_review: "client.status.inReview",
  open: "client.status.open",
  resolved: "client.status.resolved",
  rejected: "client.status.rejected",
  approved: "client.status.approved",
  disputed: "home.disputed",
  unknown: "client.status.unknown",
};

const STATUS_TONES = {
  active: "sky",
  pending_acceptance: "amber",
  pending_completion: "amber",
  completed: "green",
  cancelled: "slate",
  refunded: "red",
  paid: "indigo",
  pending: "amber",
  in_review: "indigo",
  open: "red",
  resolved: "green",
  rejected: "red",
  approved: "green",
  disputed: "red",
};

const DISPUTE_REASON_KEYS = {
  service_not_delivered: "client.disputeReason.serviceNotDelivered",
  not_delivered: "client.disputeReason.serviceNotDelivered",
  poor_quality: "client.disputeReason.poorQuality",
  late_delivery: "client.disputeReason.lateDelivery",
  other: "client.disputeReason.other",
};

const RESOLUTION_KEYS = {
  buyer_won: "client.resolution.buyerWon",
  provider_won: "client.resolution.providerWon",
  partial_refund: "client.resolution.partialRefund",
  cancelled: "client.status.cancelled",
};

const ROLE_KEYS = {
  client: "client.role.client",
  service_provider: "client.role.provider",
  service_provider_root: "client.role.provider",
  service_provider_rep: "client.role.provider",
  admin: "client.role.admin",
  super_admin: "client.role.superAdmin",
};

export function humanize(value = "") {
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function statusLabel(status, t) {
  if (!status) return t ? t("client.status.unknown") : "Unknown";
  const key = STATUS_KEYS[status];
  if (key && t) return t(key);
  return humanize(status);
}

export function disputeReasonLabel(reason, t) {
  const key = DISPUTE_REASON_KEYS[reason];
  if (key && t) return t(key);
  return t ? t("client.disputeReason.generic") : humanize(reason || "dispute");
}

const REFUND_METHOD_KEYS = {
  card: "client.refundMethod.card",
  credit: "client.refundMethod.credit",
  mixed: "client.refundMethod.mixed",
  none: "client.refundMethod.none",
};

const CANCELLED_BY_KEYS = {
  client: "client.cancelledBy.client",
  provider: "client.cancelledBy.provider",
  system: "client.cancelledBy.system",
  admin: "client.cancelledBy.admin",
};

export function resolutionLabel(resolution, t) {
  const key = RESOLUTION_KEYS[resolution];
  if (key && t) return t(key);
  return humanize(resolution || "");
}

export function refundMethodLabel(method, t) {
  if (!method) return "";
  const key = REFUND_METHOD_KEYS[method];
  if (key && t) {
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return humanize(method);
}

export function cancelledByLabel(who, t) {
  if (!who) return "";
  const key = CANCELLED_BY_KEYS[who];
  if (key && t) {
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return humanize(who);
}

export function roleLabel(role, t) {
  const key = ROLE_KEYS[role];
  if (key && t) return t(key);
  return humanize(role || "member");
}

export function DisputeResponseAttachments({ attachments }) {
  const t = useT();
  const list = Array.isArray(attachments) ? attachments : [];
  if (list.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {list.map((attachment) => {
        const key = attachment.id || attachment.key || attachment.name;
        const label =
          attachment.name || t("provider.disputes.attachmentFallback");
        const isImage =
          attachment.mediaType === "image" && Boolean(attachment.url);
        if (isImage) {
          return (
            <a
              key={key}
              href={attachment.url}
              target="_blank"
              rel="noreferrer noopener"
              title={label}
            >
              <img
                src={attachment.url}
                alt={label}
                className="h-20 w-20 rounded-lg border border-paper-line object-cover"
              />
            </a>
          );
        }
        return (
          <a
            key={key}
            href={attachment.url || undefined}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-2.5 py-1.5 text-xs text-ink-600 hover:border-brand-600 hover:text-ink-900"
          >
            <FileText size={13} className="shrink-0" aria-hidden="true" />
            <span className="max-w-[200px] truncate">{label}</span>
          </a>
        );
      })}
    </div>
  );
}

export function StatusBadge({ status, label }) {
  const t = useT();
  return (
    <Badge tone={STATUS_TONES[status] || "slate"}>
      {label || statusLabel(status, t)}
    </Badge>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  loading = false,
  to,
  tone = "sky",
}) {
  const Icon = icon;
  const toneClasses = {
    sky: "bg-ink-50 text-ink-900",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
    indigo: "bg-blue-50 text-blue-700",
  };
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="meta">{label}</p>
        {Icon && (
          <span
            className={cx(
              "flex h-8 w-8 items-center justify-center rounded-full border border-paper-line",
              toneClasses[tone] || toneClasses.sky,
            )}
          >
            <Icon size={17} aria-hidden="true" />
          </span>
        )}
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-ink-100" />
      ) : (
        <p className="mt-2 text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink-950">
          {value}
        </p>
      )}
      {hint && <p className="mt-2 text-[12px] text-ink-500">{hint}</p>}
    </>
  );

  const className =
    "block rounded-2xl border border-paper-line bg-white p-5 transition-colors";
  if (to) {
    return (
      <Link
        to={to}
        className={cx(
          className,
          "hover:border-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
        )}
      >
        {content}
      </Link>
    );
  }
  return <div className={className}>{content}</div>;
}

export function EmptyState({ icon = Inbox, title, description, action }) {
  const t = useT();
  const Icon = icon;
  const heading = title ?? t("client.ui.emptyTitle");
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-paper-line bg-white text-ink-500">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[15px] font-semibold text-ink-950">{heading}</h2>
      {description && (
        <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-500">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return (
    <div
      className={cx("animate-pulse rounded-lg bg-ink-100", className)}
      aria-hidden="true"
    />
  );
}

export function LoadingState({ label, rows = 3 }) {
  const t = useT();
  const text = label ?? t("common.loading");
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{text}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-paper-line bg-white p-5"
        >
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, title }) {
  const t = useT();
  const heading = title ?? t("common.errorTitle");
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{heading}</p>
          {message && <p className="mt-1 leading-6">{message}</p>}
          {onRetry && (
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={onRetry}
              className="mt-4"
            >
              {t("common.retry")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function InlineNotice({ tone = "success", children }) {
  const classes =
    tone === "error"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-emerald-200 bg-emerald-50 text-emerald-800";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("rounded-lg border px-4 py-3 text-[13px]", classes)}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className = "",
}) {
  const generatedId = useId();
  const id =
    (React.isValidElement(children) && children.props.id) || generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const child = React.isValidElement(children)
    ? React.cloneElement(children, {
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required || undefined,
      })
    : children;

  return (
    <div className={cx("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[13px] font-medium text-ink-900"
        >
          {label}
          {required && (
            <span className="ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {child}
      {hint && (
        <p id={hintId} className="text-xs leading-5 text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium leading-5 text-rose-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClasses =
  "block min-h-11 w-full rounded-lg border border-ink-300 bg-white px-3.5 py-2.5 text-[14px] text-ink-950 placeholder:text-ink-400 focus:border-brand-700 focus:outline-none focus:ring-1 focus:ring-brand-700 disabled:bg-ink-50 disabled:text-ink-500";

export function Input({ className = "", ...props }) {
  return <input className={cx(inputClasses, className)} {...props} />;
}

export function Select({ className = "", children, ...props }) {
  return (
    <select className={cx(inputClasses, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = "", rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cx(inputClasses, "min-h-24 resize-y", className)}
      {...props}
    />
  );
}

export function Avatar({ src, name = "", size = "md", className = "", alt }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-16 w-16 text-lg",
  };
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";

  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-solid font-medium text-white",
        sizes[size] || sizes.md,
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={
            alt ||
            (name
              ? t("client.ui.avatarAlt", null, { name })
              : t("client.ui.profilePhoto"))
          }
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

export function Pagination({ page = 1, totalPages = 1, onChange, label }) {
  const t = useT();
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav
      aria-label={label ?? t("client.ui.pagination")}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-line px-5 py-4"
    >
      <p className="text-sm text-ink-500">
        {t("client.ui.pageOf", null, { page, total: totalPages })}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onClick={() => onChange?.(page - 1)}
          disabled={page <= 1}
        >
          {t("client.ui.previous")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => onChange?.(page + 1)}
          disabled={page >= totalPages}
        >
          {t("client.ui.next")}
        </Button>
      </div>
    </nav>
  );
}

export function formatMoney(value, currency = "EUR") {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  const code = String(currency || "EUR").toUpperCase();
  const safeCurrency = /^[A-Z]{3}$/.test(code) ? code : "EUR";
  try {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: safeCurrency,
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

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseCalendarDate(value) {
  if (typeof value === "string" && DATE_ONLY_PATTERN.test(value.trim())) {
    const match = DATE_ONLY_PATTERN.exec(value.trim());
    const date = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, fallback = "—") {
  if (!value) return fallback;
  const date = parseCalendarDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  const date = parseCalendarDate(value);
  if (!date) return fallback;
  return date.toLocaleString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(value, fallback = "") {
  const numeric = Number(value);
  const date =
    Number.isFinite(numeric) && String(value).length > 8
      ? new Date(numeric)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleTimeString(activeLocale(), {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value, t) {
  if (!value) return "";
  const date = new Date(Number.isFinite(Number(value)) ? Number(value) : value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return t ? t("client.ui.justNow") : "just now";
  if (minutes < 60)
    return t
      ? t("client.ui.minutesAgo", null, { count: minutes })
      : `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24)
    return t
      ? t("client.ui.hoursAgo", null, { count: hours })
      : `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30)
    return t ? t("client.ui.daysAgo", null, { count: days }) : `${days}d ago`;
  return formatDate(date);
}

export function errorText(error, fallback, t) {
  const status = error?.response?.status;
  if (status === 403)
    return t
      ? t("client.ui.permissionError")
      : "You do not have permission to view this.";
  if (status === 404)
    return t
      ? t("client.ui.notFound")
      : "We could not find what you were looking for.";
  const raw = error?.response?.data?.message || error?.message;
  if (!raw) return fallback;
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw?.errors)) {
    return raw.errors.map((item) => item?.msg || String(item)).join(" ");
  }
  if (typeof raw === "object") {
    return raw.message || fallback;
  }
  return String(raw);
}

export function Spinner({ label }) {
  const t = useT();
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 text-sm text-ink-500"
    >
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">{label ?? t("client.ui.loading")}</span>
    </span>
  );
}
