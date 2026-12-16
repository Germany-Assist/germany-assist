import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  History,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  formatDateTime,
  formatMoney,
} from "../../../Dashboard/clientUi";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import { getOrderDeadlines } from "../../../../utils/orderDeadline";

const STATUSES = [
  "",
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
  "cancelled",
  "refunded",
];

export default function AdminOrders() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const orderFilter = searchParams.get("order") || "";
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: "",
    type: "",
    onlyDisputed: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { type: filters.type }),
        ...(filters.onlyDisputed && { onlyDisputed: true }),
        ...(orderFilter && { orderId: orderFilter }),
      };
      const response = await adminApis.getAllOrders(params);
      setOrders(response?.data || []);
      setMeta(
        response?.meta || {
          page: filters.page,
          totalPages: 1,
          total: response?.data?.length || 0,
        },
      );
    } catch (err) {
      setError(getErrorMessage(err, t("admin.common.couldNotLoad")));
    } finally {
      setLoading(false);
    }
  }, [filters, orderFilter, t]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFilter = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));

  const hasFilters =
    Boolean(filters.status) ||
    Boolean(filters.type) ||
    filters.onlyDisputed ||
    Boolean(orderFilter);

  const clearFilters = () => {
    setFilters({
      page: 1,
      limit: 10,
      status: "",
      type: "",
      onlyDisputed: false,
    });
    if (orderFilter) setSearchParams({}, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("home.orders")}
        description={t("admin.orders.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={load}
          >
            {t("admin.common.refresh")}
          </Button>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="admin-order-status"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              {t("admin.common.status")}
            </label>
            <Select
              id="admin-order-status"
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              {STATUSES.map((value) => (
                <option key={value || "all"} value={value}>
                  {value
                    ? t(`client.status.${value}`, value)
                    : t("admin.finance.allStatuses")}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              htmlFor="admin-order-type"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              {t("admin.orders.type")}
            </label>
            <Select
              id="admin-order-type"
              value={filters.type}
              onChange={(event) => updateFilter("type", event.target.value)}
            >
              <option value="">{t("admin.finance.allTypes")}</option>
              <option value="oneTime">{t("admin.finance.oneTime")}</option>
              <option value="timeline">{t("admin.finance.timeline")}</option>
            </Select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              aria-pressed={filters.onlyDisputed}
              onClick={() =>
                updateFilter("onlyDisputed", !filters.onlyDisputed)
              }
              className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                filters.onlyDisputed
                  ? "border-red-500 bg-red-500 text-white"
                  : "border-paper-line bg-white text-ink-600 hover:border-red-300"
              }`}
            >
              <AlertTriangle size={14} aria-hidden="true" />
              {t("admin.finance.onlyDisputed")}
            </button>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="text-xs text-ink-500">
              {t("admin.orders.count", undefined, { count: meta.total || 0 })}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-brand-700 underline underline-offset-2"
              >
                {t("admin.orders.clearFilters")}
              </button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingState label={t("common.loading")} rows={3} />
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title={t("admin.orders.emptyTitle")}
            description={t("admin.orders.emptyDescription")}
          />
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-paper-line bg-paper-subtle font-mono text-[10px] uppercase tracking-wide text-ink-500">
                  <th className="px-4 py-3">{t("admin.orders.table.order")}</th>
                  <th className="px-4 py-3">{t("admin.orders.table.service")}</th>
                  <th className="px-4 py-3">{t("admin.orders.table.buyer")}</th>
                  <th className="px-4 py-3">{t("admin.orders.table.amount")}</th>
                  <th className="px-4 py-3">{t("admin.common.status")}</th>
                  <th className="px-4 py-3">{t("order.deadline.label")}</th>
                  <th className="px-4 py-3">{t("admin.orders.table.dispute")}</th>
                  <th className="px-4 py-3 text-right">{t("admin.common.action")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="border-b border-paper-line/70 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <TransactionCell
                        id={`#${order.orderId}`}
                        subtext={formatDateTime(order.createdAt)}
                        icon={Calendar}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-950">
                        {order.serviceTitle || t("admin.orders.untitled")}
                      </div>
                      <div className="text-xs text-ink-500">
                        {order.serviceType === "timeline"
                          ? t("admin.finance.timeline")
                          : t("admin.finance.oneTime")}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-800">
                        {order.client?.name || "—"}
                      </div>
                      <div className="text-xs text-ink-500">
                        {order.client?.email || ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink-950">
                      {formatMoney(order.amount, order.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-600">
                      {(() => {
                        const deadlines = getOrderDeadlines(order);
                        if (deadlines.length === 0) {
                          return <span className="text-ink-400">—</span>;
                        }
                        return (
                          <div className="space-y-1">
                            {deadlines.map((deadline) => (
                              <div key={deadline.kind}>
                                {t(deadline.labelKey, {
                                  date: formatDateTime(deadline.date),
                                })}
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3">
                      {order.dispute ? (
                        <Badge tone="red">
                          {t(`client.status.${order.dispute.status}`, order.dispute.status)}
                        </Badge>
                      ) : (
                        <span className="text-ink-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {order.serviceId && (
                          <Link
                            to={`/admin/service/${order.serviceId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-paper-line bg-white px-3 text-xs font-medium text-ink-700 hover:border-ink-300"
                          >
                            <ExternalLink size={12} aria-hidden="true" />
                            {t("admin.orders.viewService")}
                          </Link>
                        )}
                        {order.serviceType === "timeline" && order.relatedId && (
                          <Link
                            to={`/timeline/${order.relatedId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-paper-line bg-white px-3 text-xs font-medium text-ink-700 hover:border-ink-300"
                          >
                            <History size={12} aria-hidden="true" />
                            {t("admin.orders.viewTimeline")}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={meta.page || 1}
            totalPages={meta.totalPages || 1}
            onChange={(page) =>
              setFilters((current) => ({ ...current, page }))
            }
          />
        </Card>
      )}
    </div>
  );
}
