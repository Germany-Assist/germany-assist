import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import { getSafetyRiskOverview } from "../../../../api/adminSafetyApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "../../../Dashboard/clientUi";
import {
  MiniBarChart,
  ScoreMeter,
  signalTypeKey,
} from "./adminSafetyShared";

/**
 * Tab 2 (ADR 0013): aggregate risk view — top risky providers/users, signal
 * volume trend, type distribution, cancellation leaderboard and review
 * velocity anomalies.
 */
export default function AdminSafetyRiskDashboard({ onOpenProvider }) {
  const t = useT();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getSafetyRiskOverview();
      setData(result?.data || null);
    } catch (err) {
      setError(err?.response?.data?.message || t("admin.common.couldNotLoad"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState label={t("admin.safety.common.loading")} />;
  }
  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const overview = data || {};
  const topProviders = overview.topProviders || [];
  const topUsers = overview.topUsers || [];
  const volumeTrend = overview.volumeTrend || [];
  const typeDistribution = overview.typeDistribution || [];
  const cancellationLeaderboard = overview.cancellationLeaderboard || [];
  const reviewVelocity = overview.reviewVelocity || [];
  const maxTypeCount = Math.max(
    ...typeDistribution.map((row) => row.count),
    1,
  );

  return (
    <div>
      <PageHeader
        title={t("admin.safety.risk.title")}
        description={t("admin.safety.risk.subtitle")}
        actions={
          <Button variant="secondary" onClick={load} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("admin.common.refresh")}
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("admin.safety.risk.openSignals")}
          value={overview.openCount ?? 0}
          icon={ShieldAlert}
          tone="red"
          hint={t("admin.safety.risk.openSignalsHint")}
        />
        <StatCard
          label={t("admin.safety.risk.flaggedProviders")}
          value={topProviders.length}
          icon={AlertTriangle}
          tone="amber"
          hint={t("admin.safety.risk.flaggedProvidersHint")}
        />
        <StatCard
          label={t("admin.safety.risk.flaggedUsers")}
          value={topUsers.length}
          icon={Users}
          tone="amber"
          hint={t("admin.safety.risk.flaggedUsersHint")}
        />
        <StatCard
          label={t("admin.safety.risk.signals30d")}
          value={volumeTrend.reduce((sum, row) => sum + row.count, 0)}
          icon={Activity}
          tone="sky"
          hint={t("admin.safety.risk.signals30dHint")}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title={t("admin.safety.risk.topProviders")}
            description={t("admin.safety.risk.topProvidersHint")}
          />
          {topProviders.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title={t("admin.safety.risk.noFlaggedProviders")}
            />
          ) : (
            <ul className="divide-y divide-paper-line">
              {topProviders.map((row) => (
                <li key={row.entityId} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProvider?.(row.entityId)}
                        className="truncate text-left text-[14px] font-semibold text-ink-950 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900"
                      >
                        {row.name ||
                          t("admin.safety.risk.providerFallback", {
                            id: row.entityId,
                          })}
                      </button>
                      <p className="mt-0.5 text-[12px] text-ink-500">
                        {t("admin.safety.risk.signalCount", {
                          count: row.signalCount,
                        })}
                      </p>
                    </div>
                    <ScoreMeter
                      score={row.score}
                      label={t("admin.safety.common.riskScore")}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("admin.safety.risk.topUsers")}
            description={t("admin.safety.risk.topUsersHint")}
          />
          {topUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t("admin.safety.risk.noFlaggedUsers")}
            />
          ) : (
            <ul className="divide-y divide-paper-line">
              {topUsers.map((row) => (
                <li key={row.entityId} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink-950">
                        {row.name ||
                          t("admin.safety.risk.userFallback", {
                            id: row.entityId,
                          })}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-ink-500">
                        {row.email ||
                          t("admin.safety.risk.signalCount", {
                            count: row.signalCount,
                          })}
                      </p>
                    </div>
                    <ScoreMeter
                      score={row.score}
                      label={t("admin.safety.common.riskScore")}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("admin.safety.risk.volumeTrend")}
            description={t("admin.safety.risk.volumeTrendHint")}
          />
          <div className="px-5 py-4">
            {volumeTrend.length === 0 ? (
              <p className="text-[13px] text-ink-500">
                {t("admin.safety.risk.noTrendData")}
              </p>
            ) : (
              <MiniBarChart points={volumeTrend} />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t("admin.safety.risk.typeDistribution")}
            description={t("admin.safety.risk.typeDistributionHint")}
          />
          {typeDistribution.length === 0 ? (
            <div className="px-5 py-4">
              <p className="text-[13px] text-ink-500">
                {t("admin.safety.risk.noTrendData")}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-paper-line">
              {typeDistribution.map((row) => (
                <li key={row.signalType} className="px-5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-ink-800">
                      {t(signalTypeKey(row.signalType))}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-ink-100 sm:block">
                        <span
                          className="block h-full rounded-full bg-brand-700/70"
                          style={{
                            width: `${Math.round((row.count / maxTypeCount) * 100)}%`,
                          }}
                        />
                      </span>
                      <Badge tone="slate">{row.count}</Badge>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("admin.safety.risk.cancellationLeaderboard")}
            description={t("admin.safety.risk.cancellationLeaderboardHint")}
          />
          {cancellationLeaderboard.length === 0 ? (
            <div className="px-5 py-4">
              <p className="text-[13px] text-ink-500">
                {t("admin.safety.risk.noCancellationData")}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-paper-line">
              {cancellationLeaderboard.map((row) => (
                <li key={row.entityId} className="px-5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProvider?.(row.entityId)}
                      className="truncate text-left text-[13px] font-medium text-ink-900 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900"
                    >
                      {row.name ||
                        t("admin.safety.risk.providerFallback", {
                          id: row.entityId,
                        })}
                    </button>
                    <span className="text-[12.5px] tabular-nums text-ink-600">
                      {t("admin.safety.risk.cancellationRateLine", {
                        rate: row.rate,
                        cancelled: row.cancelled,
                        total: row.total,
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("admin.safety.risk.reviewVelocity")}
            description={t("admin.safety.risk.reviewVelocityHint")}
          />
          {reviewVelocity.length === 0 ? (
            <div className="px-5 py-4">
              <p className="text-[13px] text-ink-500">
                {t("admin.safety.risk.noReviewVelocityData")}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-paper-line">
              {reviewVelocity.map((row) => (
                <li key={row.entityId} className="px-5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProvider?.(row.entityId)}
                      className="flex min-w-0 items-center gap-2 truncate text-left text-[13px] font-medium text-ink-900 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900"
                    >
                      <Star size={13} aria-hidden="true" />
                      <span className="truncate">
                        {row.name ||
                          t("admin.safety.risk.providerFallback", {
                            id: row.entityId,
                          })}
                      </span>
                    </button>
                    <Badge tone="amber">
                      {t("admin.safety.risk.reviewsIn24h", {
                        count: row.reviews,
                      })}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-4 text-[12px] text-ink-500">
        {t("admin.safety.risk.enforcementNote")}{" "}
        <Link
          to="/dashboard/service-providers"
          className="font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          {t("admin.safety.risk.enforcementLink")}
        </Link>
      </p>
    </div>
  );
}
