import React from "react";
import { X } from "lucide-react";
import {
  FilterBar,
  StatusTabs,
} from "../updatedDashboard/providerControls";
import { Select } from "../updatedDashboard/ui";
import { notificationCategoryLabel } from "./notificationViewModel";

const CATEGORY_OPTIONS = [
  "orders",
  "finance",
  "verification",
  "system",
  "account",
];
const PERIOD_OPTIONS = [
  { value: "all", key: "common.notif.filters.allTime", fallback: "All time" },
  { value: "today", key: "common.notif.filters.today", fallback: "Today" },
  {
    value: "yesterday",
    key: "common.notif.filters.yesterday",
    fallback: "Yesterday",
  },
  { value: "earlier", key: "common.notif.filters.earlier", fallback: "Earlier" },
];
const PERIOD_LABEL_KEYS = {
  today: ["common.notif.filters.today", "Today"],
  yesterday: ["common.notif.filters.yesterday", "Yesterday"],
  earlier: ["common.notif.filters.earlier", "Earlier"],
};
const DEFAULTS = {
  status: "unread",
  category: "all",
  period: "all",
  urgent: false,
};

export function NotificationFilters({ filters, onChange, meta, t }) {
  const current = {
    status: filters?.status || DEFAULTS.status,
    category: filters?.category || DEFAULTS.category,
    period: filters?.period || DEFAULTS.period,
    urgent: Boolean(filters?.urgent),
  };
  const update = (patch) => onChange?.(patch);

  const statusItems = [
    {
      value: "unread",
      label: t("common.notif.status.unread", "Unread"),
      count: meta?.unread,
    },
    {
      value: "all",
      label: t("common.notif.status.all", "All"),
    },
    {
      value: "read",
      label: t("common.notif.status.read", "Read"),
    },
  ];

  const active = [];
  if (current.status !== DEFAULTS.status) {
    active.push({
      key: "status",
      label: t(
        `common.notif.status.${current.status}`,
        current.status === "all" ? "All" : "Read",
      ),
      clear: () => update({ status: DEFAULTS.status }),
    });
  }
  if (current.category !== DEFAULTS.category) {
    active.push({
      key: "category",
      label: notificationCategoryLabel(t, current.category),
      clear: () => update({ category: DEFAULTS.category }),
    });
  }
  if (current.period !== DEFAULTS.period) {
    const [key, fallback] =
      PERIOD_LABEL_KEYS[current.period] || [
        "common.notif.filters.allTime",
        "All time",
      ];
    active.push({
      key: "period",
      label: t(key, fallback),
      clear: () => update({ period: DEFAULTS.period }),
    });
  }
  if (current.urgent) {
    active.push({
      key: "urgent",
      label: t("common.notif.filters.urgentOnly", "Urgent only"),
      clear: () => update({ urgent: false }),
    });
  }

  const countFor = (value) =>
    typeof value === "number" && Number.isFinite(value) ? value : null;
  const categoryOptionLabel = (label, count) =>
    count === null ? label : `${label} (${count})`;
  const categories = meta?.categories || {};
  const allCategoryCount = countFor(categories.all);

  const shown =
    typeof meta?.total === "number" ? (
      <span className="ga-notif-shown">
        {t("common.notif.filters.shown", "{count} shown", {
          count: meta.total,
        })}
      </span>
    ) : null;

  return (
    <>
      <FilterBar
        className="ga-notif-filters"
        label={t("common.notif.filterAria", "Filter notifications")}
        actions={shown}
      >
        <StatusTabs
          ariaLabel={t("common.notif.filterAria", "Filter notifications")}
          items={statusItems}
          value={current.status}
          onChange={(next) => update({ status: next })}
        />

        <label className="ga-notif-filter-field">
          <span className="ga-notif-filter-label">
            {t(
              "common.notif.filters.categoryTotals",
              "Category (all-time totals)",
            )}
          </span>
          <Select
            value={current.category}
            onChange={(event) => update({ category: event.target.value })}
          >
            <option value="all">
              {categoryOptionLabel(
                t("common.notif.filters.allCategories", "All categories"),
                allCategoryCount,
              )}
            </option>
            {CATEGORY_OPTIONS.map((category) => (
              <option key={category} value={category}>
                {categoryOptionLabel(
                  notificationCategoryLabel(t, category),
                  countFor(categories[category]),
                )}
              </option>
            ))}
          </Select>
        </label>

        <label className="ga-notif-filter-field">
          <span className="ga-notif-filter-label">
            {t("common.notif.filters.period", "Time period")}
          </span>
          <Select
            value={current.period}
            onChange={(event) => update({ period: event.target.value })}
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.key, option.fallback)}
              </option>
            ))}
          </Select>
        </label>

        <label className="ga-notif-check">
          <input
            type="checkbox"
            checked={current.urgent}
            onChange={(event) => update({ urgent: event.target.checked })}
          />
          <span>{t("common.notif.filters.urgentOnly", "Urgent only")}</span>
        </label>
      </FilterBar>

      {active.length > 0 && (
        <div
          className="ga-notif-active"
          role="group"
          aria-label={t("common.notif.filters.active", "Active filters")}
        >
          <span className="ga-notif-active__label">
            {t("common.notif.filters.active", "Active filters")}:
          </span>
          {active.map((item) => (
            <span key={item.key} className="ga-notif-active__pill">
              <span className="ga-notif-active__text">{item.label}</span>
              <button
                type="button"
                className="ga-notif-active__remove"
                onClick={item.clear}
                aria-label={t(
                  "common.notif.filters.remove",
                  "Remove filter {label}",
                  { label: item.label },
                )}
                title={t(
                  "common.notif.filters.remove",
                  "Remove filter {label}",
                  { label: item.label },
                )}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            className="ga-notif-active__clear"
            onClick={() => update({ ...DEFAULTS })}
          >
            {t("common.notif.filters.clear", "Clear filters")}
          </button>
        </div>
      )}
    </>
  );
}

export default NotificationFilters;
