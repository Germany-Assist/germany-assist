import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getSafetyProviderRisk } from "../../../../api/adminSafetyApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
  formatDateTime,
} from "../../../Dashboard/clientUi";
import {
  MiniBarChart,
  SEVERITY_TONES,
  ScoreMeter,
  severityKey,
  signalTypeKey,
  statusKey,
  STATUS_TONES,
} from "./adminSafetyShared";

/**
 * Tab 3 (ADR 0013): per-provider deep dive — composite risk score with
 * breakdown, cancellation rate vs platform average, review velocity,
 * chat-to-cancellation correlation, linked accounts and flagged signals.
 *
 * Enforcement (warn/suspend/verification) stays in the existing provider
 * management tools; this panel links there instead of duplicating actions.
 */
export default function AdminSafetyProviderRisk({
  providerId,
  onProviderChange,
}) {
  const t = useT();
  const [inputValue, setInputValue] = useState(providerId ? String(providerId) : "");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setInputValue(providerId ? String(providerId) : "");
  }, [providerId]);

  const load = useCallback(
    async (id) => {
      if (!id) {
        setData(null);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const result = await getSafetyProviderRisk(id);
        setData(result?.data || null);
      } catch (err) {
        setData(null);
        setError(
          err?.response?.data?.message || t("admin.common.couldNotLoad"),
        );
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    load(providerId);
  }, [providerId, load]);

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) onProviderChange?.(trimmed);
  };

  const profile = data;
  const breakdownEntries = Object.entries(
    profile?.riskScore?.breakdown || {},
  ).sort((a, b) => b[1] - a[1]);
  const maxBreakdown = Math.max(...breakdownEntries.map(([, count]) => count), 1);

  return (
    <div>
      <PageHeader
        title={t("admin.safety.provider.title")}
        description={t("admin.safety.provider.subtitle")}
        actions={
          providerId ? (
            <Button
              variant="secondary"
              onClick={() => load(providerId)}
              disabled={loading}
            >
              <RefreshCw size={15} aria-hidden="true" />
              {t("admin.common.refresh")}
            </Button>
          ) : null
        }
      />

      <Card className="mb-4 p-4">
        <form
          onSubmit={submitSearch}
          className="flex flex-wrap items-end gap-3"
        >
          <Field
            label={t("admin.safety.provider.searchLabel")}
            className="min-w-[220px] flex-1"
          >
            <Input
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder={t("admin.safety.provider.searchPlaceholder")}
              inputMode="numeric"
            />
          </Field>
          <Button type="submit" disabled={!inputValue.trim() || loading}>
            <Search size={15} aria-hidden="true" />
            {t("admin.safety.provider.searchAction")}
          </Button>
        </form>
      </Card>

      {loading ? (
        <LoadingState label={t("admin.safety.common.loading")} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load(providerId)} />
      ) : !providerId ? (
        <EmptyState
          icon={Search}
          title={t("admin.safety.provider.emptyTitle")}
          description={t("admin.safety.provider.emptyDescription")}
        />
      ) : !profile ? (
        <EmptyState
          icon={Search}
          title={t("admin.safety.provider.notFoundTitle")}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader
              title={profile.provider.name || t("admin.safety.provider.unnamed")}
              description={profile.provider.email}
              actions={
                <>
                  {profile.provider.isVerified && (
                    <Badge tone="green">
                      <ShieldCheck size={13} aria-hidden="true" />
                      {t("admin.safety.provider.verified")}
                    </Badge>
                  )}
                  <Link
                    to="/dashboard/service-providers"
                    className="inline-flex min-h-9 items-center gap-1 text-[13px] font-medium text-brand-700 underline-offset-2 hover:underline"
                  >
                    {t("admin.safety.provider.manageLink")}
                    <ExternalLink size={13} aria-hidden="true" />
                  </Link>
                </>
              }
            />
            <div className="space-y-4 px-5 py-4">
              {profile.riskScore ? (
                <>
                  <ScoreMeter
                    score={profile.riskScore.score}
                    label={t("admin.safety.provider.compositeScore")}
                  />
                  <p className="text-[12px] text-ink-500">
                    {t("admin.safety.provider.scoreComputedAt", {
                      count: profile.riskScore.signalCount,
                      date: formatDateTime(profile.riskScore.computedAt),
                    })}
                  </p>
                  {breakdownEntries.length > 0 && (
                    <ul className="space-y-2">
                      {breakdownEntries.map(([type, count]) => (
                        <li key={type}>
                          <div className="flex items-center justify-between gap-2 text-[12.5px]">
                            <span className="text-ink-700">
                              {t(signalTypeKey(type))}
                            </span>
                            <span className="tabular-nums text-ink-500">
                              {count}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
                            <div
                              className="h-full rounded-full bg-brand-700/70"
                              style={{
                                width: `${Math.round((count / maxBreakdown) * 100)}%`,
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="text-[13px] text-ink-500">
                  {t("admin.safety.provider.noRiskScore")}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("admin.safety.provider.cancellationTitle")}
              description={t("admin.safety.provider.cancellationHint")}
            />
            <div className="space-y-3 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-ink-600">
                  {t("admin.safety.provider.cancellationProvider")}
                </span>
                <span className="text-[15px] font-semibold tabular-nums text-ink-950">
                  {profile.cancellation.providerRate}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-ink-600">
                  {t("admin.safety.provider.cancellationPlatform")}
                </span>
                <span className="text-[15px] font-semibold tabular-nums text-ink-950">
                  {profile.cancellation.platformRate}%
                </span>
              </div>
              <p className="text-[12px] text-ink-500">
                {t("admin.safety.provider.cancellationCounts", {
                  cancelled: profile.cancellation.cancelled,
                  total: profile.cancellation.total,
                  providerCancelled: profile.cancellation.providerCancelled,
                })}
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("admin.safety.provider.reviewVelocityTitle")}
              description={t("admin.safety.provider.reviewVelocityHint")}
            />
            <div className="px-5 py-4">
              {profile.reviewVelocity.length === 0 ? (
                <p className="text-[13px] text-ink-500">
                  {t("admin.safety.provider.noReviewVelocity")}
                </p>
              ) : (
                <MiniBarChart points={profile.reviewVelocity} />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("admin.safety.provider.chatCancellationsTitle")}
              description={t("admin.safety.provider.chatCancellationsHint")}
            />
            {profile.chatCancellations.length === 0 ? (
              <div className="px-5 py-4">
                <p className="text-[13px] text-ink-500">
                  {t("admin.safety.provider.noChatCancellations")}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-paper-line">
                {profile.chatCancellations.map((row) => (
                  <li key={row.id} className="px-5 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-ink-800">
                        {t("admin.safety.provider.chatCancellationLine", {
                          orderId: row.orderId ?? "—",
                          hours: row.hoursSinceLastMessage ?? "—",
                        })}
                      </span>
                      <span className="text-[12px] text-ink-500">
                        {formatDateTime(row.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title={t("admin.safety.provider.linkedAccountsTitle")}
              description={t("admin.safety.provider.linkedAccountsHint")}
              actions={
                <Users size={16} className="text-ink-400" aria-hidden="true" />
              }
            />
            {profile.linkedAccounts.length === 0 ? (
              <div className="px-5 py-4">
                <p className="text-[13px] text-ink-500">
                  {t("admin.safety.provider.noLinkedAccounts")}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-paper-line">
                {profile.linkedAccounts.map((row) => (
                  <li key={row.signalId} className="px-5 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-ink-800">
                        {t("admin.safety.provider.linkedAccountLine", {
                          userId: row.userId,
                          count: row.accountCount ?? "—",
                        })}
                      </span>
                      <span className="font-mono text-[12px] text-ink-500">
                        {row.sharedKey}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader
              title={t("admin.safety.provider.signalsTitle")}
              description={t("admin.safety.provider.signalsHint")}
            />
            {profile.signals.length === 0 ? (
              <div className="px-5 py-4">
                <p className="text-[13px] text-ink-500">
                  {t("admin.safety.provider.noSignals")}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-paper-line">
                {profile.signals.map((row) => (
                  <li key={row.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-ink-950">
                          {t(signalTypeKey(row.signalType))}
                        </span>
                        <Badge tone={SEVERITY_TONES[row.severity] || "slate"}>
                          {t(severityKey(row.severity))}
                        </Badge>
                        <Badge tone={STATUS_TONES[row.status] || "slate"}>
                          {t(statusKey(row.status))}
                        </Badge>
                      </div>
                      <span className="text-[12px] text-ink-500">
                        {formatDateTime(row.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
