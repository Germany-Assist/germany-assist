import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, History, ShieldCheck, X } from "lucide-react";
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import ModalPortal from "../../../../components/ui/ModalPortal";
import { useDialogA11y } from "../../../../components/ui/useDialogA11y";
import {
  Badge,
  ErrorState,
  Skeleton,
  cancelledByLabel,
  disputeReasonLabel,
  formatDateTime,
  formatMoney,
  refundMethodLabel,
  resolutionLabel,
} from "../../../Dashboard/clientUi";
import {
  deadlineStatus,
  getOrderDeadlines,
} from "../../../../utils/orderDeadline";
import {
  clientBadgeTone,
  disputeDisplayStatus,
  orderStatusLabel,
  orderStatusTone,
  orderTypeLabel,
} from "../../../../utils/orderStatus";

const ACTION_LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 rounded text-[13px] font-medium text-brand-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

const DISPUTE_STATUS_LABELS = {
  open: ["client.status.open", "Open"],
  in_review: ["client.status.inReview", "In review"],
  resolved: ["client.status.resolved", "Resolved"],
  cancelled: ["client.status.cancelled", "Cancelled"],
};

const KNOWN_DISPUTE_REASONS = new Set([
  "service_not_delivered",
  "not_delivered",
  "poor_quality",
  "late_delivery",
  "other",
]);

function disputeReasonText(reason, t) {
  if (!reason) return "";
  const value = String(reason);
  if (KNOWN_DISPUTE_REASONS.has(value)) return disputeReasonLabel(value, t);
  return value;
}

function disputeStatusLabel(status, t) {
  const entry = DISPUTE_STATUS_LABELS[status];
  if (entry) return t(entry[0], entry[1]);
  return String(status || "");
}

function disputeStatusTone(status) {
  if (status === "open" || status === "in_review") return "red";
  if (status === "resolved") return "green";
  return "slate";
}

function payoutStatusLabel(status, t) {
  if (!status) return "";
  if (status === "pending") return t("client.status.pending", "Pending");
  if (status === "processing")
    return t("admin.withdrawals.filter.processing", "Processing");
  if (status === "paid") return t("client.status.paid", "Paid");
  if (status === "failed") return t("admin.withdrawals.filter.failed", "Failed");
  return String(status);
}

function payoutStatusTone(status) {
  if (status === "paid") return "green";
  if (status === "failed") return "red";
  if (status === "pending") return "amber";
  if (status === "processing") return "sky";
  return "slate";
}

function DetailRow({ label, children }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-[13px] leading-6 text-ink-900">
        {children}
      </dd>
    </div>
  );
}

