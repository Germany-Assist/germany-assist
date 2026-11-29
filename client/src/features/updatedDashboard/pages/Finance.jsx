import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import {
  getFinanceSummary,
  getFinanceTransactions,
  getWithdrawals,
  requestWithdrawal,
  cancelWithdrawal,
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
  const [tab, setTab] = useState("transactions");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState("Deutsche Bank ···4821 (Default)");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, txData, withdrawalData] = await Promise.all([
        getFinanceSummary(),
        getFinanceTransactions({ limit: 50 }),
        getWithdrawals(),
      ]);
      setSummary(summaryData);
      setTransactions(txData.data || []);
      setWithdrawals(withdrawalData.data || []);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submitWithdrawal = async () => {
    setSaving(true);
    try {
      await requestWithdrawal({ amount: Number(amount), destination });
      setWithdrawOpen(false);
      setAmount("");
      showSnack("Withdrawal requested. Processing takes 1–3 business days.");
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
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
              onClick={() => {
                setAmount(String(summary?.available || ""));
                setWithdrawOpen(true);
              }}
              disabled={!summary?.available}
            >
              Withdraw Funds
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
              Funds are held in escrow until the client approves delivery (or after the 14-day review window).
            </div>
            <div style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
              <Receipt size={14} color={C.blue} style={{ marginTop: "1px" }} />
              Every payout keeps a receipt in the transactions table below for your tax records.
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
                      {["Service", "Client", "Order", "Date", "Gross", "Net", "Status"].map((header) => (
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
                    disabled={!summary?.available}
                    onClick={() => {
                      setAmount(String(summary?.available || ""));
                      setWithdrawOpen(true);
                    }}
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
          <Field label="Amount to withdraw (€)" required>
            <Input
              type="number"
              min={50}
              step="0.01"
              max={summary?.available}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </Field>
          <Field label="Destination account" required>
            <Input
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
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
          <Button icon={ArrowDownToLine} loading={saving} onClick={submitWithdrawal}>
            Confirm withdrawal
          </Button>
        </div>
      </Modal>
    </div>
  );
}
