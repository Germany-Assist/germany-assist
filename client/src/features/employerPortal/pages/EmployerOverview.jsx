import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Send, MessagesSquare, UserCheck } from "lucide-react";
import { useT } from "../../../i18n";
import { useAuth } from "../../../contexts/AuthContext";
import { getEmployerOverview } from "../../../api/employerPortalApi";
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
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  sent: "warn",
  accepted: "blue",
  declined: "red",
  in_conversation: "blue",
  hired: "green",
  closed: "gray",
};

export default function EmployerOverview() {
  const t = useT();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getEmployerOverview());
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return null;

  const firstName = user?.firstName || data.profile.companyName || "";
  const hasActivity = data.stats.totalIntroductions > 0 || data.stats.totalJobPosts > 0;

  return (
    <div>
      <PageHeader
        title={t("employer.overview.title", { name: firstName })}
        subtitle={t("employer.overview.subtitle")}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <StatCard
          label={t("employer.overview.statActiveJobs")}
          value={String(data.stats.activeJobPosts)}
          icon={Briefcase}
          tone={C.blue}
        />
        <StatCard
          label={t("employer.overview.statIntroductionsSent")}
          value={String(data.stats.introductionsSent)}
          icon={Send}
          tone={C.warn}
        />
        <StatCard
          label={t("employer.overview.statInConversation")}
          value={String(data.stats.inConversation)}
          icon={MessagesSquare}
          tone={C.blue}
        />
        <StatCard
          label={t("employer.overview.statHired")}
          value={String(data.stats.hired)}
          icon={UserCheck}
          tone={C.green}
        />
      </div>

      <Card style={{ marginBottom: 16 }}>
        <CardHeader title={t("employer.overview.quickActions")} />
        <div style={{ padding: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button to="/dashboard/job-posts/new" variant="primary" icon={Briefcase}>
            {t("employer.overview.postJob")}
          </Button>
          <Button to="/dashboard/candidates" variant="secondary">
            {t("employer.overview.searchCandidates")}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t("employer.overview.recentTitle")}
          actions={
            hasActivity ? (
              <Link
                to="/dashboard/introductions"
                style={{ fontSize: TYPE_SCALE.meta, color: C.blue, fontWeight: 600 }}
              >
                {t("employer.overview.viewAll")}
              </Link>
            ) : null
          }
        />
        {!hasActivity ? (
          <EmptyState
            title={t("employer.overview.emptyTitle")}
            text={t("employer.overview.emptyBody")}
            action={
              <Button to="/dashboard/job-posts/new" variant="primary">
                {t("employer.overview.emptyCta")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("employer.introductions.candidate"),
                    t("employer.introductions.jobPost"),
                    t("employer.introductions.date"),
                    t("employer.jobPosts.colStatus"),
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
                {data.recentIntroductions.map((row) => (
                  <tr key={row.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {row.candidate?.name || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                      {row.jobPost?.title || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(row.createdAt)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[row.status] || "gray"}>
                        {t(`employer.status.${row.status}`)}
                      </Badge>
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