function DrawerSection({ id, title, children }) {
  return (
    <section
      aria-labelledby={id}
      className="border-t border-paper-line pt-4 first:border-t-0 first:pt-0"
    >
      <h3 id={id} className="text-[14px] font-semibold text-ink-950">
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function DeadlinesBlock({ order, t }) {
  const deadlines = getOrderDeadlines(order);
  if (deadlines.length === 0) {
    return <span className="text-ink-400">—</span>;
  }
  return (
    <ul className="space-y-2">
      {deadlines.map((deadline) => {
        const urgency = deadlineStatus(deadline.date);
        return (
          <li
            key={deadline.kind}
            className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-ink-800"
          >
            <span>
              {t(deadline.labelKey, { date: formatDateTime(deadline.date) })}
            </span>
            {urgency === "overdue" && (
              <span className="text-xs font-semibold text-rose-700">
                {t("order.deadline.overdue", "Overdue")}
              </span>
            )}
            {urgency === "soon" && (
              <span className="text-xs font-semibold text-amber-700">
                {t("order.deadline.soon", "Due soon")}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminOrderDetailDrawer({ open, orderId, onClose }) {
  const t = useT();
  const idPrefix = useId();
  const panelRef = useRef(null);
  const titleId = `${idPrefix}-title`;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const requestClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  useDialogA11y(open, requestClose, panelRef);

  useEffect(() => {
    if (!open || !orderId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    setOrder(null);
    adminApis
      .getOrderById(orderId)
      .then((response) => {
        if (cancelled) return;
        const record =
          response?.data && !response.orderId ? response.data : response;
        if (!record) {
          setError(
            t(
              "client.orderDetail.notFoundError",
              "We could not find this order.",
            ),
          );
          return;
        }
        setOrder(record);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, t("admin.common.couldNotLoad")));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, orderId, reloadKey, t]);

  if (!open) return null;

  const provider = order?.provider || order?.serviceProvider || null;
  const client = order?.client || null;
  const dispute = order?.dispute || order?.Dispute || null;
  const disputeStatus = dispute ? disputeDisplayStatus(order) : "";
  const payout = order?.payout || order?.Payout || null;
  const serviceType = order?.serviceType || order?.relatedType || "";
  const isTimeline = serviceType === "timeline";
  const typeLabel = orderTypeLabel(serviceType, t);

  const payoutStatus = order?.payoutStatus || payout?.status || null;
  const amountToPayValue =
    order?.amountToPay !== null && order?.amountToPay !== undefined
      ? order.amountToPay
      : payout?.amountToPay !== null && payout?.amountToPay !== undefined
        ? payout.amountToPay
        : null;
  const hasPayout = Boolean(
    payoutStatus ||
      payout ||
      order?.payoutId ||
      (amountToPayValue !== null && amountToPayValue !== undefined),
  );
  const hasCancellation = Boolean(
    order?.cancellationRequestedAt ||
      order?.cancellationRequestedBy ||
      order?.cancellationReason ||
      order?.declineReason ||
      order?.cancelledAt ||
      order?.cancelledBy ||
      order?.refundMethod ||
      order?.refundedAt,
  );
  const showPayment = hasPayout || hasCancellation;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-ink-950/50"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="relative flex h-full max-h-[100dvh] w-full max-w-lg flex-col overflow-hidden border-s border-paper-line bg-white shadow-lift outline-none"
        >
          <div className="flex items-start justify-between gap-3 border-b border-paper-line px-5 py-4">
            <div className="min-w-0 space-y-2">
              <h2
                id={titleId}
                className="break-words text-[16px] font-semibold text-ink-950"
              >
                {t("admin.orders.detailTitle", "Order {id}", { id: orderId })}
              </h2>
              {order?.status && (
                <Badge
                  tone={clientBadgeTone(orderStatusTone(order.status))}
                >
                  {orderStatusLabel(order.status, t)}
                </Badge>
              )}
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label={t("common.close", "Close")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-700 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            {loading && (
              <div role="status" aria-live="polite" className="space-y-3">
                <span className="sr-only">
                  {t("client.orderDetail.loading", "Loading order")}
                </span>
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="mt-4 h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            )}

            {!loading && error && !order && (
              <ErrorState
                message={error}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            )}

            {!loading && order && (
              <>
                <DrawerSection
                  id={`${idPrefix}-overview`}
                  title={t("admin.orders.detailSection.overview", "Overview")}
                >
                  <dl className="space-y-3">
                    <DetailRow label={t("admin.orders.table.service", "Service")}>
                      <div className="font-medium text-ink-950">
                        {order.serviceTitle ||
                          t("admin.orders.untitled", "Untitled service")}
                        {typeLabel && (
                          <span className="ms-2 text-xs font-normal text-ink-500">
                            {typeLabel}
                          </span>
                        )}
                        {order.relatedLabel && (
                          <span className="ms-2 text-xs font-normal text-ink-500">
                            {order.relatedLabel}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4">
                        {order.serviceId && (
                          <Link
                            to={`/admin/service/${order.serviceId}`}
                            target="_blank"
                            rel="noreferrer noopener"
                            className={ACTION_LINK_CLASS}
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                            {t("admin.orders.viewService", "View service")}
                          </Link>
                        )}
                        {isTimeline && order.relatedId && (
                          <Link
                            to={`/timeline/${order.relatedId}`}
                            target="_blank"
                            rel="noreferrer noopener"
                            className={ACTION_LINK_CLASS}
                          >
                            <History size={14} aria-hidden="true" />
                            {t("admin.orders.viewTimeline", "View timeline")}
                          </Link>
                        )}
                      </div>
                    </DetailRow>

                    <DetailRow
                      label={t("client.orderDetail.provider", "Service provider")}
                    >
                      {provider?.name ? (
                        <div className="space-y-1">
                          {provider.id ? (
                            <Link
                              to={`/service-provider/${provider.id}`}
                              target="_blank"
                              rel="noreferrer noopener"
                              className={ACTION_LINK_CLASS}
                            >
                              <span className="break-words">
                                {provider.name}
                              </span>
                              <ExternalLink size={14} aria-hidden="true" />
                            </Link>
                          ) : (
                            <span className="break-words">{provider.name}</span>
                          )}
                          {provider.isVerified && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <ShieldCheck size={14} aria-hidden="true" />
                              {t(
                                "client.orders.providerVerified",
                                "Verified provider",
                              )}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-ink-400">—</span>
                      )}
                    </DetailRow>

                    <DetailRow label={t("client.orderDetail.client", "Client")}>
                      {client?.name || client?.email ? (
                        <div className="space-y-0.5">
                          <div className="break-words font-medium text-ink-950">
                            {client?.name || "—"}
                          </div>
                          {client?.email && (
                            <div className="break-all text-xs text-ink-500">
                              {client.email}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-ink-400">—</span>
                      )}
                    </DetailRow>

                    <DetailRow label={t("admin.orders.table.amount", "Amount")}>
                      <bdi
                        dir="ltr"
                        className="font-semibold tabular-nums text-ink-950"
                      >
                        {formatMoney(order.amount, order.currency)}
                      </bdi>
                    </DetailRow>

                    <DetailRow label={t("client.orderDetail.created", "Created")}>
                      {formatDateTime(order.createdAt)}
                    </DetailRow>

                    <DetailRow
                      label={t("client.orderDetail.lastUpdated", "Last updated")}
                    >
                      {formatDateTime(order.updatedAt)}
                    </DetailRow>
                  </dl>
                </DrawerSection>

                <DrawerSection
                  id={`${idPrefix}-deadlines`}
                  title={t("admin.orders.detailSection.deadlines", "Deadlines")}
                >
                  <DeadlinesBlock order={order} t={t} />
                </DrawerSection>

                {showPayment && (
                  <DrawerSection
                    id={`${idPrefix}-payment`}
                    title={t(
                      "admin.orders.detailSection.payment",
                      "Payment & payout",
                    )}
                  >
                    <dl className="space-y-3">
                      {hasPayout && (
                        <>
                          {payoutStatus && (
                            <DetailRow
                              label={t(
                                "admin.orders.payoutStatus",
                                "Payout status",
                              )}
                            >
                              <Badge tone={payoutStatusTone(payoutStatus)}>
                                {payoutStatusLabel(payoutStatus, t)}
                              </Badge>
                            </DetailRow>
                          )}
                          {amountToPayValue !== null &&
                            amountToPayValue !== undefined && (
                              <DetailRow
                                label={t(
                                  "admin.orders.amountToProvider",
                                  "Amount to provider",
                                )}
                              >
                                <bdi
                                  dir="ltr"
                                  className="font-semibold tabular-nums text-ink-950"
                                >
                                  {formatMoney(
                                    amountToPayValue,
                                    payout?.currency || order.currency,
                                  )}
                                </bdi>
                              </DetailRow>
                            )}
                        </>
                      )}
                      {(order.cancellationRequestedAt ||
                        order.cancellationRequestedBy) && (
                        <DetailRow
                          label={t(
                            "admin.orders.cancellationRequested",
                            "Cancellation requested",
                          )}
                        >
                          <span>
                            {order.cancellationRequestedAt
                              ? formatDateTime(order.cancellationRequestedAt)
                              : "—"}
                          </span>
                          {order.cancellationRequestedBy && (
                            <span className="ms-2 text-xs text-ink-600">
                              {cancelledByLabel(
                                order.cancellationRequestedBy,
                                t,
                              )}
                            </span>
                          )}
                        </DetailRow>
                      )}
                      {order.declineReason && (
                        <DetailRow
                          label={t(
                            "admin.orders.declineReason",
                            "Decline reason",
                          )}
                        >
                          {order.declineReason}
                        </DetailRow>
                      )}
                      {order.cancelledBy && (
                        <DetailRow
                          label={t(
                            "client.orderDetail.cancelledBy",
                            "Cancelled by",
                          )}
                        >
                          {cancelledByLabel(order.cancelledBy, t)}
                        </DetailRow>
                      )}
                      {order.cancelledAt && (
                        <DetailRow
                          label={t(
                            "client.orderDetail.cancelledAt",
                            "Cancelled on",
                          )}
                        >
                          {formatDateTime(order.cancelledAt)}
                        </DetailRow>
                      )}
                      {order.cancellationReason && (
                        <DetailRow
                          label={t(
                            "client.orderDetail.cancellationReason",
                            "Reason",
                          )}
                        >
                          {order.cancellationReason}
                        </DetailRow>
                      )}
                      {order.refundMethod && (
                        <DetailRow
                          label={t(
                            "client.orderDetail.refundMethod",
                            "Refund method",
                          )}
                        >
                          {refundMethodLabel(order.refundMethod, t)}
                        </DetailRow>
                      )}
                      {order.refundedAt && (
                        <DetailRow
                          label={t(
                            "client.orderDetail.refundedAt",
                            "Refunded on",
                          )}
                        >
                          {formatDateTime(order.refundedAt)}
                        </DetailRow>
                      )}
                    </dl>
                  </DrawerSection>
                )}

                {dispute && (
                  <DrawerSection
                    id={`${idPrefix}-dispute`}
                    title={t("admin.orders.detailSection.dispute", "Dispute")}
                  >
                    <dl className="space-y-3">
                      <DetailRow
                        label={t("admin.common.status", "Status")}
                      >
                        <Badge tone={disputeStatusTone(disputeStatus)}>
                          {disputeStatusLabel(disputeStatus, t)}
                        </Badge>
                      </DetailRow>
                      {dispute.reason && (
                        <DetailRow
                          label={t("provider.orderDetail.reason", "Reason")}
                        >
                          {disputeReasonText(dispute.reason, t)}
                        </DetailRow>
                      )}
                      {dispute.resolution && (
                        <DetailRow
                          label={t(
                            "admin.disputes.resolution",
                            "Resolution",
                          )}
                        >
                          {resolutionLabel(dispute.resolution, t)}
                        </DetailRow>
                      )}
                      {dispute.resolvedAt && (
                        <p className="text-xs text-ink-600">
                          {t(
                            "admin.serviceReview.disputeResolved",
                            "Resolved {date}",
                            { date: formatDateTime(dispute.resolvedAt) },
                          )}
                        </p>
                      )}
                    </dl>
                    <div className="mt-2">
                      <Link
                        to="/dashboard/disputes"
                        onClick={requestClose}
                        className={ACTION_LINK_CLASS}
                      >
                        {t("admin.orders.openDisputes", "Open disputes")}
                      </Link>
                    </div>
                  </DrawerSection>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
