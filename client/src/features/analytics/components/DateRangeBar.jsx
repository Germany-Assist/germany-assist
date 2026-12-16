import React from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { Button, cx } from "../../Dashboard/clientUi";
import { useT } from "../../../i18n";
import { PRESETS } from "./rangeUtils";

export default function DateRangeBar({
  preset,
  onPresetChange,
  from,
  to,
  onFromChange,
  onToChange,
  onRefresh,
  extra,
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-paper-line bg-white px-3 py-2">
      <span className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
        <CalendarDays size={14} aria-hidden="true" />
        {t("analytics.range.label", "Period")}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        {PRESETS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onPresetChange(item.key)}
            className={cx(
              "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
              preset === item.key
                ? "border-solid-strong bg-solid-strong text-white"
                : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-900",
            )}
            aria-pressed={preset === item.key}
          >
            {t(item.labelKey, item.fallback)}
          </button>
        ))}
      </div>
      <span className="mx-1 hidden h-5 w-px bg-paper-line sm:block" />
      <label className="flex items-center gap-1 text-xs text-ink-500">
        <span className="sr-only">{t("analytics.range.from", "From")}</span>
        <input
          type="date"
          value={from}
          max={to}
          onChange={(event) => onFromChange(event.target.value)}
          className="rounded-lg border border-ink-300 bg-white px-2 py-1 text-xs text-ink-900 focus:border-brand-700 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        />
      </label>
      <span className="text-xs text-ink-400">→</span>
      <label className="flex items-center gap-1 text-xs text-ink-500">
        <span className="sr-only">{t("analytics.range.to", "To")}</span>
        <input
          type="date"
          value={to}
          min={from}
          onChange={(event) => onToChange(event.target.value)}
          className="rounded-lg border border-ink-300 bg-white px-2 py-1 text-xs text-ink-900 focus:border-brand-700 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        />
      </label>
      {extra}
      {onRefresh && (
        <Button
          variant="secondary"
          icon={RefreshCw}
          onClick={onRefresh}
          className="ml-auto"
          aria-label={t("analytics.common.refresh", "Refresh")}
        >
          {t("analytics.common.refresh", "Refresh")}
        </Button>
      )}
    </div>
  );
}
