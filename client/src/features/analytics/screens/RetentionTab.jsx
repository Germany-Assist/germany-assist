import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import DataTable from "../components/DataTable";
import { BarChart } from "../components/AnalyticsChart";
import { TranslatedMetricCard } from "../components/MetricCard";
import { formatMetric } from "../components/formatMetric";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const changeOf = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const periodPct = (cohort, offset) => {
  const period = (cohort?.periods || []).find(
    (item) => Number(item.offset) === offset,
  );
  if (period) {
    const pct = Number(period.pct);
    if (Number.isFinite(pct)) return pct;
    const size = Number(cohort.size);
    const retained = Number(period.retained);
    if (size > 0 && Number.isFinite(retained)) return (retained / size) * 100;
  }
  const direct = Number(cohort?.[`d${offset}`]);
  return Number.isFinite(direct) ? direct : null;
};

const providerLabel = (row, index) =>
  row.name || row.providerName || row.cohort || `#${row.providerId ?? index + 1}`;

const providerPct = (row) => {
  const pct = Number(row.pct);
  if (Number.isFinite(pct)) return pct;
  const rate = Number(row.rate);
  if (Number.isFinite(rate)) return rate;
  const size = Number(row.size);
  const retained = Number(row.retained);
  if (size > 0 && Number.isFinite(retained)) return (retained / size) * 100;
  return toNumber(row.value);
};

const heatStyle = (pct) =>
  pct === null || pct === undefined
    ? undefined
    : {
        backgroundColor: `rgb(var(--c-blue-500) / ${Math.min(
          0.24,
          (Math.max(0, pct) / 100) * 0.24,
        )})`,
      };

export default function RetentionTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getRetention,
    { from, to },
  );
  const title = t("analytics.retention.title", "Retention and cohorts");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const cohorts = data?.cohorts || [];
  const providerRetention = data?.providerRetention || [];
  const repeatRate = data?.repeatRate;
  const repeatGmvShare = data?.repeatGmvShare;

  const empty =
    !cohorts.length &&
    !providerRetention.length &&
    repeatRate === undefined &&
    repeatGmvShare === undefined;

  if (empty) return <Panel title={title} empty />;

  const offsets = Array.from(
    new Set(
      cohorts.flatMap((cohort) =>
        (cohort.periods || [])
          .map((period) => Number(period.offset))
          .filter((offset) => Number.isFinite(offset)),
      ),
    ),
  ).sort((a, b) => a - b);
  const displayedOffsets = offsets.length ? offsets : [7, 30, 90];

  const d30Values = cohorts
    .map((cohort) => periodPct(cohort, 30))
    .filter((value) => value !== null && Number.isFinite(value));
  const avgD30 = d30Values.length
    ? d30Values.reduce((total, value) => total + value, 0) / d30Values.length
    : null;

  const cards = [
    {
      key: "repeatRate",
      labelKey: "analytics.retention.repeatRate",
      label: "90-day repeat rate",
      value: repeatRate ?? undefined,
      format: "percent",
      change: changeOf(data?.repeatRateChange),
    },
    {
      key: "repeatGmvShare",
      labelKey: "analytics.retention.repeatGmv",
      label: "Repeat GMV share",
      value: repeatGmvShare ?? undefined,
      format: "percent",
      change: changeOf(data?.repeatGmvShareChange),
    },
    {
      key: "cohortCount",
      labelKey: "analytics.retention.cohortCount",
      label: "Cohorts",
      value: cohorts.length,
      format: "number",
    },
    {
      key: "avgD30",
      labelKey: "analytics.retention.avgD30",
      label: "Average D30 retention",
      value: avgD30 ?? undefined,
      format: "percent",
    },
  ];

  const cohortColumns = [
    {
      key: "cohort",
      label: t("analytics.retention.cohort", "Cohort"),
    },
    {
      key: "size",
      label: t("analytics.retention.size", "Size"),
      align: "right",
      render: (row) => formatMetric(row.size, "number"),
    },
    ...displayedOffsets.map((offset) => ({
      key: `d${offset}`,
      label: `D${offset}`,
      align: "right",
      render: (row) => {
        const pct = periodPct(row, offset);
        return (
          <span
            className="inline-block rounded px-1.5 py-0.5"
            style={heatStyle(pct)}
          >
            {pct === null ? "—" : formatMetric(pct, "percent")}
          </span>
        );
      },
    })),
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

      <Panel
        title={t("analytics.retention.cohorts", "Client cohorts")}
        empty={!cohorts.length}
      >
        <DataTable
          columns={cohortColumns}
          rows={cohorts}
          emptyLabel={t("analytics.common.noData", "No data for this period yet")}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.retention.cohortSizes", "Cohort sizes")}
          empty={!cohorts.length}
        >
          <BarChart
            labels={cohorts.map((row) => row.cohort || "—")}
            datasets={[
              {
                label: t("analytics.retention.size", "Size"),
                data: cohorts.map((row) => toNumber(row.size)),
              },
            ]}
          />
        </Panel>

        <Panel
          title={t("analytics.retention.providers", "Provider retention")}
          empty={!providerRetention.length}
        >
          <BarChart
            labels={providerRetention.map(providerLabel)}
            datasets={[
              {
                label: t("analytics.retention.retentionRate", "Retention rate"),
                data: providerRetention.map(providerPct),
              },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}
