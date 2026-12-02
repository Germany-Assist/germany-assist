import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MessageSquare,
  RefreshCw,
  ShoppingBag,
  AlertTriangle,
  Calendar,
  User,
  Wallet,
  PackageCheck,
} from "lucide-react";
import {
  getProviderOrderDetail,
  getConversations,
  sendChatMessage,
} from "../../../api/providerPortalApi";
import {
  serviceProviderCloseOrder,
  serviceProviderGetAllOrders,
} from "../../../api/serviceProviderApis";
import { useT } from "../../../i18n";
import {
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
      return { labelKey: order?.status || "—", tone: "gray" };
  }
}

function normalizeOrder(payload) {
  if (!payload) return null;
  return payload.order || payload.data?.order || payload.data || payload;
}

export default function OrderDetail() {
  const t = useT();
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = normalizeOrder(await getProviderOrderDetail(orderId));
      if (!data) {
        setNotFound(true);
        setOrder(null);
      } else {
        setOrder(data);
      }
    } catch (err) {
      if (isNotFoundError(err)) {
        // Some deployments expose the provider order list but not the detail
        // endpoint yet. Fall back to the real list data rather than inventing one.
        try {
          const list = await serviceProviderGetAllOrders({ page: 1, limit: 100 });
          const match = (list.data || []).find(
            (item) => String(item.orderId) === String(orderId),
          );
          if (match) {
            setOrder(match);
          } else {
            setNotFound(true);
          }
        } catch (fallbackError) {
          setError(errorText(fallbackError, t));
        }
      } else {
        setError(errorText(err, t));
      }
    } finally {
      setLoading(false);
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
        const conversationData = await getConversations();
        const conversations = conversationData?.data || [];
        const clientEmail = order.client?.email?.toLowerCase();
        const conversation = conversations.find((item) =>
          (item.participants || []).some(
            (participant) =>
              (clientEmail && participant.email?.toLowerCase() === clientEmail) ||
              (order.client?.name && participant.name === order.client.name),
          ),
        );
        if (conversation) {
          await sendChatMessage(conversation.id, `Delivery note: ${note}`);
        } else {
          noteSkipped = true;
        }
      }
      await serviceProviderCloseOrder(order.orderId);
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

  if (loading) return <Loading label={t("provider.orderDetail.loading")} />;

  if (notFound) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <PageHeader title={t("provider.orderDetail.notFoundTitle")} />
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={t("provider.orderDetail.notFoundHeading")}
            text={t("provider.orderDetail.notFoundText", { orderId })}
            action={
              <Link to="/dashboard/orders">
                <Button variant="secondary" icon={ArrowLeft}>
                  {t("provider.orderDetail.backToOrders")}
                </Button>
              </Link>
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

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.orderDetail.title", { orderId: order.orderId })}
        subtitle={order.serviceTitle || t("provider.topbar.orderDetails")}
        actions={
          <>
            <Link to="/dashboard/orders">
              <Button variant="secondary" icon={ArrowLeft}>
                {t("common.back")}
              </Button>
            </Link>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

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
              <DetailRow
                icon={Wallet}
                label={t("provider.table.amount")}
                value={money(order.amount)}
              />
              <DetailRow icon={Calendar} label={t("provider.table.placed")} value={formatDateTime(order.createdAt)} />
              <DetailRow icon={Calendar} label={t("provider.orderDetail.lastUpdated")} value={formatDateTime(order.updatedAt)} />
            </div>
          </Card>

          <Card>
            <CardHeader title={t("provider.table.client")} subtitle={t("provider.orderDetail.clientHint")} />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
              <DetailRow icon={User} label={t("provider.common.name")} value={order.client?.name || t("provider.common.notProvided")} />
              <DetailRow icon={MessageSquare} label={t("common.email")} value={order.client?.email || t("provider.common.notProvided")} />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link to={chatHref}>
                  <Button variant="secondary" icon={MessageSquare}>
                    {t("provider.orderDetail.messageClient")}
                  </Button>
                </Link>
                {canDeliver && (
                  <Button variant="success" onClick={() => setDeliverOpen(true)}>
                    {t("provider.orderDetail.deliverOrder")}
                  </Button>
                )}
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
              <div>
                {t("provider.orderDetail.deliveryStatus", {
                  status: t(meta.labelKey),
                })}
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
                  <DetailRow icon={AlertTriangle} label={t("provider.orderDetail.reason")} value={order.dispute.reason || t("provider.common.notProvided")} />
                  {order.dispute.resolution && (
                    <DetailRow icon={AlertTriangle} label={t("provider.orderDetail.resolution")} value={order.dispute.resolution} />
                  )}
                  <Link to="/dashboard/disputes">
                    <Button variant="secondary">{t("home.openDisputes")}</Button>
                  </Link>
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
          <div style={{ marginTop: "9px", fontSize: "11.5px", color: C.warn, lineHeight: 1.5 }}>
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
    </div>
  );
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
        <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: C.muted }}>
          {label}
        </div>
        <div style={{ fontSize: "12.5px", marginTop: "1px", wordBreak: "break-word" }}>{value || "—"}</div>
      </div>
    </div>
  );
}
