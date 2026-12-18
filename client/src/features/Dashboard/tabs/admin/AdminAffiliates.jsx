import React, { createElement, useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, UserX, Users, Wallet } from "lucide-react";
import { useT } from "../../../../i18n";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  createAdminAffiliateInvite,
  getAdminAffiliateBatches,
  getAdminAffiliateDetail,
  getAdminAffiliateInvites,
  getAdminAffiliates,
  markAdminAffiliateBatchFailed,
  markAdminAffiliateBatchPaid,
  revokeAdminAffiliateInvite,
  setAdminAffiliateStatus,
} from "../../../../api/affiliatePortalApi";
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
  Textarea,
  TYPE_SCALE,
  formatDate,
  money,
  useSnack,
} from "../../../updatedDashboard/ui";

const AFFILIATE_STATUS_TONE = { active: "green", suspended: "warn", terminated: "red" };
const BATCH_STATUS_TONE = {
  pending: "warn",
  processing: "blue",
  paid: "green",
  failed: "red",
  skipped: "gray",
};
const INVITE_STATUS_TONE = { pending: "warn", accepted: "green", revoked: "gray" };
const COMMISSION_STATUS_TONE = {
  pending: "warn",
  payable: "blue",
  paid: "green",
  clawed_back: "red",
};

const cents = (value) => money((Number(value) || 0) / 100);

const thStyle = {
  textAlign: "left",
  padding: "10px 14px",
  borderBottom: `1px solid ${C.border}`,
  fontSize: TYPE_SCALE.meta,
  color: C.muted,
  fontWeight: 600,
  whiteSpace: "nowrap",
};
const tdStyle = {
  padding: "10px 14px",
  borderBottom: `1px solid ${C.border}`,
  fontSize: TYPE_SCALE.body,
  verticalAlign: "top",
};

function StatusBadge({ status, toneMap }) {
  const t = useT();
  return <Badge tone={toneMap[status] || "gray"}>{t(`affiliate.status.${status}`)}</Badge>;
}

