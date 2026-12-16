import React, { useMemo, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  MessageSquareText,
  ShieldAlert,
} from "lucide-react";
import { useLanguage, useT } from "../../../i18n/index.jsx";
import { LineChart } from "../../analytics/components/AnalyticsChart";
import {
  Badge,
  Card,
  EmptyState,
  StatusBadge,
  disputeReasonLabel,
  formatDate,
  formatDateTime,
  resolutionLabel,
} from "../../Dashboard/clientUi";

const PERIODS = ["30d", "90d", "12m", "all"];

const RESOLUTION_TONES = {
  buyer_won: "amber",
  provider_won: "green",
  cancelled: "slate",
};

const localeTag = (language) => {
  if (language === "ar") return "ar-DE";
  if (language === "de") return "de-DE";
  return "en-GB";
};

const utcTodayKey = () => new Date().toISOString().slice(0, 10);

const shiftDays = (dateKey, days) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
};

const shiftMonths = (dateKey, months) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, day))
    .toISOString()
    .slice(0, 10);
};

const periodStart = (period, todayKey) => {
  if (period === "30d") return shiftDays(todayKey, -29);
  if (period === "90d") return shiftDays(todayKey, -89);
  if (period === "12m") return shiftMonths(todayKey, -12);
  return null;
};

const normalizeTimeline = (timeline) => {
  if (!Array.isArray(timeline)) return [];
  return timeline
    .map((bucket) => ({
      date: String(bucket?.date || ""),
      count: Number(bucket?.count) || 0,
    }))
    .filter(
      (bucket) => /^\d{4}-\d{2}-\d{2}$/.test(bucket.date) && bucket.count > 0,
    )
    .sort((left, right) => left.date.localeCompare(right.date));
};

const buildSeries = (timeline, period, todayKey) => {
  const cutoff = periodStart(period, todayKey);
  if (!cutoff) {
    let running = 0;
    const points = timeline.map((bucket) => {
      running += bucket.count;
      return {
        date: bucket.date,
        count: bucket.count,
        cumulative: running,
        isBaseline: false,
      };
    });
    return {
      points,
      baseline: 0,
      windowTotal: running,
      total: running,
      cutoff: null,
    };
  }

  let baseline = 0;
  const inWindow = [];
  for (const bucket of timeline) {
    if (bucket.date < cutoff) baseline += bucket.count;
    else inWindow.push(bucket);
  }
  const points = [];
  if (timeline.length > 0) {
    points.push({
      date: cutoff,
      count: 0,
      cumulative: baseline,
      isBaseline: true,
    });
  }
  let running = baseline;
  for (const bucket of inWindow) {
    running += bucket.count;
    points.push({
      date: bucket.date,
      count: bucket.count,
      cumulative: running,
      isBaseline: false,
    });
  }
  const windowTotal = inWindow.reduce((sum, bucket) => sum + bucket.count, 0);
  return {
    points,
    baseline,
    windowTotal,
    total: baseline + windowTotal,
    cutoff,
  };
};

const formatChartDate = (dateKey, tag, includeYear) => {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString(tag, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "2-digit" } : {}),
    timeZone: "UTC",
  });
};

