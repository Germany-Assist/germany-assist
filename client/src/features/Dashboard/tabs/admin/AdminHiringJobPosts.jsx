import React, { useCallback, useEffect, useRef, useState } from "react";
import { Ban, Flag, FlagOff, PauseCircle, Search, FileBarChart } from "lucide-react";
import { useT } from "../../../../i18n";
import {
  getAdminHiringJobPosts,
  getAdminHiringJobPost,
  moderateAdminHiringJobPost,
  getAdminHiringEmployerValueReport,
} from "../../../../api/adminHiringApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  C,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  Select,
  TYPE_SCALE,
  formatDate,
  useSnack,
  errorText,
} from "../../../updatedDashboard/ui";

const STATUS_TONE = {
  draft: "gray",
  active: "green",
  paused: "warn",
  closed: "red",
};

const JOB_POST_STATUSES = ["draft", "active", "paused", "closed"];

/**
 * Admin job post oversight (ADR 0017 §3.2.2, D1). Every job post across all
 * employers with moderation actions — pause, close, flag for review. Admins
 * moderate status only; there is no delete. Row click opens a detail drawer
 * with the full post, the employer summary and attached introductions.
 */
export default function AdminHiringJobPosts() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounceRef = useRef(null);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [flagNote, setFlagNote] = useState("");

  const [valueReport, setValueReport] = useState(null);
  const [valueReportLoading, setValueReportLoading] = useState(false);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (status) params.status = status;
      setData(await getAdminHiringJobPosts(params));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setFlagNote("");
    try {
      setDetail(await getAdminHiringJobPost(id));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const moderate = async (action) => {
    if (!detail) return;
    setModerating(true);
    try {
      const updated = await moderateAdminHiringJobPost(detail.id, {
        action,
        ...(action === "flag" && flagNote.trim() ? { note: flagNote.trim() } : {}),
      });
      showSnack(t(`admin.hiring.jobPosts.moderated.${action}`));
      setDetail((current) => (current ? { ...current, ...updated } : current));
      setFlagNote("");
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setModerating(false);
    }
  };

  const openValueReport = async (employerId) => {
    setValueReportLoading(true);
    try {
      setValueReport(await getAdminHiringEmployerValueReport(employerId));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setValueReportLoading(false);
    }
  };

  const posts = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div>
      {snack}
      <PageHeader
        title={t("admin.hiring.jobPosts.title")}
        subtitle={t("admin.hiring.jobPosts.subtitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card style={{ marginBottom: 16 }}>
        <div
          style={{
            padding: 16,
            display: "grid",
            gap: 12,
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          }}
        >
          <Field label={t("admin.hiring.jobPosts.searchLabel")}>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", top: 11, insetInlineStart: 10, color: C.muted }}
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder={t("admin.hiring.jobPosts.searchPlaceholder")}
                style={{ paddingInlineStart: 32 }}
              />
            </div>
          </Field>
          <Field label={t("admin.hiring.jobPosts.filterStatus")}>
            <Select
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            >
              <option value="">{t("admin.hiring.common.allStatuses")}</option>
              {JOB_POST_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`employer.status.${value}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.hiring.jobPosts.listTitle")}
          subtitle={t("admin.hiring.jobPosts.listHint", { count: meta.total })}
        />
        {loading && !data ? (
          <Loading />
        ) : posts.length === 0 ? (
          <EmptyState
            title={t("admin.hiring.jobPosts.emptyTitle")}
            text={t("admin.hiring.jobPosts.emptyBody")}
          />
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
                <thead>
                  <tr>
                    {[
                      t("admin.hiring.jobPosts.colEmployer"),
                      t("employer.jobPosts.colTitle"),
                      t("employer.jobPosts.colStatus"),
                      t("admin.hiring.jobPosts.colModeration"),
                      t("employer.jobPosts.colIntroductions"),
                      t("employer.jobPosts.colCreated"),
                      t("admin.hiring.common.actions"),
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
                  {posts.map((post) => (
                    <tr key={post.id}>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <div style={{ fontWeight: 600 }}>{post.employer?.companyName || "—"}</div>
                        <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                          {post.employer?.city || ""}
                        </div>
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <button
                          type="button"
                          onClick={() => openDetail(post.id)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: C.blue,
                            fontWeight: 600,
                            cursor: "pointer",
                            textAlign: "left",
                            fontSize: "inherit",
                          }}
                        >
                          {post.title}
                        </button>
                        <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                          {post.professionCategory || post.location || ""}
                        </div>
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <Badge tone={STATUS_TONE[post.status] || "gray"}>
                          {t(`employer.status.${post.status}`)}
                        </Badge>
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        {post.moderatedStatus === "flagged" ? (
                          <Badge tone="warn">{t("admin.hiring.jobPosts.flagged")}</Badge>
                        ) : (
                          <span style={{ color: C.muted }}>—</span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "10px 16px",
                          borderBottom: `1px solid ${C.border}`,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {post.introductionsCount}
                      </td>
                      <td
                        style={{
                          padding: "10px 16px",
                          borderBottom: `1px solid ${C.border}`,
                          color: C.muted,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatDate(post.createdAt)}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <Button variant="secondary" onClick={() => openDetail(post.id)}>
                            {t("admin.common.view")}
                          </Button>
                          {post.employer?.id && (
                            <Button
                              variant="ghost"
                              icon={FileBarChart}
                              onClick={() => openValueReport(post.employer.id)}
                            >
                              {t("admin.hiring.jobPosts.valueReport")}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={meta.page}
              pages={meta.totalPages}
              loading={loading}
              onPrevious={() => setPage((p) => Math.max(1, p - 1))}
              onNext={() => setPage((p) => p + 1)}
            />
          </>
        )}
      </Card>

      {/* Detail drawer (ADR 0017 §3.2.2): full post + employer + introductions + moderation */}
      <Modal
        open={Boolean(detail) || detailLoading}
        title={detail?.title || t("admin.hiring.jobPosts.detailTitle")}
        subtitle={detail?.employer?.companyName}
        onClose={() => setDetail(null)}
        width={720}
      >
        {detailLoading || !detail ? (
          <Loading />
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Badge tone={STATUS_TONE[detail.status] || "gray"}>
                {t(`employer.status.${detail.status}`)}
              </Badge>
              {detail.moderatedStatus === "flagged" && (
                <Badge tone="warn">{t("admin.hiring.jobPosts.flagged")}</Badge>
              )}
              {detail.employmentType && (
                <Badge tone="gray">{t(`admin.hiring.jobPosts.employmentType.${detail.employmentType}`)}</Badge>
              )}
            </div>

            <div style={{ fontSize: TYPE_SCALE.body, color: C.text, whiteSpace: "pre-wrap" }}>
              {detail.description}
            </div>

            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, display: "grid", gap: 4 }}>
              {detail.location && <div>{t("admin.hiring.jobPosts.location")}: {detail.location}</div>}
              {detail.professionCategory && (
                <div>{t("admin.hiring.jobPosts.category")}: {detail.professionCategory}</div>
              )}
              <div>
                {t("admin.hiring.jobPosts.languageRequirements")}: {t("admin.hiring.jobPosts.german")} {detail.germanLevelRequired} · {t("admin.hiring.jobPosts.english")} {detail.englishLevelRequired}
              </div>
              <div>{t("admin.hiring.jobPosts.created")}: {formatDate(detail.createdAt)}</div>
            </div>

            {detail.moderationNote && (
              <div
                style={{
                  border: `1px solid ${C.border}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                  background: C.light,
                  fontSize: TYPE_SCALE.body,
                }}
              >
                <strong>{t("admin.hiring.jobPosts.moderationNote")}:</strong> {detail.moderationNote}
              </div>
            )}

            <div>
              <div style={{ fontWeight: 600, fontSize: TYPE_SCALE.sectionTitle, marginBottom: 6 }}>
                {t("admin.hiring.jobPosts.introductionsTitle")}
              </div>
              {detail.introductions.length === 0 ? (
                <div style={{ color: C.muted, fontSize: TYPE_SCALE.body }}>
                  {t("admin.hiring.jobPosts.noIntroductions")}
                </div>
              ) : (
                <div style={{ display: "grid", gap: 6 }}>
                  {detail.introductions.map((intro) => (
                    <div
                      key={intro.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        alignItems: "center",
                        border: `1px solid ${C.border}`,
                        borderRadius: 10,
                        padding: "8px 12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ fontSize: TYPE_SCALE.body }}>{intro.candidate?.name || "—"}</span>
                      <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Badge tone={STATUS_TONE[intro.status] || "gray"}>
                          {t(`employer.status.${intro.status}`)}
                        </Badge>
                        <span style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                          {formatDate(intro.createdAt)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Moderation actions — status-level only, never delete (D1) */}
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, display: "grid", gap: 8 }}>
              <div style={{ fontWeight: 600, fontSize: TYPE_SCALE.sectionTitle }}>
                {t("admin.hiring.jobPosts.moderationTitle")}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {detail.status !== "closed" && detail.status !== "paused" && (
                  <Button
                    variant="secondary"
                    icon={PauseCircle}
                    loading={moderating}
                    onClick={() => moderate("pause")}
                  >
                    {t("admin.hiring.jobPosts.pause")}
                  </Button>
                )}
                {detail.status !== "closed" && (
                  <Button
                    variant="danger"
                    icon={Ban}
                    loading={moderating}
                    onClick={() => moderate("close")}
                  >
                    {t("admin.hiring.jobPosts.close")}
                  </Button>
                )}
                {detail.moderatedStatus === "flagged" ? (
                  <Button
                    variant="secondary"
                    icon={FlagOff}
                    loading={moderating}
                    onClick={() => moderate("unflag")}
                  >
                    {t("admin.hiring.jobPosts.unflag")}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    icon={Flag}
                    loading={moderating}
                    onClick={() => moderate("flag")}
                  >
                    {t("admin.hiring.jobPosts.flag")}
                  </Button>
                )}
              </div>
              {detail.moderatedStatus !== "flagged" && (
                <Field label={t("admin.hiring.jobPosts.flagNoteLabel")} hint={t("admin.hiring.jobPosts.flagNoteHint")}>
                  <Input
                    value={flagNote}
                    onChange={(e) => setFlagNote(e.target.value)}
                    placeholder={t("admin.hiring.jobPosts.flagNotePlaceholder")}
                  />
                </Field>
              )}
              <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                {t("admin.hiring.jobPosts.moderationHint")}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Employer value report (ADR 0017 §6.2, D6) */}
      <Modal
        open={Boolean(valueReport) || valueReportLoading}
        title={t("admin.hiring.valueReport.title")}
        subtitle={valueReport?.employer?.companyName}
        onClose={() => setValueReport(null)}
        width={560}
      >
        {valueReportLoading || !valueReport ? (
          <Loading />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
              {t("admin.hiring.valueReport.memberSince")}: {formatDate(valueReport.employer.memberSince)}
              {valueReport.employer.city ? ` · ${valueReport.employer.city}` : ""}
              {valueReport.employer.industry ? ` · ${valueReport.employer.industry}` : ""}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: 10,
              }}
            >
              {[
                ["activeJobPosts", valueReport.metrics.activeJobPosts],
                ["candidatesReached", valueReport.metrics.candidatesReached],
                ["totalIntroductions", valueReport.metrics.totalIntroductions],
                ["responseRate", `${valueReport.metrics.responseRate}%`],
                ["conversationsOpened", valueReport.metrics.conversationsOpened],
                ["hires", valueReport.metrics.hires],
              ].map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    border: `1px solid ${C.border}`,
                    borderRadius: 12,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600 }}>
                    {t(`admin.hiring.valueReport.metric.${key}`)}
                  </div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                      fontVariantNumeric: "tabular-nums",
                      color: C.text,
                    }}
                  >
                    {value}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: TYPE_SCALE.body, color: C.muted }}>
              {valueReport.metrics.timeToFirstIntroductionDays === null
                ? t("admin.hiring.valueReport.noIntroductionsYet")
                : t("admin.hiring.valueReport.timeToFirst", {
                    days: valueReport.metrics.timeToFirstIntroductionDays,
                  })}
            </div>
            <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
              {t("admin.hiring.valueReport.hint")}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
