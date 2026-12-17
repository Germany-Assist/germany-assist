import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw, Search, ShieldCheck, ShoppingBag, X } from "lucide-react";
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  cx,
  formatDateTime,
  formatMoney,
} from "../../../Dashboard/clientUi";
import {
  ORDER_STATUSES,
  clientBadgeTone,
  disputeDisplayStatus,
  orderStatusLabel,
  orderStatusTone,
  orderTypeLabel,
} from "../../../../utils/orderStatus";
import {
  deadlineStatus,
  getOrderDeadlines,
} from "../../../../utils/orderDeadline";
import AdminOrderDetailDrawer from "./AdminOrderDetailDrawer";

const PAGE_LIMIT = 10;
const SEARCH_DEBOUNCE_MS = 300;
const TIME_TYPES = ["oneTime", "timeline"];
const DISPUTE_VALUES = ["active", "open", "in_review", "resolved", "cancelled"];

const DISPUTE_STATUS_LABELS = {
  open: ["client.status.open", "Open"],
  in_review: ["client.status.inReview", "In review"],
  resolved: ["client.status.resolved", "Resolved"],
  cancelled: ["client.status.cancelled", "Cancelled"],
};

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

function OrderTypeText({ order, t }) {
  const type = order?.serviceType || order?.relatedType || "";
  const label = orderTypeLabel(type, t);
  return label ? (
    <span className="text-xs text-ink-500">{label}</span>
  ) : null;
}

