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
import {
  serviceProviderGetAllOrders,
  serviceProviderFinanceInit,
  serviceProviderCloseOrder,
} from "../../../../api/serviceProviderApis";
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import OrderStatusBadge from "../../../../components/ui/dashboard/OrderStatusBadge";
import MetricCard from "../../../../components/ui/dashboard/MetricCard";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import { getErrorMessage } from "../../../../api/errorMessages";
import DashboardHeader from "../../../../components/ui/dashboard/DashboardHeader";
import { useT } from "../../../../i18n";

const ServiceProviderFinance = () => {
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
  const [processingId] = useState(null);
  const [, setStatusModalCon] = useState(null);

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
      const response = await serviceProviderFinanceInit();
      if (response.success) {
        setMetrics({
          grossTotal: response.data.grossTotal,
          escrow: response.data.escrow,
          balance: response.data.balance,
          disputes: response.data.disputes,
        });
        // setOrders(response.data.orders.data);
        setMeta(response.data.orders.meta);
      }
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        onClose: () => setStatusModalCon(null),
        message: getErrorMessage(err, t("provider.legacy.operationFailed")),
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };
  const handleCloseOrder = async (id) => {
    try {
      await serviceProviderCloseOrder(id);
    } catch (error) {
      setStatusModalCon({
        isOpen: true,
        onClose: () => setStatusModalCon(null),
        message: getErrorMessage(error, t("provider.legacy.operationFailed")),
        type: "error",
      });
    }
    //TODO update the fields
  };
  const columns = [
    {
      header: t("provider.table.transaction"),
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
      header: t("provider.table.status"),
      render: (row) => <OrderStatusBadge status={row.status} />,
    },
    {
      header: t("provider.legacy.netPayout"),
      render: (row) => (
        <CurrencyCell
          amount={row.amountToPay || row.amount}
          isDisputed={!!row.dispute}
        />
      ),
    },
    {
      header: t("provider.table.action"),
      align: "right",
      render: (row) => {
        return (
          <ActionGroup
            actions={[
              {
                label: t("provider.legacy.closeOrder"),
                show: row.status === "active" && row.serviceType === "oneTime",
                loading: processingId === row.orderId,
                onClick: () => handleCloseOrder(row.orderId),
                variant: "primary",
              },
              {
                label: t("provider.legacy.goToDisputeCenter"),
                show: Boolean(row.dispute),
                loading: processingId === row.orderId,
                onClick: () => handleCloseOrder(row.orderId),
                variant: "danger",
              },
            ]}
          />
        );
      },
    },
  ];
  // Specialized cell for Currency
  const CurrencyCell = ({ amount, isDisputed }) => (
    <p
      className={`text-xl font-black italic tracking-tighter ${isDisputed ? "text-red-500" : "text-blue-600 dark:text-blue-400"}`}
    >
      ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
      const response = await serviceProviderGetAllOrders(params);
      setOrders(response.data || []);
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        onClose: () => setStatusModalCon(null),
        message: getErrorMessage(err, t("provider.legacy.operationFailed")),
        type: "error",
      });
    } finally {
      setTableLoading(false);
    }
  }, [filters, t]);

  useEffect(() => {
    initDashboard();
  }, []);

  useEffect(() => {
    fetchFilteredData();
  }, [filters, fetchFilteredData]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050505]">
        <Loader2 className="animate-spin text-zinc-700" size={40} />
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <DashboardHeader
          title={t("home.finance")}
          subtitle={t("provider.legacy.financeConsole")}
        />
        {/* METRICS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <MetricCard
            title={t("provider.legacy.grossVolume")}
            amount={metrics.grossTotal}
            icon={TrendingUp}
            sub={t("provider.legacy.grossVolumeHint")}
          />
          <MetricCard
            title={t("provider.legacy.safetyEscrow")}
            amount={metrics.escrow}
            icon={Timer}
            sub={t("provider.legacy.escrow7")}
            variant="blue"
          />
          <MetricCard
            title={t("home.disputed")}
            amount={metrics.disputes}
            icon={ShieldAlert}
            sub={t("provider.legacy.ordersUnderReview")}
            variant="red"
            isCount
          />
          <MetricCard
            title={t("provider.legacy.balance")}
            amount={metrics.balance}
            icon={ShieldAlert}
            sub={t("provider.legacy.availableCheckout")}
            variant="green"
          />
        </div>

        {/* TODO i should create reuseable component */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative group col-span-1">
            <Filter
              className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
              size={14}
            />
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 pl-10 pr-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:ring-2 ring-blue-500/20 transition-all outline-none"
            >
              <option value="">{t("provider.legacy.allStatuses")}</option>
              <option value="active">{t("provider.status.active")}</option>
              <option value="pending_completion">
                {t("provider.status.pending")}
              </option>
              <option value="completed">
                {t("provider.status.completed")}
              </option>
            </select>
          </div>

          <div className="relative group col-span-1">
            <LayoutGrid
              className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
              size={14}
            />
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange("type", e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 pl-10 pr-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none outline-none"
            >
              <option value="">{t("provider.legacy.allTypes")}</option>
              <option value="oneTime">{t("provider.type.oneTimeShort")}</option>
              <option value="timeline">{t("provider.type.timelineShort")}</option>
            </select>
          </div>

          <button
            onClick={() =>
              handleFilterChange("onlyDisputed", !filters.onlyDisputed)
            }
            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${
              filters.onlyDisputed
                ? "bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/20"
                : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-white/5 text-zinc-500 hover:border-red-500/50"
            }`}
          >
            <AlertTriangle size={14} /> {t("provider.legacy.onlyDisputed")}
          </button>
        </div>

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
  );
};

export default ServiceProviderFinance;
