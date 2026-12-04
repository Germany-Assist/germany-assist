import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { formatMoney, humanize } from "../../Dashboard/clientUi";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import DataTable from "../components/DataTable";
import { BarChart, LineChart } from "../components/AnalyticsChart";
import { TranslatedMetricCard } from "../components/MetricCard";
import { formatMetric } from "../components/formatMetric";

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

export default function RevenueTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getRevenue,
    { from, to },
  );
  const title = t("analytics.revenue.title", "Revenue and payments");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const totals = data?.totals || {};
  const series = data?.series || [];
  const byCategory = data?.byCategory || [];
  const byCountry = data?.byCountry || [];
  const failures = data?.failures || [];

  const empty =
    !Object.keys(totals).length &&
    !series.length &&
    !byCategory.length &&
    !byCountry.length;

  if (empty) return <Panel title={title} empty />;

  const card = (key, labelKey, fallback, format, options = {}) => ({
    key,
    labelKey,
    label: fallback,
    value: totals[key] ?? undefined,
    format,
    change: changeOf({
      value: totals[key],
      previous: totals[`${key}Previous`],
      change: totals[`${key}Change`],
    }),
    invertDelta: options.invertDelta,
  });

  const cards = [
    card("gmv", "analytics.revenue.gmv", "GMV", "money"),
    card("netRevenue", "analytics.revenue.netRevenue", "Net revenue", "money"),
    card("takeRate", "analytics.revenue.takeRate", "Take rate", "percent"),
    card("aov", "analytics.revenue.aov", "Average order value", "money"),
    card(
      "paidOrders",
      "analytics.overview.cards.paidOrders",
      "Paid orders",
      "number",
    ),
    card(
      "refundAmount",
      "analytics.revenue.refundAmount",
      "Refund value",
      "money",
      { invertDelta: true },
    ),
    card("escrow", "analytics.revenue.escrow", "Held in escrow", "money"),
    card("payouts", "analytics.revenue.payouts", "Payouts", "money"),
  ];

  const categoryColumns = [
    {
      key: "category",
      label: t("analytics.marketplace.categoryColumn", "Category"),
      render: (row) => (row.category ? humanize(row.category) : "—"),
    },
    {
      key: "gmv",
      label: t("analytics.revenue.gmv", "GMV"),
      align: "right",
      render: (row) => formatMoney(row.gmv),
    },
    {
      key: "orders",
      label: t("analytics.common.orders", "Orders"),
      align: "right",
      render: (row) => formatMetric(row.orders, "number"),
    },
  ];

  const countryColumns = [
    {
      key: "country",
      label: t("analytics.traffic.countryColumn", "Country"),
      render: (row) =>
        row.country && row.country !== "unknown"
          ? String(row.country).toUpperCase()
          : t("analytics.common.countryUnknown", "Unknown"),
    },
    {
      key: "gmv",
      label: t("analytics.revenue.gmv", "GMV"),
      align: "right",
      render: (row) => formatMoney(row.gmv),
    },
    {
      key: "orders",
      label: t("analytics.common.orders", "Orders"),
      align: "right",
      render: (row) => formatMetric(row.orders, "number"),
    },
  ];

  const failureColumns = [
    {
      key: "reason",
      label: t("analytics.revenue.failureReason", "Reason"),
      render: (row) => (row.reason ? humanize(row.reason) : "—"),
    },
    {
      key: "count",
      label: t("analytics.common.count", "Count"),
      align: "right",
      render: (row) => formatMetric(row.count, "number"),
    },
  ];

  return (
    <div className="space-y-4">
      <section
        aria-label={title}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map((item) => (
          <TranslatedMetricCard key={item.key} card={item} />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.revenue.trend", "Revenue over time")}
          empty={!series.length}
        >
          <LineChart
            labels={series.map((row) => dayLabel(row.date))}
            datasets={[
              {
                label: t("analytics.revenue.gmv", "GMV"),
                data: series.map((row) => toNumber(row.gmv)),
                fill: true,
              },
            ]}
            currency
          />
        </Panel>

        <Panel
          title={t("analytics.revenue.trendOrders", "Orders over time")}
          empty={!series.length}
        >
          <BarChart
            labels={series.map((row) => dayLabel(row.date))}
            datasets={[
              {
                label: t("analytics.common.orders", "Orders"),
                data: series.map((row) => toNumber(row.orders)),
              },
            ]}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.revenue.byCategory", "By category")}
          empty={!byCategory.length}
        >
          <DataTable
            columns={categoryColumns}
            rows={byCategory}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>

        <Panel
          title={t("analytics.revenue.byCountry", "By country")}
          empty={!byCountry.length}
        >
          <DataTable
            columns={countryColumns}
            rows={byCountry}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>

      <Panel
        title={t("analytics.revenue.failures", "Payment failures")}
        empty={!failures.length}
      >
        <DataTable
          columns={failureColumns}
          rows={failures}
          emptyLabel={t("analytics.common.noData", "No data for this period yet")}
        />
      </Panel>
    </div>
  );
}
