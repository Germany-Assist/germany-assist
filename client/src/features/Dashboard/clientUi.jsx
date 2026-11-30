/* eslint-disable react-refresh/only-export-components */
import React, { useId, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";

export const cx = (...parts) => parts.filter(Boolean).join(" ");

const BUTTON_VARIANTS = {
  primary:
    "bg-sky-700 text-white border border-sky-700 hover:bg-sky-800 hover:border-sky-800",
  secondary:
    "bg-white text-slate-700 border border-slate-300 hover:border-sky-600 hover:text-sky-700",
  ghost:
    "bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900",
  danger:
    "bg-rose-600 text-white border border-rose-600 hover:bg-rose-700 hover:border-rose-700",
};

export function buttonClasses(variant = "primary", extra = "") {
  return cx(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-50",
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
      className={buttonClasses(variant, className)}
      disabled={loading || props.disabled}
      {...props}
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

export function LinkButton({ to, variant = "secondary", icon: Icon, children, className = "", ...props }) {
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
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", as = "section" }) {
  const Element = as;
  return (
    <Element
      className={cx(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        className,
      )}
    >
      {children}
    </Element>
  );
}

export function CardHeader({ title, description, actions, className = "" }) {
  return (
    <div
      className={cx(
        "flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
};

export function Badge({ tone = "slate", children, className = "" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        TONES[tone] || TONES.slate,
        className,
      )}
    >
      {children}
    </span>
  );
}

const ORDER_STATUS = {
  active: { tone: "sky", label: "Active" },
  pending_completion: { tone: "amber", label: "Pending completion" },
  completed: { tone: "green", label: "Completed" },
  cancelled: { tone: "slate", label: "Cancelled" },
  paid: { tone: "indigo", label: "Paid" },
  pending: { tone: "amber", label: "Pending" },
  in_review: { tone: "indigo", label: "In review" },
  open: { tone: "red", label: "Open" },
  resolved: { tone: "green", label: "Resolved" },
  rejected: { tone: "red", label: "Rejected" },
  approved: { tone: "green", label: "Approved" },
};

export function humanize(value = "") {
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function StatusBadge({ status }) {
  const config = ORDER_STATUS[status] || {
    tone: "slate",
    label: humanize(status || "Unknown"),
  };
  return <Badge tone={config.tone}>{config.label}</Badge>;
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
    sky: "bg-sky-50 text-sky-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        {Icon && (
          <span
            className={cx(
              "flex h-9 w-9 items-center justify-center rounded-xl",
              toneClasses[tone] || toneClasses.sky,
            )}
          >
            <Icon size={17} aria-hidden="true" />
          </span>
        )}
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
      ) : (
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          {value}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </>
  );

  const className =
    "block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition";
  if (to) {
    return (
      <Link
        to={to}
        className={cx(
          className,
          "hover:border-sky-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700",
        )}
      >
        {content}
      </Link>
    );
  }
  return <div className={className}>{content}</div>;
}

export function EmptyState({
  icon = Inbox,
  title = "Nothing here yet",
  description,
  action,
}) {
  const Icon = icon;
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      {description && (
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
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
      className={cx("animate-pulse rounded-xl bg-slate-100", className)}
      aria-hidden="true"
    />
  );
}

export function LoadingState({ label = "Loading…", rows = 3 }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-200 bg-white p-5"
        >
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, title = "Something went wrong" }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          {message && <p className="mt-1 leading-6">{message}</p>}
          {onRetry && (
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={onRetry}
              className="mt-4"
            >
              Try again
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
      : "border-emerald-200 bg-emerald-50 text-emerald-800";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("rounded-xl border px-4 py-3 text-sm", classes)}
    >
      {children}
    </div>
  );
}

export function Field({ label, hint, error, required, children, className = "" }) {
  const id = useId();
  const child =
    React.isValidElement(children) && !children.props.id
      ? React.cloneElement(children, {
          id,
          "aria-describedby": hint || error ? `${id}-hint` : undefined,
          "aria-invalid": error ? true : undefined,
        })
      : children;

  return (
    <div className={cx("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
          {required && (
            <span className="ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {child}
      {(hint || error) && (
        <p
          id={`${id}-hint`}
          className={cx(
            "text-xs leading-5",
            error ? "text-rose-700" : "text-slate-500",
          )}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

export const inputClasses =
  "block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:bg-slate-50 disabled:text-slate-500";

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

export function Avatar({ src, name = "", size = "md", className = "" }) {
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
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-700 font-bold text-white",
        sizes[size] || sizes.md,
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name ? `${name}'s avatar` : "Profile photo"}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

export function Pagination({ page = 1, totalPages = 1, onChange, label = "Pagination" }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4"
    >
      <p className="text-sm text-slate-500">
        Page <span className="font-semibold text-slate-900">{page}</span> of{" "}
        <span className="font-semibold text-slate-900">{totalPages}</span>
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onClick={() => onChange?.(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          onClick={() => onChange?.(page + 1)}
          disabled={page >= totalPages}
        >
          Next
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

export function formatTime(value, fallback = "") {
  const numeric = Number(value);
  const date = Number.isFinite(numeric) && String(value).length > 8
    ? new Date(numeric)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value) {
  if (!value) return "";
  const date = new Date(Number.isFinite(Number(value)) ? Number(value) : value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

export function errorText(error, fallback = "Something went wrong. Please try again.") {
  const status = error?.response?.status;
  if (status === 403) return "You do not have permission to view this.";
  if (status === 404) return "We could not find what you were looking for.";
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

export function Spinner({ label = "Loading" }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-500">
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
