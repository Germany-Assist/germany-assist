import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { humanize } from "../../Dashboard/clientUi";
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

const labelOf = (value) => (value ? humanize(String(value)) : "—");

export default function PathsTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getPaths,
    { from, to },
  );
  const title = t("analytics.paths.title", "Guided relocation paths");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const byPath = data?.byPath || [];
  const steps = data?.steps || [];
  const byCountry = data?.byCountry || [];

  const empty =
    !byPath.length && !steps.length && !byCountry.length && data?.starts === undefined;

  if (empty) return <Panel title={title} empty />;

  const cards = [
    {
      key: "starts",
      labelKey: "analytics.paths.starts",
      label: "Path starts",
      value: data?.starts,
      format: "number",
      change: changeOf(data?.startsChange),
    },
    {
      key: "completed",
      labelKey: "analytics.paths.completed",
      label: "Completed",
      value: data?.completed,
      format: "number",
      change: changeOf(data?.completedChange),
    },
    {
      key: "completionRate",
      labelKey: "analytics.paths.completionRate",
      label: "Completion rate",
      value: data?.completionRate ?? undefined,
      format: "percent",
      change: changeOf(data?.completionRateChange),
    },
    {
      key: "pathsTracked",
      labelKey: "analytics.paths.pathsTracked",
      label: "Paths tracked",
      value: byPath.length,
      format: "number",
    },
  ];

  const pathColumns = [
    {
      key: "pathId",
      label: t("analytics.paths.pathColumn", "Path"),
      render: (row) => labelOf(row.pathId),
    },
    {
      key: "starts",
      label: t("analytics.paths.starts", "Path starts"),
      align: "right",
      render: (row) => formatMetric(row.starts, "number"),
    },
    {
      key: "completed",
      label: t("analytics.paths.completed", "Completed"),
      align: "right",
      render: (row) => formatMetric(row.completed, "number"),
    },
    {
      key: "completionRate",
      label: t("analytics.paths.completionRate", "Completion rate"),
      align: "right",
      render: (row) => formatMetric(row.completionRate, "percent"),
    },
  ];

  const stepColumns = [
    {
      key: "stepId",
      label: t("analytics.paths.stepColumn", "Step"),
      render: (row) => labelOf(row.stepId),
    },
    {
      key: "completed",
      label: t("analytics.paths.completed", "Completed"),
      align: "right",
      render: (row) => formatMetric(row.completed, "number"),
    },
    {
      key: "dropOff",
      label: t("analytics.paths.dropOffColumn", "Drop-off"),
      align: "right",
      render: (row) => formatMetric(row.dropOff, "number"),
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
      key: "starts",
      label: t("analytics.paths.starts", "Path starts"),
      align: "right",
      render: (row) => formatMetric(row.starts, "number"),
    },
    {
      key: "completed",
      label: t("analytics.paths.completed", "Completed"),
      align: "right",
      render: (row) => formatMetric(row.completed, "number"),
    },
    {
      key: "conversion",
      label: t("analytics.paths.completionRate", "Completion rate"),
      align: "right",
      render: (row) => {
        const starts = toNumber(row.starts);
        return starts > 0
          ? formatMetric((toNumber(row.completed) / starts) * 100, "percent")
          : "—";
      },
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.paths.startsByPath", "Starts by path")}
          empty={!byPath.length}
        >
          <BarChart
            labels={byPath.map((row) => labelOf(row.pathId))}
            datasets={[
              {
                label: t("analytics.paths.starts", "Path starts"),
                data: byPath.map((row) => toNumber(row.starts)),
              },
            ]}
            height={220}
          />
          <div className="mt-4">
            <DataTable columns={pathColumns} rows={byPath} />
          </div>
        </Panel>

        <Panel
          title={t("analytics.paths.steps", "Step drop-off")}
          empty={!steps.length}
        >
          <BarChart
            labels={steps.map((row) => labelOf(row.stepId))}
            datasets={[
              {
                label: t("analytics.paths.dropOffColumn", "Drop-off"),
                data: steps.map((row) => toNumber(row.dropOff)),
              },
            ]}
            height={220}
          />
          <div className="mt-4">
            <DataTable columns={stepColumns} rows={steps} />
          </div>
        </Panel>
      </div>

      <Panel
        title={t("analytics.paths.byCountry", "By country")}
        empty={!byCountry.length}
      >
        <DataTable
          columns={countryColumns}
          rows={byCountry}
          emptyLabel={t("analytics.common.noData", "No data for this period yet")}
        />
      </Panel>
    </div>
  );
}
