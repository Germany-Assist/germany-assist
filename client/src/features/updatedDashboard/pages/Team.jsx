import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  KeyRound,
  RefreshCw,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import { providerFlags } from "../../../utils/providerAccess";
import {
  getProviderTeam,
  regenerateTeamInvite,
  removeTeamMember,
  revokeTeamInvite,
  sendTeamInvite,
  updateTeamMemberAccess,
} from "../../../api/providerTeamApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  Tabs,
  errorText,
  formatDate,
  useSnack,
  C,
} from "../ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITE_PAGE_SIZE = 20;

const inviteStatus = (status) => {
  switch (status) {
    case "pending":
      return { key: "provider.team.statusPending", tone: "warn" };
    case "accepted":
      return { key: "provider.team.statusAccepted", tone: "green" };
    case "revoked":
      return { key: "provider.team.statusRevoked", tone: "red" };
    case "expired":
      return { key: "provider.team.statusExpired", tone: "gray" };
    default:
      return { key: status, tone: "gray" };
  }
};

function AccessChoice({ value, checked, onChange, title, text, icon: Icon }) {
  const active = value === checked;
  return (
    <label
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        padding: "12px",
        borderRadius: "10px",
        border: `1px solid ${active ? C.blue : C.border}`,
        background: active ? C.light : "rgb(var(--paper))",
        cursor: "pointer",
      }}
    >
      <input
        type="radio"
        name="team-access-level"
        value={value}
        checked={active}
        onChange={() => onChange(value)}
        style={{ marginTop: "3px", accentColor: C.blue }}
      />
      <span style={{ minWidth: 0, flex: 1 }}>
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12.5px",
            fontWeight: 600,
            color: C.text,
          }}
        >
          {Icon && <Icon size={14} aria-hidden="true" />}
          {title}
        </span>
        <span
          style={{
            display: "block",
            marginTop: "3px",
            fontSize: "11.5px",
            color: C.muted,
            lineHeight: 1.5,
          }}
        >
          {text}
        </span>
      </span>
    </label>
  );
}

