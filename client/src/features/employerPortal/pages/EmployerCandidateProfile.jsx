import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, MessageSquare, ShieldCheck, MapPin } from "lucide-react";
import { useT } from "../../../i18n";
import {
  getEmployerCandidate,
  getEmployerJobPosts,
  createEmployerIntroduction,
} from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  C,
  ErrorBox,
  Field,
  Loading,
  Modal,
  PageHeader,
  Select,
  Textarea,
  TYPE_SCALE,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

export default function EmployerCandidateProfile() {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const { snack, showSnack } = useSnack();

  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notAvailable, setNotAvailable] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [jobPosts, setJobPosts] = useState([]);
  const [jobPostId, setJobPostId] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotAvailable(false);
    try {
      setCandidate(await getEmployerCandidate(id));
    } catch (err) {
      if (err?.response?.status === 403 || err?.response?.status === 404) {
        setNotAvailable(true);
      } else {
        setError(errorText(err, t));
      }
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openRequestDialog = async () => {
    setDialogError("");
    setMessage("");
    setJobPostId("");
    setDialogOpen(true);
    try {
      const res = await getEmployerJobPosts();
      setJobPosts((res.data || []).filter((p) => p.status === "active"));
    } catch {
      setJobPosts([]);
    }
  };

  const sendRequest = async () => {
    setSending(true);
    setDialogError("");
    try {
      await createEmployerIntroduction({
        candidateUserId: Number(id),
        jobPostId: jobPostId || null,
        source: "contact_request",
        message,
      });
      setDialogOpen(false);
      showSnack(t("employer.candidateProfile.requestSent"));
    } catch (err) {
      setDialogError(errorText(err, t));
    } finally {
      setSending(false);
    }
  };

  const messageDirect = async () => {
    setSending(true);
    setError("");
    try {
      const res = await createEmployerIntroduction({
        candidateUserId: Number(id),
        source: "direct_message",
        message: "",
      });
      showSnack(t("employer.candidateProfile.requestSent"));
      navigate(res.conversationId ? "/dashboard/messages" : "/dashboard/introductions");
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loading />;

  if (notAvailable) {
    return (
      <div>
        <PageHeader title={t("employer.candidateProfile.notAvailableTitle")} />
        <Card>
          <ErrorBox>{t("employer.candidateProfile.notAvailableBody")}</ErrorBox>
          <div style={{ padding: 16 }}>
            <Button to="/dashboard/candidates" variant="secondary" icon={ArrowLeft}>
              {t("employer.candidateProfile.backToSearch")}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (error && !candidate) return <ErrorBox>{error}</ErrorBox>;
  if (!candidate) return null;

  const facts = [
    [t("employer.candidateProfile.city"), candidate.city],
    [t("employer.candidateProfile.nationality"), candidate.nationality],
    [t("employer.candidateProfile.background"), candidate.background && t(`employer.background.${candidate.background}`)],
    [t("employer.candidateProfile.objective"), candidate.objective && t(`employer.objective.${candidate.objective}`)],
    [t("employer.candidateProfile.readiness"), candidate.readiness && t(`employer.readiness.${candidate.readiness}`)],
  ].filter(([, value]) => Boolean(value));

  return (
    <div>
      {snack}
      <div style={{ marginBottom: 12 }}>
        <Link
          to="/dashboard/candidates"
          style={{ fontSize: TYPE_SCALE.meta, color: C.blue, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {t("employer.candidateProfile.backToSearch")}
        </Link>
      </div>

      <PageHeader
        title={candidate.name}
        subtitle={candidate.headline || candidate.city || ""}
        actions={
          candidate.identityVerified ? (
            <Badge tone="green">
              <ShieldCheck size={12} aria-hidden="true" /> {t("employer.candidates.verified")}
            </Badge>
          ) : null
        }
      />

      {error && <ErrorBox>{error}</ErrorBox>}

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <Card>
          <CardHeader title={t("employer.candidateProfile.languages")} />
          <div style={{ padding: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
            {candidate.germanLevel && (
              <Badge tone="gray">
                {t("employer.candidateProfile.german")}: {t(`employer.level.${candidate.germanLevel}`)}
              </Badge>
            )}
            {candidate.englishLevel && (
              <Badge tone="gray">
                {t("employer.candidateProfile.english")}: {t(`employer.level.${candidate.englishLevel}`)}
              </Badge>
            )}
          </div>
          <CardHeader title={t("employer.candidateProfile.readiness")} />
          <div style={{ padding: 16, display: "grid", gap: 8 }}>
            {facts.map(([label, value]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: TYPE_SCALE.body }}>
                <span style={{ color: C.muted }}>{label}</span>
                <span style={{ color: C.text, fontWeight: 600, textAlign: "right" }}>{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={t("employer.introductions.actions")} />
          <div style={{ padding: 16, display: "grid", gap: 10 }}>
            <Button variant="primary" icon={Send} onClick={openRequestDialog}>
              {t("employer.candidateProfile.sendRequest")}
            </Button>
            <Button variant="secondary" icon={MessageSquare} onClick={messageDirect} loading={sending}>
              {t("employer.candidateProfile.messageDirect")}
            </Button>
            <p style={{ margin: 0, fontSize: TYPE_SCALE.meta, color: C.muted, lineHeight: 1.5 }}>
              {t("employer.candidateProfile.contactNote")}
            </p>
          </div>
        </Card>
      </div>

      <Modal
        open={dialogOpen}
        title={t("employer.candidateProfile.requestDialogTitle")}
        onClose={() => setDialogOpen(false)}
        footer={
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              {t("employer.candidateProfile.cancel")}
            </Button>
            <Button variant="primary" onClick={sendRequest} loading={sending}>
              {sending ? t("employer.candidateProfile.sending") : t("employer.candidateProfile.send")}
            </Button>
          </div>
        }
      >
        <div style={{ display: "grid", gap: 12 }}>
          {dialogError && <ErrorBox>{dialogError}</ErrorBox>}
          <Field label={t("employer.candidateProfile.selectJobPost")}>
            <Select value={jobPostId} onChange={(e) => setJobPostId(e.target.value)}>
              <option value="">{t("employer.candidateProfile.noJobPost")}</option>
              {jobPosts.map((post) => (
                <option key={post.id} value={post.id}>
                  {post.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("employer.candidateProfile.messageLabel")} hint={t("employer.candidateProfile.messagePlaceholder")}>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={1000} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
