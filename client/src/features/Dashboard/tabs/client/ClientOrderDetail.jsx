import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  RefreshCw,
  Scale,
  ShoppingBag,
  UserRound,
  Video,
} from "lucide-react";
import {
  confirmClientOrder,
  downloadClientInvoice,
  fetchClientOrderDetail,
  openNewDispute,
  requestOrderCancellation,
} from "../../../../api/clientUserApis";
import DisputeModal from "../../../../components/ui/dashboard/DisputeModal";
import ModalPortal from "../../../../components/ui/ModalPortal";
import { useDialogA11y } from "../../../../components/ui/useDialogA11y";
import { useLanguage, useT } from "../../../../i18n/index.jsx";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  sessionCountLabel,
  summarizeSessions,
} from "../../../service/sessions";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  StatusBadge,
  disputeReasonLabel,
  errorText,
  formatDateTime,
  formatMoney,
  resolutionLabel,
  refundMethodLabel,
  cancelledByLabel,
  statusLabel,
} from "../../clientUi";

function normalizeOrder(response) {
  if (!response) return null;
  if (Object.prototype.hasOwnProperty.call(response, "data")) {
    if (Array.isArray(response.data)) return response.data[0] || null;
    return response.data || null;
  }
  if (response.id) return response;
  if (response.order) return response.order;
  return null;
}