export default function Team() {
  const t = useT();
  const { profile } = useProfile();
  const { snack, showSnack } = useSnack();
  const flags = providerFlags(profile);
  const canManageTeam = flags.canInviteTeam;
  const isOwner = flags.isOwner;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [tab, setTab] = useState("members");
  const [page, setPage] = useState(1);
  const loadRef = useRef(0);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteAccess, setInviteAccess] = useState("operations");
  const [inviteError, setInviteError] = useState("");
  const [inviting, setInviting] = useState(false);

  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [confirmError, setConfirmError] = useState("");
  const [confirmWorking, setConfirmWorking] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState(null);

  const load = useCallback(async () => {
    if (!canManageTeam) {
      setLoading(false);
      return;
    }
    const requestId = ++loadRef.current;
    setLoading(true);
    setError("");
    try {
      const response = await getProviderTeam({
        page,
        limit: INVITE_PAGE_SIZE,
      });
      if (requestId !== loadRef.current) return;
      setData(response);
      const totalPages = response?.meta?.totalPages || 1;
      if (page > totalPages) setPage(totalPages);
    } catch (err) {
      if (requestId !== loadRef.current) return;
      setError(errorText(err, t));
    } finally {
      if (requestId === loadRef.current) setLoading(false);
    }
  }, [canManageTeam, page, t]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canManageTeam) {
    const blockedTitle = isOwner
      ? t("provider.team.freelancerTitle")
      : t("provider.team.ownerOnlyTitle");
    const blockedText = isOwner
      ? t("provider.team.freelancerText")
      : t("provider.team.ownerOnlyText");
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <PageHeader
          title={t("provider.nav.team")}
          subtitle={t("provider.team.subtitle")}
        />
        <Card>
          <EmptyState
            title={blockedTitle}
            text={blockedText}
            action={
              isOwner ? (
                <Button to="/dashboard/profile" variant="secondary">
                  {t("provider.nav.profile")}
                </Button>
              ) : (
                <Button to="/dashboard" variant="secondary">
                  {t("provider.team.backToDashboard")}
                </Button>
              )
            }
          />
        </Card>
      </div>
    );
  }

  const accessLabel = (accessLevel) =>
    accessLevel === "operations_finance"
      ? t("provider.team.accessFinanceShort")
      : t("provider.team.accessOperationsShort");

  const openInvite = () => {
    setInviteEmail("");
    setInviteAccess("operations");
    setInviteError("");
    setInviteOpen(true);
  };

  const submitInvite = async (event) => {
    event?.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email) {
      setInviteError(t("provider.team.emailRequired"));
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setInviteError(t("provider.team.emailInvalid"));
      return;
    }
    setInviting(true);
    setInviteError("");
    try {
      const response = await sendTeamInvite({
        email,
        accessLevel: inviteAccess,
      });
      const invite = response?.data || response;
      const link = invite?.link || response?.link || "";
      setInviteOpen(false);
      setCopied(false);
      setResult({
        email: invite?.email || email,
        accessLevel: invite?.accessLevel || inviteAccess,
        link,
      });
      showSnack(t("provider.team.inviteSentToast", { email }));
      setPage(1);
      load();
    } catch (err) {
      setInviteError(errorText(err, t));
    } finally {
      setInviting(false);
    }
  };

  const copyLink = async (link) => {
    if (!link) return;
    const fallbackCopy = () => {
      const area = document.createElement("textarea");
      area.value = link;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      if (!ok) throw new Error("copy failed");
    };
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        fallbackCopy();
      }
      setCopied(true);
      showSnack(t("provider.team.linkCopied"));
    } catch {
      try {
        fallbackCopy();
        setCopied(true);
        showSnack(t("provider.team.linkCopied"));
      } catch {
        showSnack(t("provider.team.copyFailed"), "error");
      }
    }
  };

  const toggleFinanceAccess = async (member) => {
    setActionError("");
    setBusyMemberId(member.id);
    const next = member.financeAccess ? "operations" : "operations_finance";
    try {
      await updateTeamMemberAccess(member.id, next);
      showSnack(
        next === "operations_finance"
          ? t("provider.team.financeGrantedToast", { email: member.email })
          : t("provider.team.financeRevokedToast", { email: member.email }),
      );
      await load();
    } catch (err) {
      setActionError(errorText(err, t));
    } finally {
      setBusyMemberId(null);
    }
  };

  const openConfirm = (type, target) => {
    setConfirmError("");
    setConfirmState({ type, target });
  };

  const closeConfirm = () => {
    if (confirmWorking) return;
    setConfirmState(null);
    setConfirmError("");
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    const { type, target } = confirmState;
    setConfirmWorking(true);
    setConfirmError("");
    try {
      if (type === "regenerate") {
        const response = await regenerateTeamInvite(target.id);
        const invite = response?.data || response;
        const link = invite?.link || response?.link || "";
        setConfirmState(null);
        setCopied(false);
        setResult({
          email: invite?.email || target.email,
          accessLevel: invite?.accessLevel || target.accessLevel,
          link,
        });
        showSnack(
          t("provider.team.linkRegeneratedToast", {
            email: invite?.email || target.email,
          }),
        );
        await load();
      } else if (type === "revoke") {
        await revokeTeamInvite(target.id);
        setConfirmState(null);
        showSnack(
          t("provider.team.inviteRevokedToast", { email: target.email }),
        );
        await load();
      } else if (type === "remove") {
        await removeTeamMember(target.id);
        setConfirmState(null);
        showSnack(
          t("provider.team.memberRemovedToast", {
            name: target.name || target.email,
          }),
        );
        await load();
      }
    } catch (err) {
      setConfirmError(errorText(err, t));
    } finally {
      setConfirmWorking(false);
    }
  };

  const confirmCopy = () => {
    if (!confirmState) return {};
    const { type, target } = confirmState;
    if (type === "regenerate") {
      return {
        title: t("provider.team.confirmRegenerateTitle", {
          email: target.email,
        }),
        body: t("provider.team.confirmRegenerateBody", {
          email: target.email,
        }),
        action: t("provider.team.confirmRegenerateAction"),
        variant: "primary",
      };
    }
    if (type === "revoke") {
      return {
        title: t("provider.team.confirmRevokeTitle", { email: target.email }),
        body: t("provider.team.confirmRevokeBody", { email: target.email }),
        action: t("provider.team.confirmRevokeAction"),
        variant: "danger",
      };
    }
    return {
      title: t("provider.team.confirmRemoveTitle", {
        name: target.name || target.email,
      }),
      body: t("provider.team.confirmRemoveBody", { email: target.email }),
      action: t("provider.team.confirmRemoveAction"),
      variant: "danger",
    };
  };

  const members = data?.members || [];
  const invites = data?.invites || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };
  const stats = data?.stats || {
    members: 0,
    pendingInvites: 0,
    financeMembers: 0,
  };

  const confirmText = confirmState ? confirmCopy() : null;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.nav.team")}
        subtitle={t("provider.team.subtitle")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={load}
            >
              {t("provider.common.refresh")}
            </Button>
            <Button icon={UserPlus} onClick={openInvite}>
              {t("provider.team.invite")}
            </Button>
          </>
        }
      />

      <Card style={{ marginBottom: "16px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 250px), 1fr))",
            gap: "16px",
            padding: "16px 18px",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                fontSize: "12.5px",
                fontWeight: 700,
                color: C.text,
              }}
            >
              <Users size={15} color={C.blue} aria-hidden="true" />
              {t("provider.team.operationsTitle")}
            </div>
            <p
              style={{
                margin: "5px 0 0",
                fontSize: "12px",
                lineHeight: 1.55,
                color: C.muted,
              }}
            >
              {t("provider.team.operationsText")}
            </p>
          </div>
          <div className="min-w-0 border-t border-paper-line pt-4 md:border-s md:border-t-0 md:ps-4 md:pt-0">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                fontSize: "12.5px",
                fontWeight: 700,
                color: C.text,
              }}
            >
              <Wallet size={15} color={C.blue} aria-hidden="true" />
              {t("provider.team.financeTitle")}
            </div>
            <p
              style={{
                margin: "5px 0 0",
                fontSize: "12px",
                lineHeight: 1.55,
                color: C.muted,
              }}
            >
              {t("provider.team.financeText")}
            </p>
          </div>
        </div>
      </Card>

      <ErrorBox>{error || actionError}</ErrorBox>

      {loading && !data ? (
        <Card>
          <Loading label={t("provider.team.loading")} />
        </Card>
      ) : data ? (
        <>
          <Tabs
            items={[
              {
                value: "members",
                label: t("provider.team.tabMembers"),
                count: members.length,
              },
              {
                value: "invitations",
                label: t("provider.team.tabInvitations"),
                count: meta.total ?? invites.length,
              },
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === "members" ? (
            <Card>
              <CardHeader
                title={t("provider.team.tabMembers")}
                subtitle={t("provider.team.membersHint")}
                actions={
                  <Badge tone="gray">
                    {t("provider.team.statsMembers", {
                      count: stats.members,
                    })}
                  </Badge>
                }
              />
              {members.length === 0 ? (
                <EmptyState
                  title={t("provider.team.membersEmptyTitle")}
                  text={t("provider.team.membersEmptyText")}
                  action={
                    <Button icon={UserPlus} onClick={openInvite}>
                      {t("provider.team.invite")}
                    </Button>
                  }
                />
              ) : (
                <div>
                  {members.map((member) => (
                    <div
                      key={member.id}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "12px",
                        padding: "14px 16px",
                        borderBottom: `1px solid ${C.border}`,
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "999px",
                          background: C.light,
                          color: C.blue,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      >
                        {String(member.name || member.email || "?")
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")
                          .toUpperCase()}
                      </div>
                      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "13px",
                            fontWeight: 600,
                            color: C.text,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {member.name}
                        </div>
                        <div
                          style={{
                            fontSize: "11.5px",
                            color: C.muted,
                            marginTop: "2px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {member.email}
                        </div>
                        {member.joinedAt && (
                          <div
                            style={{
                              fontSize: "11px",
                              color: C.muted,
                              marginTop: "3px",
                            }}
                          >
                            {t("provider.team.joined", {
                              date: formatDate(member.joinedAt),
                            })}
                          </div>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                          alignItems: "center",
                        }}
                      >
                        {member.isOwner ? (
                          <>
                            <Badge tone="blue">
                              {t("provider.team.ownerBadge")}
                            </Badge>
                            <Badge tone="gray">
                              {t("provider.team.fullAccessBadge")}
                            </Badge>
                          </>
                        ) : (
                          <>
                            <Badge tone="gray">
                              {t("provider.team.operationsBadge")}
                            </Badge>
                            {member.financeAccess && (
                              <Badge tone="green">
                                {t("provider.team.financeBadge")}
                              </Badge>
                            )}
                          </>
                        )}
                      </div>
                      {!member.isOwner && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "6px",
                            marginInlineStart: "auto",
                          }}
                        >
                          <Button
                            variant="secondary"
                            icon={KeyRound}
                            loading={busyMemberId === member.id}
                            disabled={busyMemberId === member.id}
                            onClick={() => toggleFinanceAccess(member)}
                          >
                            {member.financeAccess
                              ? t("provider.team.revokeFinance")
                              : t("provider.team.grantFinance")}
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => openConfirm("remove", member)}
                          >
                            {t("provider.team.removeMember")}
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <CardHeader
                title={t("provider.team.tabInvitations")}
                subtitle={t("provider.team.invitationsHint")}
                actions={
                  <Badge tone="warn">
                    {t("provider.team.statsPending", {
                      count: stats.pendingInvites,
                    })}
                  </Badge>
                }
              />
              {error ? null : invites.length === 0 ? (
                <EmptyState
                  title={t("provider.team.invitationsEmptyTitle")}
                  text={t("provider.team.invitationsEmptyText")}
                  action={
                    <Button icon={UserPlus} onClick={openInvite}>
                      {t("provider.team.invite")}
                    </Button>
                  }
                />
              ) : (
                <div>
                  {invites.map((invite) => {
                    const status = inviteStatus(invite.status);
                    const canAct =
                      invite.status === "pending" ||
                      invite.status === "expired";
                    return (
                      <div
                        key={invite.id}
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "12px",
                          padding: "14px 16px",
                          borderBottom: `1px solid ${C.border}`,
                        }}
                      >
                        <div style={{ flex: "1 1 210px", minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: "13px",
                              fontWeight: 600,
                              color: C.text,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {invite.email}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              gap: "8px",
                              marginTop: "4px",
                              fontSize: "11px",
                              color: C.muted,
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Wallet size={12} aria-hidden="true" />
                              {accessLabel(invite.accessLevel)}
                            </span>
                            {invite.expiresAt && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Clock size={12} aria-hidden="true" />
                                {t("provider.team.expiresOn", {
                                  date: formatDate(invite.expiresAt),
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                        <Badge tone={status.tone}>{t(status.key)}</Badge>
                        {canAct && (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "6px",
                              marginInlineStart: "auto",
                            }}
                          >
                            <Button
                              variant="secondary"
                              icon={RefreshCw}
                              onClick={() => openConfirm("regenerate", invite)}
                            >
                              {t("provider.team.regenerate")}
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => openConfirm("revoke", invite)}
                            >
                              {t("provider.team.revoke")}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <Pagination
                page={meta.page || 1}
                pages={meta.totalPages || 1}
                loading={loading}
                onPrevious={() => setPage(Math.max((meta.page || 1) - 1, 1))}
                onNext={() => setPage((meta.page || 1) + 1)}
              />
            </Card>
          )}
        </>
      ) : (
        <Card>
          <EmptyState
            title={t("provider.team.loadErrorTitle")}
            text={error || t("provider.ui.genericError")}
            action={
              <Button variant="secondary" icon={RefreshCw} onClick={load}>
                {t("provider.common.refresh")}
              </Button>
            }
          />
        </Card>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => {
          if (!inviting) setInviteOpen(false);
        }}
        preventClose={inviting}
        title={t("provider.team.inviteTitle")}
        subtitle={t("provider.team.inviteSubtitle", {
          provider: data?.provider?.name || "",
        })}
        width={540}
      >
        <form
          onSubmit={submitInvite}
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <ErrorBox>{inviteError}</ErrorBox>
          <Field
            label={t("provider.team.emailLabel")}
            hint={t("provider.team.emailHint")}
            required
          >
            <Input
              type="email"
              autoComplete="off"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder={t("provider.team.emailPlaceholder")}
            />
          </Field>
          <fieldset
            style={{
              border: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "8px",
            }}
          >
            <legend
              style={{
                fontSize: "11.5px",
                fontWeight: 600,
                color: C.text,
                marginBottom: "6px",
              }}
            >
              {t("provider.team.accessLabel")}
            </legend>
            <AccessChoice
              value="operations"
              checked={inviteAccess}
              onChange={setInviteAccess}
              title={t("provider.team.accessOperationsTitle")}
              text={t("provider.team.accessOperationsText")}
              icon={Users}
            />
            <AccessChoice
              value="operations_finance"
              checked={inviteAccess}
              onChange={setInviteAccess}
              title={t("provider.team.accessFinanceTitle")}
              text={t("provider.team.accessFinanceText")}
              icon={Wallet}
            />
          </fieldset>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              flexWrap: "wrap",
              marginTop: "2px",
            }}
          >
            <Button
              variant="secondary"
              disabled={inviting}
              onClick={() => setInviteOpen(false)}
            >
              {t("provider.team.cancel")}
            </Button>
            <Button type="submit" icon={UserPlus} loading={inviting}>
              {inviting
                ? t("provider.team.sending")
                : t("provider.team.sendInvite")}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(result)}
        onClose={() => {
          setResult(null);
          setCopied(false);
        }}
        title={t("provider.team.inviteSentTitle")}
        subtitle={t("provider.team.inviteSentBody", {
          email: result?.email || "",
          access: accessLabel(result?.accessLevel),
        })}
        width={520}
      >
        {result?.link && (
          <div style={{ display: "grid", gap: "8px" }}>
            <div
              style={{
                fontSize: "12px",
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              {t("provider.team.linkFallbackHint")}
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                alignItems: "stretch",
              }}
            >
              <input
                className="ga-input"
                readOnly
                aria-label={t("provider.team.oneTimeLink")}
                value={result.link}
                onFocus={(event) => event.target.select()}
                style={{ flex: "1 1 220px", minWidth: 0, fontSize: "11.5px" }}
              />
              <Button
                variant="secondary"
                icon={copied ? Check : Copy}
                onClick={() => copyLink(result.link)}
              >
                {copied
                  ? t("provider.common.copied")
                  : t("provider.team.copyLink")}
              </Button>
            </div>
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: "16px",
          }}
        >
          <Button
            onClick={() => {
              setResult(null);
              setCopied(false);
            }}
          >
            {t("provider.common.done")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmState)}
        onClose={closeConfirm}
        preventClose={confirmWorking}
        title={confirmText?.title || ""}
        width={440}
      >
        <ErrorBox>{confirmError}</ErrorBox>
        <p
          style={{
            margin: 0,
            fontSize: "12.5px",
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
          {confirmText?.body}
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            flexWrap: "wrap",
            marginTop: "16px",
          }}
        >
          <Button
            variant="secondary"
            disabled={confirmWorking}
            onClick={closeConfirm}
          >
            {t("provider.team.confirmKeep")}
          </Button>
          <Button
            variant={confirmText?.variant || "primary"}
            loading={confirmWorking}
            onClick={runConfirm}
          >
            {confirmWorking
              ? t("provider.team.working")
              : confirmText?.action}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
