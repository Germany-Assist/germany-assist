import React, { useCallback, useEffect, useState } from "react";
import { useT } from "../../../../i18n";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  getAdminHiringIntroductions,
  getAdminHiringIntroduction,
  addAdminHiringIntroductionNote,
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
  TYPE_SCALE,
  formatDate,
  formatDateTime,
  useSnack,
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

const FUNNEL_STATUSES = ["sent", "accepted", "in_conversation", "hired", "declined", "closed"];

/**
 * Admin introductions pipeline (ADR 0017 §3.2.6, D5/D6). Every introduction
 * across employers with the status funnel, hire events called out, and a
 * detail drawer for dispute resolution. Employer private notes are never
 * returned by the API (ADR 0017 §7.5). Super_admins can annotate a hire —
 * the seed of the future invoicing workflow.
 */
export default function AdminHiringIntroductions() {
  const t = useT();
  const { user } = useAuth();
  const { snack, showSnack } = useSnack();
  const isSuperAdmin = user?.role === "super_admin";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 20 };
      if (status) params.status = status;
      setData(await getAdminHiringIntroductions(params));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [page, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setNote("");
    try {
      const full = await getAdminHiringIntroduction(id);
      setDetail(full);
      setNote(full.adminNote || "");
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const saveNote = async () => {
    if (!detail || !note.trim()) return;
    setSavingNote(true);
    try {
      const updated = await addAdminHiringIntroductionNote(detail.id, note.trim());
      showSnack(t("admin.hiring.introductions.noteSaved"));
      setDetail((current) => (current ? { ...current, ...updated } : current));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSavingNote(false);
    }
  };

  const rows = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };
  const statusCounts = data?.statusCounts || {};

  return (
    <div>
      {snack}
      <PageHeader
        title={t("admin.hiring.introductions.title")}
        subtitle={t("admin.hiring.introductions.subtitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: 16, display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label={t("admin.hiring.introductions.filterAria")}>
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setStatus("");
            }}
            style={{
              border: `1px solid ${status === "" ? C.blue : C.border}`,
              background: status === "" ? C.light : "transparent",
              borderRadius: 999,
              padding: "8px 14px",
              minHeight: 44,
              cursor: "pointer",
              fontSize: TYPE_SCALE.meta,
              fontWeight: 600,
              color: C.text,
            }}
          >
            {t("admin.hiring.common.allStatuses")} ({meta.total})
          </button>
          {FUNNEL_STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setPage(1);
                setStatus(status === value ? "" : value);
              }}
              aria-pressed={status === value}
              style={{
                border: `1px solid ${status === value ? C.blue : C.border}`,
                background: status === value ? C.light : "transparent",
                borderRadius: 999,
                padding: "8px 14px",
                minHeight: 44,
                cursor: "pointer",
                fontSize: TYPE_SCALE.meta,
                fontWeight: 600,
                color: C.text,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              {t(`employer.status.${value}`)}
              <span style={{ fontVariantNumeric: "tabular-nums", color: C.muted }}>
                {statusCounts[value] || 0}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.hiring.introductions.listTitle")}
          subtitle={t("admin.hiring.introductions.listHint", { count: meta.total })}
        />
        {loading && !data ? (
          <Loading />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t("admin.hiring.introductions.emptyTitle")}
            text={t("admin.hiring.introductions.emptyBody")}
          />
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
                <thead>
                  <tr>
                    {[
                      t("employer.introductions.candidate"),
                      t("admin.hiring.introductions.colEmployer"),
                      t("employer.introductions.jobPost"),
                      t("admin.hiring.introductions.colSource"),
                      t("employer.jobPosts.colStatus"),
                      t("employer.introductions.date"),
                      t("employer.introductions.lastActivity"),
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
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontWeight: 600 }}>
                        {row.candidate?.name || "—"}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        {row.employer?.companyName || "—"}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                        {row.jobPost?.title || "—"}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                        {t(`admin.hiring.introductions.source.${row.source}`)}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <Badge tone={STATUS_TONE[row.status] || "gray"}>
                          {t(`employer.status.${row.status}`)}
                        </Badge>
                        {row.adminNote && (
                          <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, marginTop: 4 }}>
                            {t("admin.hiring.introductions.hasNote")}
                          </div>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "10px 16px",
                          borderBottom: `1px solid ${C.border}`,
                          color: C.muted,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatDate(row.createdAt)}
                      </td>
                      <td
                        style={{
                          padding: "10px 16px",
                          borderBottom: `1px solid ${C.border}`,
                          color: C.muted,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatDate(row.updatedAt)}
                      </td>
                      <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                        <Button variant="secondary" onClick={() => openDetail(row.id)}>
                          {t("admin.common.view")}
                        </Button>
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

      {/* Detail drawer: full record (minus employer private notes) + hire note */}
      <Modal
        open={Boolean(detail) || detailLoading}
        title={t("admin.hiring.introductions.detailTitle")}
        subtitle={
          detail ? `${detail.candidate?.name || "—"} · ${detail.employer?.companyName || "—"}` : undefined
        }
        onClose={() => setDetail(null)}
        width={640}
      >
        {detailLoading || !detail ? (
          <Loading />
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Badge tone={STATUS_TONE[detail.status] || "gray"}>
                {t(`employer.status.${detail.status}`)}
              </Badge>
              <Badge tone="gray">{t(`admin.hiring.introductions.source.${detail.source}`)}</Badge>
              {detail.feeStatus && detail.feeStatus !== "none" && (
                <Badge tone="blue">{t(`admin.hiring.introductions.feeStatus.${detail.feeStatus}`)}</Badge>
              )}
            </div>

            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 10,
                margin: 0,
              }}
            >
              {[
                [t("employer.introductions.candidate"), detail.candidate?.name],
                [t("admin.hiring.introductions.colEmployer"), detail.employer?.companyName],
                [t("employer.introductions.jobPost"), detail.jobPost?.title],
                [t("employer.introductions.date"), formatDateTime(detail.createdAt)],
                [t("employer.introductions.lastActivity"), formatDateTime(detail.updatedAt)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt style={{ fontSize: TYPE_SCALE.meta, color: C.muted, fontWeight: 600 }}>{label}</dt>
                  <dd style={{ margin: 0, fontSize: TYPE_SCALE.body, color: C.text }}>{value || "—"}</dd>
                </div>
              ))}
            </dl>

            {detail.message && (
              <div>
                <div style={{ fontWeight: 600, fontSize: TYPE_SCALE.sectionTitle, marginBottom: 4 }}>
                  {t("admin.hiring.introductions.messageTitle")}
                </div>
                <div
                  style={{
                    border: `1px solid ${C.border}`,
                    borderRadius: 10,
                    padding: "10px 12px",
                    fontSize: TYPE_SCALE.body,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {detail.message}
                </div>
              </div>
            )}

            <p style={{ fontSize: TYPE_SCALE.meta, color: C.muted, margin: 0 }}>
              {t("admin.hiring.introductions.privacyNote")}
            </p>

            {isSuperAdmin && (
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, display: "grid", gap: 8 }}>
                <Field
                  label={t("admin.hiring.introductions.noteLabel")}
                  hint={t("admin.hiring.introductions.noteHint")}
                >
                  <Input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("admin.hiring.introductions.notePlaceholder")}
                  />
                </Field>
                <div>
                  <Button
                    variant="primary"
                    loading={savingNote}
                    disabled={!note.trim()}
                    onClick={saveNote}
                  >
                    {t("admin.hiring.introductions.saveNote")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
