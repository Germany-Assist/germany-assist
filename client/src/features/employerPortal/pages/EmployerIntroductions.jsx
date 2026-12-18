import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, UserCheck, XCircle } from "lucide-react";
import { useT } from "../../../i18n";
import {
  getEmployerIntroductions,
  updateEmployerIntroduction,
} from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
  Card,
  C,
  EmptyState,
  ErrorBox,
  Loading,
  Modal,
  PageHeader,
  Tabs,
  TYPE_SCALE,
  formatDate,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  sent: "warn",
  accepted: "blue",
  declined: "red",
  in_conversation: "blue",
  hired: "green",
  closed: "gray",
};

const TABS = ["all", "sent", "accepted", "in_conversation", "hired", "declined", "closed"];

export default function EmployerIntroductions() {
  const t = useT();
  const navigate = useNavigate();
  const { snack, showSnack } = useSnack();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [hiredTarget, setHiredTarget] = useState(null);
  const [notesDraft, setNotesDraft] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (tab !== "all") params.status = tab;
      setData(await getEmployerIntroductions(params));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [tab, t]);

  useEffect(() => {
    load();
  }, [load]);

  const transition = async (row, status) => {
    try {
      await updateEmployerIntroduction(row.id, { status });
      showSnack(t(`employer.status.${status}`));
      setHiredTarget(null);
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  // ADR 0015 review M3: an accepted contact request must move to
  // "in_conversation" (which opens the chat thread server-side) before it can
  // be marked hired. Without this the pipeline was unreachable from the UI.
  const openConversation = async (row) => {
    if (row.status === "accepted") {
      try {
        await updateEmployerIntroduction(row.id, { status: "in_conversation" });
        showSnack(t("employer.status.in_conversation"));
        load();
      } catch (err) {
        showSnack(errorText(err, t), "error");
        return; // do not navigate away if the transition failed
      }
    }
    navigate("/dashboard/messages");
  };

  const saveNotes = async (row) => {
    try {
      await updateEmployerIntroduction(row.id, { employerNotes: notesDraft[row.id] ?? row.employerNotes ?? "" });
      showSnack(t("employer.introductions.saveNotes"));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const rows = data?.data || [];

  return (
    <div>
      {snack}
      <PageHeader
        title={t("employer.introductions.title")}
        subtitle={t("employer.introductions.subtitle")}
      />

      <Tabs
        items={TABS.map((value) => ({
          value,
          label: value === "all" ? t("employer.candidates.all") : t(`employer.status.${value}`),
        }))}
        value={tab}
        onChange={setTab}
        ariaLabel={t("employer.introductions.title")}
      />

      {error && <ErrorBox>{error}</ErrorBox>}

      {loading && !data ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            title={t("employer.introductions.emptyTitle")}
            text={t("employer.introductions.emptyBody")}
          />
        </Card>
      ) : (
        <div style={{ display: "grid", gap: 12, opacity: loading ? 0.6 : 1 }}>
          {rows.map((row) => (
            <Card key={row.id} style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: C.text }}>{row.candidate?.name || "—"}</div>
                  <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                    {row.jobPost?.title || "—"} · {formatDate(row.createdAt)}
                  </div>
                  {row.message && (
                    <p style={{ margin: "8px 0 0", fontSize: TYPE_SCALE.body, color: C.text, lineHeight: 1.5 }}>
                      {row.message}
                    </p>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                  <Badge tone={STATUS_TONE[row.status] || "gray"}>{t(`employer.status.${row.status}`)}</Badge>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {row.status === "sent" && (
                      <span style={{ fontSize: TYPE_SCALE.meta, color: C.muted }}>
                        {t("employer.introductions.awaitingResponse")}
                      </span>
                    )}
                    {["accepted", "in_conversation", "hired"].includes(row.status) && (
                      <Button
                        variant={row.status === "accepted" ? "primary" : "secondary"}
                        icon={MessageSquare}
                        onClick={() => openConversation(row)}
                      >
                        {t("employer.introductions.openConversation")}
                      </Button>
                    )}
                    {row.status === "in_conversation" && (
                      <Button variant="primary" icon={UserCheck} onClick={() => setHiredTarget(row)}>
                        {t("employer.introductions.markHired")}
                      </Button>
                    )}
                    {["accepted", "in_conversation", "hired", "declined"].includes(row.status) && (
                      <Button variant="secondary" icon={XCircle} onClick={() => transition(row, "closed")}>
                        {t("employer.introductions.markClosed")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12, borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
                <label
                  htmlFor={`notes-${row.id}`}
                  style={{ fontSize: TYPE_SCALE.meta, fontWeight: 600, color: C.text, display: "block", marginBottom: 4 }}
                >
                  {t("employer.introductions.notes")}
                </label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    id={`notes-${row.id}`}
                    className="ga-input"
                    style={{ flex: "1 1 220px", minWidth: 0 }}
                    placeholder={t("employer.introductions.notesPlaceholder")}
                    value={notesDraft[row.id] ?? row.employerNotes ?? ""}
                    onChange={(e) => setNotesDraft((d) => ({ ...d, [row.id]: e.target.value }))}
                  />
                  <Button variant="secondary" onClick={() => saveNotes(row)}>
                    {t("employer.introductions.saveNotes")}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(hiredTarget)}
        title={t("employer.introductions.hiredConfirmTitle")}
        onClose={() => setHiredTarget(null)}
        footer={
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setHiredTarget(null)}>
              {t("employer.introductions.cancel")}
            </Button>
            <Button variant="primary" onClick={() => transition(hiredTarget, "hired")}>
              {t("employer.introductions.confirm")}
            </Button>
          </div>
        }
      >
        <p style={{ margin: 0, fontSize: TYPE_SCALE.body, color: C.text, lineHeight: 1.6 }}>
          {t("employer.introductions.hiredConfirmBody")}
        </p>
      </Modal>
    </div>
  );
}
