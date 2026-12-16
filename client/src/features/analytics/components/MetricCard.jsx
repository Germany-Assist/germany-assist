import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cx } from "../../Dashboard/clientUi";
import { useT } from "../../../i18n";
import { formatMetric } from "./formatMetric";

export function Delta({ value, invert = false }) {
  const t = useT();
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  const number = Number(value);
  const positive = invert ? number < 0 : number > 0;
  const negative = invert ? number > 0 : number < 0;
  const Icon = number === 0 ? Minus : number > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
        positive && "bg-emerald-50 text-emerald-700",
        negative && "bg-rose-50 text-rose-700",
        number === 0 && "bg-ink-50 text-ink-500",
      )}
      title={t("analytics.common.vsPrevious", "vs previous period")}
    >
      <Icon size={12} aria-hidden="true" />
      {Math.abs(number).toFixed(1)}%
    </span>
  );
}

export function MetricCard({ card }) {
  return (
    <div className="rounded-2xl border border-paper-line bg-white p-5">
      <p className="meta">{card.label}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="text-[28px] font-medium leading-none tracking-[-0.03em] text-ink-950 tabular-nums">
          {formatMetric(card.value, card.format)}
        </p>
        <Delta value={card.change} invert={card.invertDelta} />
      </div>
      {card.hint && <p className="mt-2 text-xs text-ink-500">{card.hint}</p>}
    </div>
  );
}

/**
 * Same card, but the label is resolved through i18n. Screens pass `labelKey`.
 */
export function TranslatedMetricCard({ card }) {
  const t = useT();
  return (
    <MetricCard
      card={{
        ...card,
        label: t(card.labelKey, card.label || card.key || ""),
      }}
    />
  );
}

export default MetricCard;
