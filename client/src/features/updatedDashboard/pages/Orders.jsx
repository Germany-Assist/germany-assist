import React, { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useMatch, useSearchParams } from "react-router-dom";
import { Ban, RefreshCw, Search, X } from "lucide-react";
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
import {
  ORDER_STATUSES,
  PROVIDER_ORDER_VIEWS,
  orderStatusLabel,
  providerViewForLegacyStatus,
  providerViewLabelKey,
} from "../../../utils/orderStatus";
import {
  PageHeader,
  Card,
  Button,
  Input,
  Textarea,
  Field,
  Select,
  EmptyState,
  ErrorBox,
  Modal,
  Pagination,
  TYPE_SCALE,
  useSnack,
  errorText,
  C,
} from "../ui";
import { FilterBar, StatusTabs } from "../providerControls";
import {
  OrdersLoadingSkeleton,
  OrderMobileCard,
  OrderTableHead,
  OrderTableRow,
} from "./orders/orderRowParts";

const PAGE_SIZE = 15;

const DEFAULT_META = {
  page: 1,
  totalPages: 1,
  total: 0,
  views: null,
  counts: null,
};

const VIEW_META_KEYS = {
  all: "all",
  needs_action: "needsAction",
  in_progress: "inProgress",
  completed: "completed",
  closed: "closed",
};

const VIEW_FALLBACK_LABELS = {
  all: "All",
  needs_action: "Needs action",
  in_progress: "In progress",
  completed: "Completed",
  closed: "Closed",
};

const SORT_OPTIONS = [
  {
    value: "newest",
    labelKey: "provider.orders.sortNewest",
    fallback: "Newest first",
  },
  {
    value: "oldest",
    labelKey: "provider.orders.sortOldest",
    fallback: "Oldest first",
  },
  {
    value: "amount_desc",
    labelKey: "provider.orders.sortAmountHigh",
    fallback: "Amount: high to low",
  },
  {
    value: "amount_asc",
    labelKey: "provider.orders.sortAmountLow",
    fallback: "Amount: low to high",
  },
];

const TYPE_VALUES = ["oneTime", "timeline"];

function useDeadlineNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

