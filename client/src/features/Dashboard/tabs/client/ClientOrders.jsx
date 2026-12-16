import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import { fetchClientOrders } from "../../../../api/clientUserApis";
import { useT } from "../../../../i18n/index.jsx";
import {
  deadlineStatus,
  getOrderDeadlines,
} from "../../../../utils/orderDeadline";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LinkButton,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  cx,
  disputeReasonLabel,
  errorText,
  formatDate,
  formatMoney,
  statusLabel,
} from "../../clientUi";

const PAGE_SIZE = 20;
const ACTIVE_DISPUTE_STATUSES = ["open", "in_review"];
const OPEN_STATUSES = ["pending_acceptance", "active", "pending_completion"];
const CLOSED_STATUSES = ["completed", "refunded", "cancelled"];

const CLIENT_STATUS_KEYS = {
  pending_acceptance: "client.orders.status.awaitingProvider",
  active: "client.orders.status.inProgress",
  pending_completion: "client.orders.status.awaitingConfirmation",
};

const DEADLINE_LABEL_KEYS = {
  acceptance: "client.orders.deadline.providerConfirms",
  completion: "client.orders.deadline.expectedDelivery",
  review: "client.orders.deadline.confirmOrDispute",
};

const DISPUTE_OUTCOME_KEYS = {
  buyer_won: "client.orders.outcome.buyerWon",
  provider_won: "client.orders.outcome.providerWon",
  partial_refund: "client.orders.outcome.partialRefund",
  cancelled: "client.orders.outcome.cancelled",
};

const GROUP_META = [
  {
    key: "attention",
    titleKey: "client.orders.group.attention",
    titleFallback: "Needs attention",
    hintKey: "client.orders.group.attentionHint",
    hintFallback:
      "Confirm delivery, respond to a dispute, or check a deadline.",
  },
  {
    key: "inProgress",
    titleKey: "client.orders.group.inProgress",
    titleFallback: "In progress",
  },
  {
    key: "closed",
    titleKey: "client.orders.group.closed",
    titleFallback: "Completed & closed",
  },
];

function customerStatusLabel(status, t) {
  const key = CLIENT_STATUS_KEYS[status];
  return key ? t(key) : statusLabel(status, t);
}

function disputeOutcomeLabel(resolution, t) {
  const key = DISPUTE_OUTCOME_KEYS[resolution];
  return t(key || "client.orders.outcome.generic");
}

function hasActiveDispute(order) {
  return (
    Boolean(order?.dispute) &&
    ACTIVE_DISPUTE_STATUSES.includes(String(order.dispute.status || ""))
  );
}

function needsAttention(order) {
  if (hasActiveDispute(order)) return true;
  if (order.status === "pending_completion") return true;
  if (OPEN_STATUSES.includes(order.status)) {
    return getOrderDeadlines(order).some((deadline) =>
      ["overdue", "soon"].includes(deadlineStatus(deadline.date)),
    );
  }
  return false;
}

function orderGroupKey(order) {
  if (needsAttention(order)) return "attention";
  if (OPEN_STATUSES.includes(order.status)) return "inProgress";
  return "closed";
}

