import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, Users } from "lucide-react";
import { useT } from "../../../i18n";
import { getAffiliateReferrals, getAffiliateOverview } from "../../../api/affiliatePortalApi";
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
  Pagination,
  TYPE_SCALE,
  money,
} from "../../updatedDashboard/ui";

const cents = (value) => money((Number(value) || 0) / 100);

/**
 * Format a date as relative time ("2 days ago", "3 weeks ago").
 * ADR 0018 D1: relative time instead of exact dates — useful for the
 * affiliate, harder to de-anonymize referred clients.
 */
function relativeTime(dateStr, t) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return t("affiliate.referrals.timeToday");
  if (diffDays === 1) return t("affiliate.referrals.timeYesterday");
  if (diffDays < 7) return t("affiliate.referrals.timeDaysAgo", { count: diffDays });
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return t("affiliate.referrals.timeWeeksAgo", { count: diffWeeks });
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return t("affiliate.referrals.timeMonthsAgo", { count: diffMonths });
  const diffYears = Math.floor(diffDays / 365);
  return t("affiliate.referrals.timeYearsAgo", { count: diffYears });
}

export default function AffiliateReferrals() {
  const t = useT();
  const [data, setData] = useState(null);
  const [overview, setOverview] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [referralsData, overviewData] = await Promise.all([
        getAffiliateReferrals({ page, limit: 20 }),
        getAffiliateOverview(),
      ]);
      setData(referralsData);
      setOverview(overviewData);
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const copyLink = async () => {
    if (!overview?.referralUrl) return;
    try {
      await navigator.clipboard.writeText(overview.referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (permissions); the input stays selectable.
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return null;

  const { summary, meta } = data;
  const rows = data.data || [];
  const hasReferrals = summary.totalSignups > 0;

  return (
    <div>
      <PageHeader
        title={t("affiliate.referrals.title")}
        subtitle={t("affiliate.referrals.subtitle")}
      />

      {/* Summary strip — funnel at a glance (ADR 0018 D1). */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Card>
          <div style={{ padding: 16 }}>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
              {t("affiliate.referrals.summarySignups")}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.text, fontVariantNumeric: "tabular-nums" }}>
              {summary.totalSignups}
            </div>
          </div>
        </Card>
        <Card>
          <div style={{ padding: 16 }}>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
              {t("affiliate.referrals.summaryOrders")}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.text, fontVariantNumeric: "tabular-nums" }}>
              {summary.totalOrders}
            </div>
          </div>
        </Card>
        <Card>
          <div style={{ padding: 16 }}>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
              {t("affiliate.referrals.summaryCompleted")}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.text, fontVariantNumeric: "tabular-nums" }}>
              {summary.totalCompletedOrders}
            </div>
          </div>
        </Card>
        <Card>
          <div style={{ padding: 16 }}>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
              {t("affiliate.referrals.summaryConversion")}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.text, fontVariantNumeric: "tabular-nums" }}>
              {summary.conversionRate}%
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t("affiliate.referrals.listTitle")}
          actions={
            hasReferrals ? (
              <span style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                {t("affiliate.referrals.privacyNote")}
              </span>
            ) : null
          }
        />
        {!hasReferrals ? (
          <EmptyState
            title={t("affiliate.referrals.emptyTitle")}
            text={t("affiliate.referrals.emptyBody")}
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
                    t("affiliate.referrals.colSignedUp"),
                    t("affiliate.referrals.colOrders"),
                    t("affiliate.referrals.colCompleted"),
                    t("affiliate.referrals.colCommission"),
                    t("affiliate.referrals.colStatus"),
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
                        whiteSpace: "nowrap",
                      }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  // No client identifier is returned by the API (ADR 0018
                  // §4.1) — the row position is the only stable key.
                  <tr key={index}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {relativeTime(row.signedUpAt, t)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", textAlign: "center" }}>
                      {row.orderCount}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", textAlign: "center" }}>
                      {row.completedOrderCount}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {cents(row.commissionCents)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={row.status === "active" ? "green" : "gray"}>
                        {t(`affiliate.referrals.status.${row.status}`)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && rows.length > 0 && meta.totalPages > 1 && (
          <Pagination
            page={meta.page}
            pages={meta.totalPages}
            onPrevious={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
          />
        )}
      </Card>
    </div>
  );
}