export default function Orders() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const detailMatch = useMatch("/dashboard/orders/:orderId");
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = (searchParams.get("status") || "").trim();
  const legacyInfo = providerViewForLegacyStatus(rawStatus);
  const rawView = (searchParams.get("view") || "").trim();
  const view = rawStatus
    ? PROVIDER_ORDER_VIEWS.includes(legacyInfo.view)
      ? legacyInfo.view
      : "all"
    : PROVIDER_ORDER_VIEWS.includes(rawView)
      ? rawView
      : "all";
  const exactStatus = ORDER_STATUSES.includes(legacyInfo.status)
    ? legacyInfo.status
    : "";
  const onlyDisputed = Boolean(legacyInfo.onlyDisputed);
  const qParam = (searchParams.get("q") || "").trim();
  const rawType = (searchParams.get("type") || "").trim();
  const typeParam = TYPE_VALUES.includes(rawType) ? rawType : "";
  const rawSort = (searchParams.get("sort") || "").trim();
  const sortParam = SORT_OPTIONS.some((option) => option.value === rawSort)
    ? rawSort
    : "newest";
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const pageParam = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const now = useDeadlineNow(true);
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get("q") || "",
  );
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionOrder, setActionOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [deliverError, setDeliverError] = useState("");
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
  const loadRequestRef = useRef(0);

  // Keep the input in sync when the URL changes through back/forward or a
  // clear-filters action, without stripping spaces while the user is typing.
  useEffect(() => {
    setSearchInput((current) => (current.trim() === qParam ? current : qParam));
  }, [qParam]);

  // Typing search is debounced and replaces the current history entry.
  useEffect(() => {
    const nextQ = searchInput.trim();
    if (nextQ === qParam) return undefined;
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextQ) next.set("q", nextQ);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true },
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, qParam, setSearchParams]);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    try {
      const params = {
        page: String(pageParam),
        limit: String(PAGE_SIZE),
        view,
        sort: sortParam,
      };
      if (exactStatus) params.status = exactStatus;
      if (onlyDisputed) params.onlyDisputed = "true";
      if (qParam) params.search = qParam;
      if (typeParam) params.type = typeParam;
      const data = await serviceProviderGetAllOrders(params);
      if (requestId !== loadRequestRef.current) return;
      const rows = Array.isArray(data?.data) ? data.data : [];
      const responseMeta = data?.meta || {};
      setOrders(rows);
      setMeta({
        page: responseMeta.page ?? pageParam,
        totalPages: responseMeta.totalPages ?? 1,
        total: responseMeta.total ?? rows.length,
        views: responseMeta.views || null,
        counts: responseMeta.counts || null,
      });
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) {
        setLoading(false);
      }
    }
  }, [
    view,
    exactStatus,
    onlyDisputed,
    qParam,
    typeParam,
    sortParam,
    pageParam,
    t,
  ]);

  useEffect(() => {
    if (detailMatch) return;
    load();
  }, [load, detailMatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const changeView = useCallback(
    (nextView) => {
      const target = PROVIDER_ORDER_VIEWS.includes(nextView)
        ? nextView
        : "all";
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("status");
          next.delete("onlyDisputed");
          if (target === "all") next.delete("view");
          else next.set("view", target);
          next.delete("page");
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const clearExactStatus = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("status");
        next.delete("onlyDisputed");
        if (view === "all") next.delete("view");
        else next.set("view", view);
        next.delete("page");
        return next;
      },
      { replace: false },
    );
  }, [setSearchParams, view]);

  const changeType = useCallback(
    (nextType) => {
      const target = TYPE_VALUES.includes(nextType) ? nextType : "";
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (target) next.set("type", target);
          else next.delete("type");
          next.delete("page");
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const changeSort = useCallback(
    (nextSort) => {
      const target = SORT_OPTIONS.some((option) => option.value === nextSort)
        ? nextSort
        : "newest";
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (target === "newest") next.delete("sort");
          else next.set("sort", target);
          next.delete("page");
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const goToPage = useCallback(
    (nextPage) => {
      const target = Math.max(1, Number(nextPage) || 1);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (target <= 1) next.delete("page");
          else next.set("page", String(target));
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const keepSort = prev.get("sort") || "";
        if (
          keepSort &&
          keepSort !== "newest" &&
          SORT_OPTIONS.some((option) => option.value === keepSort)
        ) {
          next.set("sort", keepSort);
        }
        return next;
      },
      { replace: false },
    );
  }, [setSearchParams]);

  const openDeliver = (order) => {
    setActionOrder(order);
    setDeliveryNote("");
    setDeliverError("");
    setNoteStatus("");
  };

  const openDecline = (order) => {
    setDeclineTarget(order);
    setDeclineReason("");
    setDeclineError("");
  };

  const openCancel = (order) => {
    setCancelTarget(order);
    setCancelReason("");
    setCancelError("");
  };

  const closeOrder = async () => {
    if (!actionOrder) return;
    setWorking(true);
    setDeliverError("");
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
      await load();
    } catch (err) {
      const message = errorText(err, t);
      setDeliverError(message);
      showSnack(message, "error");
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
      await load();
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
      await load();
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
      await load();
    } catch (err) {
      setCancelError(errorText(err, t));
    } finally {
      setDialogWorking(false);
    }
  };

  if (detailMatch) return <Outlet />;

  const hasRows = orders.length > 0;
  const initialLoading = loading && !hasRows;
  const isRefetching = loading && hasRows;
  const filtersActive =
    view !== "all" ||
    Boolean(qParam) ||
    Boolean(exactStatus) ||
    onlyDisputed ||
    Boolean(typeParam);

  const countForView = (viewName) => {
    if (!meta.views) return undefined;
    const value = meta.views[VIEW_META_KEYS[viewName]];
    return typeof value === "number" ? value : undefined;
  };

  const tabs = PROVIDER_ORDER_VIEWS.map((viewName) => ({
    value: viewName,
    label: t(
      providerViewLabelKey(viewName),
      VIEW_FALLBACK_LABELS[viewName],
    ),
    count: countForView(viewName),
  }));

  const total = Number(meta.total) || 0;
  const countText =
    total === 1
      ? t("provider.orders.countOne", "1 order")
      : t("provider.orders.count", "{count} orders", { count: total });

  let emptyText;
  if (qParam) {
    emptyText = t(
      "provider.orders.emptySearch",
      "No orders match that search. Try a different client, service or order number.",
    );
  } else if (filtersActive) {
    emptyText = t(
      "provider.orders.emptyFiltered",
      "No orders match these filters. Clear a filter to see more.",
    );
  } else {
    emptyText = t(
      "provider.orders.emptyText",
      "When a client places an order, it appears here with its payment-protection status.",
    );
  }

  const statusChipText = exactStatus
    ? t("provider.orders.statusChip", "Status: {status}", {
        status: orderStatusLabel(exactStatus, t),
      })
    : "";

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
            loading={refreshing}
            disabled={loading && !refreshing}
            onClick={refresh}
          >
            {refreshing
              ? t("provider.orders.refreshing", "Refreshing…")
              : t("provider.common.refresh")}
          </Button>
        }
      />

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          gap: "4px 14px",
          marginBottom: "14px",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: `${TYPE_SCALE.meta}px`,
            fontWeight: 600,
            color: C.text,
            lineHeight: 1.5,
          }}
        >
          {countText}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: `${TYPE_SCALE.meta}px`,
            color: C.muted,
            lineHeight: 1.5,
            maxWidth: "72ch",
          }}
        >
          {t(
            "provider.orders.protectionNote",
            "Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window.",
          )}
        </p>
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {initialLoading
          ? t("provider.orders.loading", "Loading orders…")
          : isRefetching
            ? t("provider.orders.updating", "Updating orders…")
            : ""}
      </div>

      <Card>
        <FilterBar label={t("provider.orders.filterAria", "Filter orders")}>
          <div style={{ flex: "1 1 100%", minWidth: 0 }}>
            <StatusTabs
              ariaLabel={t("provider.orders.filterAria", "Filter orders")}
              items={tabs}
              value={view}
              onChange={changeView}
            />
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "10px",
              flex: "1 1 100%",
              minWidth: 0,
            }}
          >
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
                  insetInlineStart: "11px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              />
              <Input
                placeholder={t("provider.orders.searchPlaceholder")}
                aria-label={t("provider.orders.searchAria")}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                style={{ paddingInlineStart: "31px" }}
              />
            </div>
            <div
              style={{
                flex: "1 1 150px",
                minWidth: 0,
                maxWidth: "200px",
              }}
            >
              <Select
                aria-label={t("provider.orders.typeLabel", "Service type")}
                value={typeParam}
                onChange={(event) => changeType(event.target.value)}
                style={{ minWidth: 0, width: "100%" }}
              >
                <option value="">
                  {t("provider.orders.typeAll", "All types")}
                </option>
                <option value="oneTime">
                  {t("order.type.oneTime", "One-time service")}
                </option>
                <option value="timeline">
                  {t("order.type.timeline", "Timeline plan")}
                </option>
              </Select>
            </div>
            <div
              style={{
                flex: "1 1 160px",
                minWidth: 0,
                maxWidth: "220px",
              }}
            >
              <Select
                aria-label={t("provider.orders.sortLabel", "Sort orders")}
                value={sortParam}
                onChange={(event) => changeSort(event.target.value)}
                style={{ minWidth: 0, width: "100%" }}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey, option.fallback)}
                  </option>
                ))}
              </Select>
            </div>
            {exactStatus && (
              <button
                type="button"
                onClick={clearExactStatus}
                title={t("provider.orders.clearFilters", "Clear filters")}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  minHeight: "44px",
                  maxWidth: "100%",
                  padding: "0 12px",
                  borderRadius: "999px",
                  border: "1px solid rgb(var(--ink-300))",
                  background: C.white,
                  color: C.text,
                  fontSize: `${TYPE_SCALE.meta}px`,
                  fontWeight: 600,
                  fontFamily: "inherit",
                  lineHeight: 1.4,
                  textAlign: "start",
                  whiteSpace: "normal",
                  overflowWrap: "anywhere",
                  cursor: "pointer",
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {statusChipText}
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </FilterBar>

        {initialLoading ? (
          <OrdersLoadingSkeleton t={t} />
        ) : error && !hasRows ? (
          <div style={{ padding: "20px 16px" }}>
            <ErrorBox>{error}</ErrorBox>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <Button
                variant="secondary"
                icon={RefreshCw}
                loading={refreshing}
                onClick={refresh}
              >
                {t("common.retry", "Try again")}
              </Button>
            </div>
          </div>
        ) : !hasRows ? (
          <EmptyState
            title={t("provider.orders.emptyTitle", "No orders in this view")}
            text={emptyText}
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("provider.orders.clearFilters", "Clear filters")}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {error && (
              <div style={{ padding: "10px 14px 0" }}>
                <ErrorBox>{error}</ErrorBox>
              </div>
            )}
            <div
              aria-busy={isRefetching ? "true" : undefined}
              style={{
                opacity: isRefetching ? 0.6 : 1,
                transition: "opacity 0.15s ease",
              }}
            >
              <div
                role="region"
                aria-label={t("home.orders", "Orders")}
                tabIndex={0}
                className="ga-scroll hidden lg:block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900"
                style={{ overflowX: "auto" }}
              >
                <table
                  style={{
                    width: "100%",
                    minWidth: "840px",
                    borderCollapse: "collapse",
                    fontSize: "13px",
                  }}
                >
                  <caption className="sr-only">
                    {t("home.orders", "Orders")}
                  </caption>
                  <OrderTableHead t={t} />
                  <tbody>
                    {orders.map((order) => (
                      <OrderTableRow
                        key={order.orderId}
                        order={order}
                        now={now}
                        busyId={busyId}
                        onAccept={acceptOrder}
                        onDeliver={openDeliver}
                        onDecline={openDecline}
                        onCancel={openCancel}
                        t={t}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:hidden">
                {orders.map((order) => (
                  <OrderMobileCard
                    key={order.orderId}
                    order={order}
                    now={now}
                    busyId={busyId}
                    onAccept={acceptOrder}
                    onDeliver={openDeliver}
                    onDecline={openDecline}
                    onCancel={openCancel}
                    t={t}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        <Pagination
          page={pageParam}
          pages={meta.totalPages || 1}
          loading={loading}
          onPrevious={() => goToPage(pageParam - 1)}
          onNext={() => goToPage(pageParam + 1)}
        />
      </Card>

      <Modal
        open={Boolean(actionOrder)}
        onClose={() => setActionOrder(null)}
        preventClose={working}
        title={t("provider.orders.deliverTitle")}
        subtitle={t("provider.orders.deliverSubtitle")}
        width={480}
      >
        <ErrorBox>{deliverError}</ErrorBox>
        <div
          style={{
            fontSize: `${TYPE_SCALE.body}px`,
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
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
              fontSize: `${TYPE_SCALE.meta}px`,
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
          <Button
            variant="secondary"
            disabled={working}
            onClick={() => setActionOrder(null)}
          >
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
        <div
          style={{
            fontSize: `${TYPE_SCALE.body}px`,
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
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
          <Button
            variant="secondary"
            disabled={dialogWorking}
            onClick={() => setDeclineTarget(null)}
          >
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
        <div
          style={{
            fontSize: `${TYPE_SCALE.body}px`,
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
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
              fontSize: `${TYPE_SCALE.meta}px`,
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
          <Button
            variant="secondary"
            disabled={dialogWorking}
            onClick={() => setCancelTarget(null)}
          >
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
