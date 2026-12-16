import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useMatch, useSearchParams } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  PackageCheck,
  MessageSquare,
  RefreshCw,
  ExternalLink,
  Calendar,
  Check,
  Clock,
  Ban,
  XCircle,
  MoreHorizontal,
  ArrowUpDown,
} from "lucide-react";
import { serviceProviderGetAllOrders } from "../../../api/serviceProviderApis";
import {
  acceptProviderOrder,
  cancelProviderOrder,
  completeProviderOrder,
  declineProviderOrder,
  sendChatMessage,
  startOrderConversation,
} from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
import { deadlineStatus } from "../../../utils/orderDeadline";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Field,
  Select,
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
import { FilterBar, StatusTabs } from "../providerControls";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "pending", labelKey: "provider.status.pending" },
  { value: "delivered", labelKey: "provider.status.delivered" },
  { value: "completed", labelKey: "provider.status.completed" },
  { value: "disputed", labelKey: "home.disputed" },
  { value: "cancelled", labelKey: "provider.status.cancelled" },
  { value: "refunded", labelKey: "provider.status.refunded" },
];

// The selected tab and the URL query stay in two-way sync. Existing deep
// links such as /dashboard/orders?status=pending_acceptance still work, and
// tab changes write the same status values back to the URL.
const TAB_FOR_STATUS = {
  all: "all",
  active: "active",
  pending_acceptance: "pending",
  pending: "pending",
  pending_completion: "delivered",
  delivered: "delivered",
  completed: "completed",
  disputed: "disputed",
  cancelled: "cancelled",
  refunded: "refunded",
};

