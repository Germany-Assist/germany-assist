import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldAlert,
  Timer,
  Loader2,
  TrendingUp,
  Gavel,
  Filter,
  AlertTriangle,
  History,
  LayoutGrid,
} from "lucide-react";
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import OrderStatusBadge from "../../../../components/ui/dashboard/OrderStatusBadge";
import MetricCard from "../../../../components/ui/dashboard/MetricCard";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import {
  getAllFinanceStatistical,
  getAllOrders,
} from "../../../../api/adminApis";
import { useT } from "../../../../i18n";

const AdminFinance = () => {
  const t = useT();
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({
    grossTotal: 0,
    escrow: 0,
    disputes: 0,
    balance: 0,
  });
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);

  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: "",
    type: "",
    onlyDisputed: false,
  });

  const initDashboard = async () => {
    setLoading(true);
    try {
      const response = await getAllFinanceStatistical();
      if (response.success) {
        setMetrics({
          grossTotal: response.data.grossTotal,
          escrow: response.data.escrow,
          disputes: response.data.disputes,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: t("admin.finance.table.transaction"),
      render: (order) => {
        const isDisputed = order.dispute !== null;
        return (
          <TransactionCell
            id={order.orderId}
            subtext={new Date(order.createdAt).toLocaleDateString()}
            icon={isDisputed ? Gavel : History}
            variant={isDisputed ? "danger" : "default"}
          />
        );
      },
    },
    {
      header: t("admin.common.status"),
      render: (row) => <OrderStatusBadge status={row.status} />,
    },
    {
      header: t("admin.finance.table.netPayout"),
      render: (row) => (
        <CurrencyCell
          amount={row.amountToPay || row.amount}
          isDisputed={!!row.dispute}
        />
      ),
    },
  ];
  // Specialized cell for Currency
  const CurrencyCell = ({ amount, isDisputed }) => (
    <p
      className={`text-xl font-semibold tracking-tight tabular-nums ${isDisputed ? "text-red-700" : "text-ink-900"}`}
    >
      €{Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </p>
  );

  const fetchFilteredData = useCallback(async () => {
    setTableLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { type: filters.type }),
        ...(filters.onlyDisputed && { onlyDisputed: true }),
      };
      const response = await getAllOrders(params);
      setOrders(response.data || []);
      setMeta(response.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      console.error(err);
    } finally {
      setTableLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    initDashboard();
  }, []);
  useEffect(() => {
    if (!loading) fetchFilteredData();
  }, [filters, fetchFilteredData, loading]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <Loader2 className="animate-spin text-brand-700" size={40} />
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {t("admin.finance.title")}
            </h1>
            <p className="text-sm text-ink-500">
              {t("admin.finance.subtitle")}
            </p>
          </div>
        </div>

        {/* METRICS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <MetricCard
            title={t("admin.finance.grossVolume")}
            amount={metrics.grossTotal}
            icon={TrendingUp}
            sub={t("admin.finance.grossVolumeHint")}
          />
          <MetricCard
            title={t("admin.finance.safetyEscrow")}
            amount={metrics.escrow}
            icon={Timer}
            sub={t("admin.finance.escrowHint")}
            variant="blue"
          />
          <MetricCard
            title={t("admin.finance.disputed")}
            amount={metrics.disputes}
            icon={ShieldAlert}
            sub={t("admin.finance.disputedHint")}
            variant="red"
            isCount
          />
        </div>
        {/* TODO i should create reuseable component */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative group col-span-1">
            <Filter
              className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-500"
              size={14}
            />
            <select
              aria-label={t("admin.common.status")}
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-full bg-white border border-ink-300 pl-10 pr-4 py-3 rounded-2xl text-sm font-medium appearance-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700 transition-all outline-none"
            >
              <option value="">{t("admin.finance.allStatuses")}</option>
              <option value="active">{t("admin.status.active")}</option>
              <option value="pending_completion">
                {t("admin.status.pending")}
              </option>
              <option value="completed">{t("admin.status.completed")}</option>
            </select>
          </div>

          <div className="relative group col-span-1">
            <LayoutGrid
              className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-500"
              size={14}
            />
            <select
              aria-label={t("admin.orders.type")}
              value={filters.type}
              onChange={(e) => handleFilterChange("type", e.target.value)}
              className="w-full bg-white border border-ink-300 pl-10 pr-4 py-3 rounded-2xl text-sm font-medium appearance-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700 transition-all outline-none"
            >
              <option value="">{t("admin.finance.allTypes")}</option>
              <option value="oneTime">{t("admin.finance.oneTime")}</option>
              <option value="timeline">{t("admin.finance.timeline")}</option>
            </select>
          </div>

          <button
            onClick={() =>
              handleFilterChange("onlyDisputed", !filters.onlyDisputed)
            }
            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-medium transition-all border ${
              filters.onlyDisputed
                ? "bg-red-600 border-red-600 text-white"
                : "bg-white border-ink-300 text-ink-700 hover:border-red-600 hover:text-ink-950"
            }`}
          >
            <AlertTriangle size={14} /> {t("admin.finance.onlyDisputed")}
          </button>
        </div>

        {/* LEDGER */}
        <div className="bg-white rounded-2xl border border-paper-line overflow-hidden relative">
          {tableLoading && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-white">
              <Loader2 className="animate-spin text-ink-700" />
            </div>
          )}

          <div className="overflow-x-auto">
            <MultiUseTable
              columns={columns}
              data={orders}
              loading={tableLoading}
              pagination={meta}
              onPageChange={(newPage) =>
                setFilters((f) => ({ ...f, page: newPage }))
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminFinance;
