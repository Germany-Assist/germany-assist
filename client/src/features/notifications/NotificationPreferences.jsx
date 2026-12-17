/* eslint-disable react-refresh/only-export-components */
import React from "react";
import { Bell } from "lucide-react";
import { useT } from "../../i18n";
import { Switch } from "../updatedDashboard/providerControls";

export const PREFERENCE_ROWS = [
  {
    key: "disputeAlerts",
    labelKey: "provider.pref.disputeAlerts",
    hintKey: "provider.pref.disputeAlertsHint",
  },
  {
    key: "orderUpdates",
    labelKey: "provider.pref.orderUpdates",
    hintKey: "provider.pref.orderUpdatesHint",
  },
  {
    key: "payoutNotifications",
    labelKey: "provider.pref.payoutNotifications",
    hintKey: "provider.pref.payoutNotificationsHint",
  },
  {
    key: "verificationReminders",
    labelKey: "provider.pref.verificationReminders",
    hintKey: "provider.pref.verificationRemindersHint",
  },
  {
    key: "clientMessages",
    labelKey: "provider.pref.clientMessages",
    hintKey: "provider.pref.clientMessagesHint",
  },
  {
    key: "performanceReports",
    labelKey: "provider.pref.performanceReports",
    hintKey: "provider.pref.performanceReportsHint",
  },
];

export const DEFAULT_NOTIFICATION_PREFERENCES = Object.freeze({
  disputeAlerts: true,
  orderUpdates: true,
  payoutNotifications: true,
  verificationReminders: true,
  clientMessages: true,
  performanceReports: false,
});

export function mergeNotificationPreferences(preferences) {
  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...(preferences && typeof preferences === "object" ? preferences : {}),
  };
}

const isKeySaving = (savingKeys, savingKey, key) => {
  if (savingKeys && typeof savingKeys.has === "function") {
    return savingKeys.has(key);
  }
  if (Array.isArray(savingKeys)) return savingKeys.includes(key);
  if (savingKeys && typeof savingKeys === "object") {
    return Boolean(savingKeys[key]);
  }
  return savingKey === key;
};

const readFeedbackForKey = (feedback, key) => {
  if (!feedback) return null;
  if (typeof feedback.get === "function") {
    return feedback.get(key) || null;
  }
  if (typeof feedback === "object" && !Array.isArray(feedback)) {
    if (Object.prototype.hasOwnProperty.call(feedback, key)) {
      return feedback[key] || null;
    }
    if (feedback.key === key) return feedback;
  }
  return null;
};

export function NotificationPreferences({
  preferences,
  onToggle,
  savingKeys = null,
  savingKey = null,
  feedback = null,
  t: providedT,
} = {}) {
  const hookT = useT();
  const t = typeof providedT === "function" ? providedT : hookT;
  const resolved = mergeNotificationPreferences(preferences);

  return (
    <div className="grid gap-3 px-4 py-3.5">
      <p className="flex items-start gap-2 text-[12px] leading-relaxed text-ink-500">
        <Bell
          size={14}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-ink-500"
        />
        <span>
          {t(
            "provider.pref.scope",
            "These settings apply to everyone on your provider account.",
          )}
        </span>
      </p>
      <p className="text-[12px] leading-relaxed text-ink-500">
        {t(
          "provider.pref.behaviour",
          "Turning a type off stops new notifications and emails of that type. Existing alerts stay in your feed.",
        )}
      </p>

      {PREFERENCE_ROWS.map((row) => {
        const enabled = Boolean(resolved[row.key]);
        const saving = isKeySaving(savingKeys, savingKey, row.key);
        const rowFeedback = readFeedbackForKey(feedback, row.key);
        const label = t(row.labelKey);
        return (
          <div
            key={row.key}
            className="flex min-h-11 items-start justify-between gap-3 border-t border-paper-line pt-3"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-snug text-ink-900">
                {label}
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-600">
                {t(row.hintKey)}
              </p>
              {saving && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1 text-[12px] leading-snug text-ink-500"
                >
                  {t("provider.pref.saving", "Saving…")}
                </p>
              )}
              {!saving && rowFeedback?.tone === "saved" && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1 text-[12px] leading-snug text-emerald-700"
                >
                  {t("provider.pref.saved", "Saved")}
                </p>
              )}
              {!saving && rowFeedback?.tone === "error" && (
                <p role="alert" className="mt-1 text-[12px] leading-snug text-red-700">
                  {rowFeedback.message ||
                    t("provider.pref.saveError", "Could not save this setting.")}
                </p>
              )}
            </div>
            <Switch
              checked={enabled}
              label={t("provider.pref.toggle", { label })}
              onChange={() => onToggle?.(row.key, !enabled)}
              disabled={saving || !onToggle}
            />
          </div>
        );
      })}

      <p className="border-t border-paper-line pt-3 text-[12px] leading-relaxed text-ink-500">
        {t(
          "provider.pref.footer",
          "Changes are saved automatically for your whole provider account.",
        )}
      </p>
    </div>
  );
}

export default NotificationPreferences;
