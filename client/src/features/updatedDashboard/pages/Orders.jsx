import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  PackageCheck,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import {
  serviceProviderGetAllOrders,
  serviceProviderCloseOrder,
} from "../../../api/serviceProviderApis";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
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
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionOrder, setActionOrder] = useState(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 15 };
      if (tab === "active") params.status = "active";
      if (tab === "pending") params.status = "pending_acceptance";
      if (tab === "delivered") params.status = "pending_completion";
      if (tab === "completed") params.status = "completed";
      if (tab === "disputed") params.onlyDisputed = true;
      const data = await serviceProviderGetAllOrders(params);
      setOrders(data.data || []);
      setMeta(data.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load(1);
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return orders;
    const needle = search.trim().toLowerCase();
    return orders.filter((order) =>
      [order.serviceTitle, order.client?.name, order.orderId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [orders, search]);

  const closeOrder = async () => {
    if (!actionOrder) return;
    setWorking(true);
    try {
      await serviceProviderCloseOrder(actionOrder.orderId);
      showSnack("Delivery submitted. The client has 14 days to approve.");
      setActionOrder(null);
      load(meta.page);
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setWorking(false);
    }
  };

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
          subtitle="Escrow protects every payment until the order is complete."
          actions={
            <div style={{ position: "relative", minWidth: "220px" }}>
              <Search
                size={13}
                color={C.muted}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
              <Input
                placeholder="Search client, service or order…"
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
            title="No orders here yet"
            text="When a client places an order it will appear in this list with its escrow status."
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
                        #{order.orderId}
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
                              onClick={() => setActionOrder(order)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Deliver
                            </Button>
                          )}
                          <Link to="/updated-dashboard/messages">
                            <Button
                              variant="secondary"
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
            }}
          >
            <span>
              Page {meta.page} of {meta.totalPages}
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <Button
                variant="secondary"
                disabled={meta.page <= 1}
                onClick={() => load(meta.page - 1)}
              >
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
        width={440}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          You are about to mark{" "}
          <strong style={{ color: C.text }}>{actionOrder?.serviceTitle}</strong> as
          delivered for {actionOrder?.client?.name || "the client"}. Make sure all
          files and notes were shared in the order chat first.
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px" }}>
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
