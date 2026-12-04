import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { humanize } from "../../Dashboard/clientUi";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import DataTable from "../components/DataTable";
import { BarChart, LineChart } from "../components/AnalyticsChart";
import { TranslatedMetricCard } from "../components/MetricCard";
import { formatMetric } from "../components/formatMetric";

const FUNNEL_STEPS = [
  {
    key: "signupStarted",
    labelKey: "analytics.registrations.funnel.signupStarted",
    fallback: "Signup started",
  },
  {
    key: "signupSubmitted",
    labelKey: "analytics.registrations.funnel.signupSubmitted",
    fallback: "Signup submitted",
  },
  {
    key: "emailVerified",
    labelKey: "analytics.registrations.funnel.emailVerified",
    fallback: "Email verified",
  },
  {
    key: "profileCompleted",
    labelKey: "analytics.registrations.funnel.profileCompleted",
    fallback: "Profile completed",
  },
  {
    key: "firstAction",
    labelKey: "analytics.registrations.funnel.firstAction",
    fallback: "First action",
  },
  {
    key: "firstOrder",
    labelKey: "analytics.registrations.funnel.firstOrder",
    fallback: "First order",
  },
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

const display = (value, format = "number") =>
  value === null || value === undefined ? "—" : formatMetric(value, format);

export default function RegistrationsTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getRegistrations,
    { from, to },
  );
  const title = t(
    "analytics.registrations.title",
    "Registrations and activation",
  );

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const series = data?.series || [];
  const byRole = data?.byRole || [];
  const byCountry = data?.byCountry || [];
  const byNationality = data?.byNationality || [];
  const funnel = data?.funnel || {};
  const cohorts = data?.cohorts || [];
  const timeToValue = data?.timeToValue || {};
  const quality = data?.quality || {};

  const empty =
    !series.length &&
    !byRole.length &&
    !byCountry.length &&
    !byNationality.length &&
    !Object.keys(funnel).length &&
    !cohorts.length;

  if (empty) return <Panel title={title} empty />;

  const totalRegistrations = sumBy(series, "count") || sumBy(byRole, "count");

  const cards = [
    {
      key: "registrations",
      labelKey: "analytics.tabs.registrations",
      label: "Registrations",
      value: totalRegistrations,
      format: "number",
      change: changeOf(data?.totalChange),
    },
    {
      key: "verifiedPct",
      labelKey: "analytics.registrations.verified",
      label: "Verified",
      value: quality.verifiedPct ?? undefined,
      format: "percent",
      change: changeOf(quality.verifiedPctChange),
    },
    {
      key: "profileCompletePct",
      labelKey: "analytics.registrations.profileComplete",
      label: "Profile complete",
      value: quality.profileCompletePct ?? undefined,
      format: "percent",
      change: changeOf(quality.profileCompletePctChange),
    },
    {
      key: "medianHours",
      labelKey: "analytics.registrations.medianTimeToValue",
      label: "Median time to value",
      value: timeToValue.medianHours ?? undefined,
      format: "duration",
      change: changeOf(timeToValue.medianHoursChange),
      invertDelta: true,
    },
  ];

  const funnelRows = FUNNEL_STEPS.filter(
    (step) => funnel[step.key] !== undefined && funnel[step.key] !== null,
  ).map((step) => ({
    id: step.key,
    label: t(step.labelKey, step.fallback),
    count: toNumber(funnel[step.key]),
  }));
  const funnelBase = funnelRows[0]?.count || 0;

  const funnelColumns = [
    {
      key: "label",
      label: t("analytics.registrations.stepColumn", "Step"),
    },
    {
      key: "count",
      label: t("analytics.common.count", "Count"),
      align: "right",
      render: (row) => formatMetric(row.count, "number"),
    },
    {
      key: "conversion",
      label: t("analytics.registrations.conversionColumn", "Conversion"),
      align: "right",
      render: (row) =>
        funnelBase ? formatMetric((row.count / funnelBase) * 100, "percent") : "—",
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
      key: "count",
      label: t("analytics.tabs.registrations", "Registrations"),
      align: "right",
      render: (row) => formatMetric(row.count, "number"),
    },
  ];

  const nationalityColumns = [
    {
      key: "nationality",
      label: t("analytics.traffic.nationalityColumn", "Nationality"),
      render: (row) =>
        row.nationality && row.nationality !== "unknown"
          ? String(row.nationality).toUpperCase()
          : t("analytics.common.countryUnknown", "Unknown"),
    },
    {
      key: "count",
      label: t("analytics.tabs.registrations", "Registrations"),
      align: "right",
      render: (row) => formatMetric(row.count, "number"),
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
    {
      key: "d7",
      label: "D7",
      align: "right",
      render: (row) => display(row.d7, "percent"),
    },
    {
      key: "d30",
      label: "D30",
      align: "right",
      render: (row) => display(row.d30, "percent"),
    },
    {
      key: "d90",
      label: "D90",
      align: "right",
      render: (row) => display(row.d90, "percent"),
    },
  ];

  const qualityRows = [
    {
      label: t("analytics.registrations.verified", "Verified"),
      value: display(quality.verifiedPct, "percent"),
    },
    {
      label: t("analytics.registrations.profileComplete", "Profile complete"),
      value: display(quality.profileCompletePct, "percent"),
    },
    {
      label: t("analytics.registrations.duplicateEmails", "Duplicate emails"),
      value: display(quality.duplicateEmails, "number"),
    },
    {
      label: t(
        "analytics.registrations.providerRejectionRate",
        "Provider rejection rate",
      ),
      value: display(quality.providerRejectionRate, "percent"),
    },
  ];

  const timeToValueRows = [
    {
      label: t(
        "analytics.registrations.medianTimeToValue",
        "Median time to value",
      ),
      value: display(timeToValue.medianHours, "duration"),
    },
    {
      label: t("analytics.registrations.p90TimeToValue", "P90 time to value"),
      value: display(timeToValue.p90Hours, "duration"),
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
          title={t("analytics.registrations.title", "Registrations and activation")}
          empty={!series.length}
        >
          <LineChart
            labels={series.map((row) => dayLabel(row.date))}
            datasets={[
              {
                label: t("analytics.tabs.registrations", "Registrations"),
                data: series.map((row) => toNumber(row.count)),
                fill: true,
              },
            ]}
          />
        </Panel>

        <Panel
          title={t("analytics.registrations.funnel", "Signup funnel")}
          empty={!funnelRows.length}
        >
          <BarChart
            labels={funnelRows.map((row) => row.label)}
            datasets={[
              {
                label: t("analytics.common.count", "Count"),
                data: funnelRows.map((row) => row.count),
              },
            ]}
            height={200}
          />
          <div className="mt-4">
            <DataTable columns={funnelColumns} rows={funnelRows} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.registrations.byRole", "By role")}
          empty={!byRole.length}
        >
          <BarChart
            labels={byRole.map((row) => humanize(row.role))}
            datasets={[
              {
                label: t("analytics.tabs.registrations", "Registrations"),
                data: byRole.map((row) => toNumber(row.count)),
              },
            ]}
          />
        </Panel>

        <Panel
          title={t("analytics.registrations.byCountry", "By country")}
          empty={!byCountry.length}
        >
          <DataTable
            columns={countryColumns}
            rows={byCountry}
            maxRows={12}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.registrations.byNationality", "By nationality")}
          empty={!byNationality.length}
        >
          <DataTable
            columns={nationalityColumns}
            rows={byNationality}
            maxRows={12}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>

        <Panel
          title={t("analytics.registrations.quality", "Registration quality")}
          empty={!Object.keys(quality).length}
        >
          <dl className="space-y-2">
            {qualityRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <dt className="text-ink-500">{row.label}</dt>
                <dd className="font-semibold text-ink-950">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={t("analytics.registrations.timeToValue", "Time to value")}
          empty={!Object.keys(timeToValue).length}
        >
          <dl className="space-y-2">
            {timeToValueRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <dt className="text-ink-500">{row.label}</dt>
                <dd className="font-semibold text-ink-950">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel
          title={t("analytics.registrations.cohorts", "Signup cohorts")}
          className="lg:col-span-2"
          empty={!cohorts.length}
        >
          <DataTable
            columns={cohortColumns}
            rows={cohorts}
            emptyLabel={t("analytics.common.noData", "No data for this period yet")}
          />
        </Panel>
      </div>
    </div>
  );
}