function DeadlineCell({ order, t }) {
  const deadlines = getOrderDeadlines(order);
  if (deadlines.length === 0) {
    return <span className="text-ink-400">—</span>;
  }
  return (
    <div className="space-y-1 text-xs text-ink-600">
      {deadlines.map((deadline) => {
        const urgency = deadlineStatus(deadline.date);
        return (
          <div
            key={deadline.kind}
            className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
          >
            <span>
              {t(deadline.labelKey, { date: formatDateTime(deadline.date) })}
            </span>
            {urgency === "overdue" && (
              <span className="font-semibold text-rose-700">
                {t("order.deadline.overdue", "Overdue")}
              </span>
            )}
            {urgency === "soon" && (
              <span className="font-semibold text-amber-700">
                {t("order.deadline.soon", "Due soon")}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OrderStatusBadge({ status, t }) {
  if (!status) return <span className="text-ink-400">—</span>;
  return (
    <Badge tone={clientBadgeTone(orderStatusTone(status))}>
      {orderStatusLabel(status, t)}
    </Badge>
  );
}

function DisputeCell({ order, t }) {
  const status = disputeDisplayStatus(order);
  if (!status) return <span className="text-ink-400">—</span>;
  return (
    <Badge tone={disputeStatusTone(status)}>
      {disputeStatusLabel(status, t)}
    </Badge>
  );
}

function PartiesCell({ order, t }) {
  const client = order.client || null;
  const provider = order.provider || null;
  const hasClient = Boolean(client?.name || client?.email);
  const hasProvider = Boolean(provider?.name);
  if (!hasClient && !hasProvider) {
    return <span className="text-ink-400">—</span>;
  }
  return (
    <div className="min-w-0 space-y-1">
      {hasClient && (
        <div className="min-w-0">
          {client?.name && (
            <div className="break-words text-[13px] font-medium text-ink-950">
              {client.name}
            </div>
          )}
          {client?.email && (
            <div className="break-all text-xs text-ink-500">{client.email}</div>
          )}
        </div>
      )}
      {hasProvider && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {provider.id ? (
            <Link
              to={`/service-provider/${provider.id}`}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center break-words text-[13px] font-medium text-brand-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {provider.name}
            </Link>
          ) : (
            <span className="break-words text-[13px] font-medium text-ink-800">
              {provider.name}
            </span>
          )}
          {provider.isVerified && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck size={13} aria-hidden="true" />
              {t("client.orders.providerVerified", "Verified provider")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function ServiceCell({ order, t }) {
  return (
    <div className="min-w-0">
      <div className="break-words text-[13px] font-medium text-ink-950">
        {order.serviceTitle || t("admin.orders.untitled", "Untitled service")}
      </div>
      <OrderTypeText order={order} t={t} />
    </div>
  );
}

function OrderNumberButton({ orderId, onOpen, className = "" }) {
  const handleClick = (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onOpen(orderId, event.currentTarget);
  };
  return (
    <a
      href={`/dashboard/orders?order=${encodeURIComponent(orderId)}`}
      onClick={handleClick}
      aria-haspopup="dialog"
      className={cx(
        "inline-flex min-h-11 items-center rounded font-mono text-[13px] font-semibold text-brand-800 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
        className,
      )}
    >
      <bdi dir="ltr" className="break-all">
        #{orderId}
      </bdi>
    </a>
  );
}

function OrdersSkeleton({ t }) {
  return (
    <Card as="div" className="overflow-hidden">
      <div role="status" aria-live="polite">
        <span className="sr-only">
          {t("admin.orders.loading", "Loading orders…")}
        </span>
        <div className="hidden md:block">
          <div className="flex gap-4 border-b border-paper-line bg-paper-subtle px-4 py-3">
            {["w-[12%]", "w-[20%]", "w-[24%]", "w-[10%]", "w-[12%]", "w-[14%]", "w-[8%]"].map(
              (width, index) => (
                <Skeleton key={index} className={cx("h-3", width)} />
              ),
            )}
          </div>
          {Array.from({ length: 5 }).map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="flex items-center gap-4 border-b border-paper-line/70 px-4 py-4 last:border-0"
            >
              <div className="w-[12%] space-y-1.5">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="w-[20%] space-y-1.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <div className="w-[24%] space-y-1.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <div className="w-[10%]">
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="w-[12%]">
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <div className="w-[14%]">
                <Skeleton className="h-3 w-full" />
              </div>
              <div className="w-[8%]">
                <Skeleton className="h-6 w-14 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-3 p-4 md:hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="space-y-2 rounded-2xl border border-paper-line p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
              <div className="flex justify-end pt-2">
                <Skeleton className="h-11 w-28 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export default function AdminOrders() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const rawStatus = searchParams.get("status") || "";
  const status = ORDER_STATUSES.includes(rawStatus) ? rawStatus : "";
  const rawType = searchParams.get("type") || "";
  const type = TIME_TYPES.includes(rawType) ? rawType : "";
  const rawDispute = searchParams.get("dispute") || "";
  const dispute = DISPUTE_VALUES.includes(rawDispute) ? rawDispute : "";
  const orderFilter = searchParams.get("order") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [initialLoading, setInitialLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState(q);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeOrderId, setActiveOrderId] = useState("");
  const triggerRef = useRef(null);
  const requestSeq = useRef(0);
  const hasLoadedRef = useRef(false);

  const updateParams = useCallback(
    (updates, options = {}) => {
      const { replace = false } = options;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, value]) => {
            if (
              value === "" ||
              value === null ||
              value === undefined ||
              (key === "page" && String(value) === "1")
            ) {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          if (!Object.prototype.hasOwnProperty.call(updates, "page")) {
            next.delete("page");
          }
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    setSearchInput((current) => (current === q ? current : q));
  }, [q]);

  useEffect(() => {
    if (searchInput === q) return undefined;
    const timer = window.setTimeout(() => {
      updateParams({ q: searchInput }, { replace: true });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchInput, q, updateParams]);

  useEffect(() => {
    let cancelled = false;
    let clamped = false;
    const seq = ++requestSeq.current;
    setError("");
    if (hasLoadedRef.current) setBusy(true);

    const params = {
      page,
      limit: PAGE_LIMIT,
      ...(q && { search: q }),
      ...(status && { status }),
      ...(type && { type }),
      ...(dispute && { disputeStatus: dispute }),
      ...(orderFilter && { orderId: orderFilter }),
    };

    adminApis
      .getAllOrders(params)
      .then((response) => {
        if (cancelled || seq !== requestSeq.current) return;
        const nextMeta = response?.meta || {
          page,
          totalPages: 1,
          total: response?.data?.length || 0,
        };
        const totalPages = Math.max(1, Number(nextMeta.totalPages) || 1);
        if (page > totalPages) {
          clamped = true;
          updateParams({ page: totalPages > 1 ? String(totalPages) : "" });
          return;
        }
        hasLoadedRef.current = true;
        setOrders(response?.data || []);
        setMeta({
          page: Number(nextMeta.page) || page,
          totalPages,
          total: Number.isFinite(Number(nextMeta.total))
            ? Number(nextMeta.total)
            : response?.data?.length || 0,
        });
      })
      .catch((err) => {
        if (cancelled || seq !== requestSeq.current) return;
        hasLoadedRef.current = true;
        setError(getErrorMessage(err, t("admin.common.couldNotLoad")));
      })
      .finally(() => {
        if (cancelled || seq !== requestSeq.current || clamped) return;
        setInitialLoading(false);
        setBusy(false);
        setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    q,
    status,
    type,
    dispute,
    orderFilter,
    page,
    reloadKey,
    t,
    updateParams,
  ]);

  const hasFilters = Boolean(q || status || type || dispute || orderFilter);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const retry = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setReloadKey((key) => key + 1);
  }, []);

  const openOrder = useCallback((orderId, trigger) => {
    triggerRef.current = trigger || null;
    setActiveOrderId(orderId);
  }, []);

  const closeOrder = useCallback(() => {
    setActiveOrderId("");
    const trigger = triggerRef.current;
    if (trigger && typeof trigger.focus === "function") {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const total = meta.total || 0;
  const showSkeleton = initialLoading || (busy && orders.length === 0);
  const countLabel =
    total === 1
      ? t("admin.orders.countOne", "1 order")
      : t("admin.orders.count", "{count} orders", { count: total });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("home.orders")}
        description={t("admin.orders.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={refreshing || initialLoading}
            onClick={handleRefresh}
          >
            {refreshing
              ? t("admin.orders.refreshing", "Refreshing…")
              : t("admin.common.refresh")}
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="admin-orders-search"
              className="mb-1.5 block text-[13px] font-medium text-ink-700"
            >
              {t("admin.orders.searchLabel", "Search orders")}
            </label>
            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400"
              />
              <Input
                id="admin-orders-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={t(
                  "admin.orders.searchPlaceholder",
                  "Search order, service, buyer or provider",
                )}
                autoComplete="off"
                className="ps-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-order-status"
              className="mb-1.5 block text-[13px] font-medium text-ink-700"
            >
              {t("admin.common.status", "Status")}
            </label>
            <Select
              id="admin-order-status"
              value={status}
              onChange={(event) =>
                updateParams({ status: event.target.value })
              }
            >
              <option value="">
                {t("admin.orders.allStatuses", "All statuses")}
              </option>
              {ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {orderStatusLabel(value, t)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="admin-order-type"
              className="mb-1.5 block text-[13px] font-medium text-ink-700"
            >
              {t("admin.orders.type", "Order type")}
            </label>
            <Select
              id="admin-order-type"
              value={type}
              onChange={(event) => updateParams({ type: event.target.value })}
            >
              <option value="">{t("admin.orders.allTypes", "All types")}</option>
              <option value="oneTime">
                {t("admin.orders.oneTime", "One-time service")}
              </option>
              <option value="timeline">
                {t("admin.orders.timeline", "Timeline plan")}
              </option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="admin-orders-dispute"
              className="mb-1.5 block text-[13px] font-medium text-ink-700"
            >
              {t("admin.orders.disputesLabel", "Disputes")}
            </label>
            <Select
              id="admin-orders-dispute"
              value={dispute}
              onChange={(event) =>
                updateParams({ dispute: event.target.value })
              }
            >
              <option value="">
                {t("admin.orders.disputeAll", "All orders")}
              </option>
              <option value="active">
                {t("admin.orders.disputeActive", "Active disputes")}
              </option>
              <option value="open">{disputeStatusLabel("open", t)}</option>
              <option value="in_review">
                {disputeStatusLabel("in_review", t)}
              </option>
              <option value="resolved">
                {disputeStatusLabel("resolved", t)}
              </option>
              <option value="cancelled">
                {disputeStatusLabel("cancelled", t)}
              </option>
            </Select>
          </div>
        </div>

        {orderFilter && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span className="break-all">
              {t("admin.orders.filteredOrder", "Showing order {id}", {
                id: orderFilter,
              })}
            </span>
            <button
              type="button"
              onClick={() => updateParams({ order: "" })}
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X size={14} aria-hidden="true" />
              {t("admin.orders.clearFilters", "Clear filters")}
            </button>
          </div>
        )}

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
            {!initialLoading && (
              <span aria-live="polite">{countLabel}</span>
            )}
            {(busy || refreshing) && !initialLoading && (
              <span
                role="status"
                aria-live="polite"
                className="text-ink-600"
              >
                {t("admin.orders.updating", "Updating orders…")}
              </span>
            )}
          </div>
          <Button
            variant="secondary"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            {t("admin.orders.clearFilters", "Clear filters")}
          </Button>
        </div>
      </Card>

      {showSkeleton ? (
        <OrdersSkeleton t={t} />
      ) : error && orders.length === 0 ? (
        <ErrorState message={error} onRetry={retry} />
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={t("admin.orders.emptyTitle", "No orders match this view")}
            description={t(
              "admin.orders.emptyDescription",
              "Adjust the status, type or dispute filter to see more orders.",
            )}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("admin.orders.clearFilters", "Clear filters")}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          {error && <ErrorState message={error} onRetry={retry} />}
          <div
            aria-busy={busy ? "true" : undefined}
            className={cx(
              "transition-opacity motion-reduce:transition-none",
              busy && "opacity-60",
            )}
          >
            <Card as="div" className="overflow-hidden">
              <div
                role="region"
                aria-label={t("admin.orders.tableLabel", "Orders table")}
                tabIndex={0}
                className="hidden overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink-900 md:block"
              >
                <table className="w-full min-w-[860px] border-collapse text-start text-sm">
                  <caption className="sr-only">
                    {t("admin.orders.tableLabel", "Orders table")}
                  </caption>
                  <thead>
                    <tr className="border-b border-paper-line bg-paper-subtle text-xs font-semibold text-ink-500">
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("admin.orders.table.order", "Order")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("admin.orders.table.service", "Service")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("admin.orders.table.parties", "Parties")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-end">
                        {t("admin.orders.table.amount", "Amount")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("admin.common.status", "Status")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("order.deadline.label", "Deadline")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t("admin.orders.table.dispute", "Dispute")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr
                        key={order.orderId}
                        className="border-b border-paper-line/70 last:border-0"
                      >
                        <td className="px-4 py-3 align-top">
                          <OrderNumberButton
                            orderId={order.orderId}
                            onOpen={openOrder}
                          />
                          <div className="text-xs text-ink-500">
                            {formatDateTime(order.createdAt)}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <ServiceCell order={order} t={t} />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <PartiesCell order={order} t={t} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-end font-semibold tabular-nums text-ink-950">
                          <bdi dir="ltr">
                            {formatMoney(order.amount, order.currency)}
                          </bdi>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <OrderStatusBadge status={order.status} t={t} />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <DeadlineCell order={order} t={t} />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <DisputeCell order={order} t={t} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {orders.map((order) => (
                  <article
                    key={order.orderId}
                    className="rounded-2xl border border-paper-line bg-white p-4"
                  >
                    <h2 className="sr-only">
                      {order.serviceTitle ||
                        t("admin.orders.untitled", "Untitled service")}
                    </h2>
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0">
                        <OrderNumberButton
                          orderId={order.orderId}
                          onOpen={openOrder}
                        />
                        <div className="text-xs text-ink-500">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </div>
                      <OrderStatusBadge status={order.status} t={t} />
                    </div>
                    <dl className="mt-3 space-y-2.5 text-[13px]">
                      <div>
                        <dt className="text-xs text-ink-500">
                          {t("admin.orders.table.service", "Service")}
                        </dt>
                        <dd className="mt-0.5">
                          <ServiceCell order={order} t={t} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">
                          {t("admin.orders.table.parties", "Parties")}
                        </dt>
                        <dd className="mt-0.5">
                          <PartiesCell order={order} t={t} />
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <dt className="text-xs text-ink-500">
                            {t("admin.orders.table.amount", "Amount")}
                          </dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ink-950">
                            <bdi dir="ltr">
                              {formatMoney(order.amount, order.currency)}
                            </bdi>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-500">
                            {t("admin.orders.table.dispute", "Dispute")}
                          </dt>
                          <dd className="mt-0.5">
                            <DisputeCell order={order} t={t} />
                          </dd>
                        </div>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">
                          {t("order.deadline.label", "Deadline")}
                        </dt>
                        <dd className="mt-0.5">
                          <DeadlineCell order={order} t={t} />
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex justify-end">
                      <Button
                        variant="secondary"
                        onClick={(event) =>
                          openOrder(order.orderId, event.currentTarget)
                        }
                      >
                        {t("admin.orders.viewOrder", "View order")}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={meta.totalPages || 1}
                onChange={(nextPage) =>
                  updateParams({
                    page: nextPage > 1 ? String(nextPage) : "",
                  })
                }
              />
            </Card>
          </div>
        </>
      )}

      <AdminOrderDetailDrawer
        open={Boolean(activeOrderId)}
        orderId={activeOrderId}
        onClose={closeOrder}
      />
    </div>
  );
}
