import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MessageSquare,
  RefreshCw,
  ShoppingBag,
  AlertTriangle,
  Calendar,
  CalendarDays,
  Video,
  User,
  Wallet,
  PackageCheck,
  Check,
  Clock,
  Ban,
  XCircle,
  MoreHorizontal,
} from "lucide-react";
import {
  acceptProviderOrder,
  cancelProviderOrder,
  completeProviderOrder,
  declineProviderOrder,
  getProviderOrderDetail,
  sendChatMessage,
  startOrderConversation,
} from "../../../api/providerPortalApi";
import { serviceProviderGetAllOrders } from "../../../api/serviceProviderApis";
import { useLanguage, useT } from "../../../i18n";
import { deadlineStatus } from "../../../utils/orderDeadline";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  sessionCountLabel,
  summarizeSessions,
} from "../../service/sessions";
import {
  disputeResolutionLabel,
  disputeReasonLabel,
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Textarea,
  Field,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  money,
  formatDateTime,
  useSnack,
  errorText,
  isNotFoundError,
  C,
} from "../ui";

function statusMeta(order) {
  if (
    order?.dispute &&
    ["open", "in_review"].includes(String(order.dispute.status || ""))
  ) {
    return { labelKey: "home.disputed", tone: "red" };
  }
  switch (order?.status) {
    case "active":
      return { labelKey: "provider.status.active", tone: "blue" };
    case "pending_acceptance":
      return { labelKey: "provider.status.pendingAcceptance", tone: "warn" };
    case "pending_completion":
      return { labelKey: "provider.status.awaitingReview", tone: "warn" };
    case "completed":
      return { labelKey: "provider.status.completed", tone: "green" };
    case "cancelled":
      return { labelKey: "provider.status.cancelled", tone: "gray" };
    case "refunded":
      return { labelKey: "provider.status.refunded", tone: "red" };
    default:
      return { labelKey: "provider.status.unknown", tone: "gray" };
  }
}

function normalizeOrder(payload) {
  if (!payload) return null;
  return payload.order || payload.data?.order || payload.data || payload;
}

function useDeadlineNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

function isDeadlineExpired(deadline, now) {
  if (!deadline) return false;
  const time = new Date(deadline).getTime();
  return !Number.isNaN(time) && time <= now;
}

function acceptanceCountdown(deadline, t, now) {
  if (!deadline) return "";
  const time = new Date(deadline).getTime();
  if (Number.isNaN(time)) return "";
  const ms = time - now;
  if (ms <= 0) {
    return t(
      "provider.orders.acceptExpiredCopy",
      "The acceptance window has passed — this order can no longer be accepted or declined.",
    );
  }
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = Math.max(1, totalMinutes % 60);
  if (days > 0) {
    return days === 1
      ? t("provider.orders.acceptWithinDay", "Accept within {days} day {hours} h", {
          days,
          hours,
        })
      : t(
          "provider.orders.acceptWithinDays",
          "Accept within {days} days {hours} h",
          { days, hours },
        );
  }
  if (hours > 0) {
    return t("provider.orders.acceptWithinHours", "Accept within {hours} h", {
      hours,
    });
  }
  return t("provider.orders.acceptWithinMinutes", "Accept within {minutes} min", {
    minutes,
  });
}

function Countdown({ deadline, now }) {
  const t = useT();
  const text = acceptanceCountdown(deadline, t, now);
  if (!text) return null;
  const expired = isDeadlineExpired(deadline, now);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        fontSize: "12px",
        fontWeight: 600,
        color: expired ? C.red : C.warn,
      }}
    >
      <Clock size={13} aria-hidden="true" />
      {text}
    </span>
  );
}

