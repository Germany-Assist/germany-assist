import React from "react";
import analyticsApi from "../../../api/analyticsApi";
import { useT } from "../../../i18n";
import { useAnalyticsQuery } from "../components/useAnalyticsQuery";
import Panel from "../components/Panel";
import { DoughnutChart } from "../components/AnalyticsChart";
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

const display = (value, format = "number") =>
  value === null || value === undefined ? "—" : formatMetric(value, format);

const rating = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(1) : "—";
};

const hasAny = (values) => values.some((value) => toNumber(value) > 0);

export default function OperationsTab({ from, to }) {
  const t = useT();
  const { data, loading, error, refetch } = useAnalyticsQuery(
    analyticsApi.getOperations,
    { from, to },
  );
  const title = t("analytics.operations.title", "Trust and operations");

  if (loading) return <Panel title={title} loading />;
  if (error) return <Panel title={title} error={error} onRetry={refetch} />;

  const verification = data?.verification || {};
  const disputes = data?.disputes || {};
  const reviews = data?.reviews || {};
  const support = data?.support || {};

  const empty =
    !Object.keys(verification).length &&
    !Object.keys(disputes).length &&
    !Object.keys(reviews).length &&
    !Object.keys(support).length;

  if (empty) return <Panel title={title} empty />;

  const cards = [
    {
      key: "verificationPending",
      labelKey: "analytics.operations.pendingVerification",
      label: "Pending verifications",
      value: verification.pending,
      format: "number",
      change: changeOf(verification.pendingChange),
      invertDelta: true,
    },
    {
      key: "disputesOpen",
      labelKey: "analytics.operations.openDisputes",
      label: "Open disputes",
      value: disputes.open,
      format: "number",
      change: changeOf(disputes.openChange),
      invertDelta: true,
    },
    {
      key: "supportOpen",
      labelKey: "analytics.operations.supportOpen",
      label: "Open tickets",
      value: support.open,
      format: "number",
      change: changeOf(support.openChange),
      invertDelta: true,
    },
    {
      key: "reviewsCount",
      labelKey: "analytics.operations.reviews",
      label: "Reviews",
      value: reviews.count,
      format: "number",
      change: changeOf(reviews.countChange),
    },
  ];

  const verificationRows = [
    {
      label: t("analytics.operations.pending", "Pending"),
      value: display(verification.pending),
    },
    {
      label: t("analytics.operations.approved", "Approved"),
      value: display(verification.approved),
    },
    {
      label: t("analytics.operations.rejected", "Rejected"),
      value: display(verification.rejected),
    },
    {
      label: t("analytics.operations.avgAge", "Average queue age"),
      value: display(verification.avgAgeHours, "duration"),
    },
    {
      label: t("analytics.operations.passRate", "Pass rate"),
      value: display(verification.passRate, "percent"),
    },
  ];

  const disputeRows = [
    {
      label: t("analytics.operations.open", "Open"),
      value: display(disputes.open),
    },
    {
      label: t("analytics.operations.inReview", "In review"),
      value: display(disputes.inReview),
    },
    {
      label: t("analytics.operations.resolved", "Resolved"),
      value: display(disputes.resolved),
    },
    {
      label: t("analytics.operations.avgResolution", "Average resolution"),
      value: display(disputes.avgResolutionHours, "duration"),
    },
    {
      label: t("analytics.operations.refundRate", "Refund rate"),
      value: display(disputes.refundRate, "percent"),
    },
  ];

  const reviewRows = [
    {
      label: t("analytics.operations.reviews", "Reviews"),
      value: display(reviews.count),
    },
    {
      label: t("analytics.operations.avgRating", "Average rating"),
      value: rating(reviews.avgRating),
    },
    {
      label: t("analytics.operations.lowRatings", "Low ratings"),
      value: display(reviews.lowRatings),
    },
  ];

  const supportRows = [
    {
      label: t("analytics.operations.open", "Open"),
      value: display(support.open),
    },
    {
      label: t("analytics.operations.resolved", "Resolved"),
      value: display(support.resolved),
    },
    {
      label: t("analytics.operations.avgResolution", "Average resolution"),
      value:
        Number(support.resolved) > 0
          ? display(support.avgResolutionHours, "duration")
          : "—",
    },
  ];

  const metricList = (rows) => (
    <dl className="mt-4 space-y-2">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-baseline justify-between gap-3 text-sm"
        >
          <dt className="text-ink-500">{row.label}</dt>
          <dd className="font-semibold text-ink-950">{row.value}</dd>
        </div>
      ))}
    </dl>
  );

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
          title={t("analytics.operations.verification", "Verification")}
          empty={!Object.keys(verification).length}
        >
          {hasAny([
            verification.pending,
            verification.approved,
            verification.rejected,
          ]) && (
            <DoughnutChart
              labels={[
                t("analytics.operations.pending", "Pending"),
                t("analytics.operations.approved", "Approved"),
                t("analytics.operations.rejected", "Rejected"),
              ]}
              values={[
                toNumber(verification.pending),
                toNumber(verification.approved),
                toNumber(verification.rejected),
              ]}
              height={200}
            />
          )}
          {metricList(verificationRows)}
        </Panel>

        <Panel
          title={t("analytics.operations.disputes", "Disputes")}
          empty={!Object.keys(disputes).length}
        >
          {hasAny([disputes.open, disputes.inReview, disputes.resolved]) && (
            <DoughnutChart
              labels={[
                t("analytics.operations.open", "Open"),
                t("analytics.operations.inReview", "In review"),
                t("analytics.operations.resolved", "Resolved"),
              ]}
              values={[
                toNumber(disputes.open),
                toNumber(disputes.inReview),
                toNumber(disputes.resolved),
              ]}
              height={200}
            />
          )}
          {metricList(disputeRows)}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={t("analytics.operations.reviews", "Reviews")}
          empty={!Object.keys(reviews).length}
        >
          {metricList(reviewRows)}
        </Panel>

        <Panel
          title={t("analytics.operations.support", "Support")}
          empty={!Object.keys(support).length}
        >
          {metricList(supportRows)}
        </Panel>
      </div>
    </div>
  );
}
