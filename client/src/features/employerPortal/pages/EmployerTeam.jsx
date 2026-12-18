import React, { useCallback, useEffect, useState } from "react";
import { UserPlus, UserX } from "lucide-react";
import { useT } from "../../../i18n";
import { useAuth } from "../../../contexts/AuthContext";
import {
  getEmployerTeam,
  inviteEmployerTeamMember,
  revokeEmployerTeamMember,
} from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
  Card,
  C,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  TYPE_SCALE,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

export default function EmployerTeam() {
  const t = useT();
  const { user } = useAuth();
  const { snack, showSnack } = useSnack();
  const [members, setMembers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const isRoot = user?.role === "employer_root";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getEmployerTeam();
      setMembers(res.data || []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (isRoot) load();
    else setLoading(false);
  }, [load, isRoot]);

  const invite = async () => {
    setSending(true);
    setDialogError("");
    try {
      await inviteEmployerTeamMember({ email });
      setDialogOpen(false);
      setEmail("");
      showSnack(t("employer.team.send"));
      load();
    } catch (err) {
      setDialogError(errorText(err, t));
    } finally {
      setSending(false);
    }
  };

  const revoke = async (member) => {
    if (!window.confirm(t("employer.team.revokeConfirm"))) return;
    try {
      await revokeEmployerTeamMember(member.userId);
      showSnack(t("employer.team.revoke"));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  if (!isRoot) {
    return (
      <div>
        <PageHeader title={t("employer.team.title")} />
        <Card>
          <ErrorBox>{t("employer.team.rootOnly")}</ErrorBox>
        </Card>
      </div>
    );
  }

  if (loading) return <Loading />;

  return (
    <div>
      {snack}
      <PageHeader
        title={t("employer.team.title")}
        subtitle={t("employer.team.subtitle")}
        actions={
          <Button variant="primary" icon={UserPlus} onClick={() => setDialogOpen(true)}>
            {t("employer.team.invite")}
          </Button>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card>
        {!members || members.length === 0 ? (
          <EmptyState
            title={t("employer.team.emptyTitle")}
            text={t("employer.team.emptyBody")}
            action={
              <Button variant="primary" icon={UserPlus} onClick={() => setDialogOpen(true)}>
                {t("employer.team.invite")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[t("employer.team.colName"), t("employer.team.colEmail"), t("employer.team.colRole"), t("employer.team.colStatus"), t("employer.introductions.actions")].map(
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
                {members.map((member) => (
                  <tr key={member.userId}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontWeight: 600 }}>
                      {member.name || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted }}>
                      {member.email}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {t(`employer.team.role.${member.role}`)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={member.isActive ? "green" : "gray"}>
                        {member.isActive ? t("employer.team.active") : t("employer.team.revoked")}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {member.role === "employer_rep" && member.isActive && (
                        <Button variant="danger" icon={UserX} onClick={() => revoke(member)}>
                          {t("employer.team.revoke")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={dialogOpen}
        title={t("employer.team.inviteDialogTitle")}
        onClose={() => setDialogOpen(false)}
        footer={
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              {t("employer.team.cancel")}
            </Button>
            <Button variant="primary" onClick={invite} loading={sending} disabled={!email.trim()}>
              {sending ? t("employer.team.sending") : t("employer.team.send")}
            </Button>
          </div>
        }
      >
        <div style={{ display: "grid", gap: 12 }}>
          {dialogError && <ErrorBox>{dialogError}</ErrorBox>}
          <Field label={t("employer.team.email")} required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              required
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
