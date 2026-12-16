import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Ban,
  CheckCircle2,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  approveAdminWithdrawal,
  getAdminWithdrawals,
  markAdminWithdrawalPaid,
  rejectAdminWithdrawal,
} from "../../../../api/adminApis";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  Pagination,
  Textarea,
  formatDateTime,
  formatMoney,
} from "../../../Dashboard/clientUi";
import { Modal, useSnack } from "../../../updatedDashboard/ui";

const STATUS_TONE = {
  requested: "amber",
  processing: "indigo",
  paid: "green",
  failed: "red",
  cancelled: "slate",
};

const FILTERS = ["all", "requested", "processing", "paid", "failed", "cancelled"];

export default function AdminWithdrawals() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState(null);
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminWithdrawals({
        page,
        limit: 20,
        ...(status !== "all" ? { status } : {}),
      });
      setRows(data?.data || []);
      setMeta(data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err?.response?.data?.message || t("admin.common.couldNotLoad"));
    } finally {
      setLoading(false);
    }
  }, [page, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openAction = (row, type) => {
    setAction({ row, type });
    setNote(row.adminNote || "");
    setReference(row.reference || "");
  };

  const approve = async (row) => {
    setWorking(true);
    try {
      await approveAdminWithdrawal(row.id, { adminNote: note });
      showSnack(t("admin.withdrawals.approved"));
      setAction(null);
      await load();
    } catch (err) {
      showSnack(err?.response?.data?.message || t("admin.withdrawals.actionError"), "error");
    } finally {
      setWorking(false);
    }
  };

  const pay = async (row) => {
    setWorking(true);
    try {
      await markAdminWithdrawalPaid(row.id, {
        adminNote: note,
        reference: reference.trim() || undefined,
      });
      showSnack(t("admin.withdrawals.paid"));
      setAction(null);
      await load();
    } catch (err) {
      showSnack(err?.response?.data?.message || t("admin.withdrawals.actionError"), "error");
    } finally {
      setWorking(false);
    }
  };

  const reject = async (row) => {
    setWorking(true);
    try {
      await rejectAdminWithdrawal(row.id, { adminNote: note });
      showSnack(t("admin.withdrawals.rejected"));
      setAction(null);
      await load();
    } catch (err) {
      showSnack(err?.response?.data?.message || t("admin.withdrawals.actionError"), "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-5">
      {snack}
      <PageHeader
        title={t("admin.withdrawals.title")}
        description={t("admin.withdrawals.subtitle")}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((value) => (
          <Button
            key={value}
            variant={status === value ? "primary" : "secondary"}
            onClick={() => {
              setStatus(value);
              setPage(1);
            }}
          >
            {t(`admin.withdrawals.filter.${value}`)}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <LoadingState label={t("admin.withdrawals.loading")} rows={3} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title={t("admin.withdrawals.empty")}
            description={t("admin.withdrawals.emptyHint")}
          />
        </Card>
      ) : (
        <Card>
          <CardHeader
            title={t("provider.finance.withdrawals")}
            description={t("admin.withdrawals.tableHint")}
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-500">
                  {[
                    "provider.finance.reference",
                    "admin.withdrawals.provider",
                    "provider.table.amount",
                    "provider.finance.destination",
                    "provider.table.date",
                    "provider.table.status",
                    "provider.table.action",
                  ].map((key) => (
                    <th key={key} className="border-b border-paper-line px-4 py-3 font-semibold">
                      {t(key)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="border-b border-paper-line/70 px-4 py-3 font-mono text-xs tabular-nums">
                      <div>{row.reference || "—"}</div>
                      {row.payoutReference && (
                        <div className="mt-1 text-xs text-ink-500">
                          {row.payoutReference}
                        </div>
                      )}
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3">
                      <div className="font-semibold text-ink-950">
                        {row.provider?.name || "—"}
                      </div>
                      <div className="text-xs text-ink-500">
                        {row.provider?.email || ""}
                      </div>
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3 font-semibold tabular-nums">
                      {formatMoney(row.amount, row.currency)}
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3 text-xs text-ink-600">
                      {row.destination}
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3 text-xs tabular-nums text-ink-500">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3">
                      <Badge tone={STATUS_TONE[row.status] || "slate"}>
                        {t(`provider.status.${row.status}`)}
                      </Badge>
                    </td>
                    <td className="border-b border-paper-line/70 px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {row.status === "requested" && (
                          <Button
                            variant="secondary"
                            icon={CheckCircle2}
                            onClick={() => openAction(row, "approve")}
                          >
                            {t("admin.withdrawals.approve")}
                          </Button>
                        )}
                        {(row.status === "requested" || row.status === "processing") && (
                          <Button
                            icon={ArrowDownToLine}
                            onClick={() => openAction(row, "pay")}
                          >
                            {t("admin.withdrawals.markPaid")}
                          </Button>
                        )}
                        {(row.status === "requested" || row.status === "processing") && (
                          <Button
                            variant="ghost"
                            icon={Ban}
                            onClick={() => openAction(row, "reject")}
                          >
                            {t("admin.withdrawals.reject")}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onChange={setPage}
          />
        </Card>
      )}

      <Modal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={t(`admin.withdrawals.${action?.type || "approve"}Title`)}
        subtitle={
          action?.row
            ? `${action.row.provider?.name || ""} · ${formatMoney(
                action.row.amount,
                action.row.currency,
              )}`
            : undefined
        }
        width={460}
      >
        <div className="space-y-3">
          {action?.type === "pay" && (
            <Field label={t("admin.withdrawals.referenceLabel")}>
              <input
                className="w-full rounded-xl border border-ink-300 bg-white px-3 py-2 text-sm placeholder:text-ink-400 focus:border-brand-700 focus:outline-none focus:ring-1 focus:ring-brand-700"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder={t("admin.withdrawals.referencePlaceholder")}
              />
            </Field>
          )}
          <Field label={t("admin.withdrawals.note")}>
            <Textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("admin.withdrawals.notePlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAction(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              loading={working}
              onClick={() => {
                if (!action) return;
                if (action.type === "approve") approve(action.row);
                if (action.type === "pay") pay(action.row);
                if (action.type === "reject") reject(action.row);
              }}
            >
              {t(
                `admin.withdrawals.${
                  action?.type === "pay"
                    ? "markPaid"
                    : action?.type || "approve"
                }`,
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
