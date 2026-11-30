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
  if (order?.dispute) return { label: "Disputed", tone: "red" };
  switch (order?.status) {
    case "active":
      return { label: "Active", tone: "blue" };
    case "pending_acceptance":
      return { label: "Pending acceptance", tone: "warn" };
    case "pending_completion":
      return { label: "Delivered — awaiting review", tone: "warn" };
    case "completed":
      return { label: "Completed", tone: "green" };
    case "cancelled":
      return { label: "Cancelled", tone: "gray" };
    case "refunded":
      return { label: "Refunded", tone: "red" };
    default:
      return { label: order?.status || "—", tone: "gray" };
  }
}

function normalizeOrder(payload) {
  if (!payload) return null;
  return payload.order || payload.data?.order || payload.data || payload;
}

export default function OrderDetail() {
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
          setError(errorText(fallbackError));
        }
      } else {
        setError(errorText(err));
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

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
          ? "Delivery submitted. No conversation with this client existed, so the note was not sent."
          : "Delivery submitted. The client has 14 days to approve.",
      );
      setDeliverOpen(false);
      setDeliveryNote("");
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <Loading label="Loading order details…" />;

  if (notFound) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <PageHeader title="Order not found" />
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title="We could not load this order"
            text={`Order #${orderId} was not found in your account, or the provider order-detail endpoint is not available on this server.`}
            action={
              <Link to="/updated-dashboard/orders">
                <Button variant="secondary" icon={ArrowLeft}>
                  Back to orders
                </Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const meta = statusMeta(order);
  const chatHref = order.client?.email
    ? `/updated-dashboard/messages?with=${encodeURIComponent(order.client.email)}`
    : "/updated-dashboard/messages";
  const canDeliver = order.status === "active" && order.serviceType === "oneTime";

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={`Order #${order.orderId}`}
        subtitle={order.serviceTitle || "Order details"}
        actions={
          <>
            <Link to="/updated-dashboard/orders">
              <Button variant="secondary" icon={ArrowLeft}>
                Back
              </Button>
            </Link>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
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
              title="Order summary"
              actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
            />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
              <DetailRow icon={PackageCheck} label="Service" value={order.serviceTitle || "Service"} />
              <DetailRow
                icon={ShoppingBag}
                label="Order type"
                value={order.serviceType === "timeline" ? "Course / timeline" : "One-time service"}
              />
              <DetailRow
                icon={Wallet}
                label="Amount"
                value={money(order.amount)}
              />
              <DetailRow icon={Calendar} label="Placed" value={formatDateTime(order.createdAt)} />
              <DetailRow icon={Calendar} label="Last updated" value={formatDateTime(order.updatedAt)} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Client" subtitle="Contact details returned by the orders API" />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
              <DetailRow icon={User} label="Name" value={order.client?.name || "Not provided"} />
              <DetailRow icon={MessageSquare} label="Email" value={order.client?.email || "Not provided"} />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link to={chatHref}>
                  <Button variant="secondary" icon={MessageSquare}>
                    Message client
                  </Button>
                </Link>
                {canDeliver && (
                  <Button variant="success" onClick={() => setDeliverOpen(true)}>
                    Deliver order
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        <div style={{ display: "grid", gap: "12px" }}>
          <Card>
            <CardHeader title="Escrow & delivery" />
            <div style={{ padding: "14px 16px", display: "grid", gap: "9px", fontSize: "12px", color: C.muted, lineHeight: 1.55 }}>
              <div>
                Payment stays in escrow until the client approves delivery. If no
                dispute is raised, the server releases the order after the 14-day
                review window.
              </div>
              <div>
                Delivery status: <strong style={{ color: C.text }}>{meta.label}</strong>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Dispute" />
            <div style={{ padding: "14px 16px", display: "grid", gap: "10px", fontSize: "12px" }}>
              {order.dispute ? (
                <>
                  <DetailRow icon={AlertTriangle} label="Status" value={order.dispute.status || "Open"} />
                  <DetailRow icon={AlertTriangle} label="Reason" value={order.dispute.reason || "Not provided"} />
                  {order.dispute.resolution && (
                    <DetailRow icon={AlertTriangle} label="Resolution" value={order.dispute.resolution} />
                  )}
                  <Link to="/updated-dashboard/disputes">
                    <Button variant="secondary">Open disputes</Button>
                  </Link>
                </>
              ) : (
                <div style={{ color: C.muted }}>
                  No dispute is recorded for this order.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={deliverOpen}
        onClose={() => setDeliverOpen(false)}
        title="Submit your delivery"
        subtitle="The client gets 14 days to approve. Payment is released automatically if no dispute is raised."
        width={480}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          Mark <strong style={{ color: C.text }}>{order.serviceTitle}</strong> as delivered for{" "}
          {order.client?.name || "the client"}.
        </div>
        <div style={{ marginTop: "12px" }}>
          <Field
            label="Delivery note (optional)"
            hint="If a conversation with this client exists, the note is sent as a chat message before the order is marked delivered."
          >
            <Textarea
              rows={3}
              value={deliveryNote}
              maxLength={900}
              onChange={(event) => setDeliveryNote(event.target.value)}
              placeholder="What did you deliver? Add links or next steps for the client."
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
            Cancel
          </Button>
          <Button variant="success" loading={working} onClick={submitDelivery}>
            Confirm delivery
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