function OrdersSkeleton() {
  return (
    <div aria-hidden="true">
      <Card>
        <ul className="divide-y divide-paper-line">
          {Array.from({ length: 4 }).map((_, index) => (
            <li key={index} className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3.5 w-1/3" />
                </div>
                <div className="flex flex-col gap-2 lg:w-48 lg:items-end">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-11 w-32 rounded-full" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function ProviderLine({ order, t }) {
  const provider = order.provider;
  const providerName = provider?.name || null;
  if (!providerName && !order.relatedLabel) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-500">
      {providerName && (
        <span className="inline-flex items-center gap-1.5">
          {provider.image ? (
            <img
              src={provider.image}
              alt=""
              loading="lazy"
              className="h-5 w-5 rounded-md border border-paper-line object-cover"
            />
          ) : (
            <Building2 size={14} aria-hidden="true" />
          )}
          <span className="font-medium text-ink-700">{providerName}</span>
          {provider.isVerified && (
            <span
              className="inline-flex items-center text-brand-800"
              title={t("client.orders.providerVerified")}
            >
              <BadgeCheck size={15} aria-hidden="true" />
              <span className="sr-only">
                {t("client.orders.providerVerified")}
              </span>
            </span>
          )}
        </span>
      )}
      {providerName && order.relatedLabel && (
        <span aria-hidden="true" className="text-ink-300">
          ·
        </span>
      )}
      {order.relatedLabel && <span>{order.relatedLabel}</span>}
    </div>
  );
}

function OrderActions({ order, t }) {
  const orderId = order.orderId || "";
  const orderTitle =
    order.serviceTitle || t("client.orders.serviceOrder");
  const detailTo = `/dashboard/orders/${orderId}`;
  const activeDispute = hasActiveDispute(order);
  const awaitingConfirmation = order.status === "pending_completion";
  const closed = CLOSED_STATUSES.includes(order.status);
  const timelineTarget =
    !closed && order.serviceType === "timeline" && order.relatedId
      ? order.relatedId
      : null;
  const showMessage = !closed && Boolean(orderId);
  const bookAgainTarget =
    closed && order.serviceId ? `/service/${order.serviceId}` : null;

  const primaryAction = activeDispute
    ? {
        to: `/dashboard/disputes?order=${encodeURIComponent(orderId)}`,
        label: t("client.orders.viewDispute"),
        icon: AlertTriangle,
        variant: "primary",
      }
    : awaitingConfirmation
      ? {
          to: detailTo,
          label: t("client.orders.reviewDelivery"),
          icon: CheckCircle2,
          variant: "primary",
        }
      : {
          to: detailTo,
          label: t("client.orders.viewDetails"),
          icon: ArrowRight,
          variant: "secondary",
        };

  return (
    <div className="mt-4 flex shrink-0 flex-col gap-2.5 lg:mt-0 lg:w-56 lg:items-end">
      <p className="text-base font-semibold tabular-nums text-ink-950">
        {formatMoney(order.amount, order.currency)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <LinkButton
          to={primaryAction.to}
          variant={primaryAction.variant}
          icon={primaryAction.icon}
          aria-label={`${primaryAction.label}: ${orderTitle}`}
        >
          {primaryAction.label}
        </LinkButton>
      </div>
      {(activeDispute ||
        showMessage ||
        timelineTarget ||
        bookAgainTarget) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-sm">
          {activeDispute && (
            <Link
              to={detailTo}
              aria-label={`${t("client.orders.orderDetails")}: ${orderTitle}`}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("client.orders.orderDetails")}
            </Link>
          )}
          {showMessage && (
            <Link
              to={`/dashboard/messages?order=${encodeURIComponent(orderId)}`}
              aria-label={`${t("client.orders.messageProvider")}: ${orderTitle}`}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <MessageSquare size={15} aria-hidden="true" />
              {t("client.orders.messageProvider")}
            </Link>
          )}
          {timelineTarget && (
            <Link
              to={`/timeline/${timelineTarget}`}
              aria-label={`${t("client.orders.openTimeline")}: ${orderTitle}`}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <Package size={15} aria-hidden="true" />
              {t("client.orders.openTimeline")}
            </Link>
          )}
          {bookAgainTarget && (
            <Link
              to={bookAgainTarget}
              aria-label={`${t("client.orders.bookAgain")}: ${orderTitle}`}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("client.orders.bookAgain")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function OrderRow({ order, t }) {
  const orderId = order.orderId || "";
  const detailTo = `/dashboard/orders/${orderId}`;
  const activeDispute = hasActiveDispute(order);
  const hasResolvedDispute =
    Boolean(order.dispute) && !hasActiveDispute(order);
  const deadlines = getOrderDeadlines(order);
  const closed = CLOSED_STATUSES.includes(order.status);

  return (
    <li className="p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              status={order.status}
              label={customerStatusLabel(order.status, t)}
            />
            {order.serviceType === "timeline" && (
              <Badge tone="slate">{t("client.orders.timelineShort")}</Badge>
            )}
          </div>

          <h3 className="mt-1 text-base font-semibold leading-6 text-ink-950">
            <Link
              to={detailTo}
              className="inline-flex min-h-11 items-center hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {order.serviceTitle || t("client.orders.serviceOrder")}
            </Link>
          </h3>

          <ProviderLine order={order} t={t} />

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-600">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock
                size={14}
                className="shrink-0 text-ink-400"
                aria-hidden="true"
              />
              {t("client.orders.ordered")} {formatDate(order.createdAt)}
            </span>
            {!closed &&
              deadlines.map((deadline) => {
                const state = deadlineStatus(deadline.date);
                const labelKey =
                  DEADLINE_LABEL_KEYS[deadline.kind] || deadline.labelKey;
                const suffix =
                  state === "overdue"
                    ? ` · ${t("order.deadline.overdue", "Overdue")}`
                    : state === "soon"
                      ? ` · ${t("order.deadline.soon", "Due soon")}`
                      : "";
                return (
                  <span
                    key={deadline.kind}
                    className={cx(
                      "inline-flex items-center gap-1.5",
                      state === "overdue" && "font-semibold text-rose-700",
                      state === "soon" && "font-semibold text-amber-700",
                    )}
                  >
                    <CalendarClock
                      size={14}
                      className="shrink-0 text-ink-400"
                      aria-hidden="true"
                    />
                    {t(labelKey, { date: formatDate(deadline.date) })}
                    {suffix}
                  </span>
                );
              })}
            <span className="font-mono text-xs text-ink-500">
              {t("client.orders.orderNumber", { id: orderId })}
            </span>
          </div>

          {activeDispute && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <AlertTriangle
                size={15}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold">
                  {t("client.orders.disputeStatus")}
                </strong>{" "}
                {statusLabel(order.dispute.status, t)}
                {order.dispute.reason
                  ? ` · ${disputeReasonLabel(order.dispute.reason, t)}`
                  : ""}
              </p>
            </div>
          )}

          {hasResolvedDispute && (
            <p className="mt-3 inline-flex items-start gap-1.5 text-sm text-ink-500">
              <CheckCircle2
                size={15}
                className="mt-0.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              {t("client.orders.disputeResolved", {
                outcome: disputeOutcomeLabel(order.dispute.resolution, t),
              })}
              {order.dispute.resolvedAt
                ? ` · ${formatDate(order.dispute.resolvedAt)}`
                : ""}
            </p>
          )}
        </div>

        <OrderActions order={order} t={t} />
      </div>
    </li>
  );
}

export default function ClientOrders() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname } = useLocation();
  const isOrderDetail = /^\/dashboard\/orders\/[^/]+/.test(pathname);

  const status = searchParams.get("status") || "";
  const type = searchParams.get("type") || "";
  const disputed = searchParams.get("disputed") === "true";
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const requestSeq = useRef(0);

  const updateParams = useCallback(
    (updates, { resetPage = true } = {}) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(updates)) {
            if (value === "" || value === false || value === null || value === undefined) {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          }
          if (resetPage) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Keep the input mirroring the URL when filters are cleared or history moves.
  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next === q) return;
      updateParams({ q: next });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [q, searchInput, updateParams]);

  const loadOrders = useCallback(async () => {
    const requestId = requestSeq.current + 1;
    requestSeq.current = requestId;
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: PAGE_SIZE };
      if (status) params.status = status;
      if (type) params.type = type;
      if (disputed) params.onlyDisputed = true;
      if (q) params.search = q;
      const response = await fetchClientOrders(params);
      if (requestSeq.current !== requestId) return;
      const nextMeta =
        response?.meta || { page: 1, totalPages: 1, total: 0 };
      setOrders(response?.data || []);
      setMeta(nextMeta);
      if (nextMeta.page && Number(nextMeta.page) !== page) {
        updateParams(
          { page: Number(nextMeta.page) > 1 ? nextMeta.page : "" },
          { resetPage: false },
        );
      }
    } catch (err) {
      if (requestSeq.current !== requestId) return;
      setError(errorText(err, t("client.orders.loadError"), t));
    } finally {
      if (requestSeq.current === requestId) setLoading(false);
    }
  }, [disputed, page, q, status, t, type, updateParams]);

  useEffect(() => {
    if (isOrderDetail) return;
    loadOrders();
    return () => {
      requestSeq.current += 1;
    };
  }, [isOrderDetail, loadOrders, reloadKey]);

  const hasActiveFilters = Boolean(status || type || disputed || q);
  const activeFilterCount = [status, type, disputed, q].filter(Boolean).length;

  const clearAllFilters = () => {
    setSearchInput("");
    updateParams(
      { status: "", type: "", disputed: "", q: "", page: "" },
      { resetPage: false },
    );
  };

  const groups = useMemo(() => {
    const buckets = new Map(GROUP_META.map((group) => [group.key, []]));
    for (const order of orders) {
      buckets.get(orderGroupKey(order)).push(order);
    }
    return GROUP_META.map((group) => ({
      ...group,
      items: buckets.get(group.key),
    })).filter((group) => group.items.length > 0);
  }, [orders]);

  if (isOrderDetail) return <Outlet />;

  const summary =
    meta.total === 1
      ? t(
          hasActiveFilters
            ? "client.orders.resultMatchingOne"
            : "client.orders.resultCountOne",
        )
      : t(
          hasActiveFilters
            ? "client.orders.resultMatching"
            : "client.orders.resultCount",
          { count: meta.total },
        );

  const statusSummary = loading
    ? t(
        orders.length
          ? "client.orders.updating"
          : "client.orders.loading",
      )
    : error
      ? t("client.orders.loadError")
      : `${summary} · ${t("client.orders.sortSummary")}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.orders.title")}
        description={t("client.orders.description")}
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
            aria-label={t("client.common.refresh")}
            title={t("client.common.refresh")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-paper-line bg-white text-ink-600 transition hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          role="status"
          aria-live="polite"
          className="text-sm text-ink-600"
        >
          {statusSummary}
        </p>
        <Button
          variant="secondary"
          icon={SlidersHorizontal}
          className="md:hidden"
          aria-expanded={filtersOpen}
          aria-controls="client-orders-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {t("client.orders.filters")}
          {activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}
        </Button>
      </div>

      <div
        id="client-orders-filters"
        className={cx(!filtersOpen && "hidden", "md:block")}
      >
        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="xl:col-span-2">
              <label
                htmlFor="order-search"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
              >
                {t("client.orders.searchLabel")}
              </label>
              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
                  aria-hidden="true"
                />
                <Input
                  id="order-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t("client.orders.searchPlaceholder")}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="order-status"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
              >
                {t("client.orders.status")}
              </label>
              <Select
                id="order-status"
                value={status}
                onChange={(event) =>
                  updateParams({ status: event.target.value })
                }
              >
                <option value="">{t("client.orders.allStatuses")}</option>
                <option value="pending_acceptance">
                  {t("client.orders.status.awaitingProvider")}
                </option>
                <option value="active">
                  {t("client.orders.status.inProgress")}
                </option>
                <option value="pending_completion">
                  {t("client.orders.status.awaitingConfirmation")}
                </option>
                <option value="completed">
                  {t("client.status.completed")}
                </option>
                <option value="refunded">{t("client.status.refunded")}</option>
                <option value="cancelled">{t("client.status.cancelled")}</option>
              </Select>
            </div>

            <div>
              <label
                htmlFor="order-type"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
              >
                {t("client.orders.serviceType")}
              </label>
              <Select
                id="order-type"
                value={type}
                onChange={(event) => updateParams({ type: event.target.value })}
              >
                <option value="">{t("client.orders.allTypes")}</option>
                <option value="oneTime">{t("client.orders.oneTime")}</option>
                <option value="timeline">{t("client.orders.timeline")}</option>
              </Select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={disputed}
              onClick={() => updateParams({ disputed: !disputed })}
              className={cx(
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                disputed
                  ? "border-brand-700 bg-brand-50 text-brand-900"
                  : "border-paper-line bg-white text-ink-700 hover:border-ink-300 hover:text-ink-950",
              )}
            >
              <AlertTriangle size={15} aria-hidden="true" />
              {t("client.orders.activeDispute")}
            </button>
            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearAllFilters}>
                {t("client.orders.clearFilters")}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : loading && orders.length === 0 ? (
        <OrdersSkeleton />
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={
              hasActiveFilters
                ? t("client.orders.emptySearchTitle")
                : t("client.orders.emptyTitle")
            }
            description={
              hasActiveFilters
                ? t("client.orders.emptySearchBody")
                : t("client.orders.emptyBody")
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={clearAllFilters}>
                  {t("client.orders.clearSearchFilters")}
                </Button>
              ) : (
                <LinkButton
                  to="/services"
                  variant="primary"
                  icon={ArrowRight}
                >
                  {t("home.browseServices")}
                </LinkButton>
              )
            }
          />
        </Card>
      ) : (
        <div
          className={cx(
            "space-y-6 transition-opacity",
            loading && "pointer-events-none opacity-60",
          )}
          aria-busy={loading}
        >
          {groups.map((group) => (
            <section
              key={group.key}
              aria-labelledby={`orders-group-${group.key}`}
            >
              <div className="mb-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 px-0.5">
                <h2
                  id={`orders-group-${group.key}`}
                  className="text-sm font-semibold text-ink-950"
                >
                  {t(group.titleKey, group.titleFallback)}
                </h2>
                <span className="rounded-full border border-paper-line bg-white px-2 py-0.5 font-mono text-[11px] leading-4 text-ink-600">
                  {group.items.length}
                </span>
                {group.hintKey && (
                  <p className="text-xs text-ink-500">
                    {t(group.hintKey, group.hintFallback)}
                  </p>
                )}
              </div>
              <Card className="overflow-hidden">
                <ul className="divide-y divide-paper-line">
                  {group.items.map((order) => (
                    <OrderRow key={order.orderId} order={order} t={t} />
                  ))}
                </ul>
              </Card>
            </section>
          ))}

          {meta.totalPages > 1 && (
            <Card>
              <Pagination
                page={meta.page || page}
                totalPages={meta.totalPages}
                onChange={(nextPage) =>
                  updateParams(
                    { page: nextPage > 1 ? nextPage : "" },
                    { resetPage: false },
                  )
                }
                label={t("client.orders.pagination")}
              />
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
