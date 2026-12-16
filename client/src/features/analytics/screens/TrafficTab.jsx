import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { formatMoney } from "../../Dashboard/clientUi";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import DataTable from "../components/DataTable";
import { DoughnutChart, LineChart } from "../components/AnalyticsChart";
import { TranslatedMetricCard } from "../components/MetricCard";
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

const sumBy = (rows, key) =>
  (rows || []).reduce((total, row) => total + toNumber(row?.[key]), 0);

const changeOf = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const dayLabel = (date) => (date ? String(date).slice(5) : "");

const mergeCountries = (trafficRows = [], geographyRows = []) => {
  const merged = new Map();
  const ensure = (code) => {
    const id = code || "unknown";
    if (!merged.has(id)) {
      merged.set(id, {
        id,
        country: code,
        visitors: 0,
        sessions: 0,
        registrations: 0,
        paidOrders: 0,
        gmv: 0,
      });
    }
    return merged.get(id);
  };

  trafficRows.forEach((row) => {
    const item = ensure(row.country);
    item.visitors = toNumber(row.visitors);
    item.sessions = toNumber(row.sessions);
  });
  geographyRows.forEach((row) => {
    const item = ensure(row.country);
    item.registrations = toNumber(row.registrations);
    item.paidOrders = toNumber(row.paidOrders);
    item.gmv = toNumber(row.gmv);
  });

  return Array.from(merged.values()).sort((a, b) => b.visitors - a.visitors);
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

export default function TrafficTab({ from, to }) {
  const t = useT();
  const load = () =>
    Promise.all([
      analyticsApi.getTraffic({ from, to }),
      analyticsApi.getGeography({ from, to }),
    ]).then(([traffic, geography]) => ({ traffic, geography }));

  const { data, loading, error, refetch } = useAnalyticsQuery(load, {
    from,
    to,
  });
  const title = t("analytics.traffic.title", "Traffic and geography");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const traffic = data?.traffic || {};
  const geography = data?.geography || {};
  const totals = traffic.totals || {};
  const series = traffic.series || [];
  const channels = traffic.channels || [];
  const countries = mergeCountries(traffic.countries, geography.countries);
  const corridors = geography.corridors || [];
  const landingPages = traffic.landingPages || [];
  const devices = traffic.devices || [];
  const languages = traffic.languages || [];

  const totalVisitors =
    totals.visitors ?? (sumBy(countries, "visitors") || sumBy(series, "visitors"));
  const totalSessions =
    totals.sessions ?? (sumBy(countries, "sessions") || sumBy(series, "sessions"));
  const totalPageviews = totals.pageviews ?? sumBy(series, "pageviews");

  const empty =
    !series.length &&
    !channels.length &&
    !countries.length &&
    !corridors.length &&
    !landingPages.length &&
    !devices.length &&
    !languages.length;

  if (empty) return <Panel title={title} empty />;

  const cards = [
    {
      key: "visitors",
      labelKey: "analytics.overview.cards.visitors",
      label: "Visitors",
      value: totalVisitors,
      format: "number",
      change: changeOf(totals.visitorsChange),
    },
    {
      key: "sessions",
      labelKey: "analytics.overview.cards.sessions",
      label: "Sessions",
      value: totalSessions,
      format: "number",
      change: changeOf(totals.sessionsChange),
    },
    {
      key: "pageviews",
      labelKey: "analytics.traffic.pageviews",
      label: "Pageviews",
      value: totalPageviews,
      format: "number",
      change: changeOf(totals.pageviewsChange),
    },
    {
      key: "countries",
      labelKey: "analytics.traffic.countriesCount",
      label: "Countries",
      value: countries.length,
      format: "number",
    },
  ];

  const trendSeries = [
    {
      label: t("analytics.overview.cards.visitors", "Visitors"),
      data: series.map((row) => toNumber(row.visitors)),
      fill: true,
    },
    {
      label: t("analytics.overview.cards.sessions", "Sessions"),
      data: series.map((row) => toNumber(row.sessions)),
    },
    {
      label: t("analytics.traffic.pageviews", "Pageviews"),
      data: series.map((row) => toNumber(row.pageviews)),
    },
  ];

  const countryName = (code) =>
    code && code !== "unknown"
      ? String(code).toUpperCase()
      : t("analytics.common.countryUnknown", "Unknown");

  const countryColumns = [
    {
      key: "country",
      label: t("analytics.traffic.countryColumn", "Country"),
      render: (row) => countryName(row.country),
    },
    {
      key: "visitors",
      label: t("analytics.traffic.visitorsColumn", "Visitors"),
      align: "right",
      render: (row) => formatMetric(row.visitors, "number"),
    },
    {
      key: "sessions",
      label: t("analytics.traffic.sessionsColumn", "Sessions"),
      align: "right",
      render: (row) => formatMetric(row.sessions, "number"),
    },
    {
      key: "registrations",
      label: t("analytics.tabs.registrations", "Registrations"),
      align: "right",
      render: (row) => formatMetric(row.registrations, "number"),
    },
    {
      key: "paidOrders",
      label: t("analytics.overview.cards.paidOrders", "Paid orders"),
      align: "right",
      render: (row) => formatMetric(row.paidOrders, "number"),
    },
    {
      key: "gmv",
      label: t("analytics.revenue.gmv", "GMV"),
      align: "right",
      render: (row) => formatMoney(row.gmv),
    },
  ];

  const corridorColumns = [
    {
      key: "nationality",
      label: t("analytics.traffic.nationalityColumn", "Nationality"),
      render: (row) => countryName(row.nationality),
    },
    {
      key: "countryOfResidence",
      label: t("analytics.traffic.residenceColumn", "Country of residence"),
      render: (row) => countryName(row.countryOfResidence),
    },
    {
      key: "registrations",
      label: t("analytics.tabs.registrations", "Registrations"),
      align: "right",
      render: (row) => formatMetric(row.registrations, "number"),
    },
    {
      key: "activated",
      label: t("analytics.traffic.activatedColumn", "Activated"),
      align: "right",
      render: (row) => formatMetric(row.activated, "number"),
    },
    {
      key: "paidOrders",
      label: t("analytics.overview.cards.paidOrders", "Paid orders"),
      align: "right",
      render: (row) => formatMetric(row.paidOrders, "number"),
    },
    {
      key: "gmv",
      label: t("analytics.revenue.gmv", "GMV"),
      align: "right",
      render: (row) => formatMoney(row.gmv),
    },
    {
      key: "conversion",
      label: t("analytics.traffic.conversionColumn", "Conversion"),
      align: "right",
      render: (row) => formatMetric(row.conversion, "percent"),
    },
  ];

  const channelColumns = [
    {
      key: "channel",
      label: t("analytics.traffic.channel", "Channel"),
      render: (row) => row.channel || t("analytics.common.countryUnknown", "Unknown"),
    },
    {
      key: "visitors",
      label: t("analytics.traffic.visitorsColumn", "Visitors"),
      align: "right",
      render: (row) => formatMetric(row.visitors, "number"),
    },
    {
      key: "sessions",
      label: t("analytics.traffic.sessionsColumn", "Sessions"),
      align: "right",
      render: (row) => formatMetric(row.sessions, "number"),
    },
  ];

  const landingColumns = [
    {
      key: "path",
      label: t("analytics.traffic.landingPageColumn", "Landing page"),
      render: (row) => row.path || "—",
    },
    {
      key: "visitors",
      label: t("analytics.traffic.visitorsColumn", "Visitors"),
      align: "right",
      render: (row) => formatMetric(row.visitors, "number"),
    },
  ];

  return (
    <div className="space-y-4">
      <section
        aria-label={title}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map((card) => (
          <TranslatedMetricCard key={card.key} card={card} />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-4">
        <Panel
          title={t("analytics.traffic.visitors", "Visitors over time")}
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
          title={t("analytics.traffic.devices", "Devices")}
          empty={!devices.length}
        >
          <DoughnutChart
            labels={devices.map((row) => row.device || "—")}
            values={devices.map((row) => toNumber(row.visitors))}
            height={220}
          />
        </Panel>

        <Panel
          title={t("analytics.traffic.languages", "Languages")}
          empty={!languages.length}
        >
          <DoughnutChart
            labels={languages.map((row) => row.locale || "—")}
            values={languages.map((row) => toNumber(row.visitors))}
            height={220}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.traffic.countries", "Top countries")}
          empty={!countries.length}
        >
          <DataTable
            columns={countryColumns}
            rows={countries}
            maxRows={15}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>

        <Panel
          title={t("analytics.traffic.corridors", "Corridors")}
          empty={!corridors.length}
        >
          <DataTable
            columns={corridorColumns}
            rows={corridors}
            maxRows={15}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.traffic.channels", "Channels")}
          empty={!channels.length}
        >
          <DataTable
            columns={channelColumns}
            rows={channels}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>

        <Panel
          title={t("analytics.traffic.landingPages", "Landing pages")}
          empty={!landingPages.length}
        >
          <DataTable
            columns={landingColumns}
            rows={landingPages}
            maxRows={15}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>
    </div>
  );
}
