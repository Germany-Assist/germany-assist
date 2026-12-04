import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { formatMoney, humanize } from "../../Dashboard/clientUi";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import DataTable from "../components/DataTable";
import { BarChart, DoughnutChart } from "../components/AnalyticsChart";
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

export default function MarketplaceTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getMarketplace,
    { from, to },
  );
  const title = t("analytics.marketplace.title", "Marketplace and supply");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const providers = data?.providers || {};
  const listings = data?.listings || {};
  const approval = data?.approval || {};
  const acceptance = data?.acceptance || {};
  const fill = data?.fill || {};
  const response = data?.response || {};
  const concentration = data?.concentration || [];
  const byCategory = data?.byCategory || [];
  const byCountry = data?.byCountry || [];

  const empty =
    !Object.keys(providers).length &&
    !Object.keys(listings).length &&
    !concentration.length &&
    !byCategory.length &&
    !byCountry.length;

  if (empty) return <Panel title={title} empty />;

  const card = (key, labelKey, fallback, value, format, options = {}) => ({
    key,
    labelKey,
    label: fallback,
    value,
    format,
    change: changeOf({
      value,
      previous: options.previous,
      change: options.change,
    }),
    invertDelta: options.invertDelta,
  });

  const cards = [
    card(
      "activeProviders",
      "analytics.marketplace.providers",
      "Active providers",
      providers.active,
      "number",
      { previous: providers.activePrevious, change: providers.activeChange },
    ),
    card(
      "liveListings",
      "analytics.marketplace.listings",
      "Live listings",
      listings.live,
      "number",
      { previous: listings.livePrevious, change: listings.liveChange },
    ),
    card(
      "pendingListings",
      "analytics.marketplace.pending",
      "Pending review",
      listings.pending,
      "number",
      { previous: listings.pendingPrevious, change: listings.pendingChange },
    ),
    card(
      "totalProviders",
      "analytics.marketplace.totalProviders",
      "Total providers",
      providers.total,
      "number",
      { previous: providers.totalPrevious, change: providers.totalChange },
    ),
    card(
      "acceptanceRate",
      "analytics.marketplace.acceptance",
      "Acceptance rate",
      acceptance.rate ?? undefined,
      "percent",
      { previous: acceptance.previous, change: acceptance.change },
    ),
    card(
      "fillRate",
      "analytics.marketplace.fill",
      "Fill rate",
      fill.rate ?? undefined,
      "percent",
      { previous: fill.previous, change: fill.change },
    ),
    card(
      "responseTime",
      "analytics.marketplace.response",
      "Median response time",
      response.medianHours ?? undefined,
      "duration",
      { previous: response.previous, change: response.change, invertDelta: true },
    ),
    card(
      "approvalTime",
      "analytics.marketplace.timeToApproval",
      "Time to approval",
      approval.medianHours ?? undefined,
      "duration",
      { previous: approval.previous, change: approval.change, invertDelta: true },
    ),
  ];

  const topProviders = concentration.slice(0, 10);

  const categoryColumns = [
    {
      key: "category",
      label: t("analytics.marketplace.categoryColumn", "Category"),
      render: (row) => (row.category ? humanize(row.category) : "—"),
    },
    {
      key: "services",
      label: t("analytics.marketplace.servicesColumn", "Services"),
      align: "right",
      render: (row) => formatMetric(row.services, "number"),
    },
    {
      key: "orders",
      label: t("analytics.common.orders", "Orders"),
      align: "right",
      render: (row) => formatMetric(row.orders, "number"),
    },
    {
      key: "gmv",
      label: t("analytics.revenue.gmv", "GMV"),
      align: "right",
      render: (row) => formatMoney(row.gmv),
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
      key: "providers",
      label: t("analytics.marketplace.providersColumn", "Providers"),
      align: "right",
      render: (row) => formatMetric(row.providers, "number"),
    },
    {
      key: "services",
      label: t("analytics.marketplace.servicesColumn", "Services"),
      align: "right",
      render: (row) => formatMetric(row.services, "number"),
    },
  ];

  const statusValues = [listings.live, listings.pending, listings.rejected].map(
    (value) => toNumber(value),
  );
  const hasStatuses = statusValues.some((value) => value > 0);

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

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={t("analytics.marketplace.concentration", "Provider concentration")}
          className="lg:col-span-2"
          empty={!topProviders.length}
        >
          <BarChart
            labels={topProviders.map(
              (row) => row.name || row.providerName || `#${row.providerId ?? "—"}`,
            )}
            datasets={[
              {
                label: t("analytics.marketplace.shareColumn", "GMV share"),
                data: topProviders.map((row) => toNumber(row.share)),
              },
            ]}
            height={260}
          />
        </Panel>

        <Panel
          title={t("analytics.marketplace.listingsByStatus", "Listings by status")}
          empty={!hasStatuses}
        >
          <DoughnutChart
            labels={[
              t("analytics.marketplace.live", "Live"),
              t("analytics.operations.pending", "Pending"),
              t("analytics.marketplace.rejected", "Rejected"),
            ]}
            values={statusValues}
            height={230}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.marketplace.byCategory", "By category")}
          empty={!byCategory.length}
        >
          <DataTable
            columns={categoryColumns}
            rows={byCategory}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>

        <Panel
          title={t("analytics.marketplace.byCountry", "By country")}
          empty={!byCountry.length}
        >
          <DataTable
            columns={countryColumns}
            rows={byCountry}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>
    </div>
  );
}
