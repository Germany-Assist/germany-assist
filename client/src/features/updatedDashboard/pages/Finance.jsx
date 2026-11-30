import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import {
  getFinanceSummary,
  getFinanceTransactions,
  getWithdrawals,
  requestWithdrawal,
  cancelWithdrawal,
  getProviderSettings,
} from "../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Field,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  money,
  formatDate,
  useSnack,
  errorText,
  C,
} from "../ui";

const withdrawalTone = {
  requested: "warn",
  processing: "blue",
  paid: "green",
  failed: "red",
  cancelled: "gray",
};

export default function Finance() {
  const { snack, showSnack } = useSnack();
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [payoutMethod, setPayoutMethod] = useState(null);
  const [tab, setTab] = useState("transactions");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, txData, withdrawalData, settingsData] = await Promise.all([
        getFinanceSummary(),
        getFinanceTransactions({ limit: 50 }),
        getWithdrawals(),
        getProviderSettings(),
      ]);
      setSummary(summaryData);
      setTransactions(txData.data || []);
      setWithdrawals(withdrawalData.data || []);
      setPayoutMethod(settingsData?.payoutMethod || {});
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasPayoutMethod = Boolean(
    payoutMethod?.holder?.trim() && payoutMethod?.iban?.trim(),
  );
  const destination = hasPayoutMethod
    ? `${payoutMethod.holder} · ${payoutMethod.bank || "Bank"} · ••••${String(
        payoutMethod.iban,
      ).replace(/\s+/g, "").slice(-4)}`
    : "";

  const validateAmount = (value) => {
    if (!String(value).trim()) return "Enter an amount to withdraw.";
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return "Enter a valid amount.";
    }
    if (numeric < 50) return "The minimum withdrawal is €50.";
    if (numeric > Number(summary?.available || 0)) {
      return `You can withdraw up to ${money(summary?.available || 0)}.`;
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
      setAmountError("Add payout details in Settings before requesting a withdrawal.");
      return;
    }
    setSaving(true);
    try {
      await requestWithdrawal({ amount: Number(amount), destination });
      setWithdrawOpen(false);
      setAmount("");
      showSnack("Withdrawal requested. Processing takes 1–3 business days.");
      load();
    } catch (err) {
      const message = errorText(err);
      setAmountError(message);
      showSnack(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (withdrawal) => {
    setBusyId(withdrawal.id);
    try {
      await cancelWithdrawal(withdrawal.id);
      showSnack("Withdrawal cancelled.");
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    if (transactions.length === 0) {
      showSnack("There are no transactions to export yet.", "error");
      return;
    }
    const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const header = [
      "Date",
      "Order",
      "Service",
      "Client",
      "Gross (EUR)",
      "Net (EUR)",
      "Status",
    ];
    const rows = transactions.map((transaction) => [
      formatDate(transaction.date),
      transaction.orderId || "",
      transaction.service?.title || "",
      transaction.client?.name || "",
      Number(transaction.gross || 0).toFixed(2),
      Number(transaction.net || 0).toFixed(2),
      transaction.status || "",
    ]);
    const csv = [header, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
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
    showSnack("Transactions exported as CSV.");
  };

  const printReceipt = (transaction) => {
    const popup = window.open("", "_blank", "width=760,height=900");
    if (!popup) {
      showSnack("Allow pop-ups to print a receipt.", "error");
      return;
    }
    const rows = [
      ["Receipt number", transaction.id || "—"],
      ["Order", transaction.orderId ? `#${transaction.orderId}` : "—"],
      ["Service", transaction.service?.title || "Service"],
      ["Client", transaction.client?.name || "Client"],
      ["Date", formatDate(transaction.date)],
      ["Gross", money(transaction.gross)],
      ["Net to provider", money(transaction.net)],
      ["Status", transaction.status || "—"],
    ];
    popup.document.write(`<!doctype html><html><head><title>Germany Assist receipt</title>
      <style>
        body { font-family: Arial, sans-serif; color: #0a0f1e; padding: 40px; }
        h1 { font-size: 22px; margin: 0 0 4px; }
        .muted { color: #6b7280; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 26px; }
        td { padding: 10px 0; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
        td:last-child { text-align: right; font-weight: 600; }
        .total { font-size: 18px; font-weight: 700; }
        .footer { margin-top: 30px; font-size: 11px; color: #6b7280; }
      </style></head><body>
      <h1>Germany Assist</h1>
      <div class="muted">Provider payout receipt · EUR</div>
      <table>${rows
        .map(
          ([label, value]) =>
            `<tr><td>${label}</td><td>${String(value)
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")}</td></tr>`,
        )
        .join("")}</table>
      <p class="footer">Generated ${new Date().toLocaleString("en-GB")}. This receipt
      reflects the transaction data currently stored by Germany Assist.</p>
      </body></html>`);
    popup.document.close();
    popup.focus();
    popup.print();
  };

  if (loading && !summary) return <Loading label="Loading your wallet…" />;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Finance"
        subtitle="Manage your earnings, request withdrawals and track every transaction from your GA Wallet."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button
              icon={ArrowDownToLine}
              onClick={openWithdraw}
              disabled={!summary?.available || !hasPayoutMethod}
            >
              Withdraw Funds
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {!hasPayoutMethod && (
        <div
          style={{
            display: "flex",
            gap: "9px",
            alignItems: "flex-start",
            background: "rgba(217,119,6,0.07)",
            border: "1px solid rgba(217,119,6,0.20)",
            borderRadius: "9px",
            padding: "10px 13px",
            marginBottom: "14px",
            fontSize: "12px",
            color: C.warn,
          }}
        >
          <Settings2 size={15} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1, lineHeight: 1.55 }}>
            No payout account is saved. Add your account holder and IBAN in{" "}
            <Link to="/updated-dashboard/settings" style={{ color: C.warn, fontWeight: 700 }}>
              Settings → Payment &amp; Billing
            </Link>{" "}
            before requesting a withdrawal.
          </div>
        </div>
      )}

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard label="Available balance" value={money(summary?.available)} hint="Ready to withdraw · no fees" icon={Wallet} tone={C.green} />
        <StatCard label="Pending earnings" value={money(summary?.escrow)} hint="In escrow until completion" icon={Clock} tone={C.warn} />
        <StatCard label="This month's revenue" value={money(summary?.monthRevenue)} hint="Released to your wallet" icon={TrendingUp} tone={C.blue} />
        <StatCard label="Active services" value={summary?.activeServices ?? 0} hint="Live listings" icon={Briefcase} tone={C.sky} />
      </div>

      {summary?.openDisputes > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(220,38,38,0.06)",
            border: "1px solid rgba(220,38,38,0.18)",
            borderRadius: "9px",
            padding: "9px 13px",
            marginBottom: "14px",
            fontSize: "12px",
            color: C.red,
          }}
        >
          <AlertTriangle size={14} />
          <div style={{ flex: 1 }}>
            {summary.openDisputes} order{summary.openDisputes === 1 ? "" : "s"} under dispute review.
            Escrow funds stay protected until the resolution is final.
          </div>
        </div>
      )}

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <Card>
          <CardHeader title="Wallet at a glance" subtitle="How your money moves through escrow" />
          <div style={{ padding: "14px 16px", display: "grid", gap: "10px" }}>
            {[
              { label: "Pending earnings (escrow)", value: summary?.escrow, tone: "warn" },
              { label: "Available to withdraw", value: summary?.available, tone: "green" },
              { label: "Requested / processing", value: (summary?.withdrawals?.requested || 0) + (summary?.withdrawals?.processing || 0), tone: "blue" },
              { label: "Paid out to date", value: summary?.withdrawals?.paid || 0, tone: "gray" },
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: "12.5px",
                }}
              >
                <span style={{ color: C.muted }}>{row.label}</span>
                <span style={{ fontWeight: 700 }}>{money(row.value)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Payout schedule" subtitle="Minimum withdrawal €50" />
          <div style={{ padding: "14px 16px", display: "grid", gap: "10px", fontSize: "12px", color: C.muted }}>
            <div style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
              <Banknote size={14} color={C.blue} style={{ marginTop: "1px" }} />
              Funds are held in escrow until the client approves delivery (or after the
              14-day review window if no dispute is raised).
            </div>
            <div style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
              <Receipt size={14} color={C.blue} style={{ marginTop: "1px" }} />
              Export a CSV for your tax records, or print a receipt for any individual
              transaction from the table below.
            </div>
            <div>
              <Button
                variant="secondary"
                icon={FileDown}
                onClick={exportCsv}
                disabled={transactions.length === 0}
              >
                Export transactions (CSV)
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <Tabs
        items={[
          { value: "transactions", label: "Transactions", count: transactions.length },
          { value: "withdrawals", label: "Withdrawals", count: withdrawals.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      <Card>
        {tab === "transactions" ? (
          <>
            <CardHeader
              title="Transaction history"
              subtitle="Net amounts released from escrow into your wallet."
              actions={
                <Button
                  variant="secondary"
                  icon={FileDown}
                  onClick={exportCsv}
                  disabled={transactions.length === 0}
                  style={{ padding: "6px 10px", fontSize: "11px" }}
                >
                  Export CSV
                </Button>
              }
            />
            {transactions.length === 0 ? (
              <EmptyState
                title="No transactions yet"
                text="Completed orders will appear here once payment is released."
              />
            ) : (
              <div style={{ overflowX: "auto" }} className="ga-scroll">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: C.muted, textAlign: "left" }}>
                      {["Service", "Client", "Order", "Date", "Gross", "Net", "Status", "Receipt"].map((header) => (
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
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="ga-row">
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontWeight: 600 }}>
                          {transaction.service?.title || "Service"}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {transaction.client?.name || "Client"}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontFamily: "monospace", fontSize: "11px" }}>
                          #{transaction.orderId || "—"}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {formatDate(transaction.date)}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {money(transaction.gross)}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontWeight: 700, color: C.green }}>
                          {money(transaction.net)}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          <Badge tone={transaction.status === "paid" ? "green" : transaction.status === "processing" ? "blue" : "warn"}>
                            {transaction.status}
                          </Badge>
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          <Button
                            variant="secondary"
                            icon={Printer}
                            aria-label={`Print receipt for order ${transaction.orderId || "unknown"}`}
                            onClick={() => printReceipt(transaction)}
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            Print
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            <CardHeader title="Withdrawal requests" subtitle="Requested, processing and paid transfers." />
            {withdrawals.length === 0 ? (
              <EmptyState
                title="No withdrawals yet"
                text="Your first withdrawal will appear here with its reference number."
                action={
                  <Button
                    icon={ArrowDownToLine}
                    disabled={!summary?.available || !hasPayoutMethod}
                    onClick={openWithdraw}
                  >
                    Withdraw funds
                  </Button>
                }
              />
            ) : (
              <div style={{ overflowX: "auto" }} className="ga-scroll">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: C.muted, textAlign: "left" }}>
                      {["Reference", "Destination", "Amount", "Requested", "Status", "Action"].map((header) => (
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
                    {withdrawals.map((withdrawal) => (
                      <tr key={withdrawal.id} className="ga-row">
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontFamily: "monospace", fontSize: "11px" }}>
                          {withdrawal.reference || "—"}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {withdrawal.destination}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontWeight: 700 }}>
                          {money(withdrawal.amount)}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {formatDate(withdrawal.createdAt)}
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          <Badge tone={withdrawalTone[withdrawal.status] || "gray"}>
                            {withdrawal.status}
                          </Badge>
                        </td>
                        <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                          {withdrawal.status === "requested" && (
                            <Button
                              variant="ghost"
                              icon={Ban}
                              loading={busyId === withdrawal.id}
                              onClick={() => cancel(withdrawal)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Cancel
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw funds"
        subtitle={`Available balance: ${money(summary?.available)} · Minimum withdrawal €50`}
        width={440}
      >
        <div style={{ display: "grid", gap: "11px" }}>
          <Field
            label="Amount to withdraw (€)"
            required
            hint={
              amountError
                ? undefined
                : `Minimum €50 · Available ${money(summary?.available || 0)}`
            }
          >
            <Input
              type="number"
              min={50}
              step="0.01"
              max={summary?.available}
              value={amount}
              aria-invalid={Boolean(amountError)}
              aria-describedby={amountError ? "withdraw-amount-error" : undefined}
              onChange={(event) => {
                setAmount(event.target.value);
                setAmountError(validateAmount(event.target.value));
              }}
            />
            {amountError && (
              <span
                id="withdraw-amount-error"
                role="alert"
                style={{ color: C.red, fontSize: "11px" }}
              >
                {amountError}
              </span>
            )}
          </Field>
          <Field label="Destination account" required>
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
                  background: "rgba(217,119,6,0.07)",
                  border: "1px solid rgba(217,119,6,0.20)",
                  borderRadius: "8px",
                  padding: "9px 11px",
                  fontSize: "11.5px",
                  color: C.warn,
                  lineHeight: 1.55,
                }}
              >
                No payout account is saved.{" "}
                <Link to="/updated-dashboard/settings" style={{ color: C.warn, fontWeight: 700 }}>
                  Add it in Settings
                </Link>{" "}
                first.
              </div>
            )}
          </Field>
          <div
            style={{
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "11.5px",
              color: C.muted,
              display: "grid",
              gap: "4px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Withdrawal amount</span>
              <strong style={{ color: C.text }}>{money(amount || 0)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Processing fee</span>
              <strong style={{ color: C.green }}>Free</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>You receive</span>
              <strong style={{ color: C.text }}>{money(amount || 0)}</strong>
            </div>
          </div>
          <div style={{ fontSize: "11px", color: C.muted }}>
            Processing takes 1–3 business days. You can cancel while the request is still pending.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
          <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>
            Cancel
          </Button>
          <Button
            icon={ArrowDownToLine}
            loading={saving}
            onClick={submitWithdrawal}
            disabled={!hasPayoutMethod}
          >
            Confirm withdrawal
          </Button>
        </div>
      </Modal>
    </div>
  );
}
