import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Copy,
  Link2,
  Clock,
  Wallet,
  Users,
  Package,
} from "lucide-react";
import { useT } from "../../../i18n";
import { useAuth } from "../../../contexts/AuthContext";
import { getAffiliateOverview } from "../../../api/affiliatePortalApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  C,
  EmptyState,
  ErrorBox,
  Loading,
  PageHeader,
  StatCard,
  TYPE_SCALE,
  formatDate,
  money,
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  pending: "warn",
  payable: "blue",
  paid: "green",
  clawed_back: "red",
};

const cents = (value) => money((Number(value) || 0) / 100);

export default function AffiliateOverview() {
  const t = useT();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getAffiliateOverview());
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copyLink = async () => {
    if (!data?.referralUrl) return;
    try {
      await navigator.clipboard.writeText(data.referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (permissions); the input stays selectable.
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return null;

  const rate = `${Math.round(Number(data.profile.commissionRate) * 10000) / 100}%`;
  const minimum = cents(data.stats.payoutMinimumCents);
  const firstName = user?.firstName || user?.email || "";
  const hasReferrals = data.stats.referralCount > 0 || data.recentCommissions.length > 0;
  const progressPct = Math.min(
    100,
    Math.round(
      ((Number(data.stats.pendingBalanceCents) || 0) /
        Math.max(1, Number(data.stats.payoutMinimumCents) || 1)) *
        100,
    ),
  );

  return (
    <div>
      <PageHeader
        title={t("affiliate.overview.title", { name: firstName })}
        subtitle={t("affiliate.overview.subtitle")}
      />

      {/* Referral link — the affiliate's primary tool, above the fold (D4). */}
      <Card style={{ marginBottom: 16 }}>
        <CardHeader
          title={t("affiliate.overview.referralCardTitle")}
          subtitle={t("affiliate.overview.referralCardHint")}
        />
        <div style={{ padding: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            className="ga-input"
            readOnly
            value={data.referralUrl}
            aria-label={t("affiliate.overview.referralCardTitle")}
            onFocus={(e) => e.target.select()}
            style={{ flex: "1 1 260px", minWidth: 0, fontFamily: "var(--font-mono)", fontSize: 13 }}
          />
          <Button onClick={copyLink} icon={copied ? Check : Copy} variant={copied ? "secondary" : "primary"}>
            {copied ? t("affiliate.overview.copied") : t("affiliate.overview.copyLink")}
          </Button>
        </div>
      </Card>

      {/* Stat cards (D4). */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <StatCard
          label={t("affiliate.overview.statPending")}
          value={cents(data.stats.pendingReviewCents)}
          hint={t("affiliate.overview.statPendingHint")}
          icon={Clock}
          tone={C.warn}
        />
        <StatCard
          label={t("affiliate.overview.statPayable")}
          value={cents(data.stats.payableCents)}
          hint={t("affiliate.overview.statPayableHint")}
          icon={Wallet}
          tone={C.blue}
        />
        <StatCard
          label={t("affiliate.overview.statPaid")}
          value={cents(data.stats.paidCents)}
          hint={t("affiliate.overview.statPaidHint")}
          icon={Check}
          tone={C.green}
        />
        <StatCard
          label={t("affiliate.overview.statReferrals")}
          value={String(data.stats.referralCount)}
          icon={Users}
          tone={C.text}
        />
        <StatCard
          label={t("affiliate.overview.statCompletedOrders")}
          value={String(data.stats.completedOrderCount ?? 0)}
          hint={t("affiliate.overview.statCompletedOrdersHint")}
          icon={Package}
          tone={C.text}
        />
      </div>

      {/* Threshold progress — honest upfront communication (D5). */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              flexWrap: "wrap",
              fontSize: TYPE_SCALE.meta,
              fontWeight: 600,
              color: C.text,
              marginBottom: 6,
            }}
          >
            <span>
              {t("affiliate.overview.thresholdProgress", {
                amount: cents(data.stats.pendingBalanceCents),
                minimum,
              })}
            </span>
            <span style={{ color: C.muted }}>{progressPct}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t("affiliate.payouts.thresholdTitle")}
            style={{
              height: 8,
              borderRadius: 99,
              background: C.soft,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: C.green,
                borderRadius: 99,
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <p
            style={{
              margin: "8px 0 0",
              fontSize: TYPE_SCALE.meta,
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            {t("affiliate.overview.thresholdHint", { minimum })}
          </p>
        </div>
      </Card>

      {/* Recent commissions or the empty state (D4). */}
      <Card>
        <CardHeader
          title={t("affiliate.overview.recentTitle")}
          actions={
            hasReferrals ? (
              <Link
                to="/dashboard/commissions"
                style={{ fontSize: TYPE_SCALE.meta, color: C.blue, fontWeight: 600 }}
              >
                {t("affiliate.overview.viewAll")}
              </Link>
            ) : null
          }
        />
        {!hasReferrals ? (
          <EmptyState
            title={t("affiliate.overview.emptyTitle")}
            text={t("affiliate.overview.emptyBody", { rate })}
            action={
              <Button onClick={copyLink} icon={copied ? Check : Copy}>
                {copied ? t("affiliate.overview.copied") : t("affiliate.overview.copyLink")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("affiliate.commissions.colDate"),
                    t("affiliate.commissions.colService"),
                    t("affiliate.commissions.colCommission"),
                    t("affiliate.commissions.colStatus"),
                  ].map((label) => (
                    <th
                      key={label}
                      style={{
                        textAlign: "left",
                        padding: "10px 16px",
                        borderBottom: `1px solid ${C.border}`,
                        fontSize: TYPE_SCALE.meta,
                        color: C.muted,
                        fontWeight: 600,
                      }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recentCommissions.map((row) => (
                  <tr key={row.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(row.date)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {row.serviceTitle || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {cents(row.amountCents)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[row.status] || "gray"}>
                        {t(`affiliate.status.${row.status}`)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {!hasReferrals && (
        <Card style={{ marginTop: 16 }}>
          <CardHeader title={t("affiliate.overview.howItWorks")} />
          <ol style={{ margin: 0, padding: "16px 16px 16px 32px", color: C.text, fontSize: TYPE_SCALE.body, lineHeight: 1.7 }}>
            <li>{t("affiliate.overview.step1")}</li>
            <li>{t("affiliate.overview.step2")}</li>
            <li>{t("affiliate.overview.step3", { rate })}</li>
          </ol>
        </Card>
      )}
    </div>
  );
}