const STATUS_FOR_TAB = {
  all: "",
  active: "active",
  pending: "pending_acceptance",
  delivered: "pending_completion",
  completed: "completed",
  disputed: "disputed",
  cancelled: "cancelled",
  refunded: "refunded",
};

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
        gap: "4px",
        fontSize: "12px",
        fontWeight: 600,
        color: expired ? C.red : C.warn,
        lineHeight: 1.4,
      }}
    >
      <Clock size={11} aria-hidden="true" />
      {text}
    </span>
  );
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get("status") || "";
  const tab = TAB_FOR_STATUS[statusParam] || "all";
  const now = useDeadlineNow(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: null,
  });
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionOrder, setActionOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [working, setWorking] = useState(false);
  const [noteStatus, setNoteStatus] = useState("");
  const [busyId, setBusyId] = useState("");
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [declineError, setDeclineError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [dialogWorking, setDialogWorking] = useState(false);
  const [sort, setSort] = useState("newest");
  const [openMenuId, setOpenMenuId] = useState(null);
  const loadRequestRef = useRef(0);
  const menuRef = useRef(null);

  const changeTab = useCallback(
    (nextTab) => {
      const nextStatus = STATUS_FOR_TAB[nextTab] || "";
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextStatus) next.set("status", nextStatus);
          else next.delete("status");
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (page = 1) => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page, limit: 15 };
        if (tab === "active") params.status = "active";
        if (tab === "pending") params.status = "pending_acceptance";
        if (tab === "delivered") params.status = "pending_completion";
        if (tab === "completed") params.status = "completed";
        if (tab === "cancelled") params.status = "cancelled";
        if (tab === "refunded") params.status = "refunded";
        if (tab === "disputed") params.onlyDisputed = true;
        if (debouncedSearch) params.search = debouncedSearch;
        const data = await serviceProviderGetAllOrders(params);
        if (requestId !== loadRequestRef.current) return;
        setOrders(data.data || []);
        setMeta(
          data.meta || {
            page: 1,
            totalPages: 1,
            total: 0,
            counts: null,
          },
        );
        setCounts(data.meta?.counts || data.counts || null);
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [tab, debouncedSearch, t],
  );

  useEffect(() => {
    if (detailMatch) return;
    load(1);
  }, [load, detailMatch]);

  useEffect(() => {
    if (!openMenuId) return undefined;
    const onPointer = (event) => {
      if (event.target.closest?.('[role="menu"]')) return;
      if (!menuRef.current?.contains(event.target)) setOpenMenuId(null);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenuId]);

  // Fallback so results still narrow if an older server ignores `search`.
  const filtered = useMemo(() => {
    let rows = orders;
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase();
      rows = rows.filter((order) =>
        [
          order.serviceTitle,
          order.client?.name,
          order.client?.email,
          order.orderId,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle)),
      );
    }
    const sorted = [...rows];
    if (sort === "oldest") {
      sorted.sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      );
    } else if (sort === "amount-high") {
      sorted.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
    } else if (sort === "amount-low") {
      sorted.sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0));
    } else if (sort === "status") {
      sorted.sort((a, b) =>
        String(a.status || "").localeCompare(String(b.status || "")),
      );
    } else {
      sorted.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
    }
    return sorted;
  }, [orders, debouncedSearch, sort]);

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
      await completeProviderOrder(actionOrder.orderId);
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

  const acceptOrder = async (order) => {
    if (!order) return;
    setBusyId(order.orderId);
    try {
      await acceptProviderOrder(order.orderId);
      showSnack(t("provider.orders.accepted", "Order accepted."));
      await load(meta.page);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setBusyId("");
    }
  };

  const submitDecline = async () => {
    if (!declineTarget) return;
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
    setDialogWorking(true);
    setDeclineError("");
    try {
      await declineProviderOrder(declineTarget.orderId, reason);
      showSnack(t("provider.orders.declined", "Order declined and refunded."));
      setDeclineTarget(null);
      setDeclineReason("");
      await load(meta.page);
    } catch (err) {
      setDeclineError(errorText(err, t));
    } finally {
      setDialogWorking(false);
    }
  };

  const submitCancel = async () => {
    if (!cancelTarget) return;
    setCancelError("");
    const clientRequested = cancelTarget.cancellationRequestedBy === "client";
    if (!clientRequested && cancelReason.trim().length < 3) {
      setCancelError(
        t(
          "provider.orders.cancelReasonRequired",
          "Add a short reason so the client knows why the order was cancelled.",
        ),
      );
      return;
    }
    setDialogWorking(true);
    try {
      await cancelProviderOrder(
        cancelTarget.orderId,
        cancelReason.trim() || undefined,
      );
      showSnack(
        t("provider.orders.cancelled", "Order cancelled and client refunded."),
      );
      setCancelTarget(null);
      setCancelReason("");
      await load(meta.page);
    } catch (err) {
      setCancelError(errorText(err, t));
    } finally {
      setDialogWorking(false);
    }
  };

  const chatHrefFor = (order) =>
    order.orderId
      ? `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`
      : order.client?.email
        ? `/dashboard/messages?with=${encodeURIComponent(order.client.email)}`
        : "/dashboard/messages";

  const closeMenu = () => setOpenMenuId(null);

  const renderOrderActions = (order) => {
    const cancellationRequestedByClient =
      order.cancellationRequestedBy === "client" &&
      ["pending_acceptance", "active"].includes(order.status);
    const acceptanceExpired =
      order.status === "pending_acceptance" &&
      isDeadlineExpired(order.acceptanceDeadline, now);
    const hasOpenDispute = Boolean(
      order.dispute &&
        ["open", "in_review"].includes(String(order.dispute.status || "")),
    );
    const canAgreeCancel =
      cancellationRequestedByClient && !hasOpenDispute;
    const canCancelProactively =
      order.status === "active" &&
      !cancellationRequestedByClient &&
      !hasOpenDispute;
    const menuItems = [];
    if (
      order.status === "pending_acceptance" &&
      !acceptanceExpired
    ) {
      menuItems.push({
        key: "decline",
        label: t("provider.orders.decline", "Decline"),
        icon: XCircle,
        tone: "danger",
        onClick: () => {
          closeMenu();
          setDeclineTarget(order);
          setDeclineReason("");
          setDeclineError("");
        },
      });
    }
    if (canAgreeCancel) {
      menuItems.push({
        key: "agree-cancel",
        label: t("provider.orders.agreeCancel", "Agree to cancel"),
        icon: Ban,
        tone: "danger",
        onClick: () => {
          closeMenu();
          setCancelTarget(order);
          setCancelReason("");
          setCancelError("");
        },
      });
    }
    if (canCancelProactively) {
      menuItems.push({
        key: "cancel",
        label: t("provider.orders.cancelOrder", "Cancel order"),
        icon: Ban,
        tone: "danger",
        onClick: () => {
          closeMenu();
          setCancelTarget(order);
          setCancelReason("");
          setCancelError("");
        },
      });
    }
    const menuOpen = openMenuId === order.orderId;
    return (
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
        {order.status === "pending_acceptance" &&
          (acceptanceExpired ? (
            <span
              role="status"
              style={{
                fontSize: "12px",
                fontWeight: 600,
                color: C.red,
                lineHeight: 1.45,
              }}
            >
              {t(
                "provider.orders.acceptExpiredAction",
                "Acceptance window expired",
              )}
            </span>
          ) : (
            <Button
              variant="primary"
              icon={Check}
              loading={busyId === order.orderId}
              onClick={() => acceptOrder(order)}
              style={{ padding: "6px 12px" }}
            >
              {t("provider.orders.accept", "Accept order")}
            </Button>
          ))}
        {order.status === "active" && (
          <Button
            variant="success"
            onClick={() => openDeliver(order)}
            style={{ padding: "6px 12px" }}
          >
            {t("provider.orders.deliver")}
          </Button>
        )}
        <Button
          to={`/dashboard/orders/${order.orderId}`}
          variant="secondary"
          icon={ExternalLink}
          style={{ padding: "6px 12px" }}
        >
          {t("provider.common.details")}
        </Button>
        <Button
          to={chatHrefFor(order)}
          variant="ghost"
          icon={MessageSquare}
          style={{ padding: "6px 12px" }}
        >
          {t("provider.common.chat")}
        </Button>
        {order.serviceType === "timeline" && (
          <Button
            to={`/dashboard/services/${order.serviceId}/timelines/${order.relatedId}`}
            variant="ghost"
            icon={Calendar}
            style={{ padding: "6px 12px" }}
          >
            {t("provider.timeline.title")}
          </Button>
        )}
        {menuItems.length > 0 && (
          <div
            ref={menuOpen ? menuRef : null}
            style={{ position: "relative", display: "inline-flex" }}
          >
            <button
              type="button"
              aria-label={`${t("provider.orders.moreActions", "More actions")} #${order.orderId}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() =>
                setOpenMenuId(menuOpen ? null : order.orderId)
              }
              className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              style={{
                width: "44px",
                height: "44px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "999px",
                border: `1px solid ${C.border}`,
                background: "rgb(var(--paper))",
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
                  insetInlineEnd: 0,
                  marginTop: "4px",
                  minWidth: "190px",
                  padding: "4px",
                  borderRadius: "10px",
                  border: `1px solid ${C.border}`,
                  background: "rgb(var(--paper))",
                  boxShadow: "0 10px 28px rgb(var(--scrim) / 0.16)",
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
                        color:
                          item.tone === "danger" ? C.red : C.text,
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
      </div>
    );
  };

  if (detailMatch) return <Outlet />;

  return (
    <div className="ga-page-enter">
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

      <Card>
        <CardHeader
          title={t("provider.orders.count", { count: meta.total || 0 })}
          subtitle={t("provider.orders.escrowHint")}
        />
        <FilterBar
          label={t("provider.orders.filterAria", "Filter orders")}
          actions={
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                flex: "0 1 210px",
                minWidth: "170px",
              }}
            >
              <ArrowUpDown size={14} color={C.muted} aria-hidden="true" />
              <Select
                aria-label={t("provider.orders.sortLabel", "Sort orders")}
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                style={{ minWidth: 0 }}
              >
                <option value="newest">
                  {t("provider.orders.sortNewest", "Newest first")}
                </option>
                <option value="oldest">
                  {t("provider.orders.sortOldest", "Oldest first")}
                </option>
                <option value="amount-high">
                  {t("provider.orders.sortAmountHigh", "Amount: high to low")}
                </option>
                <option value="amount-low">
                  {t("provider.orders.sortAmountLow", "Amount: low to high")}
                </option>
                <option value="status">
                  {t("provider.orders.sortStatus", "Status")}
                </option>
              </Select>
            </div>
          }
        >
          <div style={{ flex: "1 1 100%", minWidth: 0 }}>
            <StatusTabs
              ariaLabel={t("provider.orders.searchAria", "Filter orders")}
              items={TABS.map((item) => ({
                ...item,
                label: t(item.labelKey),
                count:
                  counts && counts[item.value] !== undefined
                    ? counts[item.value]
                    : undefined,
              }))}
              value={tab}
              onChange={changeTab}
            />
          </div>
          <div
            style={{
              position: "relative",
              flex: "1 1 220px",
              minWidth: 0,
              maxWidth: "360px",
            }}
          >
            <Search
              size={14}
              color={C.muted}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "11px",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <Input
              placeholder={t("provider.orders.searchPlaceholder")}
              aria-label={t("provider.orders.searchAria")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{ paddingLeft: "31px" }}
            />
          </div>
        </FilterBar>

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
          <>
          <div style={{ overflowX: "auto" }} className="ga-scroll hidden lg:block">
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
                        fontSize: "12px",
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
                            <div style={{ fontSize: "12px", color: C.muted }}>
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
                        <div style={{ fontSize: "12px", color: C.muted }}>
                          {order.client?.email || ""}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                          fontFamily: "monospace",
                          fontSize: "12px",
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
                        <div
                          style={{
                            display: "grid",
                            gap: "4px",
                            justifyItems: "start",
                          }}
                        >
                          <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                          {order.status === "pending_acceptance" && (
                            <>
                              <Countdown deadline={order.acceptanceDeadline} now={now} />
                              {order.acceptanceDeadline && (
                                <span style={{ fontSize: "12px", color: C.muted }}>
                                  {t(
                                    "order.deadline.acceptance",
                                    "Accept by {date}",
                                    { date: formatDate(order.acceptanceDeadline) },
                                  )}
                                </span>
                              )}
                            </>
                          )}
                          {order.dueAt && !["cancelled", "refunded"].includes(order.status) && (
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight:
                                  deadlineStatus(order.dueAt, now) === "overdue"
                                    ? 600
                                    : 400,
                                color:
                                  deadlineStatus(order.dueAt, now) === "overdue"
                                    ? C.red
                                    : deadlineStatus(order.dueAt, now) === "soon"
                                      ? C.warn
                                      : C.muted,
                              }}
                            >
                              {t(
                                "provider.orders.completeBy",
                                "Complete by {date}",
                                { date: formatDate(order.dueAt) },
                              )}
                              {deadlineStatus(order.dueAt, now) === "overdue"
                                ? ` · ${t("order.deadline.overdue", "Overdue")}`
                                : ""}
                            </span>
                          )}
                          {order.status === "pending_completion" &&
                            order.reviewEndsAt && (
                              <span
                                style={{ fontSize: "12px", color: C.muted }}
                              >
                                {t(
                                  "provider.orders.reviewEnds",
                                  "Client review ends {date}",
                                  { date: formatDate(order.reviewEndsAt) },
                                )}
                              </span>
                            )}
                          {order.cancellationRequestedBy === "client" &&
                            ["pending_acceptance", "active"].includes(
                              order.status,
                            ) && (
                              <span
                                style={{
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  color: C.warn,
                                }}
                              >
                                {t(
                                  "provider.orders.cancellationRequested",
                                  "Client requested cancellation",
                                )}
                              </span>
                            )}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                        }}
                      >
                        {renderOrderActions(order)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="lg:hidden">
            {filtered.map((order) => {
              const st = status(order);
              return (
                <div
                  key={order.orderId}
                  style={{
                    padding: "13px 14px",
                    borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "9px",
                    }}
                  >
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: C.soft,
                        color: C.blue,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <PackageCheck size={15} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "13px", fontWeight: 600 }}>
                        {order.serviceTitle || t("provider.common.service")}
                      </div>
                      <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>
                        {order.client?.name || t("home.roleClient")} ·{" "}
                        {formatDate(order.createdAt)}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "7px", marginTop: "7px" }}>
                        <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                        <span style={{ fontSize: "12px", fontWeight: 700 }}>
                          {money(order.amount)}
                        </span>
                        <Link
                          to={`/dashboard/orders/${order.orderId}`}
                          style={{ fontSize: "12px", color: C.blue, fontFamily: "monospace" }}
                        >
                          #{order.orderId}
                        </Link>
                      </div>
                      {order.status === "pending_acceptance" && (
                        <div style={{ marginTop: "5px", display: "grid", gap: "2px" }}>
                          <Countdown deadline={order.acceptanceDeadline} now={now} />
                          {order.acceptanceDeadline && (
                            <span style={{ fontSize: "12px", color: C.muted }}>
                              {t(
                                "order.deadline.acceptance",
                                "Accept by {date}",
                                { date: formatDate(order.acceptanceDeadline) },
                              )}
                            </span>
                          )}
                        </div>
                      )}
                      {order.dueAt && !["cancelled", "refunded"].includes(order.status) && (
                        <div
                          style={{
                            marginTop: "5px",
                            fontSize: "12px",
                            fontWeight:
                              deadlineStatus(order.dueAt, now) === "overdue"
                                ? 600
                                : 400,
                            color:
                              deadlineStatus(order.dueAt, now) === "overdue"
                                ? C.red
                                : deadlineStatus(order.dueAt, now) === "soon"
                                  ? C.warn
                                  : C.muted,
                          }}
                        >
                          {t(
                            "order.deadline.completion",
                            "Complete by {date}",
                            { date: formatDate(order.dueAt) },
                          )}
                        </div>
                      )}
                      {order.status === "pending_completion" && order.reviewEndsAt && (
                        <div style={{ marginTop: "5px", fontSize: "12px", color: C.muted }}>
                          {t(
                            "provider.orders.reviewEnds",
                            "Client review ends {date}",
                            { date: formatDate(order.reviewEndsAt) },
                          )}
                        </div>
                      )}
                      {order.cancellationRequestedBy === "client" &&
                        ["pending_acceptance", "active"].includes(
                          order.status,
                        ) && (
                          <div style={{ marginTop: "5px", fontSize: "12px", fontWeight: 600, color: C.warn }}>
                            {t(
                              "provider.orders.cancellationRequested",
                              "Client requested cancellation",
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                  <div style={{ marginTop: "11px" }}>
                    {renderOrderActions(order)}
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}

        {meta.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 14px",
              borderTop: `1px solid ${C.border}`,
              fontSize: "12px",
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
        preventClose={working}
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
              fontSize: "12px",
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
      <Modal
        open={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        preventClose={dialogWorking}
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
              service:
                declineTarget?.serviceTitle || t("provider.common.service"),
              client:
                declineTarget?.client?.name || t("provider.common.theClient"),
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
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "18px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setDeclineTarget(null)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            loading={dialogWorking}
            onClick={submitDecline}
          >
            {t("provider.orders.declineConfirm", "Decline and refund")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        preventClose={dialogWorking}
        title={
          cancelTarget?.cancellationRequestedBy === "client"
            ? t("provider.orders.cancelTitle", "Agree to cancel this order?")
            : t("provider.orders.cancelOwnTitle", "Cancel this order?")
        }
        subtitle={
          cancelTarget?.cancellationRequestedBy === "client"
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
          {cancelTarget?.cancellationRequestedBy === "client"
            ? t(
                "provider.orders.cancelIntro",
                "{client} asked to cancel {service}. You can add a short note for the record.",
                {
                  service:
                    cancelTarget?.serviceTitle || t("provider.common.service"),
                  client:
                    cancelTarget?.client?.name || t("provider.common.theClient"),
                },
              )
            : t(
                "provider.orders.cancelOwnIntro",
                "Cancelling {service} for {client} closes the order and returns the payment to the client.",
                {
                  service:
                    cancelTarget?.serviceTitle || t("provider.common.service"),
                  client:
                    cancelTarget?.client?.name || t("provider.common.theClient"),
                },
              )}
        </div>
        {cancelTarget?.cancellationReason && (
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
              reason: cancelTarget.cancellationReason,
            })}
          </div>
        )}
        <div style={{ marginTop: "12px" }}>
          <Field
            label={
              cancelTarget?.cancellationRequestedBy === "client"
                ? t("provider.orders.cancelNoteLabel", "Note (optional)")
                : t("provider.orders.cancelReasonLabel", "Reason (required)")
            }
            hint={
              cancelTarget?.cancellationRequestedBy === "client"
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
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "18px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setCancelTarget(null)}>
            {t("provider.orders.keepOrder", "Keep order")}
          </Button>
          <Button
            variant="danger"
            icon={Ban}
            loading={dialogWorking}
            onClick={submitCancel}
          >
            {cancelTarget?.cancellationRequestedBy === "client"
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
