/* eslint-disable react-refresh/only-export-components */
import React from "react";
import {
  AlertTriangle,
  CreditCard,
  MessageSquareWarning,
  Repeat,
  ShieldAlert,
  Star,
  UserPlus,
  Users,
} from "lucide-react";

/**
 * Shared presentation helpers for the Trust & Safety admin tabs (ADR 0013).
 */

export const SIGNAL_TYPE_ICONS = {
  contact_share: MessageSquareWarning,
  payment_steering: CreditCard,
  cancellation_after_chat: Repeat,
  review_burst: Star,
  velocity_anomaly: UserPlus,
  multi_account: Users,
  chargeback_spike: AlertTriangle,
  self_dealing: ShieldAlert,
};

export const SEVERITY_TONES = {
  low: "slate",
  medium: "amber",
  high: "red",
  critical: "red",
};

export const STATUS_TONES = {
  open: "amber",
  reviewing: "indigo",
  dismissed: "slate",
  confirmed: "red",
  escalated: "red",
};

export function signalTypeKey(signalType) {
  return `admin.safety.signalType.${signalType}`;
}

export function severityKey(severity) {
  return `admin.safety.severity.${severity}`;
}

export function statusKey(status) {
  return `admin.safety.status.${status}`;
}

/**
 * Small score meter: a hairline track with a filled bar plus the numeric
 * value, so colour is never the only signal.
 */
export function ScoreMeter({ score = 0, label }) {
  const clamped = Math.min(Math.max(Number(score) || 0, 0), 1);
  const percent = Math.round(clamped * 100);
  const tone =
    clamped >= 0.75
      ? "bg-rose-600"
      : clamped >= 0.5
        ? "bg-amber-500"
        : clamped >= 0.25
          ? "bg-ink-400"
          : "bg-emerald-600";
  return (
    <div className="min-w-[120px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-ink-500">{label}</span>
        <span className="text-[12px] font-semibold tabular-nums text-ink-900">
          {percent}%
        </span>
      </div>
      <div
        className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
        role="img"
        aria-label={`${label}: ${percent}%`}
      >
        <div
          className={`h-full rounded-full ${tone}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Minimal CSS bar chart (no canvas): theme-safe in both colour modes and
 * deterministic for tests.
 */
export function MiniBarChart({ points = [], valueKey = "count", labelKey = "day", height = 64 }) {
  const max = Math.max(...points.map((p) => Number(p[valueKey]) || 0), 1);
  if (!points.length) return null;
  return (
    <div
      className="flex items-end gap-1"
      style={{ height }}
      role="img"
      aria-label={points
        .map((p) => `${p[labelKey]}: ${p[valueKey]}`)
        .join(", ")}
    >
      {points.map((point, index) => {
        const value = Number(point[valueKey]) || 0;
        const barHeight = Math.max((value / max) * 100, value > 0 ? 6 : 2);
        return (
          <div
            key={`${point[labelKey]}-${index}`}
            className="flex h-full flex-1 flex-col justify-end"
            title={`${point[labelKey]}: ${value}`}
          >
            <div
              className="w-full rounded-t-sm bg-brand-700/70"
              style={{ height: `${barHeight}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
