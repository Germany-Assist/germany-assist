import React, { useCallback, useEffect, useState } from "react";
import { Briefcase, Building2, Send, UserCheck, Users } from "lucide-react";
import { useT } from "../../../../i18n";
import { getAdminHiringOverview } from "../../../../api/adminHiringApi";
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
  formatDateTime,
  errorText,
} from "../../../updatedDashboard/ui";

const STATUS_TONE = {
  sent: "warn",
  accepted: "blue",
  declined: "red",
  in_conversation: "blue",
  hired: "green",
  closed: "gray",
};

/**
 * Admin hiring marketplace overview (ADR 0017 §3.2.1, D5/D6). Funnel metrics
 * over every introduction on the platform plus a recent-activity feed — the
 * pricing-evidence surface. Honest empty state for a fresh environment.
 */
export default function AdminHiringOverview() {
  const t = useT();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getAdminHiringOverview());
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return null;

  const { metrics, funnel, recentActivity } = data;
  const hasActivity =
    metrics.totalJobPosts > 0 || funnel.total > 0 || recentActivity.length > 0;

  const funnelSteps = [
    { key: "sent", label: t("employer.status.sent"), count: funnel.sent, tone: "warn" },
    { key: "accepted", label: t("employer.status.accepted"), count: funnel.accepted, tone: "blue" },
    {
      key: "in_conversation",
      label: t("employer.status.in_conversation"),
      count: funnel.inConversation,
      tone: "blue",
    },
    { key: "hired", label: t("employer.status.hired"), count: funnel.hired, tone: "green" },
  ];

  return (
    <div>
      <PageHeader
        title={t("admin.hiring.overview.title")}
        subtitle={t("admin.hiring.overview.subtitle")}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <StatCard
          label={t("admin.hiring.overview.statActiveEmployers")}
          value={String(metrics.activeEmployers)}
          hint={t("admin.hiring.overview.statVerifiedHint", { count: metrics.verifiedEmployers })}
          icon={Building2}
          tone={C.blue}
        />
        <StatCard
          label={t("admin.hiring.overview.statActiveJobPosts")}
          value={String(metrics.activeJobPosts)}
          hint={t("admin.hiring.overview.statTotalHint", { count: metrics.totalJobPosts })}
          icon={Briefcase}
          tone={C.blue}
        />
        <StatCard
          label={t("admin.hiring.overview.statOptedInCandidates")}
          value={String(metrics.optedInCandidates)}
          icon={Users}
          tone={C.green}
        />
        <StatCard
          label={t("admin.hiring.overview.statIntroductions30d")}
          value={String(metrics.introductionsLast30Days)}
          icon={Send}
          tone={C.warn}
        />
        <StatCard
          label={t("admin.hiring.overview.statHires30d")}
          value={String(metrics.hiresLast30Days)}
          icon={UserCheck}
          tone={C.green}
        />
      </div>

      <Card style={{ marginBottom: 16 }}>
        <CardHeader
          title={t("admin.hiring.overview.funnelTitle")}
          subtitle={t("admin.hiring.overview.funnelHint")}
        />
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 10,
            }}
          >
            {funnelSteps.map((step) => (
              <div
                key={step.key}
                style={{
                  border: `1px solid ${C.border}`,
                  borderRadius: 12,
                  padding: "10px 12px",
                  background: C.white,
                }}
              >
                <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600 }}>
                  {step.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    color: C.text,
                  }}
                >
                  {step.count}
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              fontSize: TYPE_SCALE.meta,
              color: C.muted,
            }}
          >
            <Badge tone="blue">
              {t("admin.hiring.overview.funnelAcceptRate", { value: funnel.acceptRate })}
            </Badge>
            <Badge tone="blue">
              {t("admin.hiring.overview.funnelConversationRate", { value: funnel.conversationRate })}
            </Badge>
            <Badge tone="green">
              {t("admin.hiring.overview.funnelHireRate", { value: funnel.hireRate })}
            </Badge>
            <Badge tone="gray">
              {t("admin.hiring.overview.funnelTotal", { count: funnel.total })}
            </Badge>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.hiring.overview.activityTitle")} />
        {!hasActivity ? (
          <EmptyState
            title={t("admin.hiring.overview.emptyTitle")}
            text={t("admin.hiring.overview.emptyBody")}
            action={
              <Button to="/dashboard/employer-invites" variant="primary">
                {t("admin.hiring.overview.emptyCta")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[t("admin.hiring.overview.colActivity"), t("admin.hiring.overview.colDetail"), t("admin.hiring.overview.colDate")].map(
                    (label) => (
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
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((item, index) => (
                  <tr key={`${item.type}-${index}`}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }}>
                      <Badge tone={item.type === "hired" ? "green" : STATUS_TONE[item.status] || "gray"}>
                        {t(`admin.hiring.overview.activity.${item.type}`)}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                      {[item.candidateName, item.companyName, item.jobPostTitle, item.title]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td
                      style={{
                        padding: "10px 16px",
                        borderBottom: `1px solid ${C.border}`,
                        color: C.muted,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatDateTime(item.at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
