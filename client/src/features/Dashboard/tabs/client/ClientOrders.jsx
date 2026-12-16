import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Filter,
  LayoutGrid,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import {
  fetchClientOrders,
  openNewDispute,
} from "../../../../api/clientUserApis";
import DisputeModal from "../../../../components/ui/dashboard/DisputeModal";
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
  InlineNotice,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  disputeReasonLabel,
  errorText,
  formatDate,
  formatMoney,
  statusLabel,
} from "../../clientUi";

export default function ClientOrders() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname } = useLocation();
  const isOrderDetail = /^\/dashboard\/orders\/[^/]+/.test(pathname);
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");
  const [disputeOrder, setDisputeOrder] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    status: searchParams.get("status") || "",
    type: "",
    onlyDisputed: searchParams.get("disputed") === "true",
  });

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setFilters((current) =>
      current.page === 1 ? current : { ...current, page: 1 },
    );
  }, [debouncedSearch]);

  // Keep the URL filter in sync when the sidebar link changes the query string.
  const urlQuery = searchParams.toString();
  useEffect(() => {
    const nextStatus = searchParams.get("status") || "";
    const nextDisputed = searchParams.get("disputed") === "true";
    setFilters((current) => {
      if (
        current.status === nextStatus &&
        current.onlyDisputed === nextDisputed
      ) {
        return current;
      }
      return {
        ...current,
        status: nextStatus,
        onlyDisputed: nextDisputed,
        page: 1,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery]);

  const clearAllFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setFilters({
      page: 1,
      limit: 20,
      status: "",
      type: "",
      onlyDisputed: false,
    });
    if (urlQuery) setSearchParams({}, { replace: true });
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { type: filters.type }),
        ...(filters.onlyDisputed && { onlyDisputed: true }),
        ...(debouncedSearch && { search: debouncedSearch }),
      };
      const response = await fetchClientOrders(params);
      setOrders(response?.data || []);
      setMeta(response?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(errorText(err, t("client.orders.loadError"), t));
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedSearch, t]);

  useEffect(() => {
    if (isOrderDetail) return;
    loadOrders();
  }, [loadOrders, reloadKey, isOrderDetail]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  };

  // Fallback so results still narrow if an older server ignores `search`.
  const visibleOrders = useMemo(() => {
    const needle = debouncedSearch.toLowerCase();
    if (!needle) return orders;
    return orders.filter((order) =>
      [
        order.serviceTitle,
        order.orderId,
        order.status,
        order.type,
        order.client?.name,
        order.client?.email,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [orders, debouncedSearch]);

  const handleDispute = async (data) => {
    if (!disputeOrder) return;
    setNotice("");
    setNoticeTone("success");
    try {
      const { files = [], ...payload } = data;
      const response = await openNewDispute(
        { ...payload, orderId: disputeOrder.orderId },
        files,
      );
      setNotice(response?.message || t("client.orders.disputeOpened"));
      setDisputeOrder(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.orders.disputeOpenError"), t));
      throw err;
    }
  };

  const hasFilters =
    Boolean(filters.status) || Boolean(filters.type) || filters.onlyDisputed;

  if (isOrderDetail) return <Outlet />;

  return (
    <div className="space-y-5">
      <DisputeModal
        isOpen={Boolean(disputeOrder)}
        onClose={() => setDisputeOrder(null)}
        itemName={
          disputeOrder?.serviceTitle ||
          t("client.orders.disputeItem", null, {
            id: disputeOrder?.orderId || "",
          })
        }
        onSubmit={handleDispute}
      />

      <PageHeader
        title={t("client.orders.title")}
        description={t("client.orders.description")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              {t("client.common.refresh")}
            </Button>
            <Link
              to="/services"
              className="inline-flex min-h-11 items-center rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("home.browseServices")}
            </Link>
          </>
        }
      />

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <label htmlFor="order-search" className="sr-only">
              {t("client.orders.searchLabel")}
            </label>
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              id="order-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("client.orders.searchPlaceholder")}
              className="pl-10"
            />
            <p className="mt-1.5 text-xs text-ink-500">
              {t("client.orders.searchHint", null, { count: orders.length })}
            </p>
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
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">{t("client.orders.allStatuses")}</option>
              <option value="pending_acceptance">
                {t("client.status.pendingAcceptance", "Awaiting provider")}
              </option>
              <option value="active">{t("client.status.active")}</option>
              <option value="pending_completion">
                {t("client.status.pendingCompletion")}
              </option>
              <option value="completed">{t("client.status.completed")}</option>
              <option value="refunded">
                {t("client.status.refunded", "Refunded")}
              </option>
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
              value={filters.type}
              onChange={(event) => updateFilter("type", event.target.value)}
            >
              <option value="">{t("client.orders.allTypes")}</option>
              <option value="oneTime">{t("client.orders.oneTime")}</option>
              <option value="timeline">{t("client.orders.timeline")}</option>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            variant={filters.onlyDisputed ? "danger" : "secondary"}
            icon={AlertTriangle}
            aria-pressed={filters.onlyDisputed}
            onClick={() => updateFilter("onlyDisputed", !filters.onlyDisputed)}
          >
            {t("client.orders.onlyDisputed")}
          </Button>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearAllFilters}
            >
              {t("client.orders.clearFilters")}
            </Button>
          )}
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-500">
            <Filter size={14} aria-hidden="true" />
            {loading
              ? t("client.orders.updating")
              : t("client.orders.shownTotal", null, {
                  shown:
                    debouncedSearch && orders.length !== visibleOrders.length
                      ? visibleOrders.length
                      : meta.total ?? orders.length,
                  total: meta.total ?? orders.length,
                })}
          </span>
        </div>
      </Card>

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : loading ? (
        <LoadingState label={t("client.orders.loading")} rows={4} />
      ) : visibleOrders.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={
              orders.length === 0
                ? t("client.orders.emptyTitle")
                : t("client.orders.emptySearchTitle")
            }
            description={
              orders.length === 0
                ? t("client.orders.emptyBody")
                : t("client.orders.emptySearchBody")
            }
            action={
              orders.length === 0 ? (
                <Link
                  to="/services"
                  className="inline-flex min-h-11 items-center rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong"
                >
                  {t("home.browseServices")}
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={clearAllFilters}
                >
                  {t("client.orders.clearSearchFilters")}
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {visibleOrders.map((order) => {
              const hasDispute = Boolean(order.dispute);
              const disputed =
                hasDispute &&
                ["open", "in_review"].includes(
                  String(order.dispute?.status || ""),
                );
              const canDispute =
                !hasDispute &&
                (order.status === "active" ||
                  order.status === "pending_completion");
              const conversationTarget = order.orderId || "";
              const deadlines = getOrderDeadlines(order);
              return (
                <li key={order.orderId}>
                  <Card className="flex h-full flex-col">
                    <div className="flex flex-1 flex-col gap-4 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={order.status} />
                            {order.serviceType && (
                              <Badge tone="slate">
                                {order.serviceType === "timeline"
                                  ? t("client.orders.timelineShort")
                                  : t("client.orders.oneTimeShort")}
                              </Badge>
                            )}
                            {disputed && (
                              <Badge tone="red">{t("home.disputed")}</Badge>
                            )}
                          </div>
                          <h2 className="mt-2 text-lg font-semibold leading-6 text-ink-950">
                            <Link
                              to={`/dashboard/orders/${order.orderId}`}
                              className="hover:text-ink-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                            >
                              {order.serviceTitle ||
                                t("client.orders.serviceOrder")}
                            </Link>
                          </h2>
                          <p className="mt-1 text-sm text-ink-500">
                            {t("client.orders.orderNumber", null, {
                              id: order.orderId,
                            })}
                          </p>
                        </div>
                        <p className="shrink-0 text-lg font-bold text-ink-950">
                          {formatMoney(order.amount, order.currency)}
                        </p>
                      </div>

                      <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {t("client.orders.ordered")}
                          </dt>
                          <dd className="mt-0.5 flex items-center gap-1.5 text-ink-700">
                            <CalendarClock
                              size={14}
                              className="text-ink-500"
                              aria-hidden="true"
                            />
                            {formatDate(order.createdAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {t("client.orders.lastUpdate")}
                          </dt>
                          <dd className="mt-0.5 text-ink-700">
                            {formatDate(order.updatedAt || order.createdAt)}
                          </dd>
                        </div>
                        {deadlines.length > 0 && (
                          <div className="col-span-2">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                              {t("order.deadline.label", "Deadline")}
                            </dt>
                            <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-ink-700">
                              {deadlines.map((deadline) => {
                                const state = deadlineStatus(deadline.date);
                                return (
                                  <span
                                    key={deadline.kind}
                                    className={`inline-flex items-center gap-1.5 ${
                                      state === "overdue"
                                        ? "font-semibold text-rose-700"
                                        : state === "soon"
                                          ? "font-semibold text-amber-700"
                                          : ""
                                    }`}
                                  >
                                    <CalendarClock
                                      size={14}
                                      className="text-ink-500"
                                      aria-hidden="true"
                                    />
                                    {t(deadline.labelKey, {
                                      date: formatDate(deadline.date),
                                    })}
                                    {state === "overdue"
                                      ? ` · ${t("order.deadline.overdue", "Overdue")}`
                                      : state === "soon"
                                        ? ` · ${t("order.deadline.soon", "Due soon")}`
                                        : ""}
                                  </span>
                                );
                              })}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {order.dispute && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                          {t("client.orders.disputeStatus")}{" "}
                          <strong className="font-semibold">
                            {statusLabel(order.dispute.status || "open", t)}
                          </strong>
                          {order.dispute.reason
                            ? ` · ${disputeReasonLabel(order.dispute.reason, t)}`
                            : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-ink-100 p-4">
                      <Link
                        to={`/dashboard/orders/${order.orderId}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid-strong px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-950"
                      >
                        {t("client.orders.viewDetails")}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>

                      {canDispute && (
                        <Button
                          variant="danger"
                          icon={AlertTriangle}
                          onClick={() => setDisputeOrder(order)}
                        >
                          {t("home.openDispute")}
                        </Button>
                      )}

                      {hasDispute && (
                        <Link
                          to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                        >
                          <AlertTriangle size={15} aria-hidden="true" />
                          {t("client.common.disputeCentre")}
                        </Link>
                      )}

                      {conversationTarget && (
                        <Link
                          to={`/dashboard/messages?order=${encodeURIComponent(
                            conversationTarget,
                          )}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          <MessageSquare size={15} aria-hidden="true" />
                          {t("client.orders.conversation")}
                        </Link>
                      )}

                      {order.serviceType === "timeline" && order.relatedId && (
                        <Link
                          to={`/timeline/${order.relatedId}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          <Package size={15} aria-hidden="true" />
                          {t("client.orders.timelineShort")}
                        </Link>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <Card>
            <Pagination
              page={meta.page || filters.page}
              totalPages={meta.totalPages || 1}
              onChange={(page) =>
                setFilters((current) => ({ ...current, page }))
              }
              label={t("client.orders.pagination")}
            />
          </Card>
        </>
      )}

      <div className="flex items-center gap-2 text-sm text-ink-500">
        <LayoutGrid size={16} aria-hidden="true" />
        {t("client.orders.sortedNewest")}
      </div>
    </div>
  );
}
