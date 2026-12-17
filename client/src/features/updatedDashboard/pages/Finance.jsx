import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Clock,
  TrendingUp,
  Briefcase,
  AlertTriangle,
  RefreshCw,
  ArrowDownToLine,
  Ban,
  Receipt,
  Banknote,
  FileDown,
  Printer,
  Settings2,
  X,
  Percent,
  Layers,
} from "lucide-react";
import {
  getFinanceSummary,
  getFinanceTransactions,
  getWithdrawals,
  requestWithdrawal,
  cancelWithdrawal,
  getProviderSettings,
} from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
import { useProfile } from "../../../contexts/ProfileContext";
import { providerFlags } from "../../../utils/providerAccess";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Select,
  Field,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  Pagination,
  money,
  formatDate,
  useSnack,
  errorText,
  useMediaQuery,
  C,
} from "../ui";
import { FilterBar, StatusTabs } from "../providerControls";

const withdrawalTone = {
  requested: "warn",
  processing: "blue",
  paid: "green",
  failed: "red",
  cancelled: "gray",
};

const statusKey = (status) =>
  ({
    requested: "provider.status.requested",
    processing: "provider.status.processing",
    paid: "provider.status.paid",
    failed: "provider.status.failed",
    cancelled: "provider.status.cancelled",
    pending: "provider.status.pending",
  })[status] || status;

const TRANSACTION_STATUSES = ["pending", "processing", "paid", "failed"];

const NON_EARNING_ORDER_STATES = new Set(["cancelled", "refunded"]);
const ESTIMATED_ORDER_STATES = new Set([
  "pending_acceptance",
  "active",
  "pending_completion",
]);

const thStyle = {
  padding: "9px 10px",
  fontSize: "12px",
  fontWeight: 600,
  borderBottom: "1px solid rgb(var(--paper-line))",
  whiteSpace: "nowrap",
  lineHeight: 1.4,
};

const tdStyle = {
  padding: "10px",
  borderBottom: "1px solid rgb(var(--paper-line))",
  whiteSpace: "nowrap",
  fontSize: "13px",
};

function transactionFilterParams(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  return params;
}

function csvCell(value, { guardFormula = true } = {}) {
  let text = String(value ?? "");
  if (guardFormula && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function renderReceiptDocument(popup, { title, subtitle, rows, footer }) {
  const doc = popup.document;
  const root = doc.documentElement || doc.appendChild(doc.createElement("html"));
  const head = doc.head || root.appendChild(doc.createElement("head"));
  const body = doc.body || root.appendChild(doc.createElement("body"));
  while (head.firstChild) head.removeChild(head.firstChild);
  while (body.firstChild) body.removeChild(body.firstChild);

  const charset = doc.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  head.appendChild(charset);
  const titleEl = doc.createElement("title");
  titleEl.textContent = String(title ?? "");
  head.appendChild(titleEl);
  const style = doc.createElement("style");
  style.textContent = `
    body { font-family: Arial, sans-serif; color: #0a0a0a; background: #ffffff; padding: 40px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .muted { color: #6c6c6c; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 26px; }
    td { padding: 10px 0; border-bottom: 1px solid #ebeced; font-size: 13px; }
    td:last-child { text-align: right; font-weight: 600; }
    .footer { margin-top: 30px; font-size: 11px; color: #6c6c6c; }
  `;
  head.appendChild(style);

  const heading = doc.createElement("h1");
  heading.textContent = "Germany Assist";
  body.appendChild(heading);
  const sub = doc.createElement("div");
  sub.className = "muted";
  sub.textContent = String(subtitle ?? "");
  body.appendChild(sub);

  const table = doc.createElement("table");
  rows.forEach(([label, value]) => {
    const row = doc.createElement("tr");
    const labelCell = doc.createElement("td");
    labelCell.textContent = String(label ?? "");
    const valueCell = doc.createElement("td");
    valueCell.textContent = String(value ?? "");
    row.appendChild(labelCell);
    row.appendChild(valueCell);
    table.appendChild(row);
  });
  body.appendChild(table);

  const footerEl = doc.createElement("p");
  footerEl.className = "footer";
  footerEl.textContent = String(footer ?? "");
  body.appendChild(footerEl);
}

function InlineSectionError({ message, onRetry }) {
  const t = useT();
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "9px",
        flexWrap: "wrap",
        background: "rgb(var(--c-red-50))",
        border: "1px solid rgb(var(--c-red-200))",
        color: C.red,
        borderRadius: "8px",
        padding: "9px 12px",
        fontSize: "12px",
        marginBottom: "12px",
        lineHeight: 1.5,
      }}
    >
      <AlertTriangle size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere" }}>
        {message}
      </span>
      {onRetry && (
        <Button
          variant="secondary"
          icon={RefreshCw}
          onClick={onRetry}
          style={{ padding: "5px 10px", fontSize: "12px" }}
        >
          {t("common.retry", "Try again")}
        </Button>
      )}
    </div>
  );
}

