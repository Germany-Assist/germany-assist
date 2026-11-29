import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  formatDate,
  useSnack,
  errorText,
  C,
} from "../ui";

const TABS = [
  { value: "all", label: "All" },
  { value: "accepted", label: "Sign up complete" },
  { value: "pending", label: "Invite sent" },
  { value: "revoked", label: "Revoked" },
];

export default function Clients() {
  const { snack, showSnack } = useSnack();
  const [link, setLink] = useState(null);
  const [invites, setInvites] = useState([]);
  const [stats, setStats] = useState({ total: 0, accepted: 0, pending: 0, thisMonth: 0 });
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [emails, setEmails] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [linkData, inviteData] = await Promise.all([
        getInviteLink(),
        getClientInvites({ status: "all", limit: 100 }),
      ]);
      setLink(linkData);
      setInvites(inviteData.data || []);
      setStats(inviteData.stats || { total: 0, accepted: 0, pending: 0, thisMonth: 0 });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: invites.length,
      accepted: invites.filter((invite) => invite.status === "accepted").length,
      pending: invites.filter((invite) => invite.status === "pending").length,
      revoked: invites.filter((invite) => invite.status === "revoked").length,
    }),
    [invites],
  );

  const filtered = useMemo(
    () => (tab === "all" ? invites : invites.filter((invite) => invite.status === tab)),
    [invites, tab],
  );

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      showSnack("Invite link copied.");
    } catch {
      showSnack("Could not copy the link. Please copy it manually.", "error");
    }
  };

  const regenerate = async () => {
    try {
      const data = await regenerateInviteLink();
      setLink(data);
      showSnack("A new invite link was generated. The old link no longer works.");
    } catch (err) {
      showSnack(errorText(err), "error");
    }
  };

  const sendInvites = async () => {
    const parsed = emails
      .split(/[\s,;]+/)
      .map((email) => email.trim())
      .filter(Boolean);
    if (parsed.length === 0) {
      showSnack("Add at least one email address.", "error");
      return;
    }
    setSending(true);
    try {
      await sendClientInvites(parsed);
      setInviteOpen(false);
      setEmails("");
      showSnack(`Invite${parsed.length === 1 ? "" : "s"} created for ${parsed.length} recipient${parsed.length === 1 ? "" : "s"}.`);
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSending(false);
    }
  };

  const revoke = async (invite) => {
    setBusyId(invite.id);
    try {
      await revokeClientInvite(invite.id);
      showSnack("Invite revoked.");
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const resend = async (invite) => {
    setBusyId(invite.id);
    try {
      await regenerateClientInvite(invite.id);
      showSnack("A fresh invite code was generated for this client.");
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Clients"
        subtitle="Manage your client relationships and grow your practice with personal invites."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
              Invite Client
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
        <StatCard label="Total clients" value={stats.accepted} hint="All time" icon={Users} tone={C.green} />
        <StatCard label="Invite links sent" value={stats.pending} hint="Awaiting signup" icon={Mail} tone={C.warn} />
        <StatCard label="This month" value={stats.thisMonth} hint="New invites" icon={Send} tone={C.blue} />
        <StatCard label="Conversion" value={`${stats.accepted + stats.pending > 0 ? Math.round((stats.accepted / (stats.accepted + stats.pending)) * 100) : 0}%`} hint="Invites accepted" icon={Check} tone={C.sky} />
      </div>

      <Card style={{ marginBottom: "14px" }}>
        <CardHeader
          title="Your personal signup link"
          subtitle="Share this link and every client who joins through it is attributed to you."
        />
        <div style={{ padding: "13px 16px 16px" }}>
          <div
            className="ga-grid-2"
            style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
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
              <Button icon={copied ? Check : Copy} onClick={() => copy(link?.link || "")} disabled={!link?.link}>
                {copied ? "Copied" : "Copy link"}
              </Button>
              <Button variant="secondary" icon={QrCode} onClick={() => setQrOpen(true)}>
                QR code
              </Button>
              <Button variant="secondary" icon={RefreshCw} onClick={regenerate}>
                New link
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Tabs
        items={TABS.map((item) => ({ ...item, count: counts[item.value] }))}
        value={tab}
        onChange={setTab}
      />

      <Card>
        <CardHeader
          title={`${filtered.length} client${filtered.length === 1 ? "" : "s"}`}
          subtitle="Invited clients and their signup progress."
        />
        {loading ? (
          <Loading label="Loading clients…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No client invites yet"
            text="Send a personal invite by email or share your signup link."
            action={
              <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
                Invite a client
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ color: C.muted, textAlign: "left" }}>
                  {["Client", "Invitation date", "Sign-up date", "Status", "Action"].map((header) => (
                    <th
                      key={header}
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
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((invite) => (
                  <tr key={invite.id} className="ga-row">
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      <div style={{ fontWeight: 600 }}>
                        {invite.invitedUser?.name || invite.email}
                      </div>
                      <div style={{ fontSize: "10.5px", color: C.muted }}>
                        {invite.invitedUser?.email || invite.email}
                      </div>
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      {formatDate(invite.createdAt)}
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      {invite.acceptedAt ? formatDate(invite.acceptedAt) : "—"}
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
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
                          ? "Signed up"
                          : invite.status === "revoked"
                            ? "Revoked"
                            : "Invite sent"}
                      </Badge>
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                        {invite.status !== "accepted" && (
                          <Button
                            variant="secondary"
                            icon={Copy}
                            onClick={() => copy(invite.link)}
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            Copy
                          </Button>
                        )}
                        {invite.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              icon={Mail}
                              loading={busyId === invite.id}
                              onClick={() => resend(invite)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              New code
                            </Button>
                            <Button
                              variant="ghost"
                              icon={Ban}
                              loading={busyId === invite.id}
                              onClick={() => revoke(invite)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Revoke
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
      </Card>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a client"
        subtitle="Each recipient gets a personal signup link. Add up to 20 emails at once."
        width={480}
      >
        <Field label="Recipient emails" required hint="Separate addresses with commas, spaces or new lines.">
          <Textarea
            rows={5}
            value={emails}
            onChange={(event) => setEmails(event.target.value)}
            placeholder={"ahmed@example.com\nmaria@example.com"}
          />
        </Field>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
          <Button variant="secondary" onClick={() => setInviteOpen(false)}>
            Cancel
          </Button>
          <Button icon={Send} loading={sending} onClick={sendInvites}>
            Send invites
          </Button>
        </div>
      </Modal>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Scan to sign up"
        subtitle="Clients can point any camera at this code to open your signup page."
        width={360}
      >
        <div style={{ textAlign: "center" }}>
          {link?.link && (
            <img
              alt="Invite QR code"
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link.link)}`}
              style={{ width: "200px", height: "200px", borderRadius: "10px", border: `1px solid ${C.border}` }}
            />
          )}
          <div style={{ marginTop: "12px", display: "flex", gap: "6px", justifyContent: "center" }}>
            <Button icon={Copy} onClick={() => copy(link?.link || "")}>
              Copy link
            </Button>
            <a href={link?.link} target="_blank" rel="noreferrer">
              <Button variant="secondary">Open page</Button>
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
