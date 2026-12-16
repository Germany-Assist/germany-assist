import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  getAdminDisputes,
  markAdminDisputeInReview,
  resolveAdminDispute,
} from "../../../../api/adminApis";
import DisputeThread from "../../../../components/ui/dashboard/DisputeThread";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  Textarea,
  disputeReasonLabel,
  formatDateTime,
  formatMoney,
  resolutionLabel,
  statusLabel,
} from "../../../Dashboard/clientUi";
import { Modal, useSnack } from "../../../updatedDashboard/ui";

const TABS = ["all", "open", "in_review", "resolved", "cancelled"];

function defaultResolution(row) {
  if (row?.refundable !== false) return "buyer_won";
  if (row?.orderStatus === "pending_completion") return "provider_won";
  return "cancelled";
}

export default function AdminDisputes() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);
  const [resolution, setResolution] = useState("buyer_won");
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [resolveError, setResolveError] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminDisputes({
        page,
        limit: 20,
        ...(tab !== "all" ? { status: tab } : {}),
      });
      setRows(data?.data || []);
      setMeta(data?.meta || { page, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err?.response?.data?.message || t("admin.common.couldNotLoad"));
    } finally {
      setLoading(false);
    }
  }, [page, tab, t]);

  useEffect(() => {
    load();
  }, [load]);

  const markInReview = async (row) => {
    setWorking(true);
    try {
      await markAdminDisputeInReview(row.id);
      showSnack(t("admin.disputes.reviewing"));
      await load();
    } catch (err) {
      showSnack(
        err?.response?.data?.message || t("admin.disputes.actionError"),
        "error",
      );
    } finally {
      setWorking(false);
    }
  };

  const openResolve = (row) => {
    setTarget(row);
    setResolution(defaultResolution(row));
    setNote(row.resolutionNote || "");
    setRefundAmount("");
    setResolveError("");
  };

  const resolve = async () => {
    if (!target) return;
    const remaining = Number(target.payment?.remainingEuros);
    let parsedRefund = null;
    if (resolution === "partial_refund") {
      parsedRefund = Number(refundAmount);
      if (!Number.isFinite(parsedRefund) || parsedRefund <= 0) {
        setResolveError(
          t(
            "admin.disputes.partialAmountRequired",
            "Enter a refund amount greater than zero.",
          ),
        );
        return;
      }
      if (
        Number.isFinite(remaining) &&
        (parsedRefund >= remaining || parsedRefund <= 0)
      ) {
        setResolveError(
          t(
            "admin.disputes.partialAmountRange",
            "A partial refund must be less than the remaining paid amount ({amount}).",
            { amount: formatMoney(remaining, target.currency || "eur") },
          ),
        );
        return;
      }
    }
    setResolveError("");
    setWorking(true);
    try {
      const result = await resolveAdminDispute(target.id, {
        resolution,
        note: note.trim() || undefined,
        ...(resolution === "partial_refund"
          ? { refundAmount: parsedRefund }
          : {}),
      });
      const warning = result?.releaseError;
      if (warning) {
        showSnack(
          t("admin.disputes.resolvedWithWarning", { warning }),
          "error",
        );
      } else if (result?.fallbackToCredit) {
        showSnack(
          t(
            "admin.disputes.resolvedCreditFallback",
            "Dispute resolved, but the card refund could not be completed; the client received account credit instead.",
          ),
          "error",
        );
      } else if (result?.refundId) {
        showSnack(t("admin.disputes.refundCreated", { id: result.refundId }));
      } else {
        showSnack(t("admin.disputes.resolved"));
      }
      setTarget(null);
      setNote("");
      setRefundAmount("");
      await load();
    } catch (err) {
      const message =
        err?.response?.data?.message || t("admin.disputes.actionError");
      setResolveError(message);
      showSnack(message, "error");
    } finally {
      setWorking(false);
    }
  };

  const activeCase = (row) =>
    ["open", "in_review"].includes(String(row.status || ""));

  return (
    <div className="space-y-5">
      {snack}
      <PageHeader
        title={t("admin.disputes.title")}
        description={t("admin.disputes.subtitle")}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((value) => (
          <Button
            key={value}
            variant={tab === value ? "primary" : "secondary"}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
          >
            {t(`admin.disputes.tab.${value}`)}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <LoadingState label={t("provider.disputes.loading")} rows={3} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={t("admin.disputes.empty")}
            description={t("admin.disputes.emptyHint")}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id}>
              <CardHeader
                title={disputeReasonLabel(row.reason, t)}
                description={t("admin.disputes.orderLine", {
                  order: row.orderId,
                  date: formatDateTime(row.createdAt),
                })}
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={row.status} />
                    {row.resolution && (
                      <Badge tone="indigo">
                        {resolutionLabel(row.resolution, t)}
                      </Badge>
                    )}
                    {Number(row.reopenCount || 0) > 0 && (
                      <Badge tone="slate">
                        {t("admin.disputes.reopenedBadge", "Reopened")}
                      </Badge>
                    )}
                  </div>
                }
              />
              <div className="space-y-3 p-5">
                <div className="grid gap-3 rounded-xl border border-ink-200 bg-ink-50/70 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                      {t("admin.disputes.context.order", "Order")}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-ink-800">
                      <span className="font-semibold">#{row.orderId}</span>
                      {row.orderStatus && (
                        <Badge tone="slate">
                          {statusLabel(row.orderStatus, t)}
                        </Badge>
                      )}
                    </div>
                    <Link
                      to={`/dashboard/orders?order=${encodeURIComponent(row.orderId)}`}
                      className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-700 underline underline-offset-2"
                    >
                      {t("admin.disputes.context.openOrder", "View order record")}
                      <ExternalLink size={12} aria-hidden="true" />
                    </Link>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                      {t("admin.disputes.context.service", "Service")}
                    </div>
                    <div className="mt-0.5 text-ink-800">
                      {row.serviceTitle || t("provider.common.notProvided")}
                    </div>
                    {row.orderAmount !== null &&
                      row.orderAmount !== undefined && (
                        <div className="mt-1 text-xs text-ink-600">
                          {t("admin.disputes.context.orderAmount", {
                            amount: formatMoney(
                              row.orderAmount,
                              row.currency || "eur",
                            ),
                          })}
                        </div>
                      )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                      {t("admin.disputes.context.parties", "Parties")}
                    </div>
                    <div className="mt-0.5 text-ink-800">
                      {row.client?.name || t("provider.disputes.clientUnavailable")}
                      {row.client?.email ? ` · ${row.client.email}` : ""}
                    </div>
                    <div className="mt-1 text-xs text-ink-600">
                      {t("admin.disputes.context.providerLine", {
                        provider: row.provider?.name
                          ? `${row.provider.name}${row.provider.email ? ` · ${row.provider.email}` : ""}`
                          : t(
                              "admin.disputes.context.providerUnknown",
                              "Provider",
                            ),
                      })}
                    </div>
                  </div>
                  {row.payment && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                        {t("admin.disputes.context.payment", "Payment & refunds")}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-700">
                        <span>
                          {t("admin.disputes.context.paid", {
                            amount: formatMoney(
                              row.payment.totalEuros,
                              row.currency || "eur",
                            ),
                          })}
                        </span>
                        <span>
                          {t("admin.disputes.context.cardPart", {
                            amount: formatMoney(
                              row.payment.cardEuros,
                              row.currency || "eur",
                            ),
                          })}
                        </span>
                        <span>
                          {t("admin.disputes.context.creditPart", {
                            amount: formatMoney(
                              row.payment.creditEuros,
                              row.currency || "eur",
                            ),
                          })}
                        </span>
                        <span className="font-semibold">
                          {t("admin.disputes.context.remaining", {
                            amount: formatMoney(
                              row.payment.remainingEuros,
                              row.currency || "eur",
                            ),
                          })}
                        </span>
                      </div>
                    </div>
                  )}
                  {Number(row.providerTotalOrders || 0) > 0 && (
                    <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 text-xs text-ink-600">
                      <Users size={13} aria-hidden="true" />
                      {t("admin.disputes.context.providerCancellations", {
                        cancelled: Number(row.providerCancelledOrders || 0),
                        total: Number(row.providerTotalOrders || 0),
                      })}
                    </div>
                  )}
                  {activeCase(row) && row.responseDeadline && (
                    <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 text-xs text-ink-600">
                      <Clock size={13} aria-hidden="true" />
                      {t("admin.disputes.context.responseDeadline", {
                        date: formatDateTime(row.responseDeadline),
                      })}
                    </div>
                  )}
                </div>

                <DisputeThread dispute={row} />

                {row.resolution && row.resolutionNote && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <strong>{t("admin.disputes.note")}:</strong>{" "}
                    {row.resolutionNote}
                  </div>
                )}
                {row.resolution &&
                  row.resolutionAmount !== null &&
                  row.resolutionAmount !== undefined && (
                    <p className="text-xs text-ink-600">
                      {t("admin.disputes.refundedAmount", {
                        amount: formatMoney(
                          Number(row.resolutionAmount),
                          row.currency || "eur",
                        ),
                      })}
                    </p>
                  )}
                <div className="flex flex-wrap gap-2">
                  {row.status === "open" && (
                    <Button
                      variant="secondary"
                      icon={Scale}
                      loading={working}
                      onClick={() => markInReview(row)}
                    >
                      {t("admin.disputes.markInReview")}
                    </Button>
                  )}
                  {row.status !== "resolved" && (
                    <Button
                      icon={CheckCircle2}
                      onClick={() => openResolve(row)}
                    >
                      {t("admin.disputes.resolve")}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onChange={setPage}
      />

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        preventClose={working}
        title={t("admin.disputes.resolveTitle")}
        subtitle={
          target
            ? `${disputeReasonLabel(target.reason, t)} · #${target.orderId}`
            : undefined
        }
        width={540}
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle size={16} className="mr-1 inline" aria-hidden="true" />
            {t("admin.disputes.resolveWarning")}
          </div>
          {resolveError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {resolveError}
            </div>
          )}
          <Field label={t("admin.disputes.resolution")} required>
            <Select
              value={resolution}
              onChange={(event) => setResolution(event.target.value)}
            >
              <option
                value="buyer_won"
                disabled={target?.refundable === false}
              >
                {t("admin.disputes.buyerWon")}
              </option>
              <option
                value="provider_won"
                disabled={target?.orderStatus !== "pending_completion"}
              >
                {t("admin.disputes.providerWon")}
              </option>
              <option
                value="partial_refund"
                disabled={
                  target?.refundable === false ||
                  target?.orderStatus !== "pending_completion"
                }
              >
                {t(
                  "admin.disputes.partialRefund",
                  "Partial refund — refund part and release the rest",
                )}
              </option>
              <option value="cancelled">{t("admin.disputes.cancelled")}</option>
            </Select>
          </Field>
          {resolution === "partial_refund" && (
            <Field
              label={t(
                "admin.disputes.partialAmountLabel",
                "Refund amount (EUR)",
              )}
              hint={
                target?.payment
                  ? t("admin.disputes.partialAmountHint", {
                      amount: formatMoney(
                        Number(target.payment.remainingEuros || 0),
                        target.currency || "eur",
                      ),
                    })
                  : undefined
              }
              required
            >
              <Input
                type="number"
                min="0.01"
                step="0.01"
                max={
                  target?.payment
                    ? Number(target.payment.remainingEuros || 0)
                    : undefined
                }
                value={refundAmount}
                onChange={(event) => setRefundAmount(event.target.value)}
              />
            </Field>
          )}
          <div className="rounded-xl bg-ink-50 px-3 py-2 text-xs leading-5 text-ink-600">
            {resolution === "buyer_won" &&
              t(
                "admin.disputes.buyerWonHint",
                "Refunds the remaining paid amount to the client (card first, then account credit) and closes the order.",
              )}
            {resolution === "provider_won" &&
              t(
                "admin.disputes.providerWonHint",
                "Releases the order's escrow to the provider and completes the order.",
              )}
            {resolution === "partial_refund" &&
              t(
                "admin.disputes.partialRefundHint",
                "Refunds the amount you enter, then releases the remaining escrow to the provider as a reduced payout and completes the order.",
              )}
            {resolution === "cancelled" &&
              t(
                "admin.disputes.cancelledHint",
                "Dismisses the dispute and leaves the order unchanged. If the order is awaiting completion, the existing review window and automatic escrow release still apply.",
              )}
          </div>
          {resolution === "cancelled" &&
            target?.orderStatus === "pending_completion" &&
            target?.orderReviewEndsAt && (
              <p className="text-xs leading-5 text-amber-800">
                {t("admin.disputes.autoReleaseNote", {
                  date: formatDateTime(target.orderReviewEndsAt),
                })}
              </p>
            )}
          {target?.orderStatus &&
            target.orderStatus !== "pending_completion" &&
            resolution !== "buyer_won" && (
              <p className="text-xs text-amber-800">
                {t("admin.disputes.providerWonNeedsDelivery")}
              </p>
            )}
          {target?.orderStatus === "refunded" && (
            <p className="text-xs text-amber-800">
              {t("admin.disputes.refundedOrderHint")}
            </p>
          )}
          {target?.refundable === false &&
            target?.orderStatus !== "refunded" &&
            target?.orderStatus !== "pending_completion" && (
              <p className="text-xs text-amber-800">
                {t("admin.disputes.notRefundableHint")}
              </p>
            )}
          <Field label={t("admin.disputes.note")}>
            <Textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("admin.disputes.notePlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button loading={working} onClick={resolve}>
              {t("admin.disputes.confirmResolve")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