export default function AdminServiceReviewInsights({
  insights,
  serviceStatus,
  serviceCategoryId,
  serviceTitle,
}) {
  const t = useT();
  const { language } = useLanguage();
  const [period, setPeriod] = useState("30d");
  const todayKey = useMemo(() => utcTodayKey(), []);
  const tag = localeTag(language);

  const service = insights?.service || null;
  const provider = insights?.provider || null;
  const timeline = useMemo(
    () => normalizeTimeline(service?.timeline),
    [service?.timeline],
  );
  const totalServiceReviews = Number(service?.totalReviews) || 0;
  const hasServiceReviews = totalServiceReviews > 0;
  const series = useMemo(
    () => buildSeries(timeline, period, todayKey),
    [timeline, period, todayKey],
  );

  const averageRating = service?.averageRating;
  const providerTotalReviews = Number(provider?.totalReviews) || 0;
  const totalApprovedServices = Number(provider?.totalApprovedServices) || 0;
  const categories = Array.isArray(provider?.categories)
    ? provider.categories
    : [];
  const disputes = Array.isArray(provider?.disputes) ? provider.disputes : [];
  const totalDisputes = Number(provider?.totalDisputes ?? disputes.length) || 0;
  const maxCategoryCount = Math.max(
    ...categories.map((category) => Number(category.reviewCount) || 0),
    1,
  );

  const firstPoint = series.points[0]?.date || "";
  const lastPoint = series.points[series.points.length - 1]?.date || "";
  const multiYear = Boolean(
    firstPoint &&
      lastPoint &&
      firstPoint.slice(0, 4) !== lastPoint.slice(0, 4),
  );
  const chartLabels = series.points.map((point) =>
    formatChartDate(point.date, tag, multiYear),
  );
  const chartDatasets = [
    {
      label: t("admin.serviceReview.cumulativeLabel"),
      data: series.points.map((point) => point.cumulative),
      fill: true,
      borderWidth: 2,
      pointRadius: series.points.length <= 2 ? 3 : 0,
    },
  ];

  const formattedProviderTotal = providerTotalReviews.toLocaleString(tag);
  const formattedApproved = totalApprovedServices.toLocaleString(tag);
  const formattedDisputes = totalDisputes.toLocaleString(tag);
  const displayServiceReviews = totalServiceReviews.toLocaleString(tag);
  const averageRatingLabel =
    averageRating !== null && averageRating !== undefined
      ? Number(averageRating).toFixed(1)
      : "—";

  return (
    <section
      aria-labelledby="admin-review-insights-heading"
      className="mt-16 border-t border-paper-line pt-12"
    >
      <div className="mb-8 max-w-3xl">
        <p className="eyebrow">{t("admin.serviceReview.eyebrow")}</p>
        <h2
          id="admin-review-insights-heading"
          className="mt-2 font-sans text-2xl font-semibold tracking-[-0.01em] text-ink-950 sm:text-3xl"
        >
          {t("admin.serviceReview.title")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-500">
          {t("admin.serviceReview.subtitle")}
        </p>
      </div>

      {!insights ? (
        <Card className="min-w-0">
          <EmptyState
            icon={BarChart3}
            title={t("admin.serviceReview.unavailableTitle")}
            description={t("admin.serviceReview.unavailableDescription")}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="min-w-0 overflow-hidden lg:col-span-7">
              <div className="flex flex-col gap-4 border-b border-paper-line px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <p className="eyebrow">
                    {t("admin.serviceReview.serviceEyebrow")}
                  </p>
                  <h3 className="mt-1.5 text-lg font-medium tracking-[-0.01em] text-ink-950">
                    {t("admin.serviceReview.cumulativeTitle")}
                  </h3>
                  <p className="mt-1 text-[13px] leading-5 text-ink-500">
                    {t("admin.serviceReview.cumulativeDescription")}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label={t("admin.serviceReview.periodLabel")}
                  className="flex flex-wrap gap-1.5"
                >
                  {PERIODS.map((value) => {
                    const active = period === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPeriod(value)}
                        className={`inline-flex min-h-11 items-center rounded-full border px-3 font-sans text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                          active
                            ? "border-solid bg-solid text-on-solid"
                            : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950"
                        }`}
                      >
                        {t(`admin.serviceReview.period.${value}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {!hasServiceReviews ? (
                  <EmptyState
                    icon={MessageSquareText}
                    title={
                      serviceStatus === "pending"
                        ? t("admin.serviceReview.pendingNoReviewsTitle")
                        : t("admin.serviceReview.noReviewsTitle")
                    }
                    description={
                      serviceStatus === "pending"
                        ? t("admin.serviceReview.pendingNoReviewsDescription")
                        : t("admin.serviceReview.noReviewsDescription")
                    }
                  />
                ) : (
                  <>
                    <dl className="grid grid-cols-2 gap-4 border-b border-paper-line pb-5">
                      <div className="min-w-0">
                        <dt className="meta">
                          {t("admin.serviceReview.serviceTotalLabel")}
                        </dt>
                        <dd className="mt-1.5 text-[30px] font-medium leading-none tracking-[-0.03em] text-ink-950">
                          {displayServiceReviews}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="meta">
                          {t("admin.serviceReview.averageRatingLabel")}
                        </dt>
                        <dd className="mt-1.5 flex items-baseline gap-1.5 text-[30px] font-medium leading-none tracking-[-0.03em] text-ink-950">
                          {averageRatingLabel}
                          <span className="text-sm font-normal text-ink-500">
                            / 5
                          </span>
                        </dd>
                      </div>
                    </dl>

                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-5 text-ink-600"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-brand-700"
                          aria-hidden="true"
                        />
                        {t("admin.serviceReview.windowReviews", {
                          period: t(`admin.serviceReview.period.${period}`),
                          count: series.windowTotal,
                        })}
                      </span>
                      {series.baseline > 0 && (
                        <span>
                          {t("admin.serviceReview.cumulativeBaseline", {
                            count: series.baseline,
                          })}
                        </span>
                      )}
                    </div>

                    <div
                      role="img"
                      aria-label={t("admin.serviceReview.chartAria", {
                        service:
                          serviceTitle ||
                          t("service.adminProfile.serviceFallback"),
                      })}
                      className="mt-4 min-w-0"
                    >
                      <LineChart
                        labels={chartLabels}
                        datasets={chartDatasets}
                        height={230}
                      />
                    </div>

                    <details className="group mt-4 rounded-xl border border-paper-line bg-paper-subtle">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-[12.5px] font-medium text-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 [&::-webkit-details-marker]:hidden">
                        {t("admin.serviceReview.dataTableSummary")}
                        <ChevronDown
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-ink-500 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                        />
                      </summary>
                      <div className="border-t border-paper-line px-4 py-3">
                        <div className="grid grid-cols-3 gap-2 font-sans text-[12px] font-medium text-ink-500">
                          <span>{t("admin.serviceReview.dataTableDate")}</span>
                          <span className="text-end">
                            {t("admin.serviceReview.dataTableCount")}
                          </span>
                          <span className="text-end">
                            {t("admin.serviceReview.dataTableCumulative")}
                          </span>
                        </div>
                        <ol className="mt-1 divide-y divide-paper-line">
                          {series.points.map((point, index) => (
                            <li
                              key={`${point.date}-${point.isBaseline ? "base" : index}`}
                              className="grid grid-cols-3 gap-2 py-2 text-[12.5px] text-ink-700"
                            >
                              <span className="min-w-0 break-words">
                                {point.isBaseline
                                  ? t("admin.serviceReview.baselineRow", {
                                      date: formatDate(point.date),
                                    })
                                  : formatDate(point.date)}
                              </span>
                              <span className="text-end font-sans tabular-nums">
                                {point.isBaseline ? "—" : `+${point.count}`}
                              </span>
                              <span className="text-end font-sans tabular-nums">
                                {point.cumulative}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </details>
                  </>
                )}
              </div>
            </Card>

            <Card className="min-w-0 p-5 sm:p-6 lg:col-span-5">
              <p className="eyebrow">
                {t("admin.serviceReview.providerEyebrow")}
              </p>
              <h3 className="mt-1.5 text-lg font-medium tracking-[-0.01em] text-ink-950">
                {t("admin.serviceReview.providerTitle")}
              </h3>

              <dl className="mt-5 grid grid-cols-1 divide-y divide-paper-line border-y border-paper-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="min-w-0 py-4 sm:px-3 sm:first:pl-0">
                  <dt className="meta">
                    {t("admin.serviceReview.providerTotalReviews")}
                  </dt>
                  <dd className="mt-1.5 text-[26px] font-medium leading-none tracking-[-0.03em] text-ink-950">
                    {formattedProviderTotal}
                  </dd>
                </div>
                <div className="min-w-0 py-4 sm:px-3">
                  <dt className="meta">
                    {t("admin.serviceReview.approvedServices")}
                  </dt>
                  <dd className="mt-1.5 text-[26px] font-medium leading-none tracking-[-0.03em] text-ink-950">
                    {formattedApproved}
                  </dd>
                </div>
                <div className="min-w-0 py-4 sm:px-3 sm:last:pr-0">
                  <dt className="meta">
                    {t("admin.serviceReview.totalDisputes")}
                  </dt>
                  <dd className="mt-1.5 text-[26px] font-medium leading-none tracking-[-0.03em] text-ink-950">
                    {formattedDisputes}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <h4 className="text-[13px] font-medium text-ink-950">
                  {t("admin.serviceReview.categoriesTitle")}
                </h4>
                <p className="mt-1 text-[12.5px] leading-5 text-ink-500">
                  {t("admin.serviceReview.categoriesDescription")}
                </p>
                {categories.length === 0 ? (
                  <p className="mt-3 text-sm text-ink-500">
                    {t("admin.serviceReview.noCategories")}
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {categories.map((category) => {
                      const count = Number(category.reviewCount) || 0;
                      const isCurrent =
                        Boolean(serviceCategoryId) &&
                        category.categoryId === serviceCategoryId;
                      const width = Math.round((count / maxCategoryCount) * 100);
                      return (
                        <li
                          key={category.categoryId || category.categoryTitle}
                          className="min-w-0"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                            <span className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] font-medium text-ink-900">
                              <span className="break-words">
                                {category.categoryLabel ||
                                  category.categoryTitle ||
                                  "—"}
                              </span>
                              {isCurrent && (
                                <Badge tone="green">
                                  {t("admin.serviceReview.currentCategory")}
                                </Badge>
                              )}
                            </span>
                            <span className="font-sans text-[12px] font-medium tabular-nums text-ink-500">
                              {t("admin.serviceReview.categoryCount", {
                                count,
                              })}
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
                            aria-hidden="true"
                          >
                            <div
                              className={`h-full rounded-full ${
                                isCurrent ? "bg-brand-700" : "bg-ink-400/70"
                              }`}
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </Card>
          </div>

          <Card className="mt-6 min-w-0 overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-paper-line px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
              <div className="min-w-0">
                <p className="eyebrow">
                  {t("admin.serviceReview.disputesEyebrow")}
                </p>
                <h3 className="mt-1.5 text-lg font-medium tracking-[-0.01em] text-ink-950">
                  {t("admin.serviceReview.disputesTitle")}
                </h3>
                <p className="mt-1 text-[13px] leading-5 text-ink-500">
                  {t("admin.serviceReview.disputesDescription")}
                </p>
              </div>
              <Badge tone={totalDisputes > 0 ? "amber" : "slate"}>
                {t("admin.serviceReview.disputeCount", {
                  count: totalDisputes,
                })}
              </Badge>
            </div>

            {disputes.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title={t("admin.serviceReview.disputesEmptyTitle")}
                description={t("admin.serviceReview.disputesEmptyDescription")}
              />
            ) : (
              <div className="divide-y divide-paper-line">
                {totalDisputes > disputes.length && (
                  <p className="px-5 py-3 text-[12.5px] text-ink-500 sm:px-6">
                    {t("admin.serviceReview.disputesCapped", {
                      shown: disputes.length,
                      total: totalDisputes,
                    })}
                  </p>
                )}
                <ul className="divide-y divide-paper-line">
                  {disputes.map((dispute) => (
                    <li
                      key={
                        dispute.id ||
                        `${dispute.orderId}-${dispute.createdAt}`
                      }
                      className="min-w-0 px-5 py-5 sm:px-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-[15px] font-medium text-ink-950">
                              {disputeReasonLabel(dispute.reason, t)}
                            </h4>
                            <StatusBadge status={dispute.status} />
                            {dispute.resolution && (
                              <Badge
                                tone={
                                  RESOLUTION_TONES[dispute.resolution] || "indigo"
                                }
                              >
                                {resolutionLabel(dispute.resolution, t)}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-ink-500">
                            <span className="min-w-0 break-words">
                              {t("admin.serviceReview.disputeService", {
                                service:
                                  dispute.serviceTitle ||
                                  t("admin.serviceReview.untitledService"),
                              })}
                            </span>
                            {dispute.clientName && (
                              <span className="min-w-0 break-words">
                                {t("admin.serviceReview.disputeClient", {
                                  client: dispute.clientName,
                                })}
                              </span>
                            )}
                            <span className="min-w-0 break-all font-mono text-[12px]">
                              {t("admin.serviceReview.disputeOrder", {
                                order: dispute.orderId,
                              })}
                            </span>
                          </p>
                        </div>
                        <p className="font-mono text-[12px] text-ink-500">
                          {formatDateTime(dispute.createdAt)}
                        </p>
                      </div>
                      <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-ink-600">
                        {dispute.description ||
                          t("admin.serviceReview.disputeNoDescription")}
                      </p>
                      {dispute.resolutionNote && (
                        <p className="mt-2 break-words rounded-xl border border-paper-line bg-paper-subtle px-3 py-2 text-[12.5px] leading-5 text-ink-600">
                          {t("admin.serviceReview.disputeResolutionNote", {
                            note: dispute.resolutionNote,
                          })}
                        </p>
                      )}
                      {dispute.resolvedAt && (
                        <p className="mt-2 text-[12px] text-ink-500">
                          {t("admin.serviceReview.disputeResolved", {
                            date: formatDateTime(dispute.resolvedAt),
                          })}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </>
      )}
    </section>
  );
}