export default function Finance() {
  const t = useT();
  const { profile } = useProfile();
  const flags = providerFlags(profile);
  const { canAccessFinance, isOwner } = flags;
  const { snack, showSnack } = useSnack();
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [txMeta, setTxMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState("");
  const [txFilters, setTxFilters] = useState({ status: "", from: "", to: "" });
  const [exporting, setExporting] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalMeta, setWithdrawalMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [withdrawalLoading, setWithdrawalLoading] = useState(true);
  const [withdrawalError, setWithdrawalError] = useState("");
  const [payoutMethod, setPayoutMethod] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [tab, setTab] = useState("transactions");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState("");
  const isWide = useMediaQuery("(min-width: 768px)");
  const summaryRequestRef = useRef(0);
  const txRequestRef = useRef(0);
  const withdrawalRequestRef = useRef(0);
  const settingsRequestRef = useRef(0);

  const loadSummary = useCallback(async () => {
    const requestId = ++summaryRequestRef.current;
    setSummaryLoading(true);
    setSummaryError("");
    try {
      const data = await getFinanceSummary();
      if (requestId !== summaryRequestRef.current) return;
      setSummary(data);
    } catch (err) {
      if (requestId !== summaryRequestRef.current) return;
      setSummaryError(errorText(err, t));
    } finally {
      if (requestId === summaryRequestRef.current) setSummaryLoading(false);
    }
  }, [t]);

  const loadSettings = useCallback(async () => {
    const requestId = ++settingsRequestRef.current;
    setSettingsLoading(true);
    setSettingsError("");
    try {
      const data = await getProviderSettings();
      if (requestId !== settingsRequestRef.current) return;
      setPayoutMethod(data?.payoutMethod || {});
    } catch (err) {
      if (requestId !== settingsRequestRef.current) return;
      setSettingsError(errorText(err, t));
    } finally {
      if (requestId === settingsRequestRef.current) setSettingsLoading(false);
    }
  }, [t]);

  const loadTransactions = useCallback(
    async (page = 1, filters = { status: "", from: "", to: "" }, { clear = false } = {}) => {
      const requestId = ++txRequestRef.current;
      setTxLoading(true);
      setTxError("");
      if (clear) {
        setTransactions([]);
        setTxMeta({ page: 1, totalPages: 1, total: 0 });
      }
      try {
        const data = await getFinanceTransactions({
          page,
          limit: 50,
          ...transactionFilterParams(filters),
        });
        if (requestId !== txRequestRef.current) return;
        setTransactions(data.data || []);
        setTxMeta(
          data.meta || { page, totalPages: 1, total: (data.data || []).length },
        );
      } catch (err) {
        if (requestId !== txRequestRef.current) return;
        setTxError(errorText(err, t));
      } finally {
        if (requestId === txRequestRef.current) setTxLoading(false);
      }
    },
    [t],
  );

  const loadWithdrawals = useCallback(
    async (page = 1) => {
      const requestId = ++withdrawalRequestRef.current;
      setWithdrawalLoading(true);
      setWithdrawalError("");
      try {
        const data = await getWithdrawals({ page, limit: 20 });
        if (requestId !== withdrawalRequestRef.current) return;
        setWithdrawals(data.data || []);
        setWithdrawalMeta(
          data.meta || {
            page,
            totalPages: 1,
            total: (data.data || []).length,
          },
        );
      } catch (err) {
        if (requestId !== withdrawalRequestRef.current) return;
        setWithdrawalError(errorText(err, t));
      } finally {
        if (requestId === withdrawalRequestRef.current) {
          setWithdrawalLoading(false);
        }
      }
    },
    [t],
  );

  useEffect(() => {
    if (!canAccessFinance) return undefined;
    loadSummary();
    if (isOwner) loadSettings();
    loadWithdrawals(1);
    return undefined;
  }, [
    canAccessFinance,
    isOwner,
    loadSummary,
    loadSettings,
    loadWithdrawals,
  ]);

  useEffect(() => {
    if (!canAccessFinance) return undefined;
    loadTransactions(1, txFilters, { clear: true });
    return undefined;
  }, [canAccessFinance, txFilters, loadTransactions]);

  const refreshAll = () => {
    if (!canAccessFinance) return;
    loadSummary();
    if (isOwner) loadSettings();
    loadWithdrawals(1);
    loadTransactions(1, txFilters, { clear: true });
  };

  const updateTxFilter = (key, value) => {
    setTxFilters((prev) =>
      prev[key] === value ? prev : { ...prev, [key]: value },
    );
  };

  const clearTxFilters = () => {
    setTxFilters({ status: "", from: "", to: "" });
  };

  const hasActiveTxFilters = Boolean(
    txFilters.status || txFilters.from || txFilters.to,
  );

  const payoutHolder = String(payoutMethod?.holder ?? "").trim();
  const payoutIban = String(payoutMethod?.iban ?? "").trim();
  const hasPayoutMethod = Boolean(payoutHolder && payoutIban);
  const destination = hasPayoutMethod
    ? `${payoutHolder} · ${String(payoutMethod.bank || "").trim() || t("provider.common.bank")} · ••••${payoutIban
        .replace(/\s+/g, "")
        .slice(-4)}`
    : "";
  const canWithdraw =
    canAccessFinance &&
    isOwner &&
    Boolean(summary?.available) &&
    Number(summary.available) >= 50 &&
    hasPayoutMethod;
  const availableAmount = Number(summary?.available || 0);
  const withdrawReason = canWithdraw
    ? ""
    : summaryLoading && !summary
      ? t("provider.finance.withdrawReasonLoading", "Loading payout details…")
      : summaryError && !summary
        ? t(
            "provider.finance.withdrawReasonSummaryError",
            "Available balance could not load.",
          )
        : settingsLoading && !payoutMethod
          ? t("provider.finance.withdrawReasonLoading", "Loading payout details…")
          : settingsError
            ? t(
                "provider.finance.withdrawReasonSettingsError",
                "Payout settings could not load.",
              )
            : !hasPayoutMethod
              ? t(
                  "provider.finance.withdrawReasonPayout",
                  "Add a payout account in Settings – Payment & billing first.",
                )
              : availableAmount <= 0
                ? t(
                    "provider.finance.withdrawReasonNoBalance",
                    "No available balance to withdraw yet.",
                  )
                : t(
                    "provider.finance.withdrawReason",
                    "Minimum withdrawal €50 — {remaining} to go",
                    { remaining: money(Math.max(50 - availableAmount, 0)) },
                  );

  const feePercent = (() => {
    const fromPercent = Number(summary?.platformFeePercent);
    if (summary?.platformFeePercent !== undefined && Number.isFinite(fromPercent)) {
      return fromPercent;
    }
    const fromRate = Number(summary?.platformFeeRate);
    if (summary?.platformFeeRate !== undefined && Number.isFinite(fromRate)) {
      return Number((fromRate * 100).toFixed(2));
    }
    return 20;
  })();
  const breakdown = summary?.orderBreakdown || null;
  const pendingEarnings =
    breakdown?.pendingEarnings ||
    summary?.pendingEarnings || {
      count: null,
      gross: summary?.escrowGross ?? null,
      fee: null,
      net: summary?.escrow ?? null,
    };
  const disputedEarnings = breakdown?.disputedEarnings || null;
  const totalEarnings = breakdown?.totalEarnings || null;
  const byState = breakdown?.byState || null;
  const ORDER_STATE_KEYS = [
    "pending_acceptance",
    "active",
    "pending_completion",
    "completed",
    "cancelled",
    "refunded",
  ];
  const orderStateLabel = (state) =>
    t(
      `provider.finance.state.${state}`,
      state.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
    );
  const stateLink = (state) =>
    state === "pending_acceptance"
      ? "/dashboard/orders?status=pending_acceptance"
      : state === "pending_completion"
        ? "/dashboard/orders?status=pending_completion"
        : `/dashboard/orders?status=${state}`;
  const validateAmount = (value) => {
    if (!String(value).trim()) return t("provider.finance.amountRequired");
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return t("provider.finance.amountInvalid");
    }
    if (numeric < 50) return t("provider.finance.amountMinimum");
    if (numeric > Number(summary?.available || 0)) {
      return t("provider.finance.amountMax", {
        amount: money(summary?.available || 0),
      });
    }
    return "";
  };

  const openWithdraw = () => {
    setAmount(String(summary?.available || ""));
    setAmountError("");
    setWithdrawOpen(true);
  };

  const submitWithdrawal = async () => {
    const validation = validateAmount(amount);
    setAmountError(validation);
    if (validation) return;
    if (!hasPayoutMethod) {
      setAmountError(t("provider.finance.amountNoPayout"));
      return;
    }
    setSaving(true);
    try {
      await requestWithdrawal({ amount: Number(amount), destination });
      setWithdrawOpen(false);
      setAmount("");
      showSnack(t("provider.finance.withdrawRequested"));
      refreshAll();
    } catch (err) {
      const message = errorText(err, t);
      setAmountError(message);
      showSnack(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const requestCancel = (withdrawal) => {
    if (!isOwner) return;
    setCancelError("");
    setCancelTarget(withdrawal);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    setCancelError("");
    try {
      await cancelWithdrawal(cancelTarget.id);
      showSnack(t("provider.finance.withdrawalCancelled"));
      setCancelTarget(null);
      await Promise.all([
        loadWithdrawals(withdrawalMeta.page || 1),
        loadSummary(),
      ]);
    } catch (err) {
      setCancelError(errorText(err, t));
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = async () => {
    if (txMeta.total === 0 && transactions.length === 0) {
      showSnack(t("provider.finance.noExportData"), "error");
      return;
    }
    setExporting(true);
    try {
      const all = [];
      let page = 1;
      let totalPages = 1;
      do {
        const data = await getFinanceTransactions({
          page,
          limit: 100,
          ...transactionFilterParams(txFilters),
        });
        all.push(...(data.data || []));
        totalPages = Number(data.meta?.totalPages) || 1;
        page += 1;
      } while (page <= totalPages && page <= 100);
      if (all.length === 0) {
        showSnack(t("provider.finance.noExportData"), "error");
        return;
      }
      const header = [
        t("provider.table.date"),
        t("provider.table.order"),
        t("provider.common.service"),
        t("provider.table.client"),
        t("provider.finance.grossEur"),
        t("provider.finance.netEur"),
        t("provider.table.status"),
      ];
      const rows = all.map((transaction) => [
        csvCell(formatDate(transaction.date)),
        csvCell(transaction.orderId || ""),
        csvCell(transaction.service?.title || ""),
        csvCell(transaction.client?.name || ""),
        csvCell(Number(transaction.gross || 0).toFixed(2), {
          guardFormula: false,
        }),
        csvCell(Number(transaction.net || 0).toFixed(2), {
          guardFormula: false,
        }),
        csvCell(transaction.status || ""),
      ]);
      const csv = [
        header.map((value) => csvCell(value)),
        ...rows,
      ]
        .map((row) => row.join(","))
        .join("\r\n");
      const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `germany-assist-transactions-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSnack(
        t("provider.finance.exportedCount", { count: all.length }),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setExporting(false);
    }
  };

  const printReceipt = (transaction) => {
    const popup = window.open("", "_blank", "width=760,height=900");
    if (!popup) {
      showSnack(t("provider.finance.popupBlocked"), "error");
      return;
    }
    const rows = [
      [t("provider.finance.receiptNumber"), transaction.id || "—"],
      [
        t("provider.table.order"),
        transaction.orderId ? `#${transaction.orderId}` : "—",
      ],
      [
        t("provider.common.service"),
        transaction.service?.title || t("provider.common.service"),
      ],
      [
        t("provider.table.client"),
        transaction.client?.name || t("home.roleClient"),
      ],
      [t("provider.table.date"), formatDate(transaction.date)],
      [t("provider.finance.gross"), money(transaction.gross)],
      [t("provider.finance.netToProvider"), money(transaction.net)],
      [t("provider.table.status"), t(statusKey(transaction.status)) || "—"],
    ];
    const footer = t("provider.finance.receiptFooter", {
      date: new Date().toLocaleString("en-GB"),
    });
    renderReceiptDocument(popup, {
      title: t("provider.finance.receiptTitle"),
      subtitle: t("provider.finance.receiptSubtitle"),
      rows,
      footer,
    });
    popup.focus();
    popup.print();
  };

  if (!canAccessFinance) {
    return (
      <div className="ga-page-enter">
        <PageHeader
          title={t("home.finance")}
          subtitle={t("provider.finance.noAccessTitle")}
        />
        <Card>
          <EmptyState
            title={t("provider.finance.noAccessTitle")}
            text={t("provider.finance.noAccessText")}
            action={
              <Button to="/dashboard" variant="secondary">
                {t("provider.finance.backToDashboard")}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("home.finance")}
        subtitle={t("provider.finance.subtitle")}
        actions={
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
              flexWrap: "wrap",
              maxWidth: "calc(100vw - 40px)",
              minWidth: 0,
            }}
          >
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={refreshAll}
              style={{ alignSelf: "flex-start", flexShrink: 0 }}
            >
              {t("provider.common.refresh")}
            </Button>
            {isOwner && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  gap: "4px",
                  maxWidth: "min(320px, calc(100vw - 40px))",
                  minWidth: 0,
                }}
              >
                <Button
                  icon={ArrowDownToLine}
                  onClick={openWithdraw}
                  disabled={!canWithdraw}
                  aria-describedby={
                    !canWithdraw ? "withdraw-disabled-reason" : undefined
                  }
                  style={{ alignSelf: "flex-end" }}
                >
                  {t("provider.finance.withdraw")}
                </Button>
                {!canWithdraw && withdrawReason && (
                  <span
                    id="withdraw-disabled-reason"
                    style={{
                      fontSize: "12px",
                      lineHeight: 1.5,
                      color: C.muted,
                      textAlign: "end",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {withdrawReason}{" "}
                    <Link
                      to="/dashboard/guide"
                      className="ga-target-link"
                      style={{
                        color: C.blue,
                        fontWeight: 600,
                        maxWidth: "100%",
                      }}
                    >
                      {t("provider.finance.withdrawGuide", "Withdrawal rules")}
                    </Link>
                  </span>
                )}
              </div>
            )}
          </div>
        }
      />

      {!isOwner ? (
        <div
          style={{
            display: "flex",
            gap: "9px",
            alignItems: "flex-start",
            background: C.white,
            border: `1px solid ${C.border}`,
            borderRadius: "9px",
            padding: "10px 13px",
            marginBottom: "14px",
            fontSize: "12px",
            color: C.muted,
          }}
        >
          <Settings2 size={15} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1, lineHeight: 1.55 }}>
            {t("provider.finance.readOnlyNotice")}
          </div>
        </div>
      ) : settingsError ? (
        <InlineSectionError
          message={t(
            "provider.finance.payoutSettingsError",
            "Could not load your payout settings: {message}",
            { message: settingsError },
          )}
          onRetry={loadSettings}
        />
      ) : payoutMethod === null && settingsLoading ? (
        <div
          role="status"
          style={{ fontSize: "12px", color: C.muted, marginBottom: "12px" }}
        >
          {t("provider.finance.loadingSettings", "Loading payout settings…")}
        </div>
      ) : !hasPayoutMethod ? (
        <div
          style={{
            display: "flex",
            gap: "9px",
            alignItems: "flex-start",
            background: "rgb(var(--c-amber-50))",
            border: "1px solid rgb(var(--c-amber-200))",
            borderRadius: "9px",
            padding: "10px 13px",
            marginBottom: "14px",
            fontSize: "12px",
            color: "rgb(var(--c-amber-800))",
          }}
        >
          <Settings2 size={15} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1, lineHeight: 1.55 }}>
            {t("provider.finance.noPayoutPrefix")}{" "}
            <Link
              to="/dashboard/settings?section=billing"
              className="ga-target-link"
              style={{
                color: "rgb(var(--c-amber-800))",
                fontWeight: 700,
                maxWidth: "100%",
              }}
            >
              {t("provider.nav.settings")} · {t("provider.settings.billing")}
            </Link>{" "}
            {t("provider.finance.noPayoutSuffix")}
          </div>
        </div>
      ) : null}

      {summaryError && (
        <InlineSectionError message={summaryError} onRetry={loadSummary} />
      )}
      {summaryLoading && !summary && (
        <div
          role="status"
          style={{ fontSize: "12px", color: C.muted, marginBottom: "10px" }}
        >
          {t("provider.finance.loading", "Loading your wallet…")}
        </div>
      )}

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard
          label={t("home.availableBalance")}
          value={summary ? money(summary.available) : summaryLoading ? "…" : "—"}
          hint={t("provider.finance.availableHint")}
          icon={Wallet}
          tone={C.green}
        />
        <StatCard
          label={t("provider.finance.pendingEarningsTile", "Pending earnings (net)")}
          value={
            summary
              ? money(pendingEarnings?.net ?? summary.escrow ?? 0)
              : summaryLoading
                ? "…"
                : "—"
          }
          hint={`${t(
            "provider.finance.pendingNetHint",
            "Net after {percent}% Germany Assist fee",
            { percent: feePercent },
          )}${
            summary && pendingEarnings?.count !== null && pendingEarnings?.count !== undefined
              ? ` · ${t("provider.finance.orderCount", "Orders: {count}", {
                  count: pendingEarnings.count,
                })}`
              : ""
          }`}
          icon={Clock}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.finance.totalEarnings", "Total earnings")}
          value={
            summary
              ? totalEarnings
                ? money(totalEarnings.net)
                : "—"
              : summaryLoading
                ? "…"
                : "—"
          }
          hint={t(
            "provider.finance.totalEarningsHint",
            "Completed orders without an open dispute, net of fees",
          )}
          icon={TrendingUp}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.finance.disputedEarnings", "Disputed earnings")}
          value={
            summary
              ? money(disputedEarnings?.net ?? 0)
              : summaryLoading
                ? "…"
                : "—"
          }
          hint={t(
            "provider.finance.disputedEarningsHint",
            "Orders with an open or in-review dispute",
          )}
          icon={AlertTriangle}
          tone={C.red}
        />
      </div>

      <Card style={{ marginBottom: "14px" }}>
        <CardHeader
          title={t("provider.finance.breakdownTitle", "Orders by state")}
          subtitle={t(
            "provider.finance.breakdownHint",
            "Order counts and amounts across every state. Earnings are shown net after the {percent}% Germany Assist commission.",
            { percent: feePercent },
          )}
          actions={
            <Badge tone="green">
              <Percent size={11} aria-hidden="true" />
              {t("provider.finance.commissionBadge", "Commission {percent}%", {
                percent: feePercent,
              })}
            </Badge>
          }
        />
        {summary ? (
          <>
            {isWide && (
            <div
              style={{ overflowX: "auto" }}
              className="ga-scroll"
              role="region"
              aria-label={t(
                "provider.finance.breakdownTableAria",
                "Order breakdown by state",
              )}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "13px",
                }}
              >
                <thead>
                  <tr style={{ color: C.muted, textAlign: "left" }}>
                    <th style={thStyle}>
                      {t("provider.finance.stateColumn", "State")}
                    </th>
                    <th style={thStyle}>
                      {t("provider.finance.ordersColumn", "Orders")}
                    </th>
                    <th style={thStyle}>
                      {t("provider.finance.grossColumn", "Gross")}
                    </th>
                    <th style={thStyle}>
                      {t("provider.finance.netColumn", "Net to you")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ORDER_STATE_KEYS.map((state) => {
                    const row = byState?.[state];
                    const isNonEarning = NON_EARNING_ORDER_STATES.has(state);
                    const isEstimate = ESTIMATED_ORDER_STATES.has(state);
                    return (
                      <tr key={state} className="ga-row">
                        <td style={tdStyle}>
                          <Link
                            to={stateLink(state)}
                            className="ga-target-link"
                            style={{
                              color: C.blue,
                              fontWeight: 600,
                              textDecoration: "none",
                            }}
                          >
                            {orderStateLabel(state)}
                          </Link>
                        </td>
                        <td style={tdStyle}>{row ? row.count : "—"}</td>
                        <td style={tdStyle}>{row ? money(row.gross) : "—"}</td>
                        <td
                          style={{
                            ...tdStyle,
                            fontWeight: isNonEarning ? 600 : 700,
                            color: isNonEarning
                              ? C.muted
                              : isEstimate
                                ? C.text
                                : C.green,
                          }}
                        >
                          {row && !isNonEarning ? money(row.net) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
            {!isWide && (
            <div>
              {ORDER_STATE_KEYS.map((state) => {
                const row = byState?.[state];
                const isNonEarning = NON_EARNING_ORDER_STATES.has(state);
                const isEstimate = ESTIMATED_ORDER_STATES.has(state);
                return (
                  <div
                    key={state}
                    style={{
                      padding: "12px 14px",
                      borderBottom: `1px solid ${C.border}`,
                      display: "grid",
                      gap: "5px",
                    }}
                  >
                    <Link
                      to={stateLink(state)}
                      className="ga-target-link"
                      style={{
                        color: C.blue,
                        fontWeight: 700,
                        fontSize: "13px",
                        textDecoration: "none",
                      }}
                    >
                      {orderStateLabel(state)}
                    </Link>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr auto",
                        gap: "4px 12px",
                        fontSize: "12.5px",
                        color: C.muted,
                      }}
                    >
                      <span>{t("provider.finance.ordersColumn", "Orders")}</span>
                      <span style={{ color: C.text, fontWeight: 600 }}>
                        {row ? row.count : "—"}
                      </span>
                      <span>{t("provider.finance.grossColumn", "Gross")}</span>
                      <span style={{ color: C.text, fontWeight: 600 }}>
                        {row ? money(row.gross) : "—"}
                      </span>
                      <span>{t("provider.finance.netColumn", "Net to you")}</span>
                      <span
                        style={{
                          color: isNonEarning
                            ? C.muted
                            : isEstimate
                              ? C.text
                              : C.green,
                          fontWeight: isNonEarning ? 600 : 700,
                        }}
                      >
                        {row && !isNonEarning ? money(row.net) : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
            <div
              style={{
                padding: "10px 14px",
                fontSize: "12px",
                color: C.muted,
                lineHeight: 1.5,
                display: "grid",
                gap: "4px",
              }}
            >
              <span>
                {t(
                  "provider.finance.nonEarningNote",
                  "Cancelled and refunded orders are never paid out.",
                )}
              </span>
              <span>
                {t(
                  "provider.finance.pendingEstimateNote",
                  "Pending states show projected net estimates until the order is completed.",
                )}
              </span>
            </div>
          </>
        ) : null}
      </Card>

      {summary?.openDisputes > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgb(var(--c-red-50))",
            border: "1px solid rgb(var(--c-red-200))",
            borderRadius: "9px",
            padding: "9px 13px",
            marginBottom: "14px",
            fontSize: "12px",
            color: C.red,
          }}
        >
          <AlertTriangle size={14} />
          <div style={{ flex: 1 }}>
            {t("provider.finance.disputeWarning", {
              count: summary.openDisputes,
            })}
          </div>
        </div>
      )}

      <Card style={{ marginBottom: "14px", padding: "12px 14px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            flexWrap: "wrap",
            fontSize: "12.5px",
            color: C.muted,
            lineHeight: 1.5,
          }}
        >
          <Banknote size={14} color={C.blue} style={{ marginTop: "2px" }} aria-hidden="true" />
          <span style={{ flex: "1 1 260px" }}>
            {t("provider.finance.scheduleEscrow")}
          </span>
          <span style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
            <Receipt size={14} color={C.blue} aria-hidden="true" />
            {t("provider.finance.scheduleCsv")}
          </span>
        </div>
      </Card>

      <StatusTabs
        ariaLabel={t("provider.finance.history")}
        items={[
          {
            value: "transactions",
            label: t("provider.finance.transactions"),
            count: txMeta.total || transactions.length,
          },
          {
            value: "withdrawals",
            label: t("provider.finance.withdrawals"),
            count: withdrawalMeta.total ?? withdrawals.length,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      <Card>
        {tab === "transactions" ? (
          <>
            <CardHeader
              title={t("provider.finance.history")}
              subtitle={t("provider.finance.historyHint")}
              actions={
                <Button
                  variant="secondary"
                  icon={FileDown}
                  loading={exporting}
                  onClick={exportCsv}
                  disabled={txMeta.total === 0 && transactions.length === 0}
                  style={{ padding: "6px 10px", fontSize: "12px" }}
                >
                  {t("provider.finance.exportShort")}
                </Button>
              }
            />
            <FilterBar
              label={t(
                "provider.finance.filterAria",
                "Filter transactions",
              )}
              actions={
                <Button
                  variant="secondary"
                  icon={X}
                  disabled={!hasActiveTxFilters}
                  onClick={clearTxFilters}
                >
                  {t("provider.finance.clearFilters", "Clear filters")}
                </Button>
              }
            >
              <Field
                label={t("provider.finance.filterStatus", "Status")}
                style={{ flex: "1 1 150px", minWidth: 0 }}
              >
                <Select
                  value={txFilters.status}
                  onChange={(event) =>
                    updateTxFilter("status", event.target.value)
                  }
                >
                  <option value="">
                    {t("provider.finance.filterAllStatuses", "All statuses")}
                  </option>
                  {TRANSACTION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(statusKey(status))}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label={t("provider.finance.filterFrom", "From")}
                style={{ flex: "1 1 145px", minWidth: 0 }}
              >
                <Input
                  type="date"
                  value={txFilters.from}
                  max={txFilters.to || undefined}
                  onChange={(event) =>
                    updateTxFilter("from", event.target.value)
                  }
                />
              </Field>
              <Field
                label={t("provider.finance.filterTo", "To")}
                style={{ flex: "1 1 145px", minWidth: 0 }}
              >
                <Input
                  type="date"
                  value={txFilters.to}
                  min={txFilters.from || undefined}
                  onChange={(event) =>
                    updateTxFilter("to", event.target.value)
                  }
                />
              </Field>
            </FilterBar>
            {txError && (
              <div style={{ padding: "12px 14px 0" }}>
                <InlineSectionError
                  message={txError}
                  onRetry={() =>
                    loadTransactions(txMeta.page || 1, txFilters)
                  }
                />
              </div>
            )}
            {transactions.length === 0 ? (
              txLoading ? (
                <Loading label={t("provider.finance.loadingTransactions", "Loading transactions…")} />
              ) : txError ? null : (
                <EmptyState
                  title={
                    hasActiveTxFilters
                      ? t(
                          "provider.finance.noFilteredTransactions",
                          "No transactions match these filters",
                        )
                      : t("provider.finance.noTransactions")
                  }
                  text={
                    hasActiveTxFilters
                      ? t(
                          "provider.finance.noFilteredTransactionsText",
                          "Try a different status or date range, or clear the filters.",
                        )
                      : t("provider.finance.noTransactionsText")
                  }
                  action={
                    hasActiveTxFilters ? (
                      <Button
                        variant="secondary"
                        icon={X}
                        onClick={clearTxFilters}
                      >
                        {t("provider.finance.clearFilters", "Clear filters")}
                      </Button>
                    ) : undefined
                  }
                />
              )
            ) : (
              <div style={{ overflowX: "auto" }} className="ga-scroll hidden lg:block">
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
                        "provider.table.service",
                        "provider.table.client",
                        "provider.table.order",
                        "provider.table.date",
                        "provider.finance.gross",
                        "provider.finance.net",
                        "provider.table.status",
                        "provider.finance.receipt",
                      ].map((headerKey) => (
                        <th
                          key={headerKey}
                          style={{
                            padding: "9px 14px",
                            fontSize: "12px",
                            fontWeight: 600,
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
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="ga-row">
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                            fontWeight: 600,
                          }}
                        >
                          {transaction.service?.title ||
                            t("provider.common.service")}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {transaction.client?.name || t("home.roleClient")}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                            fontFamily: "var(--font-mono)",
                            fontSize: "12px",
                          }}
                        >
                          #{transaction.orderId || "—"}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {formatDate(transaction.date)}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {money(transaction.gross)}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                            fontWeight: 700,
                            color: C.green,
                          }}
                        >
                          {money(transaction.net)}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          <Badge
                            tone={
                              withdrawalTone[transaction.status] || "warn"
                            }
                          >
                            {t(statusKey(transaction.status))}
                          </Badge>
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          <Button
                            variant="secondary"
                            icon={Printer}
                            aria-label={t("provider.finance.printReceiptAria", {
                              orderId: transaction.orderId || "—",
                            })}
                            onClick={() => printReceipt(transaction)}
                            style={{ padding: "5px 9px", fontSize: "12px" }}
                          >
                            {t("provider.finance.print")}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {transactions.length > 0 && (
              <div className="lg:hidden">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    style={{
                      padding: "13px 14px",
                      borderBottom: `1px solid rgb(var(--paper-line))`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "13px", fontWeight: 600 }}>
                          {transaction.service?.title || t("provider.common.service")}
                        </div>
                        <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>
                          {transaction.client?.name || t("home.roleClient")} ·{" "}
                          {formatDate(transaction.date)}
                        </div>
                      </div>
                      <Badge
                        tone={
                          withdrawalTone[transaction.status] || "warn"
                        }
                      >
                        {t(statusKey(transaction.status))}
                      </Badge>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginTop: "8px", fontSize: "12px" }}>
                      <span style={{ fontFamily: "var(--font-mono)", color: C.blue }}>
                        #{transaction.orderId || "—"}
                      </span>
                      <span style={{ color: C.muted }}>
                        {t("provider.finance.gross")}: {money(transaction.gross)}
                      </span>
                      <span style={{ fontWeight: 700, color: C.green }}>
                        {t("provider.finance.net")}: {money(transaction.net)}
                      </span>
                    </div>
                    <div style={{ marginTop: "10px" }}>
                      <Button
                        variant="secondary"
                        icon={Printer}
                        aria-label={t("provider.finance.printReceiptAria", {
                          orderId: transaction.orderId || "—",
                        })}
                        onClick={() => printReceipt(transaction)}
                        style={{ padding: "5px 9px", fontSize: "12px" }}
                      >
                        {t("provider.finance.print")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {(txMeta.totalPages > 1 || txLoading) && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 14px",
                  borderTop: `1px solid ${C.border}`,
                  fontSize: "12px",
                  color: C.muted,
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <span>
                  {t("provider.common.pageOf", {
                    page: txMeta.page,
                    pages: txMeta.totalPages,
                  })}
                </span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <Button
                    variant="secondary"
                    disabled={txLoading || txMeta.page <= 1}
                    onClick={() =>
                      loadTransactions(txMeta.page - 1, txFilters)
                    }
                  >
                    {t("provider.common.previous")}
                  </Button>
                  <Button
                    variant="secondary"
                    loading={txLoading}
                    disabled={txMeta.page >= txMeta.totalPages}
                    onClick={() =>
                      loadTransactions(txMeta.page + 1, txFilters)
                    }
                  >
                    {t("provider.common.next")}
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <CardHeader
              title={t("provider.finance.withdrawalsTitle")}
              subtitle={t("provider.finance.withdrawalsHint")}
            />
            {withdrawalError && (
              <div style={{ padding: "12px 14px 0" }}>
                <InlineSectionError
                  message={withdrawalError}
                  onRetry={() =>
                    loadWithdrawals(withdrawalMeta.page || 1)
                  }
                />
              </div>
            )}
            {withdrawals.length === 0 ? (
              withdrawalLoading ? (
                <Loading label={t("provider.finance.loadingWithdrawals", "Loading withdrawals…")} />
              ) : withdrawalError ? null : (
                <EmptyState
                  title={t("provider.finance.noWithdrawals")}
                  text={t("provider.finance.noWithdrawalsText")}
                  action={
                    isOwner ? (
                      <Button
                        icon={ArrowDownToLine}
                        disabled={!canWithdraw}
                        onClick={openWithdraw}
                      >
                        {t("provider.finance.withdraw")}
                      </Button>
                    ) : undefined
                  }
                />
              )
            ) : (
              <>
              <div style={{ overflowX: "auto" }} className="ga-scroll hidden lg:block">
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
                        "provider.finance.reference",
                        "provider.finance.destination",
                        "provider.table.amount",
                        "provider.finance.requested",
                        "provider.table.status",
                        "provider.table.action",
                      ].map((headerKey) => (
                        <th
                          key={headerKey}
                          style={{
                            padding: "9px 14px",
                            fontSize: "12px",
                            fontWeight: 600,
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
                    {withdrawals.map((withdrawal) => (
                      <tr key={withdrawal.id} className="ga-row">
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                            fontFamily: "var(--font-mono)",
                            fontSize: "12px",
                            maxWidth: "260px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          <div>{withdrawal.reference || "—"}</div>
                          {withdrawal.payoutReference && (
                            <div style={{ color: C.muted, marginTop: "4px", fontFamily: "inherit" }}>
                              <span style={{ fontWeight: 600 }}>
                                {t(
                                  "provider.finance.payoutReference",
                                  "Payout reference",
                                )}
                                :
                              </span>{" "}
                              {withdrawal.payoutReference}
                            </div>
                          )}
                          {withdrawal.adminNote && (
                            <div style={{ color: C.muted, marginTop: "4px", fontFamily: "inherit", whiteSpace: "pre-wrap" }}>
                              <span style={{ fontWeight: 600 }}>
                                {t("provider.finance.adminNote", "Admin note")}:
                              </span>{" "}
                              {withdrawal.adminNote}
                            </div>
                          )}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {withdrawal.destination}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                            fontWeight: 700,
                          }}
                        >
                          {money(withdrawal.amount)}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {formatDate(withdrawal.createdAt)}
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          <Badge
                            tone={withdrawalTone[withdrawal.status] || "gray"}
                          >
                            {t(statusKey(withdrawal.status))}
                          </Badge>
                        </td>
                        <td
                          style={{
                            padding: "11px 14px",
                            borderBottom: `1px solid rgb(var(--paper-line))`,
                          }}
                        >
                          {isOwner && withdrawal.status === "requested" && (
                            <Button
                              variant="ghost"
                              icon={Ban}
                              onClick={() => requestCancel(withdrawal)}
                              style={{ padding: "5px 9px", fontSize: "12px" }}
                            >
                              {t("provider.finance.cancelWithdrawalConfirm")}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:hidden">
                {withdrawals.map((withdrawal) => (
                  <div
                    key={withdrawal.id}
                    style={{
                      padding: "13px 14px",
                      borderBottom: `1px solid rgb(var(--paper-line))`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: C.blue }}>
                          {withdrawal.reference || "—"}
                        </div>
                        <div style={{ fontSize: "12px", color: C.muted, marginTop: "3px", wordBreak: "break-word" }}>
                          {withdrawal.destination}
                        </div>
                        {withdrawal.payoutReference && (
                          <div style={{ fontSize: "12px", color: C.muted, marginTop: "4px", overflowWrap: "anywhere" }}>
                            <span style={{ fontWeight: 600 }}>
                              {t(
                                "provider.finance.payoutReference",
                                "Payout reference",
                              )}
                              :
                            </span>{" "}
                            {withdrawal.payoutReference}
                          </div>
                        )}
                        {withdrawal.adminNote && (
                          <div style={{ fontSize: "12px", color: C.muted, marginTop: "4px", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
                            <span style={{ fontWeight: 600 }}>
                              {t("provider.finance.adminNote", "Admin note")}:
                            </span>{" "}
                            {withdrawal.adminNote}
                          </div>
                        )}
                      </div>
                      <Badge tone={withdrawalTone[withdrawal.status] || "gray"}>
                        {t(statusKey(withdrawal.status))}
                      </Badge>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700 }}>
                        {money(withdrawal.amount)}
                      </span>
                      <span style={{ fontSize: "12px", color: C.muted }}>
                        {formatDate(withdrawal.createdAt)}
                      </span>
                      {isOwner && withdrawal.status === "requested" && (
                        <Button
                          variant="ghost"
                          icon={Ban}
                          onClick={() => requestCancel(withdrawal)}
                          style={{ padding: "5px 9px", fontSize: "12px" }}
                        >
                          {t("provider.finance.cancelWithdrawalConfirm")}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Pagination
                page={withdrawalMeta.page || 1}
                pages={withdrawalMeta.totalPages || 1}
                loading={withdrawalLoading}
                onPrevious={() =>
                  loadWithdrawals(Math.max((withdrawalMeta.page || 1) - 1, 1))
                }
                onNext={() =>
                  loadWithdrawals((withdrawalMeta.page || 1) + 1)
                }
              />
              </>
            )}
          </>
        )}
      </Card>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (busyId === null) setCancelTarget(null);
        }}
        preventClose={busyId !== null}
        title={t("provider.finance.cancelWithdrawalTitle")}
        subtitle={t("provider.finance.cancelWithdrawalBody", {
          amount: money(cancelTarget?.amount),
          destination: cancelTarget?.destination || "—",
        })}
        width={440}
      >
        <ErrorBox>{cancelError}</ErrorBox>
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
            disabled={busyId !== null}
            onClick={() => setCancelTarget(null)}
          >
            {t("provider.finance.cancelWithdrawalKeep")}
          </Button>
          <Button
            variant="danger"
            icon={Ban}
            loading={busyId !== null}
            onClick={confirmCancel}
          >
            {busyId !== null
              ? t("provider.finance.cancelling")
              : t("provider.finance.cancelWithdrawalConfirm")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={withdrawOpen}
        onClose={() => {
          if (!saving) setWithdrawOpen(false);
        }}
        preventClose={saving}
        title={t("provider.finance.withdrawTitle")}
        subtitle={t("provider.finance.withdrawSubtitle", {
          amount: money(summary?.available),
        })}
        width={440}
      >
        <div style={{ display: "grid", gap: "11px" }}>
          <Field
            label={t("provider.finance.amountLabel")}
            required
            hint={
              amountError
                ? undefined
                : t("provider.finance.amountHint", {
                    amount: money(summary?.available || 0),
                  })
            }
          >
            <Input
              type="number"
              min={50}
              step="0.01"
              max={summary?.available}
              value={amount}
              aria-invalid={Boolean(amountError)}
              aria-describedby={
                amountError ? "withdraw-amount-error" : undefined
              }
              onChange={(event) => {
                setAmount(event.target.value);
                setAmountError(validateAmount(event.target.value));
              }}
            />
            {amountError && (
              <span
                id="withdraw-amount-error"
                role="alert"
                style={{ color: C.red, fontSize: "12px" }}
              >
                {amountError}
              </span>
            )}
          </Field>
          <Field label={t("provider.finance.destinationLabel")} required>
            {hasPayoutMethod ? (
              <div
                style={{
                  background: C.light,
                  border: `1px solid ${C.border}`,
                  borderRadius: "8px",
                  padding: "9px 11px",
                  fontSize: "12px",
                  color: C.text,
                }}
              >
                {destination}
              </div>
            ) : (
              <div
                style={{
                  background: "rgb(var(--c-amber-50))",
                  border: "1px solid rgb(var(--c-amber-200))",
                  borderRadius: "8px",
                  padding: "9px 11px",
                  fontSize: "12px",
                  color: "rgb(var(--c-amber-800))",
                  lineHeight: 1.55,
                }}
              >
                {t("provider.finance.noPayoutInlinePrefix")}{" "}
                <Link
                  to="/dashboard/settings?section=billing"
                  className="ga-target-link"
                  style={{
                    color: "rgb(var(--c-amber-800))",
                    fontWeight: 700,
                    maxWidth: "100%",
                  }}
                >
                  {t("provider.nav.settings")}
                </Link>
                {t("provider.finance.noPayoutInlineSuffix")}
              </div>
            )}
          </Field>
          <div
            style={{
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "12px",
              color: C.muted,
              display: "grid",
              gap: "4px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{t("provider.finance.withdrawalAmount")}</span>
              <strong style={{ color: C.text }}>{money(amount || 0)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{t("provider.finance.processingFee")}</span>
              <strong style={{ color: C.green }}>
                {t("provider.common.free")}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{t("provider.finance.youReceive")}</span>
              <strong style={{ color: C.text }}>{money(amount || 0)}</strong>
            </div>
          </div>
          <div style={{ fontSize: "12px", color: C.muted }}>
            {t("provider.finance.processingNote")}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            icon={ArrowDownToLine}
            loading={saving}
            onClick={submitWithdrawal}
            disabled={!hasPayoutMethod || saving}
          >
            {t("provider.finance.confirm")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
