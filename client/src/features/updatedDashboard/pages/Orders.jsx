import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useMatch } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  PackageCheck,
  MessageSquare,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import {
  serviceProviderGetAllOrders,
  serviceProviderCloseOrder,
} from "../../../api/serviceProviderApis";
import {
  getConversations,
  sendChatMessage,
} from "../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Field,
  Tabs,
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

const TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "disputed", label: "Disputed" },
];

function status(order) {
  if (order.dispute) return { label: "Disputed", tone: "red" };
  switch (order.status) {
    case "active":
      return { label: "Active", tone: "blue" };
    case "pending_acceptance":
      return { label: "Pending", tone: "warn" };
    case "pending_completion":
      return { label: "Delivered", tone: "warn" };
    case "completed":
      return { label: "Completed", tone: "green" };
    case "cancelled":
      return { label: "Cancelled", tone: "gray" };
    case "refunded":
      return { label: "Refunded", tone: "red" };
    default:
      return { label: order.status || "—", tone: "gray" };
  }
}

export default function Orders() {
  const { snack, showSnack } = useSnack();
  const detailMatch = useMatch("/updated-dashboard/orders/:orderId");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionOrder, setActionOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [working, setWorking] = useState(false);
  const [noteStatus, setNoteStatus] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError("");
      try {
        const params = { page, limit: 15 };
        if (tab === "active") params.status = "active";
        if (tab === "pending") params.status = "pending_acceptance";
        if (tab === "delivered") params.status = "pending_completion";
        if (tab === "completed") params.status = "completed";
        if (tab === "disputed") params.onlyDisputed = true;
        if (debouncedSearch) params.search = debouncedSearch;
        const data = await serviceProviderGetAllOrders(params);
        setOrders(data.data || []);
        setMeta(data.meta || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(errorText(err));
      } finally {
        setLoading(false);
      }
    },
    [tab, debouncedSearch],
  );

  useEffect(() => {
    if (detailMatch) return;
    load(1);
  }, [load, detailMatch]);

  // Fallback so results still narrow if an older server ignores `search`.
  const filtered = useMemo(() => {
    if (!debouncedSearch) return orders;
    const needle = debouncedSearch.toLowerCase();
    return orders.filter((order) =>
      [order.serviceTitle, order.client?.name, order.client?.email, order.orderId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [orders, debouncedSearch]);

  const openDeliver = (order) => {
    setActionOrder(order);
    setDeliveryNote("");
    setNoteStatus("");
  };

  const closeOrder = async () => {
    if (!actionOrder) return;
    setWorking(true);
    setNoteStatus("");
    let noteSkipped = false;
    try {
      const note = deliveryNote.trim();
      if (note) {
        const conversationData = await getConversations();
        const conversations = conversationData?.data || [];
        const clientEmail = actionOrder.client?.email?.toLowerCase();
        const conversation = conversations.find((item) =>
          (item.participants || []).some(
            (participant) =>
              (clientEmail && participant.email?.toLowerCase() === clientEmail) ||
              (actionOrder.client?.name &&
                participant.name === actionOrder.client.name),
          ),
        );
        if (conversation) {
          await sendChatMessage(conversation.id, `Delivery note: ${note}`);
        } else {
          noteSkipped = true;
        }
      }
      await serviceProviderCloseOrder(actionOrder.orderId);
      showSnack(
        noteSkipped
          ? "Delivery submitted. No conversation with this client existed, so the note was not sent."
          : "Delivery submitted. The client has 14 days to approve.",
      );
      setActionOrder(null);
      setDeliveryNote("");
      load(meta.page);
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setWorking(false);
    }
  };

  if (detailMatch) return <Outlet />;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Orders"
        subtitle="Track every order from placement through delivery and payment release."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => load(meta.page)}>
            Refresh
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Tabs items={TABS} value={tab} onChange={setTab} />

      <Card>
        <CardHeader
          title={`${meta.total || 0} order${meta.total === 1 ? "" : "s"}`}
          subtitle="Search is sent to the orders API. Escrow protects every payment until the order is complete."
          actions={
            <div style={{ position: "relative", minWidth: "220px", flex: 1, maxWidth: "320px" }}>
              <Search
                size={13}
                color={C.muted}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
              <Input
                placeholder="Search client, service or order…"
                aria-label="Search orders"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ paddingLeft: "29px" }}
              />
            </div>
          }
        />

        {loading ? (
          <Loading label="Loading orders…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders in this view"
            text={
              debouncedSearch
                ? "No orders match that search. Try a different client, service or order number."
                : "When a client places an order it will appear in this list with its escrow status."
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ textAlign: "left", color: C.muted }}>
                  {["Service", "Client", "Order", "Placed", "Amount", "Status", "Action"].map(
                    (header) => (
                      <th
                        key={header}
                        style={{
                          padding: "9px 14px",
                          fontSize: "10px",
                          fontWeight: 700,
                          letterSpacing: "0.06em",
                          textTransform: "uppercase",
                          borderBottom: `1px solid ${C.border}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {header}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const st = status(order);
                  const chatHref = order.client?.email
                    ? `/updated-dashboard/messages?with=${encodeURIComponent(order.client.email)}`
                    : "/updated-dashboard/messages";
                  return (
                    <tr key={order.orderId} className="ga-row">
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <div
                            style={{
                              width: "28px",
                              height: "28px",
                              borderRadius: "8px",
                              background: C.soft,
                              color: C.blue,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <PackageCheck size={14} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{order.serviceTitle || "Service"}</div>
                            <div style={{ fontSize: "10.5px", color: C.muted }}>
                              {order.serviceType === "timeline" ? "Course / timeline" : "One-time service"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <div style={{ fontWeight: 500 }}>{order.client?.name || "Client"}</div>
                        <div style={{ fontSize: "10.5px", color: C.muted }}>
                          {order.client?.email || ""}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgba(2,76,238,0.06)`,
                          fontFamily: "monospace",
                          fontSize: "11px",
                        }}
                      >
                        <Link
                          to={`/updated-dashboard/orders/${order.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{order.orderId}
                        </Link>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        {formatDate(order.createdAt)}
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontWeight: 700 }}>
                        {money(order.amount)}
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          {order.status === "active" && order.serviceType === "oneTime" && (
                            <Button
                              variant="success"
                              onClick={() => openDeliver(order)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Deliver
                            </Button>
                          )}
                          <Link to={`/updated-dashboard/orders/${order.orderId}`}>
                            <Button
                              variant="secondary"
                              icon={ExternalLink}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Details
                            </Button>
                          </Link>
                          <Link to={chatHref}>
                            <Button
                              variant="ghost"
                              icon={MessageSquare}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Chat
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 14px",
              borderTop: `1px solid ${C.border}`,
              fontSize: "11.5px",
              color: C.muted,
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <span>
              Page {meta.page} of {meta.totalPages}
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <Button variant="secondary" disabled={meta.page <= 1} onClick={() => load(meta.page - 1)}>
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => load(meta.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(actionOrder)}
        onClose={() => setActionOrder(null)}
        title="Submit your delivery"
        subtitle="The client gets 14 days to approve. Payment is released automatically if no dispute is raised."
        width={480}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          You are about to mark{" "}
          <strong style={{ color: C.text }}>{actionOrder?.serviceTitle}</strong> as delivered
          for {actionOrder?.client?.name || "the client"}.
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
          <Button variant="secondary" onClick={() => setActionOrder(null)}>
            Cancel
          </Button>
          <Button variant="success" loading={working} onClick={closeOrder}>
            Confirm delivery
          </Button>
        </div>
      </Modal>
    </div>
  );
}
