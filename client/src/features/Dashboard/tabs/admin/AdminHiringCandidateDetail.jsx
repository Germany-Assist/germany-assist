import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useT } from "../../../../i18n";
import { getAdminHiringCandidate } from "../../../../api/adminHiringApi";
import {
  Avatar,
  Badge,
  Card,
  CardHeader,
  C,
  EmptyState,
  ErrorBox,
  Loading,
  PageHeader,
  TYPE_SCALE,
  formatDate,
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
 * Candidate 360° (ADR 0017 §3.2.5, D4). The same minimised profile DTO
 * employers see plus every introduction involving this candidate — the trust
 * & safety view ("who has contacted this person, and what happened"). Phase 1
 * is read-only oversight; every open is audit-logged server-side.
 */
export default function AdminHiringCandidateDetail() {
  const t = useT();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getAdminHiringCandidate(id));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <div>
        <PageHeader title={t("admin.hiring.candidateDetail.title")} />
        <ErrorBox>{error}</ErrorBox>
        <div style={{ marginTop: 12 }}>
          <Link to="/dashboard/hiring/candidates" style={{ color: C.blue, fontWeight: 600, fontSize: TYPE_SCALE.body, display: "inline-flex", alignItems: "center", minHeight: 44, gap: 6 }}>
            <ArrowLeft size={14} aria-hidden="true" /> {t("admin.hiring.candidateDetail.backToSearch")}
          </Link>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { candidate, introductions } = data;

  const facts = [
    [t("admin.hiring.candidateDetail.factBackground"), candidate.background ? t(`employer.background.${candidate.background}`) : null],
    [t("admin.hiring.candidateDetail.factObjective"), candidate.objective ? t(`employer.objective.${candidate.objective}`) : null],
    [t("admin.hiring.candidateDetail.factReadiness"), candidate.readiness ? t(`employer.readiness.${candidate.readiness}`) : null],
    [t("admin.hiring.candidateDetail.factGerman"), candidate.germanLevel ? t(`employer.level.${candidate.germanLevel}`) : null],
    [t("admin.hiring.candidateDetail.factEnglish"), candidate.englishLevel ? t(`employer.level.${candidate.englishLevel}`) : null],
    [t("admin.hiring.candidateDetail.factCity"), candidate.city],
    [t("admin.hiring.candidateDetail.factNationality"), candidate.nationality],
    [t("admin.hiring.candidateDetail.factResidence"), candidate.countryOfResidence],
    [t("admin.hiring.candidateDetail.factOptedInSince"), candidate.openToWorkSince ? formatDate(candidate.openToWorkSince) : null],
  ].filter(([, value]) => value);

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <Link
          to="/dashboard/hiring/candidates"
          style={{ color: C.blue, fontWeight: 600, fontSize: TYPE_SCALE.meta, display: "inline-flex", alignItems: "center", minHeight: 44, gap: 6 }}
        >
          <ArrowLeft size={14} aria-hidden="true" /> {t("admin.hiring.candidateDetail.backToSearch")}
        </Link>
      </div>
      <PageHeader
        title={candidate.name || t("admin.hiring.candidateDetail.title")}
        subtitle={candidate.headline || ""}
      />

      <Card style={{ marginBottom: 16 }}>
        <CardHeader title={t("admin.hiring.candidateDetail.profileTitle")} />
        <div style={{ padding: 16, display: "grid", gap: 14 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <Avatar src={candidate.photo} name={candidate.name || ""} size={56} />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {candidate.identityVerified && (
                <Badge tone="green">
                  <ShieldCheck size={11} aria-hidden="true" /> {t("employer.candidates.verified")}
                </Badge>
              )}
              {candidate.readiness && (
                <Badge tone="blue">{t(`employer.readiness.${candidate.readiness}`)}</Badge>
              )}
            </div>
          </div>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 10,
              margin: 0,
            }}
          >
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600 }}>{label}</dt>
                <dd style={{ margin: 0, fontSize: TYPE_SCALE.body, color: C.text }}>{value}</dd>
              </div>
            ))}
          </dl>
          <p style={{ fontSize: TYPE_SCALE.meta, color: C.muted, margin: 0 }}>
            {t("admin.hiring.candidateDetail.minimisationNote")}
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.hiring.candidateDetail.introductionsTitle")}
          subtitle={t("admin.hiring.candidateDetail.introductionsHint")}
        />
        {introductions.length === 0 ? (
          <EmptyState
            title={t("admin.hiring.candidateDetail.noIntroductionsTitle")}
            text={t("admin.hiring.candidateDetail.noIntroductionsBody")}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("admin.hiring.candidateDetail.colEmployer"),
                    t("employer.introductions.jobPost"),
                    t("admin.hiring.candidateDetail.colSource"),
                    t("employer.jobPosts.colStatus"),
                    t("employer.introductions.date"),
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
                {introductions.map((intro) => (
                  <tr key={intro.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {intro.employer?.companyName || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                      {intro.jobPost?.title || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                      {t(`admin.hiring.introductions.source.${intro.source}`)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[intro.status] || "gray"}>
                        {t(`employer.status.${intro.status}`)}
                      </Badge>
                    </td>
                    <td
                      style={{
                        padding: "10px 16px",
                        borderBottom: `1px solid ${C.border}`,
                        color: C.muted,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatDate(intro.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p style={{ fontSize: TYPE_SCALE.meta, color: C.muted, marginTop: 12 }}>
        {t("admin.hiring.candidateDetail.auditNote")}
      </p>
    </div>
  );
}
