import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, MailPlus, RotateCcw, UserX } from "lucide-react";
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

/**
 * Admin employer-invite management (ADR 0015 §5.1). Admins and super admins
 * generate the invitation-only employer signup links, and can revoke or resend
 * pending invites. The raw token is shown once on create/resend.
 */
export default function AdminEmployerInvites() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [invites, setInvites] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [lastLink, setLastLink] = useState("");
  const [copied, setCopied] = useState(false);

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
    try {
      const res = await createAdminEmployerInvite({ email, companyName });
      setLastLink(res.signupUrl || "");
      setEmail("");
      setCompanyName("");
      showSnack(t("admin.employerInvites.inviteCreated"));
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

  return (
    <div>
      {snack}
      <PageHeader
        title={t("admin.employerInvites.title")}
        subtitle={t("admin.employerInvites.subtitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card style={{ marginBottom: 16 }}>
        <CardHeader
          title={t("admin.employerInvites.createTitle")}
          subtitle={t("admin.employerInvites.createHint")}
        />
        <form onSubmit={create} style={{ padding: 16, display: "grid", gap: 12 }}>
          {createError && <ErrorBox>{createError}</ErrorBox>}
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
          <div>
            <Button type="submit" variant="primary" icon={MailPlus} loading={creating}>
              {creating ? t("admin.employerInvites.creating") : t("admin.employerInvites.create")}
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
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>{invite.companyName}</td>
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