export default function ClientOrderDetail() {
  const t = useT();
  const { language } = useLanguage();
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");
  const [reloadKey, setReloadKey] = useState(0);
  const confirmDialogRef = useRef(null);
  useDialogA11y(
    confirmOpen,
    () => {
      if (!confirming) setConfirmOpen(false);
    },
    confirmDialogRef,
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setStatus(null);
    try {
      const response = await fetchClientOrderDetail(orderId);
      const normalized = normalizeOrder(response);
      if (!normalized) {
        setStatus(404);
        setError(t("client.orderDetail.notFoundError"));
      } else {
        setOrder(normalized);
      }
    } catch (err) {
      const code = err?.response?.status;
      setStatus(code || 500);
      if (code === 404) {
        setError(t("client.orderDetail.notFoundDescription"));
      } else if (code === 403) {
        setError(t("client.orderDetail.forbiddenDescription"));
      } else {
        setError(errorText(err, t("client.orderDetail.loadError"), t));
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, t]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const handleDispute = async (data) => {
    setNotice("");
    setNoticeTone("success");
    try {
      const { files = [], ...payload } = data;
      const response = await openNewDispute(
        { ...payload, orderId },
        files,
      );
      setNotice(response?.message || t("client.orders.disputeOpened"));
      setDisputeOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.orders.disputeOpenError"), t));
      throw err;
    }
  };

  const handleConfirmDelivery = async () => {
    if (confirming) return;
    setConfirming(true);
    setConfirmError("");
    setNotice("");
    setNoticeTone("success");
    try {
      await confirmClientOrder(order.orderId);
      setConfirmOpen(false);
      setNotice(t("client.orderDetail.deliveryConfirmed"));
      setReloadKey((key) => key + 1);
    } catch (err) {
      setConfirmError(
        errorText(err, t("client.orderDetail.confirmDeliveryError"), t),
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleRequestCancellation = async () => {
    setCancelling(true);
    setNotice("");
    try {
      await requestOrderCancellation(order.orderId, "Requested by client");
      setNoticeTone("success");
      setNotice(
        t(
          "client.orderDetail.cancellationRequested",
          "Cancellation requested. The provider must agree before the order is cancelled and refunded.",
        ),
      );
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(
        errorText(err, t("client.orderDetail.cancelError", "Could not request cancellation"), t),
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleInvoice = async () => {
    setDownloading(true);
    setNotice("");
    try {
      const blob = await downloadClientInvoice(order.orderId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${order.orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNoticeTone("error");
      setNotice(
        errorText(err, t("client.orderDetail.invoiceError", "Invoice is not available yet"), t),
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("client.orderDetail.loadingTitle")}
          description={t("client.orderDetail.loadingDescription")}
        />
        <LoadingState label={t("client.orderDetail.loading")} rows={3} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-5">
        <Link
          to="/dashboard/orders"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-ink-900 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t("client.orderDetail.back")}
        </Link>
        <PageHeader
          title={
            status === 403
              ? t("client.orderDetail.deniedTitle")
              : status === 404
                ? t("client.orderDetail.notFoundTitle")
                : t("client.orderDetail.loadErrorTitle", "We could not load this order")
          }
          description={
            status === 403
              ? t("client.orderDetail.deniedDescription")
              : status === 404
                ? t("client.orderDetail.notFoundPageDescription")
                : t(
                    "client.orderDetail.loadErrorDescription",
                    "Check your connection and try again.",
                  )
          }
        />
        <ErrorState
          title={
            status === 403
              ? t("client.orderDetail.accessDenied")
              : status === 404
                ? t("client.orderDetail.unavailable")
                : t("client.orderDetail.loadErrorTitle", "We could not load this order")
          }
          message={error}
          onRetry={
            status === 403 || status === 404
              ? undefined
              : () => setReloadKey((key) => key + 1)
          }
        />
      </div>
    );
  }

  const hasDispute = Boolean(order.dispute);
  const openDispute =
    Boolean(order.dispute) &&
    ["open", "in_review"].includes(String(order.dispute.status || ""));
  const disputeOrderOpen =
    order.status === "active" || order.status === "pending_completion";
  const canDispute = !hasDispute && disputeOrderOpen;
  const canReopenDispute = hasDispute && !openDispute && disputeOrderOpen;
  const canConfirmDelivery =
    !openDispute && order.status === "pending_completion";
  const cancellationReason =
    order.cancellationReason || order.declineReason || "";
  const hasCancellationInfo =
    Boolean(cancellationReason) ||
    Boolean(order.cancelledAt) ||
    Boolean(order.cancelledBy) ||
    Boolean(order.refundMethod) ||
    ["cancelled", "refunded"].includes(order.status);
  const provider =
    order.serviceProvider || order.provider || order.ServiceProvider || null;
  const client = order.client || order.user || null;
  const conversationTarget = order.orderId || "";
  const schedule = summarizeSessions(order.sessions || []);
  const scheduledSessions = [...schedule.sessions].sort(
    (a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      String(a.start).localeCompare(String(b.start)),
  );
  let escrowNote = "";
  if (order.status === "pending_acceptance") {
    escrowNote = t(
      "client.orderDetail.escrowPendingAcceptance",
      "Your payment is held until the provider accepts this order. If they decline or do not respond in time, it is returned to you automatically.",
    );
  } else if (order.status === "active") {
    escrowNote = t(
      "client.orderDetail.escrowActive",
      "Your payment stays in escrow while the provider works. It is only released after delivery is confirmed or the review window ends without a dispute.",
    );
  } else if (order.status === "pending_completion") {
    escrowNote = t(
      "client.orderDetail.escrowReview",
      "Your payment is protected until {date}. Confirm delivery when you are satisfied, or open a dispute before then; otherwise the escrow is released to the provider automatically.",
      {
        date: order.reviewEndsAt
          ? formatDateTime(order.reviewEndsAt)
          : t("client.orderDetail.reviewWindowEndFallback", "the review window ends"),
      },
    );
  } else if (order.status === "completed") {
    escrowNote = t(
      "client.orderDetail.escrowReleased",
      "The escrow has been released to the provider for this order.",
    );
  } else if (order.status === "refunded") {
    escrowNote = t(
      "client.orderDetail.escrowRefunded",
      "This order was refunded. Refunds go back to your original card where possible, or to your Germany Assist account credit.",
    );
  } else if (order.status === "cancelled") {
    escrowNote = t(
      "client.orderDetail.escrowCancelled",
      "This order was cancelled and any payment returned according to the refund method below.",
    );
  }

  return (
    <div className="space-y-5">
      <DisputeModal
        isOpen={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        itemName={
          order.serviceTitle ||
          t("client.orders.disputeItem", null, { id: order.orderId })
        }
        onSubmit={handleDispute}
      />

      {confirmOpen && (
        <ModalPortal>
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4">
          <div
            className="absolute inset-0 bg-ink-950/60"
            onClick={() => !confirming && setConfirmOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={confirmDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delivery-title"
            tabIndex={-1}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-paper-line bg-white p-6 shadow-lift outline-none"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={24} aria-hidden="true" />
            </div>
            <h2
              id="confirm-delivery-title"
              className="mt-4 text-xl font-bold text-ink-950"
            >
              {t("client.orderDetail.confirmDeliveryTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-600">
              {t("client.orderDetail.confirmDeliveryBody", null, {
                amount: formatMoney(order.amount, order.currency),
              })}
            </p>
            {confirmError && (
              <div role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                {confirmError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={confirming}
                onClick={() => {
                  if (!confirming) {
                    setConfirmOpen(false);
                    setConfirmError("");
                  }
                }}
              >
                {t("common.cancel")}
              </Button>
              <Button loading={confirming} onClick={handleConfirmDelivery}>
                {t("client.orderDetail.confirmDeliveryAction")}
              </Button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      <Link
        to="/dashboard/orders"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-ink-900 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t("client.orderDetail.back")}
      </Link>

      <PageHeader
        title={order.serviceTitle || t("client.orderDetail.loadingTitle")}
        description={t("client.orders.orderNumber", null, {
          id: order.orderId,
        })}
        actions={
          <>
            {canConfirmDelivery && (
              <Button
                icon={CheckCircle2}
                onClick={() => {
                  setConfirmError("");
                  setConfirmOpen(true);
                }}
              >
                {t("client.orderDetail.confirmDelivery")}
              </Button>
            )}
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              {t("client.common.refresh")}
            </Button>
          </>
        }
      />

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      <Card>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.status} />
              <Badge tone="slate">
                {order.serviceType === "timeline"
                  ? t("client.orders.timeline")
                  : t("client.orders.oneTime")}
              </Badge>
              {openDispute && <Badge tone="red">{t("home.disputed")}</Badge>}
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink-950">
              {order.serviceTitle || t("client.orders.serviceOrder")}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {t("client.orderDetail.purchasedOn", null, {
                date: formatDateTime(order.createdAt),
              })}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-paper-line bg-paper-subtle px-5 py-4 text-left sm:text-right">
            <p className="text-xs font-semibold text-ink-500">
              {t("client.table.amount")}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">
              {formatMoney(order.amount, order.currency)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-paper-line p-4">
          {order.serviceType === "timeline" && order.relatedId && (
            <Link
              to={`/timeline/${order.relatedId}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <ExternalLink size={16} aria-hidden="true" />
              {t("client.orderDetail.openTimeline")}
            </Link>
          )}
          {conversationTarget && (
            <Link
              to={`/dashboard/messages?order=${encodeURIComponent(
                conversationTarget,
              )}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <MessageSquare size={16} aria-hidden="true" />
              {t("client.orderDetail.goConversation")}
            </Link>
          )}
          <Link
            to={order.serviceId ? `/service/${order.serviceId}` : "/services"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ShoppingBag size={16} aria-hidden="true" />
            {t("client.common.viewService")}
          </Link>
        </div>
      </Card>

      {order.serviceType === "timeline" && schedule.sessionCount > 0 && (
        <Card>
          <CardHeader
            title={t("client.orderDetail.scheduleTitle")}
            description={t("client.orderDetail.scheduleDescription")}
          />
          <div className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="m-0 text-[13.5px] font-semibold text-ink-950">
                {sessionCountLabel(schedule.sessionCount, t)}
              </p>
              <p className="m-0 font-mono text-xs text-ink-600">
                {t("service.schedule.hoursTotal", {
                  hours: formatHours(schedule.totalMinutes),
                })}
              </p>
            </div>
            <ul className="m-0 mt-3 grid list-none gap-2 p-0 sm:grid-cols-2">
              {scheduledSessions.map((session, index) => (
                <li
                  key={`${session.date}-${session.start}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-paper-line bg-paper-subtle px-3 py-2 text-[12px] text-ink-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays
                      size={13}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {formatSessionDate(session.date, language, {
                      year: "numeric",
                    })}
                  </span>
                  <span className="font-mono">
                    {formatSessionTimeRange(session)}
                  </span>
                </li>
              ))}
            </ul>
            {order.meetingLink && (
              <a
                href={order.meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-[12px] font-semibold text-brand-800 underline decoration-brand-700/40 underline-offset-4 hover:decoration-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <Video size={14} strokeWidth={1.5} aria-hidden="true" />
                {t("client.orderDetail.meetingLink")}
              </a>
            )}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t("client.orderDetail.info")} />
          <dl className="grid gap-5 p-5 sm:grid-cols-2">
            <Detail
              label={t("client.orderDetail.orderId")}
              value={order.orderId}
            />
            <Detail
              label={t("client.orders.status")}
              value={statusLabel(order.status || "unknown", t)}
            />
            <Detail
              label={t("client.orders.serviceType")}
              value={
                order.serviceType === "timeline"
                  ? t("client.orders.timeline")
                  : t("client.orders.oneTime")
              }
            />
            {(order.related?.label || order.variant?.label || order.timeline?.label) && (
              <Detail
                label={t("client.orderDetail.optionLabel", "Package / cohort")}
                value={
                  order.related?.label ||
                  order.variant?.label ||
                  order.timeline?.label
                }
              />
            )}
            {order.serviceType === "timeline" && order.related?.startDate && (
              <Detail
                label={t("client.orderDetail.cohortDates", "Cohort dates")}
                value={`${formatDateTime(order.related.startDate)} — ${formatDateTime(
                  order.related.endDate,
                )}`}
              />
            )}
            <Detail
              label={t("client.orderDetail.currency")}
              value={order.currency || "EUR"}
            />
            <Detail
              label={t("client.orderDetail.created")}
              value={formatDateTime(order.createdAt)}
              icon={CalendarClock}
            />
            <Detail
              label={t("client.orderDetail.lastUpdated")}
              value={formatDateTime(order.updatedAt || order.createdAt)}
            />
            {order.serviceType === "timeline" && order.relatedId && (
              <Detail
                label={t("client.orderDetail.timelineRef")}
                value={order.relatedId}
              />
            )}
          </dl>
        </Card>

        <Card>
          <CardHeader title={t("client.orderDetail.people")} />
          <div className="space-y-4 p-5">
            {client && (
              <PersonCard
                title={t("client.orderDetail.client")}
                person={client}
                icon={UserRound}
              />
            )}
            {provider ? (
              <PersonCard
                title={t("client.orderDetail.provider")}
                person={provider}
                icon={UserRound}
              />
            ) : (
              <p className="text-sm text-ink-500">
                {t("client.orderDetail.providerMissing")}
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t("client.orderDetail.timelineTitle", "Order timeline")}
          description={t(
            "client.orderDetail.timelineDescription",
            "Acceptance, delivery and the review window for this order.",
          )}
          actions={
            <Button
              variant="secondary"
              loading={downloading}
              onClick={handleInvoice}
            >
              {t("client.orderDetail.invoice", "Download invoice")}
            </Button>
          }
        />
        <dl className="grid gap-5 p-5 sm:grid-cols-2">
          {order.acceptanceDeadline &&
            order.status === "pending_acceptance" && (
              <Detail
                label={t(
                  "client.orderDetail.acceptanceDeadline",
                  "Provider accepts by",
                )}
                value={formatDateTime(order.acceptanceDeadline)}
                icon={CalendarClock}
              />
            )}
          {order.dueAt && (
            <Detail
              label={t("client.orderDetail.dueAt", "Completion deadline")}
              value={formatDateTime(order.dueAt)}
              icon={CalendarClock}
            />
          )}
          {order.deliveredAt && (
            <Detail
              label={t("client.orderDetail.deliveredAt", "Delivered")}
              value={formatDateTime(order.deliveredAt)}
            />
          )}
          {order.reviewEndsAt && order.status === "pending_completion" && (
            <Detail
              label={t("client.orderDetail.reviewEndsAt", "Review window ends")}
              value={formatDateTime(order.reviewEndsAt)}
            />
          )}
        </dl>
        {escrowNote && (
          <div className="border-t border-paper-line px-5 py-4 text-sm leading-6 text-ink-700">
            {escrowNote}
          </div>
        )}
        {order.cancellationRequestedBy === "client" &&
        ["pending_acceptance", "active"].includes(order.status) ? (
          <div className="border-t border-paper-line px-5 py-4">
            <InlineNotice tone="warning">
              {t(
                "client.orderDetail.cancellationPending",
                "Cancellation requested. Waiting for the provider to agree.",
              )}
            </InlineNotice>
          </div>
        ) : (
          ["pending_acceptance", "active"].includes(order.status) && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-line px-5 py-4">
              <p className="text-sm text-ink-500">
                {t(
                  "client.orderDetail.cancelHint",
                  "Cancellation is mutual: the provider must agree. If you paid by card, the refund goes back to that card; account credit used at checkout returns as credit.",
                )}
              </p>
              <Button
                variant="danger"
                loading={cancelling}
                onClick={handleRequestCancellation}
              >
                {t("client.orderDetail.requestCancellation", "Request cancellation")}
              </Button>
            </div>
          )
        )}
      </Card>

      {hasCancellationInfo && (
        <Card>
          <CardHeader
            title={t(
              "client.orderDetail.cancellationSummaryTitle",
              "Cancellation & refund",
            )}
          />
          <dl className="grid gap-5 p-5 sm:grid-cols-2">
            <Detail
              label={t("client.orderDetail.cancellationStatus", "Outcome")}
              value={statusLabel(order.status, t)}
            />
            {cancellationReason && (
              <Detail
                label={t("client.orderDetail.cancellationReason", "Reason")}
                value={cancellationReason}
              />
            )}
            {order.cancelledBy && (
              <Detail
                label={t("client.orderDetail.cancelledBy", "Cancelled by")}
                value={cancelledByLabel(order.cancelledBy, t)}
              />
            )}
            {(order.cancelledAt || order.declinedAt) && (
              <Detail
                label={t("client.orderDetail.cancelledAt", "Cancelled on")}
                value={formatDateTime(order.cancelledAt || order.declinedAt)}
              />
            )}
            {order.refundMethod && (
              <Detail
                label={t("client.orderDetail.refundMethod", "Refund method")}
                value={refundMethodLabel(order.refundMethod, t)}
              />
            )}
            {order.refundedAt && (
              <Detail
                label={t("client.orderDetail.refundedAt", "Refunded on")}
                value={formatDateTime(order.refundedAt)}
              />
            )}
          </dl>
        </Card>
      )}

      <Card>
        <CardHeader
          title={t("client.orderDetail.dispute")}
          description={t("client.orderDetail.disputeDescription")}
          actions={
            hasDispute ? (
              <Link
                to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-600 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <Scale size={16} aria-hidden="true" />
                {t("client.common.disputeCentre")}
              </Link>
            ) : null
          }
        />
        <div className="p-5">
          {hasDispute ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.dispute.status} />
                {order.dispute.resolution && (
                  <Badge tone="indigo">
                    {resolutionLabel(order.dispute.resolution, t)}
                  </Badge>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-rose-900">
                {disputeReasonLabel(order.dispute.reason, t)}
              </p>
              <p className="mt-1 text-sm text-rose-800">
                {t("client.orderDetail.opened", null, {
                  date: formatDateTime(order.dispute.createdAt),
                })}
                {order.dispute.updatedAt
                  ? t("client.orderDetail.lastUpdateInline", null, {
                      date: formatDateTime(order.dispute.updatedAt),
                    })
                  : ""}
              </p>
              {openDispute && order.dispute.responseDeadline && (
                <p className="mt-1 text-sm text-rose-800">
                  {t("client.orderDetail.disputeResponseDeadline", {
                    date: formatDateTime(order.dispute.responseDeadline),
                  })}
                </p>
              )}
              {order.dispute.resolutionAmount !== null &&
                order.dispute.resolutionAmount !== undefined && (
                  <p className="mt-1 text-sm font-medium text-rose-900">
                    {t("client.disputeThread.refundAmount", {
                      amount: Number(order.dispute.resolutionAmount).toFixed(2),
                    })}
                  </p>
                )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-rose-800 underline underline-offset-2"
                >
                  {t("client.orderDetail.readDispute")}
                </Link>
              </div>
              {canReopenDispute && (
                <div className="mt-3 border-t border-rose-200 pt-3">
                  <p className="text-xs leading-5 text-rose-800">
                    {t("client.orderDetail.reopenHint")}
                  </p>
                  <Button
                    variant="secondary"
                    icon={AlertTriangle}
                    onClick={() => setDisputeOpen(true)}
                    className="mt-2"
                  >
                    {t("client.orderDetail.reopenDispute", "Reopen dispute")}
                  </Button>
                </div>
              )}
            </div>
          ) : canDispute ? (
            <div className="flex flex-col gap-3 rounded-xl border border-paper-line bg-paper-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-600">
                {t("client.orderDetail.noDispute")}
              </p>
              <Button
                variant="secondary"
                icon={AlertTriangle}
                onClick={() => setDisputeOpen(true)}
              >
                {t("home.openDispute")}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-ink-500">
              {t("client.orderDetail.disputeWindow", null, {
                status: order.status
                  ? statusLabel(order.status, t)
                  : t("client.orderDetail.notActive"),
              })}
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

function Detail({ label, value, icon: Icon }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-ink-500">
        {label}
      </dt>
      <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
        {Icon && <Icon size={15} className="text-ink-500" aria-hidden="true" />}
        {value || "—"}
      </dd>
    </div>
  );
}

function PersonCard({ title, person, icon }) {
  const t = useT();
  const Icon = icon;
  const name =
    person.name ||
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.email ||
    t("client.orderDetail.unknown");
  return (
    <div className="rounded-xl border border-paper-line p-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-500">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-500">
            {title}
          </p>
          <p className="truncate text-sm font-semibold text-ink-950">{name}</p>
          {person.email && (
            <a
              href={`mailto:${person.email}`}
              className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-900 hover:underline"
            >
              <Mail size={14} aria-hidden="true" />
              {person.email}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