export default function AdminAffiliates() {
  const t = useT();
  const { user } = useAuth();
  const { snack, showSnack } = useSnack();
  const isSuperAdmin = user?.role === "super_admin";

  const [tab, setTab] = useState("affiliates");

  // Affiliates tab state
  const [affiliates, setAffiliates] = useState([]);
  const [affMeta, setAffMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [affStatus, setAffStatus] = useState("all");
  const [affPage, setAffPage] = useState(1);

  // Batches tab state
  const [batches, setBatches] = useState([]);
  const [batchMeta, setBatchMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [batchStatus, setBatchStatus] = useState("all");
  const [batchPage, setBatchPage] = useState(1);

  // Invites tab state
  const [invites, setInvites] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Detail drawer
  const [detail, setDetail] = useState(null);

  // Batch action dialog
  const [batchAction, setBatchAction] = useState(null); // { row, type: "paid" | "failed" }
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [actionWorking, setActionWorking] = useState(false);
  const [actionError, setActionError] = useState("");

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRate, setInviteRate] = useState("");
  const [inviteWorking, setInviteWorking] = useState(false);
  const [createdInvite, setCreatedInvite] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadAffiliates = useCallback(async () => {
    const data = await getAdminAffiliates({
      page: affPage,
      limit: 20,
      ...(affStatus !== "all" ? { status: affStatus } : {}),
    });
    setAffiliates(data?.data || []);
    setAffMeta(data?.meta || { page: 1, totalPages: 1, total: 0 });
  }, [affPage, affStatus]);

  const loadBatches = useCallback(async () => {
    const data = await getAdminAffiliateBatches({
      page: batchPage,
      limit: 20,
      ...(batchStatus !== "all" ? { status: batchStatus } : {}),
    });
    setBatches(data?.data || []);
    setBatchMeta(data?.meta || { page: 1, totalPages: 1, total: 0 });
  }, [batchPage, batchStatus]);

  const loadInvites = useCallback(async () => {
    const data = await getAdminAffiliateInvites();
    setInvites(data?.data || []);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "affiliates") await loadAffiliates();
      else if (tab === "batches") await loadBatches();
      else if (isSuperAdmin) await loadInvites();
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, [tab, isSuperAdmin, loadAffiliates, loadBatches, loadInvites]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id) => {
    setDetail({ loading: true });
    try {
      const data = await getAdminAffiliateDetail(id);
      setDetail(data);
    } catch (err) {
      setDetail(null);
      showSnack(err?.response?.data?.message || String(err?.message || err), "error");
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await setAdminAffiliateStatus(id, status);
      showSnack(t("affiliate.admin.statusUpdated"));
      setDetail(null);
      await loadAffiliates();
    } catch (err) {
      showSnack(err?.response?.data?.message || String(err?.message || err), "error");
    }
  };

  const openBatchAction = (row, type) => {
    setBatchAction({ row, type });
    setReference("");
    setNote("");
    setActionError("");
  };

  const submitBatchAction = async () => {
    if (!batchAction) return;
    setActionError("");
    if (batchAction.type === "paid" && !reference.trim()) {
      setActionError(t("affiliate.admin.referenceRequired"));
      return;
    }
    if (batchAction.type === "failed" && !note.trim()) {
      setActionError(t("affiliate.admin.noteRequired"));
      return;
    }
    setActionWorking(true);
    try {
      if (batchAction.type === "paid") {
        await markAdminAffiliateBatchPaid(batchAction.row.id, {
          reference: reference.trim(),
          adminNote: note.trim() || undefined,
        });
      } else {
        await markAdminAffiliateBatchFailed(batchAction.row.id, {
          adminNote: note.trim(),
        });
      }
      showSnack(t("affiliate.admin.batchUpdated"));
      setBatchAction(null);
      await loadBatches();
    } catch (err) {
      setActionError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setActionWorking(false);
    }
  };

  const submitInvite = async (event) => {
    event.preventDefault();
    setInviteWorking(true);
    setCreatedInvite(null);
    try {
      const created = await createAdminAffiliateInvite({
        email: inviteEmail.trim() || undefined,
        commissionRate: inviteRate.trim() || undefined,
      });
      setCreatedInvite(created);
      setInviteEmail("");
      setInviteRate("");
      showSnack(t("affiliate.admin.inviteCreated"));
      await loadInvites();
    } catch (err) {
      showSnack(err?.response?.data?.message || String(err?.message || err), "error");
    } finally {
      setInviteWorking(false);
    }
  };

  const copyInvite = async () => {
    if (!createdInvite?.signupUrl) return;
    try {
      await navigator.clipboard.writeText(createdInvite.signupUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; the URL stays visible for manual copy.
    }
  };

  const revokeInvite = async (id) => {
    try {
      await revokeAdminAffiliateInvite(id);
      showSnack(t("affiliate.admin.inviteRevoked"));
      await loadInvites();
    } catch (err) {
      showSnack(err?.response?.data?.message || String(err?.message || err), "error");
    }
  };

  const TABS = [
    { id: "affiliates", label: t("affiliate.admin.tabAffiliates"), icon: Users },
    { id: "batches", label: t("affiliate.admin.tabBatches"), icon: Wallet },
    ...(isSuperAdmin
      ? [{ id: "invites", label: t("affiliate.admin.tabInvites"), icon: Link2 }]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title={t("affiliate.admin.title")}
        subtitle={t("affiliate.admin.subtitle")}
      />
      {snack}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }} role="tablist">
        {TABS.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="ga-btn"
            style={{
              minHeight: 44,
              background: tab === id ? C.text : "transparent",
              color: tab === id ? C.white : C.text,
              border: `1px solid ${C.border}`,
            }}
          >
            {createElement(icon, { size: 14, "aria-hidden": true })}
            {label}
          </button>
        ))}
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {loading ? <Loading /> : null}

      {/* ------------------------- Affiliates tab ------------------------- */}
      {!loading && tab === "affiliates" && (
        <Card>
          <CardHeader
            title={t("affiliate.admin.tabAffiliates")}
            actions={
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["all", "active", "suspended", "terminated"].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setAffStatus(value);
                      setAffPage(1);
                    }}
                    aria-pressed={affStatus === value}
                    className="ga-btn ga-btn-secondary"
                    style={{
                      minHeight: 44,
                      fontWeight: affStatus === value ? 700 : 400,
                    }}
                  >
                    {t(`affiliate.admin.filter${value.charAt(0).toUpperCase()}${value.slice(1)}`)}
                  </button>
                ))}
              </div>
            }
          />
          {affiliates.length === 0 ? (
            <EmptyState
              title={t("affiliate.admin.tabAffiliates")}
              text={t("affiliate.admin.emptyAffiliates")}
            />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {[
                      t("affiliate.admin.colName"),
                      t("affiliate.admin.colEmail"),
                      t("affiliate.admin.colReferralCode"),
                      t("affiliate.admin.colRate"),
                      t("affiliate.admin.colStatus"),
                      t("affiliate.admin.colReferrals"),
                      t("affiliate.admin.colBalance"),
                      t("affiliate.admin.colLifetime"),
                    ].map((label) => (
                      <th key={label} style={thStyle}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {affiliates.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row.id)}
                      style={{ cursor: "pointer" }}
                      className="ga-row-link"
                    >
                      <td style={{ ...tdStyle, fontWeight: 600 }}>{row.name || "—"}</td>
                      <td style={{ ...tdStyle, color: C.muted }}>{row.email}</td>
                      <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12 }}>
                        {row.referralCode}
                      </td>
                      <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums" }}>
                        {Math.round(row.commissionRate * 10000) / 100}%
                      </td>
                      <td style={tdStyle}>
                        <StatusBadge status={row.status} toneMap={AFFILIATE_STATUS_TONE} />
                      </td>
                      <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums" }}>
                        {row.referralCount}
                      </td>
                      <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                        {cents(row.payableBalanceCents)}
                      </td>
                      <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                        {cents(row.lifetimeCommissionCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            page={affMeta.page}
            pages={affMeta.totalPages}
            onPrevious={() => setAffPage((p) => Math.max(1, p - 1))}
            onNext={() => setAffPage((p) => Math.min(affMeta.totalPages, p + 1))}
          />
        </Card>
      )}

      {/* ------------------------- Batches tab ------------------------- */}
      {!loading && tab === "batches" && (
        <Card>
          <CardHeader
            title={t("affiliate.admin.tabBatches")}
            actions={
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["all", "pending", "paid", "failed", "skipped"].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setBatchStatus(value);
                      setBatchPage(1);
                    }}
                    aria-pressed={batchStatus === value}
                    className="ga-btn ga-btn-secondary"
                    style={{ minHeight: 44, fontWeight: batchStatus === value ? 700 : 400 }}
                  >
                    {value === "all"
                      ? t("affiliate.admin.filterAll")
                      : t(`affiliate.status.${value}`)}
                  </button>
                ))}
              </div>
            }
          />
          {batches.length === 0 ? (
            <EmptyState
              title={t("affiliate.admin.tabBatches")}
              text={t("affiliate.admin.emptyBatches")}
            />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {[
                      t("affiliate.admin.colAffiliate"),
                      t("affiliate.admin.colPeriod"),
                      t("affiliate.admin.colAmount"),
                      t("affiliate.admin.colStatus"),
                      t("affiliate.admin.colReference"),
                      t("affiliate.admin.colDate"),
                      "",
                    ].map((label, i) => (
                      <th key={`${label}-${i}`} style={thStyle}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batches.map((row) => (
                    <tr key={row.id}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600 }}>{row.affiliateName || "—"}</div>
                        <div style={{ color: C.muted, fontSize: TYPE_SCALE.meta }}>
                          {row.affiliateEmail}
                        </div>
                      </td>
                      <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12, whiteSpace: "nowrap" }}>
                        {row.periodMonth}
                      </td>
                      <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                        {cents(row.amountCents)}
                      </td>
                      <td style={tdStyle}>
                        <StatusBadge status={row.status} toneMap={BATCH_STATUS_TONE} />
                      </td>
                      <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12, color: C.muted }}>
                        {row.reference || "—"}
                      </td>
                      <td style={{ ...tdStyle, color: C.muted, whiteSpace: "nowrap" }}>
                        {formatDate(row.paidAt || row.createdAt)}
                      </td>
                      <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                        {(row.status === "pending" || row.status === "processing") && (
                          <div style={{ display: "flex", gap: 6 }}>
                            <Button
                              variant="secondary"
                              onClick={() => openBatchAction(row, "paid")}
                            >
                              {t("affiliate.admin.markPaid")}
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() => openBatchAction(row, "failed")}
                            >
                              {t("affiliate.admin.markFailed")}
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
          <Pagination
            page={batchMeta.page}
            pages={batchMeta.totalPages}
            onPrevious={() => setBatchPage((p) => Math.max(1, p - 1))}
            onNext={() => setBatchPage((p) => Math.min(batchMeta.totalPages, p + 1))}
          />
        </Card>
      )}

      {/* ------------------------- Invites tab (super admin) ------------------------- */}
      {!loading && tab === "invites" && isSuperAdmin && (
        <div style={{ display: "grid", gap: 14 }}>
          <Card>
            <CardHeader
              title={t("affiliate.admin.inviteTitle")}
              subtitle={t("affiliate.admin.inviteHint")}
            />
            <form onSubmit={submitInvite} style={{ padding: 16, display: "grid", gap: 12 }}>
              <Field label={t("affiliate.admin.inviteEmail")}>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  autoComplete="off"
                />
              </Field>
              <Field label={t("affiliate.admin.inviteRate")}>
                <Input
                  value={inviteRate}
                  onChange={(e) => setInviteRate(e.target.value)}
                  placeholder="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </Field>
              <div>
                <Button type="submit" loading={inviteWorking} disabled={inviteWorking}>
                  {inviteWorking
                    ? t("affiliate.admin.inviteGenerating")
                    : t("affiliate.admin.inviteGenerate")}
                </Button>
              </div>
            </form>
            {createdInvite && (
              <div style={{ padding: "0 16px 16px" }} role="status">
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    alignItems: "center",
                    border: `1px solid ${C.border}`,
                    borderRadius: 8,
                    padding: 10,
                  }}
                >
                  <input
                    className="ga-input"
                    readOnly
                    value={createdInvite.signupUrl}
                    aria-label={t("affiliate.admin.inviteCopy")}
                    onFocus={(e) => e.target.select()}
                    style={{ flex: "1 1 240px", minWidth: 0, fontFamily: "var(--font-mono)", fontSize: 12 }}
                  />
                  <Button onClick={copyInvite} icon={copied ? Check : Copy} variant="secondary">
                    {copied ? t("affiliate.admin.inviteCopied") : t("affiliate.admin.inviteCopy")}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title={t("affiliate.admin.tabInvites")} />
            {invites.length === 0 ? (
              <EmptyState
                title={t("affiliate.admin.tabInvites")}
                text={t("affiliate.admin.emptyInvites")}
              />
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {[
                        t("affiliate.admin.colCode"),
                        t("affiliate.admin.colEmail"),
                        t("affiliate.admin.colRate"),
                        t("affiliate.admin.colStatus"),
                        t("affiliate.admin.colCreated"),
                        "",
                      ].map((label, i) => (
                        <th key={`${label}-${i}`} style={thStyle}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {invites.map((row) => (
                      <tr key={row.id}>
                        <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12 }}>
                          {row.code}
                        </td>
                        <td style={{ ...tdStyle, color: C.muted }}>{row.email || "—"}</td>
                        <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums" }}>
                          {row.commissionRate === null
                            ? "—"
                            : `${Math.round(row.commissionRate * 10000) / 100}%`}
                        </td>
                        <td style={tdStyle}>
                          <StatusBadge status={row.status} toneMap={INVITE_STATUS_TONE} />
                        </td>
                        <td style={{ ...tdStyle, color: C.muted, whiteSpace: "nowrap" }}>
                          {formatDate(row.createdAt)}
                        </td>
                        <td style={tdStyle}>
                          {row.status === "pending" && (
                            <Button variant="secondary" onClick={() => revokeInvite(row.id)}>
                              {t("affiliate.admin.inviteRevoke")}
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
        </div>
      )}

      {/* ------------------------- Detail drawer ------------------------- */}
      <Modal
        open={Boolean(detail)}
        title={t("affiliate.admin.detailTitle")}
        onClose={() => setDetail(null)}
        width={720}
        footer={
          detail &&
          !detail.loading &&
          isSuperAdmin && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {detail.status === "active" && (
                <>
                  <Button variant="secondary" onClick={() => changeStatus(detail.id, "suspended")}>
                    {t("affiliate.admin.actionSuspend")}
                  </Button>
                  <Button variant="secondary" onClick={() => changeStatus(detail.id, "terminated")}>
                    {t("affiliate.admin.actionTerminate")}
                  </Button>
                </>
              )}
              {detail.status === "suspended" && (
                <Button variant="secondary" onClick={() => changeStatus(detail.id, "active")}>
                  {t("affiliate.admin.actionReactivate")}
                </Button>
              )}
            </div>
          )
        }
      >
        {!detail || detail.loading ? (
          <Loading />
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ fontSize: TYPE_SCALE.body }}>
              <div style={{ fontWeight: 700, fontSize: TYPE_SCALE.sectionTitle }}>
                {detail.name || "—"}
              </div>
              <div style={{ color: C.muted }}>{detail.email}</div>
              <div style={{ marginTop: 6, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <StatusBadge status={detail.status} toneMap={AFFILIATE_STATUS_TONE} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: C.muted }}>
                  {detail.referralCode}
                </span>
                <span style={{ color: C.muted, fontSize: TYPE_SCALE.meta }}>
                  {Math.round(detail.commissionRate * 10000) / 100}%
                </span>
              </div>
              <div style={{ marginTop: 8, fontSize: TYPE_SCALE.meta, color: C.muted }}>
                {t("affiliate.admin.payoutMethodTitle")}:{" "}
                {detail.payoutMethod
                  ? `${detail.payoutMethod.bank || "—"} · ${detail.payoutMethod.iban} · ${detail.payoutMethod.holder}`
                  : t("affiliate.admin.noPayoutMethod")}
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: TYPE_SCALE.sectionTitle, fontWeight: 600, margin: "0 0 6px" }}>
                {t("affiliate.admin.referralsTitle")} ({detail.referrals.length})
              </h3>
              {detail.referrals.length === 0 ? (
                <p style={{ color: C.muted, fontSize: TYPE_SCALE.body, margin: 0 }}>—</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      {detail.referrals.map((ref) => (
                        <tr key={ref.id}>
                          <td style={tdStyle}>
                            <div style={{ fontWeight: 600 }}>{ref.name || "—"}</div>
                            <div style={{ color: C.muted, fontSize: TYPE_SCALE.meta }}>{ref.email}</div>
                          </td>
                          <td style={{ ...tdStyle, color: C.muted, whiteSpace: "nowrap" }}>
                            {formatDate(ref.signedUpAt)}
                          </td>
                          <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                            {ref.orderCount} · {cents(ref.commissionCents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: TYPE_SCALE.sectionTitle, fontWeight: 600, margin: "0 0 6px" }}>
                {t("affiliate.admin.commissionsTitle")} ({detail.commissions.length})
              </h3>
              {detail.commissions.length === 0 ? (
                <p style={{ color: C.muted, fontSize: TYPE_SCALE.body, margin: 0 }}>—</p>
              ) : (
                <div style={{ overflowX: "auto", maxHeight: 260, overflowY: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      {detail.commissions.map((row) => (
                        <tr key={row.id}>
                          <td style={{ ...tdStyle, color: C.muted, whiteSpace: "nowrap" }}>
                            {formatDate(row.date)}
                          </td>
                          <td style={tdStyle}>{row.serviceTitle || "—"}</td>
                          <td style={{ ...tdStyle, color: C.muted, fontSize: TYPE_SCALE.meta }}>
                            {row.clientName || row.clientEmail || ""}
                          </td>
                          <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                            {cents(row.amountCents)}
                          </td>
                          <td style={tdStyle}>
                            <StatusBadge status={row.status} toneMap={COMMISSION_STATUS_TONE} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: TYPE_SCALE.sectionTitle, fontWeight: 600, margin: "0 0 6px" }}>
                {t("affiliate.admin.batchesTitle")} ({detail.batches.length})
              </h3>
              {detail.batches.length === 0 ? (
                <p style={{ color: C.muted, fontSize: TYPE_SCALE.body, margin: 0 }}>—</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      {detail.batches.map((row) => (
                        <tr key={row.id}>
                          <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12, whiteSpace: "nowrap" }}>
                            {row.periodMonth}
                          </td>
                          <td style={{ ...tdStyle, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                            {cents(row.amountCents)}
                          </td>
                          <td style={tdStyle}>
                            <StatusBadge status={row.status} toneMap={BATCH_STATUS_TONE} />
                          </td>
                          <td style={{ ...tdStyle, fontFamily: "var(--font-mono)", fontSize: 12, color: C.muted }}>
                            {row.reference || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ------------------------- Batch action dialog ------------------------- */}
      <Modal
        open={Boolean(batchAction)}
        title={
          batchAction?.type === "paid"
            ? t("affiliate.admin.markPaid")
            : t("affiliate.admin.markFailed")
        }
        onClose={() => setBatchAction(null)}
        footer={
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setBatchAction(null)}>
              {t("affiliate.admin.closeDetail")}
            </Button>
            <Button onClick={submitBatchAction} loading={actionWorking} disabled={actionWorking}>
              {batchAction?.type === "paid"
                ? t("affiliate.admin.markPaid")
                : t("affiliate.admin.markFailed")}
            </Button>
          </div>
        }
      >
        {batchAction && (
          <div style={{ display: "grid", gap: 12 }}>
            {actionError && <ErrorBox>{actionError}</ErrorBox>}
            <p style={{ margin: 0, fontSize: TYPE_SCALE.body, color: C.muted }}>
              {batchAction.row.affiliateName || batchAction.row.affiliateEmail} ·{" "}
              {batchAction.row.periodMonth} · {cents(batchAction.row.amountCents)}
            </p>
            {batchAction.type === "paid" && (
              <Field label={t("affiliate.admin.reference")} required>
                <Input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  autoComplete="off"
                />
              </Field>
            )}
            <Field
              label={t("affiliate.admin.adminNote")}
              required={batchAction.type === "failed"}
            >
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
