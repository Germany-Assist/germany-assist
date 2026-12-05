import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useMatch } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  PackageCheck,
  MessageSquare,
  RefreshCw,
  ExternalLink,
  Calendar,
} from "lucide-react";
import {
  serviceProviderGetAllOrders,
  serviceProviderCloseOrder,
} from "../../../api/serviceProviderApis";
import {
  sendChatMessage,
  startOrderConversation,
} from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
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
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "pending", labelKey: "provider.status.pending" },
  { value: "delivered", labelKey: "provider.status.delivered" },
  { value: "completed", labelKey: "provider.status.completed" },
  { value: "disputed", labelKey: "home.disputed" },
];

function status(order) {
  if (
    order.dispute &&
    ["open", "in_review"].includes(String(order.dispute.status || ""))
  ) {
    return { labelKey: "home.disputed", tone: "red" };
  }
  switch (order.status) {
    case "active":
      return { labelKey: "provider.status.active", tone: "blue" };
    case "pending_acceptance":
      return { labelKey: "provider.status.pending", tone: "warn" };
    case "pending_completion":
      return { labelKey: "provider.status.delivered", tone: "warn" };
    case "completed":
      return { labelKey: "provider.status.completed", tone: "green" };
    case "cancelled":
      return { labelKey: "provider.status.cancelled", tone: "gray" };
    case "refunded":
      return { labelKey: "provider.status.refunded", tone: "red" };
    default:
      return { labelKey: order.status || "—", tone: "gray" };
  }
}

export default function Orders() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const detailMatch = useMatch("/dashboard/orders/:orderId");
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
        setError(errorText(err, t));
      } finally {
        setLoading(false);
      }
    },
    [tab, debouncedSearch, t],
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
      [
        order.serviceTitle,
        order.client?.name,
        order.client?.email,
        order.orderId,
      ]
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
        try {
          const conversation = await startOrderConversation(
            actionOrder.orderId,
          );
          await sendChatMessage(conversation.id, `Delivery note: ${note}`);
        } catch {
          noteSkipped = true;
        }
      }
      await serviceProviderCloseOrder(actionOrder.orderId);
      showSnack(
        noteSkipped
          ? t("provider.orders.submittedNoChat")
          : t("provider.orders.submitted"),
      );
      setActionOrder(null);
      setDeliveryNote("");
      load(meta.page);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setWorking(false);
    }
  };

  if (detailMatch) return <Outlet />;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("home.orders")}
        subtitle={t("provider.orders.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => load(meta.page)}
          >
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Tabs
        items={TABS.map((item) => ({ ...item, label: t(item.labelKey) }))}
        value={tab}
        onChange={setTab}
      />

      <Card>
        <CardHeader
          title={t("provider.orders.count", { count: meta.total || 0 })}
          subtitle={t("provider.orders.escrowHint")}
          actions={
            <div
              style={{
                position: "relative",
                minWidth: "220px",
                flex: 1,
                maxWidth: "320px",
              }}
            >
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
                placeholder={t("provider.orders.searchPlaceholder")}
                aria-label={t("provider.orders.searchAria")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ paddingLeft: "29px" }}
              />
            </div>
          }
        />

        {loading ? (
          <Loading label={t("provider.orders.loading")} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={t("provider.orders.emptyTitle")}
            text={
              debouncedSearch
                ? t("provider.orders.emptySearch")
                : t("provider.orders.emptyText")
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
              }}
            >
              <thead>
                <tr style={{ textAlign: "left", color: C.muted }}>
                  {[
                    "provider.table.service",
                    "provider.table.client",
                    "provider.table.order",
                    "provider.table.placed",
                    "provider.table.amount",
                    "provider.table.status",
                    "provider.table.action",
                  ].map((headerKey) => (
                    <th
                      key={headerKey}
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
                      {t(headerKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const st = status(order);
                  const chatHref = order.orderId
                    ? `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`
                    : order.client?.email
                      ? `/dashboard/messages?with=${encodeURIComponent(order.client.email)}`
                      : "/dashboard/messages";
                  return (
                    <tr key={order.orderId} className="ga-row">
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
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
                            <div style={{ fontWeight: 600 }}>
                              {order.serviceTitle ||
                                t("provider.common.service")}
                            </div>
                            <div style={{ fontSize: "10.5px", color: C.muted }}>
                              {order.serviceType === "timeline"
                                ? t("provider.type.timeline")
                                : t("provider.type.oneTime")}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        <div style={{ fontWeight: 500 }}>
                          {order.client?.name || t("home.roleClient")}
                        </div>
                        <div style={{ fontSize: "10.5px", color: C.muted }}>
                          {order.client?.email || ""}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                          fontFamily: "monospace",
                          fontSize: "11px",
                        }}
                      >
                        <Link
                          to={`/dashboard/orders/${order.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{order.orderId}
                        </Link>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        {formatDate(order.createdAt)}
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                          fontWeight: 700,
                        }}
                      >
                        {money(order.amount)}
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: "5px",
                            flexWrap: "wrap",
                          }}
                        >
                          {order.status === "active" && (
                              <Button
                                variant="success"
                                onClick={() => openDeliver(order)}
                                style={{ padding: "5px 9px", fontSize: "11px" }}
                              >
                                {t("provider.orders.deliver")}
                              </Button>
                            )}
                          {order.serviceType === "timeline" && (
                            <Link
                              to={`/dashboard/services/${order.serviceId}/timelines/${order.relatedId}`}
                            >
                              <Button
                                variant="ghost"
                                icon={Calendar}
                                style={{ padding: "5px 9px", fontSize: "11px" }}
                              >
                                {t("provider.timeline.title")}
                              </Button>
                            </Link>
                          )}
                          <Link
                            to={`/dashboard/orders/${order.orderId}`}
                          >
                            <Button
                              variant="secondary"
                              icon={ExternalLink}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {t("provider.common.details")}
                            </Button>
                          </Link>
                          <Link to={chatHref}>
                            <Button
                              variant="ghost"
                              icon={MessageSquare}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {t("provider.common.chat")}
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
              {t("provider.common.pageOf", {
                page: meta.page,
                pages: meta.totalPages,
              })}
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <Button
                variant="secondary"
                disabled={meta.page <= 1}
                onClick={() => load(meta.page - 1)}
              >
                {t("provider.common.previous")}
              </Button>
              <Button
                variant="secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => load(meta.page + 1)}
              >
                {t("provider.common.next")}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(actionOrder)}
        onClose={() => setActionOrder(null)}
        title={t("provider.orders.deliverTitle")}
        subtitle={t("provider.orders.deliverSubtitle")}
        width={480}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          {t("provider.orders.deliverIntro", {
            service: actionOrder?.serviceTitle || t("provider.common.service"),
            client: actionOrder?.client?.name || t("provider.common.theClient"),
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
          <div
            style={{
              marginTop: "9px",
              fontSize: "11.5px",
              color: C.warn,
              lineHeight: 1.5,
            }}
          >
            {noteStatus}
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "18px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setActionOrder(null)}>
            {t("common.cancel")}
          </Button>
          <Button variant="success" loading={working} onClick={closeOrder}>
            {t("provider.orders.confirmDelivery")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
