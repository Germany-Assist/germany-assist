import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Users,
  UserPlus,
  Copy,
  Check,
  RefreshCw,
  Mail,
  QrCode,
  Link2,
  Ban,
  Send,
} from "lucide-react";
import {
  getInviteLink,
  regenerateInviteLink,
  getClientInvites,
  sendClientInvites,
  revokeClientInvite,
  regenerateClientInvite,
} from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Field,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  Pagination,
  formatDate,
  useSnack,
  errorText,
  C,
} from "../ui";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "accepted", labelKey: "provider.clients.tabAccepted" },
  { value: "pending", labelKey: "provider.clients.tabInviteSent" },
  { value: "revoked", labelKey: "provider.clients.revoked" },
];

const PAGE_SIZE = 20;

export default function Clients() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [link, setLink] = useState(null);
  const [invites, setInvites] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    accepted: 0,
    pending: 0,
    thisMonth: 0,
    revoked: 0,
    all: 0,
  });
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [resultInvites, setResultInvites] = useState([]);
  const [qrOpen, setQrOpen] = useState(false);
  const [emails, setEmails] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmError, setConfirmError] = useState("");
  const [confirmWorking, setConfirmWorking] = useState(false);
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1, status = "all") => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const [linkData, inviteData] = await Promise.all([
          getInviteLink(),
          getClientInvites({
            status: status === "all" ? "all" : status,
            page: targetPage,
            limit: PAGE_SIZE,
          }),
        ]);
        if (requestId !== loadRequestRef.current) return;
        setLink(linkData);
        setInvites(inviteData.data || []);
        const nextStats =
          inviteData.stats || {
            total: 0,
            accepted: 0,
            pending: 0,
            thisMonth: 0,
            revoked: 0,
            all: 0,
          };
        setStats(nextStats);
        setMeta(
          inviteData.meta || {
            page: targetPage,
            totalPages: 1,
            total: (inviteData.data || []).length,
          },
        );
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    load(page, tab);
  }, [load, page, tab]);

  const counts = {
    all:
      typeof stats.all === "number"
        ? stats.all
        : invites.length,
    accepted:
      typeof stats.accepted === "number"
        ? stats.accepted
        : invites.filter((invite) => invite.status === "accepted").length,
    pending:
      typeof stats.pending === "number"
        ? stats.pending
        : invites.filter((invite) => invite.status === "pending").length,
    revoked:
      typeof stats.revoked === "number"
        ? stats.revoked
        : invites.filter((invite) => invite.status === "revoked").length,
  };

  const filtered = invites;

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      showSnack(t("provider.clients.linkCopied"));
    } catch {
      showSnack(t("provider.clients.copyFailed"), "error");
    }
  };

  const openConfirm = (type, invite = null) => {
    setConfirmError("");
    setConfirmTarget({ type, invite });
  };

  const closeConfirm = () => {
    if (!confirmWorking) setConfirmTarget(null);
  };

  const refreshAfterChange = async () => {
    if (page > 1 && invites.length === 1) {
      setPage(page - 1);
      return;
    }
    await load(page, tab);
  };

  const runConfirmed = async () => {
    if (!confirmTarget || confirmWorking) return;
    setConfirmWorking(true);
    setConfirmError("");
    try {
      if (confirmTarget.type === "link") {
        const data = await regenerateInviteLink();
        setLink(data);
        showSnack(t("provider.clients.linkRegenerated"));
        setConfirmTarget(null);
        await load(page, tab);
      } else if (confirmTarget.type === "newCode") {
        await regenerateClientInvite(confirmTarget.invite.id);
        showSnack(t("provider.clients.codeRegenerated"));
        setConfirmTarget(null);
        await load(page, tab);
      } else if (confirmTarget.type === "revoke") {
        await revokeClientInvite(confirmTarget.invite.id);
        showSnack(t("provider.clients.revokedToast"));
        setConfirmTarget(null);
        await refreshAfterChange();
      }
    } catch (err) {
      setConfirmError(errorText(err, t));
    } finally {
      setConfirmWorking(false);
    }
  };

  const sendInvites = async () => {
    const parsed = emails
      .split(/[\s,;]+/)
      .map((email) => email.trim())
      .filter(Boolean);
    if (parsed.length === 0) {
      showSnack(t("provider.clients.emailRequired"), "error");
      return;
    }
    if (parsed.length > 20) {
      showSnack(t("provider.clients.tooManyEmails"), "error");
      return;
    }
    setSending(true);
    try {
      const response = await sendClientInvites(parsed);
      const created = response?.data || [];
      const createdCount =
        response?.meta?.createdCount ??
        created.filter((invite) => invite.isNew).length;
      const existingCount =
        response?.meta?.existingCount ??
        Math.max(created.length - createdCount, 0);
      setInviteOpen(false);
      setEmails("");
      setResultInvites(created);
      setResultOpen(true);
      showSnack(
        t("provider.clients.linksReadyToast", {
          created: createdCount,
          existing: existingCount,
        }),
      );
      if (page !== 1) {
        setPage(1);
      } else {
        await load(1, tab);
      }
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.nav.clients")}
        subtitle={t("provider.clients.subtitle")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page, tab)}
            >
              {t("provider.common.refresh")}
            </Button>
            <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
              {t("provider.clients.invite")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard
          label={t("provider.clients.totalClients")}
          value={stats.accepted}
          hint={t("provider.clients.allTime")}
          icon={Users}
          tone={C.green}
        />
        <StatCard
          label={t("provider.clients.invitesSent")}
          value={stats.pending}
          hint={t("provider.clients.awaitingSignup")}
          icon={Mail}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.stat.thisMonth")}
          value={stats.thisMonth}
          hint={t("provider.clients.newInvites")}
          icon={Send}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.clients.conversion")}
          value={`${stats.accepted + stats.pending > 0 ? Math.round((stats.accepted / (stats.accepted + stats.pending)) * 100) : 0}%`}
          hint={t("provider.clients.invitesAccepted")}
          icon={Check}
          tone={C.sky}
        />
      </div>

      <Card style={{ marginBottom: "14px" }}>
        <CardHeader
          title={t("provider.clients.linkTitle")}
          subtitle={t("provider.clients.linkHint")}
        />
        <div style={{ padding: "13px 16px 16px" }}>
          <div
            className="ga-grid-2"
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: "240px",
                display: "flex",
                alignItems: "center",
                gap: "7px",
                border: `1px solid ${C.border}`,
                borderRadius: "8px",
                padding: "8px 11px",
                background: C.light,
                fontSize: "12px",
                fontFamily: "monospace",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              <Link2 size={13} color={C.blue} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                {link?.link || "…"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <Button
                icon={copied ? Check : Copy}
                onClick={() => copy(link?.link || "")}
                disabled={!link?.link}
              >
                {copied
                  ? t("provider.common.copied")
                  : t("provider.clients.copyLink")}
              </Button>
              <Button
                variant="secondary"
                icon={QrCode}
                onClick={() => setQrOpen(true)}
              >
                {t("provider.clients.qr")}
              </Button>
              <Button
                variant="secondary"
                icon={RefreshCw}
                onClick={() => openConfirm("link")}
              >
                {t("provider.clients.newLink")}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Tabs
        items={TABS.map((item) => ({
          ...item,
          label: t(item.labelKey),
          count: counts[item.value],
        }))}
        value={tab}
        onChange={(nextTab) => {
          setTab(nextTab);
          setPage(1);
        }}
      />

      <Card>
        <CardHeader
          title={t("provider.clients.count", {
            count: meta.total ?? filtered.length,
          })}
          subtitle={t("provider.clients.tableHint")}
        />
        {loading ? (
          <Loading label={t("provider.clients.loading")} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={t("provider.clients.emptyTitle")}
            text={t("provider.clients.emptyText")}
            action={
              <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
                {t("provider.clients.inviteAction")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
              }}
            >
              <thead>
                <tr style={{ color: C.muted, textAlign: "left" }}>
                  {[
                    "provider.table.client",
                    "provider.clients.invitationDate",
                    "provider.clients.signupDate",
                    "provider.table.status",
                    "provider.table.action",
                  ].map((headerKey) => (
                    <th
                      key={headerKey}
                      style={{
                        padding: "9px 14px",
                        fontSize: "10px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        borderBottom: `1px solid ${C.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {t(headerKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((invite) => (
                  <tr key={invite.id} className="ga-row">
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>
                        {invite.invitedUser?.name || invite.email}
                      </div>
                      <div style={{ fontSize: "10.5px", color: C.muted }}>
                        {invite.invitedUser?.email || invite.email}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      {formatDate(invite.createdAt)}
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      {invite.acceptedAt ? formatDate(invite.acceptedAt) : "—"}
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <Badge
                        tone={
                          invite.status === "accepted"
                            ? "green"
                            : invite.status === "revoked"
                              ? "gray"
                              : "warn"
                        }
                      >
                        {invite.status === "accepted"
                          ? t("provider.clients.signedUp")
                          : invite.status === "revoked"
                            ? t("provider.clients.revoked")
                            : t("provider.clients.tabInviteSent")}
                      </Badge>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          flexWrap: "wrap",
                        }}
                      >
                        {!["accepted", "revoked"].includes(invite.status) && (
                          <Button
                            variant="secondary"
                            icon={Copy}
                            onClick={() => copy(invite.link)}
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            {t("provider.common.copy")}
                          </Button>
                        )}
                        {invite.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              icon={Mail}
                              onClick={() => openConfirm("newCode", invite)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {t("provider.clients.newCode")}
                            </Button>
                            <Button
                              variant="danger"
                              icon={Ban}
                              onClick={() => openConfirm("revoke", invite)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {t("provider.clients.revoke")}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={meta.page || page}
          pages={meta.totalPages || 1}
          loading={loading}
          onPrevious={() =>
            setPage(Math.max((meta.page || page) - 1, 1))
          }
          onNext={() => setPage((meta.page || page) + 1)}
        />
      </Card>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={closeConfirm}
        preventClose={confirmWorking}
        title={
          confirmTarget?.type === "link"
            ? t("provider.clients.confirmLinkTitle")
            : confirmTarget?.type === "newCode"
              ? t("provider.clients.confirmNewCodeTitle", {
                  email: confirmTarget?.invite?.email || "",
                })
              : t("provider.clients.confirmRevokeTitle", {
                  email:
                    confirmTarget?.invite?.invitedUser?.email ||
                    confirmTarget?.invite?.email ||
                    "",
                })
        }
        subtitle={
          confirmTarget?.type === "link"
            ? t("provider.clients.confirmLinkBody")
            : confirmTarget?.type === "newCode"
              ? t("provider.clients.confirmNewCodeBody", {
                  email: confirmTarget?.invite?.email || "",
                })
              : t("provider.clients.confirmRevokeBody")
        }
        width={440}
      >
        <ErrorBox>{confirmError}</ErrorBox>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
            flexWrap: "wrap",
          }}
        >
          <Button
            variant="secondary"
            disabled={confirmWorking}
            onClick={() => setConfirmTarget(null)}
          >
            {t("provider.clients.confirmKeep")}
          </Button>
          <Button
            variant="danger"
            icon={confirmTarget?.type === "revoke" ? Ban : RefreshCw}
            loading={confirmWorking}
            onClick={runConfirmed}
          >
            {confirmWorking
              ? t("provider.clients.working")
              : confirmTarget?.type === "link"
                ? t("provider.clients.confirmLinkAction")
                : confirmTarget?.type === "newCode"
                  ? t("provider.clients.confirmNewCodeAction")
                  : t("provider.clients.confirmRevokeAction")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        preventClose={sending}
        title={t("provider.clients.inviteTitle")}
        subtitle={t("provider.clients.inviteSubtitle")}
        width={480}
      >
        <Field
          label={t("provider.clients.emailsLabel")}
          required
          hint={t("provider.clients.emailsHint")}
        >
          <Textarea
            rows={5}
            value={emails}
            onChange={(event) => setEmails(event.target.value)}
            placeholder={"ahmed@example.com\nmaria@example.com"}
          />
        </Field>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={() => setInviteOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button icon={Send} loading={sending} onClick={sendInvites}>
            {t("provider.clients.sendInvites")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={resultOpen}
        onClose={() => setResultOpen(false)}
        title={t("provider.clients.linksReadyTitle")}
        subtitle={t("provider.clients.linksReadySubtitle")}
        width={520}
      >
        <div style={{ display: "grid", gap: "8px" }}>
          {resultInvites.map((invite) => (
            <div
              key={invite.id || invite.email}
              style={{
                border: `1px solid ${C.border}`,
                borderRadius: "9px",
                padding: "10px 11px",
                background: C.light,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "6px",
                }}
              >
                <span style={{ fontSize: "12.5px", fontWeight: 600 }}>
                  {invite.email}
                </span>
                <Badge tone={invite.isNew ? "green" : "gray"}>
                  {invite.isNew
                    ? t("provider.clients.linkNew")
                    : t("provider.clients.linkExisting")}
                </Badge>
              </div>
              {invite.status === "pending" && invite.link ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      minWidth: "160px",
                      fontFamily: "monospace",
                      fontSize: "10.5px",
                      color: C.muted,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {invite.link}
                  </span>
                  <Button
                    variant="secondary"
                    icon={Copy}
                    onClick={() => copy(invite.link)}
                    style={{ padding: "5px 9px", fontSize: "11px" }}
                  >
                    {t("provider.common.copy")}
                  </Button>
                </div>
              ) : (
                <Badge tone={invite.status === "accepted" ? "green" : "gray"}>
                  {invite.status === "accepted"
                    ? t("provider.clients.signedUp")
                    : t("provider.clients.revoked")}
                </Badge>
              )}
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={() => setResultOpen(false)}>
            {t("common.close")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title={t("provider.clients.qrTitle")}
        subtitle={t("provider.clients.qrSubtitle")}
        width={360}
      >
        <div style={{ textAlign: "center" }}>
          {link?.link && (
            <img
              alt={t("provider.clients.qrAlt")}
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link.link)}`}
              style={{
                width: "200px",
                height: "200px",
                borderRadius: "10px",
                border: `1px solid ${C.border}`,
              }}
            />
          )}
          <div
            style={{
              marginTop: "12px",
              display: "flex",
              gap: "6px",
              justifyContent: "center",
            }}
          >
            <Button icon={Copy} onClick={() => copy(link?.link || "")}>
              {t("provider.clients.copyLink")}
            </Button>
            <a href={link?.link} target="_blank" rel="noreferrer">
              <Button variant="secondary">
                {t("provider.clients.openPage")}
              </Button>
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
