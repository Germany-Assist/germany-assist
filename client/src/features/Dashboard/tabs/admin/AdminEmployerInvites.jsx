import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, MailPlus, RotateCcw, UserX, Users } from "lucide-react";
import { useT } from "../../../../i18n";
import {
  createAdminEmployerInvite,
  getAdminEmployerInvites,
  resendAdminEmployerInvite,
  revokeAdminEmployerInvite,
} from "../../../../api/employerPortalApi";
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
  PageHeader,
  Textarea,
  TYPE_SCALE,
  formatDate,
  useSnack,
  errorText,
} from "../../../updatedDashboard/ui";

const STATUS_TONE = {
  pending: "warn",
  accepted: "green",
  revoked: "red",
  expired: "gray",
};

const FUNNEL_STATUSES = ["pending", "accepted", "revoked", "expired"];

/**
 * Admin employer invite centre (ADR 0015 §5.1, extended by ADR 0017 D3).
 * Admins and super admins generate the invitation-only employer signup links,
 * invite in bulk with a personalised note, and can revoke or resend pending
 * invites. The raw token is shown once on create/resend. The auto-verify
 * toggle implements ADR 0016 D1 (landed together with ADR 0017): an admin
 * invite counts as verification when left on.
 */
export default function AdminEmployerInvites() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [invites, setInvites] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mode, setMode] = useState("single"); // "single" | "bulk"
  const [email, setEmail] = useState("");
  const [bulkEmails, setBulkEmails] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [personalisedMessage, setPersonalisedMessage] = useState("");
  const [autoVerify, setAutoVerify] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [lastLink, setLastLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [bulkResults, setBulkResults] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminEmployerInvites();
      setInvites(res.data || []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    setLastLink("");
    setBulkResults(null);
    try {
      if (mode === "bulk") {
        const emails = bulkEmails
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        const res = await createAdminEmployerInvite({
          emails,
          companyName,
          personalisedMessage: personalisedMessage.trim() || null,
          autoVerify,
        });
        setBulkResults(res.results || []);
        const createdCount = (res.results || []).filter((r) => r.status === "created").length;
        showSnack(t("admin.employerInvites.bulkDone", { count: createdCount }));
        setBulkEmails("");
      } else {
        const res = await createAdminEmployerInvite({
          email,
          companyName,
          personalisedMessage: personalisedMessage.trim() || null,
          autoVerify,
        });
        setLastLink(res.signupUrl || "");
        setEmail("");
        showSnack(t("admin.employerInvites.inviteCreated"));
      }
      setCompanyName("");
      setPersonalisedMessage("");
      load();
    } catch (err) {
      setCreateError(errorText(err, t));
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async () => {
    if (!lastLink) return;
    try {
      await navigator.clipboard.writeText(lastLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable; the input stays selectable.
    }
  };

  const revoke = async (invite) => {
    try {
      await revokeAdminEmployerInvite(invite.id);
      showSnack(t("admin.employerInvites.inviteRevoked"));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const resend = async (invite) => {
    try {
      const res = await resendAdminEmployerInvite(invite.id);
      setLastLink(res.signupUrl || "");
      showSnack(t("admin.employerInvites.inviteResent"));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  if (loading) return <Loading />;

  const statusCounts = (invites || []).reduce((acc, invite) => {
    acc[invite.status] = (acc[invite.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      {snack}
      <PageHeader
        title={t("admin.employerInvites.title")}
        subtitle={t("admin.employerInvites.subtitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      {/* Status funnel chips (ADR 0017 D3) */}
      {invites && invites.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ padding: 16, display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label={t("admin.employerInvites.funnelAria")}>
            {FUNNEL_STATUSES.map((value) => (
              <Badge key={value} tone={STATUS_TONE[value] || "gray"}>
                {t(`admin.employerInvites.status.${value}`)} · {statusCounts[value] || 0}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      <Card style={{ marginBottom: 16 }}>
        <CardHeader
          title={t("admin.employerInvites.createTitle")}
          subtitle={t("admin.employerInvites.createHint")}
        />
        <form onSubmit={create} style={{ padding: 16, display: "grid", gap: 12 }}>
          {createError && <ErrorBox>{createError}</ErrorBox>}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label={t("admin.employerInvites.modeAria")}>
            <Button
              type="button"
              variant={mode === "single" ? "primary" : "secondary"}
              icon={MailPlus}
              onClick={() => setMode("single")}
              aria-pressed={mode === "single"}
            >
              {t("admin.employerInvites.modeSingle")}
            </Button>
            <Button
              type="button"
              variant={mode === "bulk" ? "primary" : "secondary"}
              icon={Users}
              onClick={() => setMode("bulk")}
              aria-pressed={mode === "bulk"}
            >
              {t("admin.employerInvites.modeBulk")}
            </Button>
          </div>

          {mode === "single" ? (
            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <Field label={t("admin.employerInvites.email")} required>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@company.com"
                />
              </Field>
              <Field label={t("admin.employerInvites.companyName")} required>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  maxLength={200}
                />
              </Field>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              <Field label={t("admin.employerInvites.bulkEmails")} hint={t("admin.employerInvites.bulkEmailsHint")} required>
                <Textarea
                  value={bulkEmails}
                  onChange={(e) => setBulkEmails(e.target.value)}
                  required
                  rows={5}
                  placeholder={t("admin.employerInvites.bulkEmailsPlaceholder")}
                />
              </Field>
              <Field label={t("admin.employerInvites.companyName")} required>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  maxLength={200}
                />
              </Field>
            </div>
          )}

          <Field label={t("admin.employerInvites.personalisedMessage")} hint={t("admin.employerInvites.personalisedMessageHint")}>
            <Textarea
              value={personalisedMessage}
              onChange={(e) => setPersonalisedMessage(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder={t("admin.employerInvites.personalisedMessagePlaceholder")}
            />
          </Field>

          <label
            style={{
              display: "flex",
              gap: 10,
              fontSize: TYPE_SCALE.body,
              color: C.text,
              cursor: "pointer",
              minHeight: 44,
              alignItems: "center",
            }}
          >
            <input
              type="checkbox"
              checked={autoVerify}
              onChange={(e) => setAutoVerify(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: C.blue }}
            />
            <span>
              {t("admin.employerInvites.autoVerify")}
              <span style={{ display: "block", fontSize: TYPE_SCALE.meta, color: C.muted }}>
                {t("admin.employerInvites.autoVerifyHint")}
              </span>
            </span>
          </label>

          <div>
            <Button type="submit" variant="primary" icon={MailPlus} loading={creating}>
              {creating
                ? t("admin.employerInvites.creating")
                : mode === "bulk"
                  ? t("admin.employerInvites.createBulk")
                  : t("admin.employerInvites.create")}
            </Button>
          </div>

          {lastLink && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input
                className="ga-input"
                readOnly
                value={lastLink}
                aria-label={t("admin.employerInvites.signupLink")}
                onFocus={(e) => e.target.select()}
                style={{ flex: "1 1 260px", minWidth: 0, fontFamily: "var(--font-mono)", fontSize: 13 }}
              />
              <Button onClick={copyLink} icon={copied ? Check : Copy} variant="secondary">
                {copied ? t("admin.employerInvites.copied") : t("admin.employerInvites.copyLink")}
              </Button>
            </div>
          )}

          {bulkResults && (
            <div style={{ display: "grid", gap: 6 }} role="status">
              <div style={{ fontWeight: 600, fontSize: TYPE_SCALE.sectionTitle }}>
                {t("admin.employerInvites.bulkResultsTitle")}
              </div>
              {bulkResults.map((result) => (
                <div
                  key={result.email}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                    border: `1px solid ${C.border}`,
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontSize: TYPE_SCALE.body,
                  }}
                >
                  <span style={{ fontWeight: 600, wordBreak: "break-all" }}>{result.email}</span>
                  <Badge
                    tone={
                      result.status === "created"
                        ? "green"
                        : result.status === "skipped-duplicate"
                          ? "warn"
                          : "red"
                    }
                  >
                    {t(`admin.employerInvites.bulkStatus.${result.status}`)}
                  </Badge>
                  {result.reason && (
                    <span style={{ color: C.muted, fontSize: TYPE_SCALE.meta }}>{result.reason}</span>
                  )}
                  {result.signupUrl && (
                    <input
                      className="ga-input"
                      readOnly
                      value={result.signupUrl}
                      aria-label={`${t("admin.employerInvites.signupLink")} ${result.email}`}
                      onFocus={(e) => e.target.select()}
                      style={{ flex: "1 1 220px", minWidth: 0, fontFamily: "var(--font-mono)", fontSize: 12 }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </form>
      </Card>

      <Card>
        <CardHeader title={t("admin.employerInvites.listTitle")} />
        {!invites || invites.length === 0 ? (
          <EmptyState
            title={t("admin.employerInvites.emptyTitle")}
            text={t("admin.employerInvites.emptyBody")}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[t("admin.employerInvites.email"), t("admin.employerInvites.companyName"), t("admin.employerInvites.status"), t("admin.employerInvites.created"), t("employer.introductions.actions")].map(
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
                {invites.map((invite) => (
                  <tr key={invite.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>{invite.email}</td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {invite.companyName}
                      {invite.personalisedMessage && (
                        <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {invite.personalisedMessage}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[invite.status] || "gray"}>
                        {t(`admin.employerInvites.status.${invite.status}`)}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(invite.createdAt)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {invite.status === "pending" && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <Button variant="secondary" icon={RotateCcw} onClick={() => resend(invite)}>
                            {t("admin.employerInvites.resend")}
                          </Button>
                          <Button variant="danger" icon={UserX} onClick={() => revoke(invite)}>
                            {t("admin.employerInvites.revoke")}
                          </Button>
                        </div>
                      )}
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
