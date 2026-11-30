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
import { fetchClientOrders, openNewDispute } from "../../../../api/clientUserApis";
import DisputeModal from "../../../../components/ui/dashboard/DisputeModal";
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
  errorText,
  formatDate,
  formatMoney,
} from "../../clientUi";

export default function ClientOrders() {
  const [searchParams] = useSearchParams();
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
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    status: searchParams.get("status") || "",
    type: "",
    onlyDisputed: searchParams.get("disputed") === "true",
  });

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
      };
      const response = await fetchClientOrders(params);
      setOrders(response?.data || []);
      setMeta(response?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(errorText(err, "Could not load your orders."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (isOrderDetail) return;
    loadOrders();
  }, [loadOrders, reloadKey, isOrderDetail]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  };

  const visibleOrders = useMemo(() => {
    const needle = search.trim().toLowerCase();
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
  }, [orders, search]);

  const handleDispute = async (data) => {
    if (!disputeOrder) return;
    setNotice("");
    setNoticeTone("success");
    try {
      const response = await openNewDispute({
        ...data,
        orderId: disputeOrder.orderId,
      });
      setNotice(response?.message || "Your dispute has been opened.");
      setDisputeOrder(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, "The dispute could not be opened."));
    }
  };

  const hasFilters =
    Boolean(filters.status) || Boolean(filters.type) || filters.onlyDisputed;
  const shownCount = visibleOrders.length;

  if (isOrderDetail) return <Outlet />;

  return (
    <div className="space-y-5">
      <DisputeModal
        isOpen={Boolean(disputeOrder)}
        onClose={() => setDisputeOrder(null)}
        itemName={disputeOrder?.serviceTitle || `order ${disputeOrder?.orderId || ""}`}
        onSubmit={handleDispute}
      />

      <PageHeader
        title="Your orders"
        description="Open an order to see its details, contact the provider, or raise a dispute if something went wrong."
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Refresh
            </Button>
            <Link
              to="/services"
              className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              Browse services
            </Link>
          </>
        }
      />

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <label htmlFor="order-search" className="sr-only">
              Search loaded orders
            </label>
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              id="order-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search loaded orders"
              className="pl-10"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Search only covers the {orders.length} order
              {orders.length === 1 ? "" : "s"} loaded on this page.
            </p>
          </div>

          <div>
            <label htmlFor="order-status" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Status
            </label>
            <Select
              id="order-status"
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="pending_completion">Pending completion</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          <div>
            <label htmlFor="order-type" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Service type
            </label>
            <Select
              id="order-type"
              value={filters.type}
              onChange={(event) => updateFilter("type", event.target.value)}
            >
              <option value="">All types</option>
              <option value="oneTime">One-time service</option>
              <option value="timeline">Timeline service</option>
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
            Only disputed
          </Button>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setFilters({
                  page: 1,
                  limit: 20,
                  status: "",
                  type: "",
                  onlyDisputed: false,
                });
              }}
            >
              Clear filters
            </Button>
          )}
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Filter size={14} aria-hidden="true" />
            {loading
              ? "Updating results…"
              : `${shownCount} shown · ${meta.total ?? orders.length} total`}
          </span>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : loading ? (
        <LoadingState label="Loading orders" rows={4} />
      ) : visibleOrders.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={orders.length === 0 ? "No orders yet" : "No orders match this search"}
            description={
              orders.length === 0
                ? "When you buy a service, the order and its progress will appear here."
                : "Clear the search or choose a different filter to see your loaded orders."
            }
            action={
              orders.length === 0 ? (
                <Link
                  to="/services"
                  className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
                >
                  Browse services
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setFilters({
                      page: 1,
                      limit: 20,
                      status: "",
                      type: "",
                      onlyDisputed: false,
                    });
                  }}
                >
                  Clear search and filters
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {visibleOrders.map((order) => {
              const disputed = Boolean(order.dispute);
              const canDispute =
                !disputed &&
                (order.status === "active" || order.status === "pending_completion");
              const conversationTarget =
                order.conversationId ||
                order.serviceProvider?.email ||
                order.provider?.email ||
                order.client?.email ||
                "";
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
                                  ? "Timeline"
                                  : "One-time"}
                              </Badge>
                            )}
                            {disputed && <Badge tone="red">Disputed</Badge>}
                          </div>
                          <h2 className="mt-2 text-lg font-semibold leading-6 text-slate-900">
                            <Link
                              to={`/dashboard/orders/${order.orderId}`}
                              className="hover:text-sky-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                            >
                              {order.serviceTitle || "Service order"}
                            </Link>
                          </h2>
                          <p className="mt-1 text-sm text-slate-500">
                            Order {order.orderId}
                          </p>
                        </div>
                        <p className="shrink-0 text-lg font-bold text-slate-900">
                          {formatMoney(order.amount, order.currency)}
                        </p>
                      </div>

                      <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Ordered
                          </dt>
                          <dd className="mt-0.5 flex items-center gap-1.5 text-slate-700">
                            <CalendarClock size={14} className="text-slate-400" aria-hidden="true" />
                            {formatDate(order.createdAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Last update
                          </dt>
                          <dd className="mt-0.5 text-slate-700">
                            {formatDate(order.updatedAt || order.createdAt)}
                          </dd>
                        </div>
                      </dl>

                      {order.dispute && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                          Dispute status:{" "}
                          <strong className="font-semibold">
                            {(order.dispute.status || "open").replaceAll("_", " ")}
                          </strong>
                          {order.dispute.reason
                            ? ` · ${String(order.dispute.reason).replaceAll("_", " ")}`
                            : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4">
                      <Link
                        to={`/dashboard/orders/${order.orderId}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                      >
                        View details
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>

                      {canDispute && (
                        <Button
                          variant="danger"
                          icon={AlertTriangle}
                          onClick={() => setDisputeOrder(order)}
                        >
                          Open dispute
                        </Button>
                      )}

                      {disputed && (
                        <Link
                          to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                        >
                          <AlertTriangle size={15} aria-hidden="true" />
                          Dispute centre
                        </Link>
                      )}

                      {order.serviceType === "oneTime" && (
                        <Link
                          to={
                            conversationTarget
                              ? `/dashboard/messages?with=${encodeURIComponent(conversationTarget)}`
                              : "/dashboard/messages"
                          }
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                        >
                          <MessageSquare size={15} aria-hidden="true" />
                          Conversation
                        </Link>
                      )}

                      {order.serviceType === "timeline" && order.relatedId && (
                        <Link
                          to={`/timeline/${order.relatedId}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                        >
                          <Package size={15} aria-hidden="true" />
                          Timeline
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
              onChange={(page) => setFilters((current) => ({ ...current, page }))}
              label="Orders pagination"
            />
          </Card>
        </>
      )}

      <div className="flex items-center gap-2 text-sm text-slate-500">
        <LayoutGrid size={16} aria-hidden="true" />
        Orders are sorted newest first.
      </div>
    </div>
  );
}
