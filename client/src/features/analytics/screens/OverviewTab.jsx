import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { humanize } from "../../Dashboard/clientUi";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import { LineChart } from "../components/AnalyticsChart";
import { Delta, TranslatedMetricCard } from "../components/MetricCard";
import { formatMetric } from "../components/formatMetric";

const SERIES_COLORS = [
  "rgb(var(--ink-900))",
  "rgb(var(--c-blue-500))",
  "rgb(var(--c-teal-600))",
  "rgb(var(--c-amber-600))",
];

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const changeOf = (item) => {
  const change = Number(item?.change);
  if (Number.isFinite(change)) return change;
  const previous = Number(item?.previous);
  const value = Number(item?.value);
  if (!Number.isFinite(previous) || previous === 0 || !Number.isFinite(value)) {
    return null;
  }
  return ((value - previous) / previous) * 100;
};

const dayLabel = (date) => (date ? String(date).slice(5) : "");

const GUARDRAIL_KEYS = {
  disputeRate: "analytics.overview.cards.disputeRate",
  refundRate: "analytics.revenue.refunds",
  paymentFailureRate: "analytics.revenue.failedPayments",
  medianResponseHours: "analytics.marketplace.response",
  backlogAgeHours: "analytics.overview.cards.backlog",
  verificationBacklog: "analytics.overview.cards.backlog",
  top10ProviderShare: "analytics.marketplace.concentration",
};

const guardrailFormat = (key) => {
  if (/(rate|share|pct)/i.test(key)) return "percent";
  if (/(hours|age)/i.test(key)) return "duration";
  return "number";
};

function ChartLegend({ items }) {
  return (
    <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-500">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export default function OverviewTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getOverview,
    { from, to },
  );
  const title = t("analytics.overview.title", "Executive overview");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const northStar = data?.northStar || null;
  const cards = (data?.cards || []).map((card) => ({
    ...card,
    label: card.label || humanize(card.key),
    change: changeOf(card),
  }));
  const series = data?.series || [];
  const deltas = data?.deltas || [];
  const guardrails = Object.entries(data?.guardrails || {}).filter(
    ([, value]) => value !== null && value !== undefined,
  );

  if (!northStar && !cards.length && !series.length && !guardrails.length) {
    return <Panel title={title} empty />;
  }

  const trendSeries = [
    {
      label: t("analytics.overview.cards.visitors", "Visitors"),
      data: series.map((row) => toNumber(row.visitors)),
      fill: true,
    },
    {
      label: t("analytics.overview.cards.registrations", "New registrations"),
      data: series.map((row) => toNumber(row.registrations)),
    },
    {
      label: t("analytics.overview.cards.paidOrders", "Paid orders"),
      data: series.map((row) => toNumber(row.paidOrders)),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={t(
            "analytics.overview.northStar",
            "Monthly successful relocation journeys",
          )}
          className="lg:col-span-2"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p className="text-4xl font-medium leading-none tracking-[-0.03em] text-ink-950 tabular-nums">
              {formatMetric(northStar?.value, "number")}
            </p>
            <Delta value={changeOf(northStar)} />
          </div>
          <p className="mt-3 text-xs text-ink-500">
            {t("analytics.common.vsPrevious", "vs previous period")}
          </p>
        </Panel>

        <Panel
          title={t("analytics.overview.guardrails", "Guardrails")}
          empty={!guardrails.length}
        >
          <dl className="space-y-2">
            {guardrails.map(([key, value]) => (
              <div
                key={key}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <dt className="text-ink-500">
                  {t(
                    GUARDRAIL_KEYS[key] || `analytics.overview.guardrails.${key}`,
                    humanize(key),
                  )}
                </dt>
                <dd className="font-semibold text-ink-950">
                  {formatMetric(value, guardrailFormat(key))}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      {cards.length > 0 && (
        <section
          aria-label={title}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {cards.map((card) => (
            <TranslatedMetricCard key={card.key} card={card} />
          ))}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={t("analytics.overview.trend", "30-day trend")}
          className="lg:col-span-2"
          empty={!series.length}
        >
          <LineChart
            labels={series.map((row) => dayLabel(row.date))}
            datasets={trendSeries}
          />
          <ChartLegend
            items={trendSeries.map((item, index) => ({
              label: item.label,
              color: SERIES_COLORS[index % SERIES_COLORS.length],
            }))}
          />
        </Panel>

        <Panel
          title={t("analytics.overview.whatChanged", "What changed")}
          empty={!deltas.length}
          emptyMessage={t(
            "analytics.overview.noChanges",
            "No material changes in this period.",
          )}
        >
          <ul className="divide-y divide-ink-100">
            {deltas.map((delta, index) => (
              <li
                key={delta.key || index}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="min-w-0 text-ink-700">
                  {t(delta.labelKey, humanize(delta.key))}
                </span>
                <Delta value={delta.change} invert={delta.invertDelta} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