export default function OrderDetail() {
  const t = useT();
  const { language } = useLanguage();
  const { orderId } = useParams();
  const { snack, showSnack } = useSnack();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [noteStatus, setNoteStatus] = useState("");
  const [working, setWorking] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declineError, setDeclineError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAlign, setMenuAlign] = useState("right");
  const loadRequestRef = useRef(0);
  const menuRef = useRef(null);
  const now = useDeadlineNow(
    order?.status === "pending_acceptance" || order?.status === "active",
  );

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (event) => {
      if (event.target.closest?.('[role="menu"]')) return;
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = normalizeOrder(await getProviderOrderDetail(orderId));
      if (requestId !== loadRequestRef.current) return;
      if (!data) {
        setNotFound(true);
        setOrder(null);
      } else {
        setOrder(data);
      }
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      if (isNotFoundError(err)) {
        // Some deployments expose the provider order list but not the detail
        // endpoint yet. Fall back to the real list data rather than inventing one.
        try {
          const list = await serviceProviderGetAllOrders({ page: 1, limit: 100 });
          if (requestId !== loadRequestRef.current) return;
          const match = (list.data || []).find(
            (item) => String(item.orderId) === String(orderId),
          );
          if (match) {
            setOrder(match);
          } else {
            setNotFound(true);
          }
        } catch (fallbackError) {
          if (requestId !== loadRequestRef.current) return;
          setError(errorText(fallbackError, t));
        }
      } else {
        setError(errorText(err, t));
      }
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [orderId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const submitDelivery = async () => {
    if (!order) return;
    setWorking(true);
    setNoteStatus("");
    let noteSkipped = false;
    try {
      const note = deliveryNote.trim();
      if (note) {
        try {
          const conversation = await startOrderConversation(order.orderId);
          await sendChatMessage(conversation.id, `Delivery note: ${note}`);
        } catch {
          noteSkipped = true;
        }
      }
      await completeProviderOrder(order.orderId);
      showSnack(
        noteSkipped
          ? t("provider.orders.submittedNoChat")
          : t("provider.orders.submitted"),
      );
      setDeliverOpen(false);
      setDeliveryNote("");
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setWorking(false);
    }
  };

  const acceptOrder = async () => {
    if (!order) return;
    setAccepting(true);
    try {
      await acceptProviderOrder(order.orderId);
      showSnack(t("provider.orders.accepted", "Order accepted."));
      await load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setAccepting(false);
    }
  };

  const submitDecline = async () => {
    if (!order) return;
    const reason = declineReason.trim();
    if (reason.length < 3) {
      setDeclineError(
        t(
          "provider.orders.declineReasonRequired",
          "Add a short reason so the client knows why.",
        ),
      );
      return;
    }
    setWorking(true);
    setDeclineError("");
    try {
      await declineProviderOrder(order.orderId, reason);
      showSnack(t("provider.orders.declined", "Order declined and refunded."));
      setDeclineOpen(false);
      setDeclineReason("");
      await load();
    } catch (err) {
      setDeclineError(errorText(err, t));
    } finally {
      setWorking(false);
    }
  };

  const submitCancel = async () => {
    if (!order) return;
    setCancelError("");
    const clientRequested = order.cancellationRequestedBy === "client";
    if (!clientRequested && cancelReason.trim().length < 3) {
      setCancelError(
        t(
          "provider.orders.cancelReasonRequired",
          "Add a short reason so the client knows why the order was cancelled.",
        ),
      );
      return;
    }
    setWorking(true);
    try {
      await cancelProviderOrder(
        order.orderId,
        cancelReason.trim() || undefined,
      );
      showSnack(
        t("provider.orders.cancelled", "Order cancelled and client refunded."),
      );
      setCancelOpen(false);
      setCancelReason("");
      await load();
    } catch (err) {
      setCancelError(errorText(err, t));
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <Loading label={t("provider.orderDetail.loading")} />;

  if (!order && !notFound) {
    return (
      <div className="ga-page-enter">
        <PageHeader title={t("provider.orderDetail.loadErrorTitle")} />
        <ErrorBox>
          {error || t("provider.orderDetail.loadErrorText")}
        </ErrorBox>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            {t("common.retry")}
          </Button>
          <Button to="/dashboard/orders" variant="secondary" icon={RtlArrowLeft}>
              {t("provider.orderDetail.backToOrders")}
            </Button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="ga-page-enter">
        <PageHeader title={t("provider.orderDetail.notFoundTitle")} />
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={t("provider.orderDetail.notFoundHeading")}
            text={t("provider.orderDetail.notFoundText", { orderId })}
            action={
              <Button to="/dashboard/orders" variant="secondary" icon={RtlArrowLeft}>
                  {t("provider.orderDetail.backToOrders")}
                </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const meta = statusMeta(order);
  const chatHref = order.orderId
    ? `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`
    : order.client?.email
      ? `/dashboard/messages?with=${encodeURIComponent(order.client.email)}`
      : "/dashboard/messages";
  const canDeliver = order.status === "active";
  const acceptanceExpired =
    order.status === "pending_acceptance" &&
    isDeadlineExpired(order.acceptanceDeadline, now);
  const canAccept = order.status === "pending_acceptance" && !acceptanceExpired;
  const cancellationRequested =
    order.cancellationRequestedBy === "client" &&
    ["pending_acceptance", "active"].includes(order.status);
  const hasOpenDispute = Boolean(
    order.dispute &&
      ["open", "in_review"].includes(String(order.dispute.status || "")),
  );
  const canCancelProactively =
    order.status === "active" && !cancellationRequested && !hasOpenDispute;
  const menuItems = [];
  if (canAccept) {
    menuItems.push({
      key: "decline",
      label: t("provider.orders.decline", "Decline"),
      icon: XCircle,
      onClick: () => {
        setMenuOpen(false);
        setDeclineOpen(true);
        setDeclineReason("");
        setDeclineError("");
      },
    });
  }
  if (canCancelProactively) {
    menuItems.push({
      key: "cancel",
      label: t("provider.orders.cancelOrder", "Cancel order"),
      icon: Ban,
      onClick: () => {
        setMenuOpen(false);
        setCancelOpen(true);
        setCancelReason("");
        setCancelError("");
      },
    });
  }
  const schedule = summarizeSessions(order?.sessions || []);
  const scheduledSessions = [...schedule.sessions].sort(
    (a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      String(a.start).localeCompare(String(b.start)),
  );

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("provider.orderDetail.title", { orderId: order.orderId })}
        subtitle={order.serviceTitle || t("provider.topbar.orderDetails")}
        actions={
          <>
            {order.serviceType === "timeline" && order.serviceId && (
              <Button to={`/dashboard/services/${order.serviceId}/timelines/${order.relatedId}`} variant="secondary" icon={CalendarDays}>
                  {t("provider.timeline.title")}
                </Button>
            )}
            <Button to="/dashboard/orders" variant="secondary" icon={RtlArrowLeft}>
                {t("common.back")}
              </Button>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
            {menuItems.length > 0 && (
              <div
                ref={menuRef}
                style={{ position: "relative", display: "inline-flex" }}
              >
                <button
                  type="button"
                  aria-label={`${t("provider.orders.moreActions", "More actions")} #${order.orderId}`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    setMenuAlign(
                      rect.left + rect.width / 2 < window.innerWidth / 2
                        ? "left"
                        : "right",
                    );
                    setMenuOpen((open) => !open);
                  }}
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  style={{
                    width: "44px",
                    height: "44px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "999px",
                    border: "1px solid rgb(var(--ink-300))",
                    background: C.white,
                    color: C.muted,
                    cursor: "pointer",
                  }}
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    aria-label={t("provider.orders.moreActions", "More actions")}
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: menuAlign === "left" ? 0 : "auto",
                      right: menuAlign === "right" ? 0 : "auto",
                      marginTop: "4px",
                      minWidth: "190px",
                      padding: "4px",
                      borderRadius: "10px",
                      border: `1px solid ${C.border}`,
                      background: C.white,
                      boxShadow: "0 10px 28px rgb(4 18 12 / 0.16)",
                      zIndex: 30,
                      display: "grid",
                      gap: "2px",
                    }}
                  >
                    {menuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="menuitem"
                          onClick={item.onClick}
                          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "8px 10px",
                            border: "none",
                            borderRadius: "8px",
                            background: "transparent",
                            color: C.red,
                            fontSize: "13px",
                            fontWeight: 600,
                            textAlign: "start",
                            cursor: "pointer",
                          }}
                        >
                          <Icon size={15} aria-hidden="true" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {canDeliver && (
              <Button
                variant="primary"
                icon={PackageCheck}
                onClick={() => setDeliverOpen(true)}
              >
                {t("provider.orderDetail.deliverOrder")}
              </Button>
            )}
            {canAccept && (
              <Button
                variant="primary"
                icon={Check}
                loading={accepting}
                onClick={acceptOrder}
              >
                {t("provider.orders.accept", "Accept order")}
              </Button>
            )}
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {cancellationRequested && (
        <div
          role="status"
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
            flexWrap: "wrap",
            background: "rgb(var(--c-amber-50))",
            border: "1px solid rgb(var(--c-amber-200))",
            borderRadius: "10px",
            padding: "11px 14px",
            marginBottom: "12px",
            color: "rgb(var(--c-amber-800))",
            fontSize: "12.5px",
            lineHeight: 1.55,
          }}
        >
          <AlertTriangle
            size={16}
            style={{ flexShrink: 0, marginTop: "1px" }}
          />
          <div style={{ flex: 1, minWidth: "200px" }}>
            <div style={{ fontWeight: 700 }}>
              {t(
                "provider.orders.cancellationBannerTitle",
                "The client asked to cancel this order",
              )}
            </div>
            <div>
              {order.cancellationReason
                ? t(
                    "provider.orders.clientReason",
                    "Client's reason: {reason}",
                    { reason: order.cancellationReason },
                  )
                : t(
                    "provider.orders.cancellationBannerBody",
                    "Agree to cancel to return the client's payment and close the order. If work is already underway, message the client first.",
                  )}
            </div>
          </div>
          {!hasOpenDispute ? (
            <Button
              variant="danger"
              icon={Ban}
              onClick={() => {
                setCancelOpen(true);
                setCancelReason("");
                setCancelError("");
              }}
            >
              {t(
                "provider.orders.agreeCancelRefund",
                "Agree to cancel and refund",
              )}
            </Button>
          ) : (
            <span style={{ fontSize: "12px", color: "rgb(var(--c-amber-800))" }}>
              {t(
                "provider.orders.disputeBlocksCancel",
                "This order has an open dispute. Wait for the dispute decision before cancelling.",
              )}
            </span>
          )}
        </div>
      )}

      {order.status === "pending_acceptance" && (
        <div
          role={acceptanceExpired ? "status" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
            background: C.white,
            border: `1px solid ${C.border}`,
            borderRadius: "9px",
            padding: "9px 12px",
            marginBottom: "12px",
          }}
        >
          <Countdown deadline={order.acceptanceDeadline} now={now} />
          {!acceptanceExpired && (
            <span style={{ fontSize: "12px", color: C.muted }}>
              {t(
                "provider.orders.acceptHint",
                "Accept to start work. If you decline, the client is refunded and the order closes.",
              )}
            </span>
          )}
        </div>
      )}

      {order.status === "active" && order.dueAt && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
            background:
              deadlineStatus(order.dueAt, now) === "overdue"
                ? "rgb(var(--c-red-50))"
                : "rgb(var(--c-amber-50))",
            border:
              deadlineStatus(order.dueAt, now) === "overdue"
                ? "1px solid rgb(var(--c-red-200))"
                : "1px solid rgb(var(--c-amber-200))",
            borderRadius: "9px",
            padding: "9px 12px",
            marginBottom: "12px",
            fontSize: "12px",
            color:
              deadlineStatus(order.dueAt, now) === "overdue"
                ? C.red
                : "rgb(var(--c-amber-800))",
            fontWeight: 600,
          }}
        >
          <Clock size={14} aria-hidden="true" />
          {t("order.deadline.completion", "Complete by {date}", {
            date: formatDateTime(order.dueAt),
          })}
          {deadlineStatus(order.dueAt, now) === "overdue"
            ? ` · ${t("order.deadline.overdue", "Overdue")}`
            : deadlineStatus(order.dueAt, now) === "soon"
              ? ` · ${t("order.deadline.soon", "Due soon")}`
              : ""}
        </div>
      )}

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: "12px",
          alignItems: "start",
        }}
      >
        <div style={{ display: "grid", gap: "12px" }}>
          <Card>
            <CardHeader
              title={t("provider.orderDetail.summary")}
              actions={<Badge tone={meta.tone}>{t(meta.labelKey)}</Badge>}
            />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
              <DetailRow icon={PackageCheck} label={t("provider.table.service")} value={order.serviceTitle || t("provider.common.service")} />
              <DetailRow
                icon={ShoppingBag}
                label={t("provider.orderDetail.orderType")}
                value={order.serviceType === "timeline"
                  ? t("provider.type.timeline")
                  : t("provider.type.oneTime")}
              />
              {(order.related?.label || order.variant?.label || order.timeline?.label) && (
                <DetailRow
                  icon={PackageCheck}
                  label={t("provider.orderDetail.optionLabel", "Package / cohort")}
                  value={
                    order.related?.label ||
                    order.variant?.label ||
                    order.timeline?.label
                  }
                />
              )}
              {order.serviceType === "timeline" && order.related?.startDate && (
                <DetailRow
                  icon={CalendarDays}
                  label={t("provider.orderDetail.cohortDates", "Cohort dates")}
                  value={`${formatDateTime(order.related.startDate)} — ${formatDateTime(
                    order.related.endDate,
                  )}`}
                />
              )}
              <DetailRow
                icon={Wallet}
                label={t("provider.table.amount")}
                value={money(order.amount)}
              />
              <DetailRow icon={Calendar} label={t("provider.table.placed")} value={formatDateTime(order.createdAt)} />
              <DetailRow icon={Calendar} label={t("provider.orderDetail.lastUpdated")} value={formatDateTime(order.updatedAt)} />
              {order.acceptedAt && (
                <DetailRow
                  icon={Check}
                  label={t("provider.orderDetail.acceptedAt", "Accepted")}
                  value={formatDateTime(order.acceptedAt)}
                />
              )}
              {order.status === "active" && order.dueAt && (
                <DetailRow
                  icon={Clock}
                  label={t(
                    "provider.orderDetail.completionDeadline",
                    "Completion deadline",
                  )}
                  value={formatDateTime(order.dueAt)}
                />
              )}
              {order.deliveredAt && (
                <DetailRow
                  icon={PackageCheck}
                  label={t("provider.orderDetail.deliveredAt", "Delivered")}
                  value={formatDateTime(order.deliveredAt)}
                />
              )}
              {order.status === "pending_completion" && order.reviewEndsAt && (
                <DetailRow
                  icon={Clock}
                  label={t(
                    "provider.orders.reviewEnds",
                    "Client review ends",
                  )}
                  value={formatDateTime(order.reviewEndsAt)}
                />
              )}
              {order.status === "pending_acceptance" && (
                <DetailRow
                  icon={Clock}
                  label={t(
                    "provider.orderDetail.acceptanceDeadline",
                    "Accept by",
                  )}
                  value={formatDateTime(order.acceptanceDeadline)}
                />
              )}
            </div>
          </Card>

          {order.serviceType === "timeline" && schedule.sessionCount > 0 && (
            <Card>
              <CardHeader
                title={t("provider.orderDetail.scheduleTitle")}
                subtitle={t("provider.orderDetail.scheduleHint")}
              />
              <div style={{ padding: "14px 16px" }}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-ink-950">
                    {sessionCountLabel(schedule.sessionCount, t)}
                  </span>
                  <span className="font-mono text-[12px] text-ink-600">
                    {t("service.schedule.hoursTotal", {
                      hours: formatHours(schedule.totalMinutes),
                    })}
                  </span>
                </div>
                <ul className="m-0 mt-2 list-none space-y-1 p-0">
                  {scheduledSessions.map((session, index) => (
                    <li
                      key={`${session.date}-${session.start}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-paper-subtle px-2.5 py-1.5 text-[12px] text-ink-700"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays
                          size={12}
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
              </div>
            </Card>
          )}

          {order.serviceType === "timeline" && order.meetingLink && (
            <Card>
              <CardHeader
                title={t("provider.orderDetail.meetingLink")}
                subtitle={t("provider.orderDetail.scheduleHint")}
              />
              <div style={{ padding: "14px 16px" }}>
                <a
                  href={order.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[12px] font-semibold text-brand-800 underline decoration-brand-700/40 underline-offset-4 hover:decoration-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <Video size={13} strokeWidth={1.5} aria-hidden="true" />
                  {t("provider.orderDetail.meetingLink")}
                </a>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title={t("provider.table.client")} subtitle={t("provider.orderDetail.clientHint")} />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
              <DetailRow icon={User} label={t("provider.common.name")} value={order.client?.name || t("provider.common.notProvided")} />
              <DetailRow icon={MessageSquare} label={t("common.email")} value={order.client?.email || t("provider.common.notProvided")} />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button to={chatHref} variant="secondary" icon={MessageSquare}>
                    {t("provider.orderDetail.messageClient")}
                  </Button>
              </div>
            </div>
          </Card>
        </div>

        <div style={{ display: "grid", gap: "12px" }}>
          <Card>
            <CardHeader title={t("provider.orderDetail.escrowTitle")} />
            <div style={{ padding: "14px 16px", display: "grid", gap: "9px", fontSize: "12px", color: C.muted, lineHeight: 1.55 }}>
              <div>
                {t("provider.orderDetail.escrowText")}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("provider.orderDetail.disputeTitle")} />
            <div style={{ padding: "14px 16px", display: "grid", gap: "10px", fontSize: "12px" }}>
              {order.dispute ? (
                <>
                  <DetailRow icon={AlertTriangle} label={t("provider.table.status")} value={t(
                    {
                      open: "provider.status.open",
                      in_review: "provider.status.inReview",
                      resolved: "provider.status.resolved",
                      cancelled: "provider.status.cancelled",
                    }[order.dispute.status] || order.dispute.status || "provider.status.open",
                  )} />
                  <DetailRow icon={AlertTriangle} label={t("provider.orderDetail.reason")} value={disputeReasonLabel(order.dispute.reason, t) || order.dispute.reason || t("provider.common.notProvided")} />
                  {order.dispute.responseDeadline && (
                    <DetailRow
                      icon={Clock}
                      label={t("provider.orderDetail.responseDeadline", "Response deadline")}
                      value={formatDateTime(order.dispute.responseDeadline)}
                    />
                  )}
                  {order.dispute.description && (
                    <div style={{ fontSize: "12px", color: C.text, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                      {order.dispute.description}
                    </div>
                  )}
                  {order.dispute.resolution && (
                    <DetailRow icon={AlertTriangle} label={t("provider.orderDetail.resolution")} value={disputeResolutionLabel(order.dispute.resolution, t)} />
                  )}
                  {order.dispute.resolutionNote && (
                    <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.55 }}>
                      {order.dispute.resolutionNote}
                    </div>
                  )}
                  <Button to="/dashboard/disputes" variant="secondary">{t("home.openDisputes")}</Button>
                </>
              ) : (
                <div style={{ color: C.muted }}>
                  {t("provider.orderDetail.noDispute")}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={deliverOpen}
        onClose={() => setDeliverOpen(false)}
        preventClose={working}
        title={t("provider.orders.deliverTitle")}
        subtitle={t("provider.orders.deliverSubtitle")}
        width={480}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          {t("provider.orders.deliverIntro", {
            service: order.serviceTitle || t("provider.common.service"),
            client: order.client?.name || t("provider.common.theClient"),
          })}
        </div>
        <div style={{ marginTop: "12px" }}>
          <Field
            label={t("provider.orders.noteLabel")}
            hint={t("provider.orders.noteHint")}
          >
            <Textarea
              rows={3}
              value={deliveryNote}
              maxLength={900}
              onChange={(event) => setDeliveryNote(event.target.value)}
              placeholder={t("provider.orders.notePlaceholder")}
            />
          </Field>
        </div>
        {noteStatus && (
          <div style={{ marginTop: "9px", fontSize: "12px", color: C.warn, lineHeight: 1.5 }}>
            {noteStatus}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setDeliverOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button variant="success" loading={working} onClick={submitDelivery}>
            {t("provider.orders.confirmDelivery")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={declineOpen}
        onClose={() => setDeclineOpen(false)}
        preventClose={working}
        title={t("provider.orders.declineTitle", "Decline this order?")}
        subtitle={t(
          "provider.orders.declineSubtitle",
          "The client is refunded in full. Tell them what was missing so they can adjust the request.",
        )}
        width={480}
      >
        <ErrorBox>{declineError}</ErrorBox>
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          {t(
            "provider.orders.declineIntro",
            "Declining {service} for {client} closes the order and returns the payment to the client.",
            {
              service: order.serviceTitle || t("provider.common.service"),
              client: order.client?.name || t("provider.common.theClient"),
            },
          )}
        </div>
        <div style={{ marginTop: "12px" }}>
          <Field
            label={t("provider.orders.declineReasonLabel", "Reason")}
            hint={t(
              "provider.orders.declineReasonHint",
              "Required. This is shared with the client.",
            )}
            required
          >
            <Textarea
              rows={3}
              value={declineReason}
              maxLength={400}
              onChange={(event) => setDeclineReason(event.target.value)}
              placeholder={t(
                "provider.orders.declineReasonPlaceholder",
                "e.g. The requested date is outside my availability.",
              )}
            />
          </Field>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setDeclineOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" loading={working} onClick={submitDecline}>
            {t("provider.orders.declineConfirm", "Decline and refund")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        preventClose={working}
        title={
          cancellationRequested
            ? t("provider.orders.cancelTitle", "Agree to cancel this order?")
            : t("provider.orders.cancelOwnTitle", "Cancel this order?")
        }
        subtitle={
          cancellationRequested
            ? t(
                "provider.orders.cancelSubtitle",
                "The client asked to cancel. Confirming returns the payment to the client and closes the order.",
              )
            : t(
                "provider.orders.cancelOwnSubtitle",
                "The client is refunded in full. Tell them why by adding a note for the record.",
              )
        }
        width={480}
      >
        <ErrorBox>{cancelError}</ErrorBox>
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          {cancellationRequested
            ? t(
                "provider.orders.cancelIntro",
                "{client} asked to cancel {service}. You can add a short note for the record.",
                {
                  service: order.serviceTitle || t("provider.common.service"),
                  client: order.client?.name || t("provider.common.theClient"),
                },
              )
            : t(
                "provider.orders.cancelOwnIntro",
                "Cancelling {service} for {client} closes the order and returns the payment to the client.",
                {
                  service: order.serviceTitle || t("provider.common.service"),
                  client: order.client?.name || t("provider.common.theClient"),
                },
              )}
        </div>
        {order.cancellationReason && (
          <div
            style={{
              marginTop: "10px",
              fontSize: "12px",
              color: C.text,
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "9px 11px",
              lineHeight: 1.55,
            }}
          >
            {t("provider.orders.clientReason", "Client's reason: {reason}", {
              reason: order.cancellationReason,
            })}
          </div>
        )}
        <div style={{ marginTop: "12px" }}>
          <Field
            label={
              cancellationRequested
                ? t("provider.orders.cancelNoteLabel", "Note (optional)")
                : t("provider.orders.cancelReasonLabel", "Reason (required)")
            }
            hint={
              cancellationRequested
                ? undefined
                : t(
                    "provider.orders.cancelReasonHint",
                    "Shared with the client and recorded on the order.",
                  )
            }
          >
            <Textarea
              rows={2}
              value={cancelReason}
              maxLength={400}
              onChange={(event) => setCancelReason(event.target.value)}
            />
          </Field>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setCancelOpen(false)}>
            {t("provider.orders.keepOrder", "Keep order")}
          </Button>
          <Button
            variant="danger"
            icon={Ban}
            loading={working}
            onClick={submitCancel}
          >
            {cancellationRequested
              ? t(
                  "provider.orders.agreeCancelRefund",
                  "Agree to cancel and refund",
                )
              : t("provider.orders.cancelOwnConfirm", "Cancel order and refund")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function RtlArrowLeft(props) {
  return <ArrowLeft {...props} className="rtl:rotate-180" />;
}

function DetailRow({ icon, label, value }) {
  const Icon = icon;
  return (
    <div style={{ display: "flex", gap: "9px", alignItems: "flex-start" }}>
      <div
        style={{
          width: "26px",
          height: "26px",
          borderRadius: "7px",
          background: C.soft,
          color: C.blue,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={13} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: C.muted }}>
          {label}
        </div>
        <div style={{ fontSize: "12.5px", marginTop: "1px", wordBreak: "break-word" }}>{value || "—"}</div>
      </div>
    </div>
  );
}
