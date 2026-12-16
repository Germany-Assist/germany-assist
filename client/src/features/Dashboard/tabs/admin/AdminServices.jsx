import React, { useEffect, useState, useCallback } from "react";
import {
  LayoutGrid,
  ShieldCheck,
  ShieldAlert,
  Layers,
  Tag,
  CheckCircle,
  Clock,
  XCircle,
  Search,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  FileEdit,
} from "lucide-react";
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import StatusModal from "../../../../components/ui/StatusModal";
import adminApis, {
  getAllServicesStatistical,
} from "../../../../api/adminApis";
import MetricCard from "../../../../components/ui/dashboard/MetricCard";
import DashboardHeader from "../../../../components/ui/dashboard/DashboardHeader";
import { useT } from "../../../../i18n";

const getServiceStatus = (service, t) => {
  const { status, isPaused } = service;

  if (isPaused) {
    return {
      label: t("admin.status.paused"),
      color: "border-amber-200 bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
      icon: PauseCircle,
    };
  }

  switch (status) {
    case "approved":
      return {
        label: t("admin.status.approved"),
        color: "border-emerald-200 bg-emerald-50 text-emerald-700",
        dot: "bg-emerald-500",
        icon: ShieldCheck,
      };
    case "rejected":
      return {
        label: t("admin.status.rejected"),
        color: "border-red-200 bg-red-50 text-red-700",
        dot: "bg-red-500",
        icon: ShieldAlert,
      };
    case "pending":
      return {
        label: t("admin.status.pendingReview"),
        color: "border-amber-200 bg-amber-50 text-amber-700",
        dot: "bg-amber-500 animate-pulse",
        icon: Clock,
      };
    case "draft":
      return {
        label: t("admin.status.draft"),
        color: "border-paper-line bg-paper-subtle text-ink-600",
        dot: "bg-ink-400",
        icon: FileEdit,
      };
    default:
      return {
        label: status || t("admin.status.unknown"),
        color: "border-paper-line bg-paper-subtle text-ink-500",
        dot: "bg-ink-300",
        icon: Clock,
      };
  }
};

export default function AdminServices() {
  const t = useT();
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [statusModalCon, setStatusModalCon] = useState(null);
  const [metrics, setMetrics] = useState({
    totalServices: 0,
    totalLiveServices: 0,
    totalPendingServices: 0,
    totalRejectedServices: 0,
  });

  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    title: "",
    status: undefined,
    isPaused: undefined,
  });

  const refreshMetrics = useCallback(async () => {
    try {
      const metricsRes = await getAllServicesStatistical();
      if (metricsRes?.data) setMetrics(metricsRes.data);
    } catch (err) {
      console.error("Metrics Fetch Error:", err);
    }
  }, []);

  useEffect(() => {
    refreshMetrics();
  }, [refreshMetrics]);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== undefined && v !== ""),
      );
      const response = await adminApis.getAllServices(cleanParams);
      if (response && response.data) {
        setServices(response.data);
        setMeta({
          page: response.page || 1,
          totalPages: response.totalPages || 1,
          total: response.total || 0,
        });
      }
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const executeStatusUpdate = async (
    id,
    status,
    rejectionReason = undefined,
    isPaused = undefined,
  ) => {
    try {
      const payload = { status, rejectionReason };
      if (typeof isPaused === "boolean") payload.isPaused = isPaused;
      await adminApis.updateServiceStatus(id, payload);

      // OPTIMISTIC STATE PATCH
      setServices((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                ...(status ? { status } : {}),
                ...(typeof isPaused === "boolean" ? { isPaused } : {}),
                ...(status && typeof isPaused !== "boolean"
                  ? { isPaused: false }
                  : {}),
                rejectionReason:
                  status === "approved"
                    ? null
                    : status === "rejected"
                      ? rejectionReason || s.rejectionReason
                      : s.rejectionReason,
              }
            : s,
        ),
      );
      await refreshMetrics();

      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.services.statusUpdated", undefined, {
          status: getServiceStatus(
            { status: status || "approved", isPaused: Boolean(isPaused) },
            t,
          ).label,
        }),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        title: t("admin.services.updateFailed"),
        message: err?.response?.data?.message || t("admin.common.serverError"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    }
  };

  const executeRestore = async (id) => {
    try {
      await adminApis.restoreService(id);
      await refreshMetrics();
      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.services.restored"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
      fetchServices();
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        title: t("admin.services.updateFailed"),
        message: err?.response?.data?.message || t("admin.common.serverError"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    }
  };

  const handlePauseToggle = (service) => {
    const nextPaused = !service.isPaused;
    const label = nextPaused
      ? t("admin.services.pause")
      : t("admin.services.resume");
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.confirmStatus", undefined, {
        status: nextPaused
          ? t("admin.status.paused")
          : t("admin.status.approved"),
      }),
      buttonText: nextPaused
        ? t("admin.services.confirmPause")
        : t("admin.services.confirmResume"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: () =>
        executeStatusUpdate(service.id, undefined, undefined, nextPaused),
      onClose: () => setStatusModalCon(null),
      title: label,
    });
  };

  const handleRestoreClick = (service) => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.restorePrompt"),
      buttonText: t("admin.services.restore"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: () => executeRestore(service.id),
      onClose: () => setStatusModalCon(null),
    });
  };

  const handleViewRejection = (reason) => {
    setStatusModalCon({
      isOpen: true,
      type: "info",
      title: t("admin.services.rejectionHistory"),
      message: reason || t("admin.services.noRejectionReason"),
      buttonText: t("common.close"),
      onClose: () => setStatusModalCon(null),
    });
  };

  const handleServiceRejection = async (id) => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.rejectPrompt"),
      showInput: true,
      inputPlaceholder: t("admin.common.enterReason"),
      buttonText: t("admin.services.rejectService"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: (reason) => executeStatusUpdate(id, "rejected", reason),
      onClose: () => setStatusModalCon(null),
    });
  };

  const handleUpdateClick = (id, status) => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.confirmStatus", undefined, {
        status: getServiceStatus({ status }, t).label,
      }),
      buttonText:
        status === "approved"
          ? t("admin.services.confirmApproval")
          : t("admin.services.rejectService"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: () => executeStatusUpdate(id, status),
      onClose: () => setStatusModalCon(null),
    });
  };

  const adminColumns = [
      {
        header: t("admin.services.table.serviceProvider"),
        render: (service) => (
          <TransactionCell
            id={service.title || t("admin.services.untitled")}
            title={service.title || t("admin.services.untitled")}
            subtext={
              service.serviceProvider || t("admin.services.unknownProvider")
            }
            icon={LayoutGrid}
          />
        ),
      },
      {
        header: t("admin.services.table.inventory"),
        render: (service) => (
          <div className="flex flex-col gap-2 py-2 min-w-[300px]">
            {service.type === "oneTime" &&
              service.variants?.variants?.map((v) => (
                <div
                  key={v.id}
                  className={`group flex items-center justify-between rounded-xl border border-paper-line p-2.5 transition-all duration-300 ${v.isArchived ? "bg-paper-subtle opacity-50" : "bg-white"}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg ${v.isArchived ? "bg-ink-100" : "bg-paper-subtle text-ink-500"}`}
                    >
                      <Tag size={12} strokeWidth={2.5} />
                    </div>
                    <span
                      className={`truncate text-xs font-semibold ${v.isArchived ? "text-ink-500 line-through" : "text-ink-800"}`}
                    >
                      {v.label}
                    </span>
                  </div>
                  {!v.isArchived && (
                    <div className="flex-1 mx-3 border-b border-dotted border-paper-line mb-1" />
                  )}
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-700">
                    €{v.price}
                  </span>
                </div>
              ))}
            {service.type === "timeline" &&
              service.timelines?.timelines?.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col rounded-xl border border-paper-line bg-white p-3"
                >
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-xs font-semibold text-ink-900">
                      {t.label}
                    </span>
                    <span className="text-xs font-semibold tabular-nums">€{t.price}</span>
                  </div>
                  <div className="mt-2 text-xs font-medium tabular-nums text-ink-500">
                    {new Date(t.startDate).toLocaleDateString()} —{" "}
                    {new Date(t.endDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
          </div>
        ),
      },
      {
        header: t("admin.common.status"),
        render: (service) => {
          const status = getServiceStatus(service, t);
          return (
            <div className="flex flex-col gap-1.5">
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-full border w-fit ${status.color}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                <span className="text-xs font-semibold">
                  {status.label}
                </span>
              </div>
              {service.status === "rejected" && service.rejectionReason && (
                <span className="max-w-[180px] text-xs font-medium leading-tight text-red-700">
                  {t("admin.services.reason", undefined, {
                    reason: service.rejectionReason,
                  })}
                </span>
              )}
            </div>
          );
        },
      },
      {
        header: t("admin.common.action"),
        align: "right",
        render: (service) => (
          <ActionGroup
            actions={[
              {
                label: t("admin.services.approve"),
                show: service.status === "pending",
                onClick: () => handleUpdateClick(service.id, "approved"),
                variant: "emerald",
              },
              {
                label: service.isPaused
                  ? t("admin.services.resume")
                  : t("admin.services.pause"),
                show: service.status === "approved",
                onClick: () => handlePauseToggle(service),
                variant: "outline",
                icon: service.isPaused ? (
                  <PlayCircle size={12} />
                ) : (
                  <PauseCircle size={12} />
                ),
              },
              {
                label: t("admin.services.reject"),
                show: service.status !== "draft",
                onClick: () => handleServiceRejection(service.id),
                variant: "outline",
              },
              {
                label: t("admin.services.history"),
                show: !!service.rejectionReason,
                onClick: () => handleViewRejection(service.rejectionReason),
                variant: "outline",
              },
              {
                label: t("admin.services.restore"),
                show: service.status === "archived",
                onClick: () => handleRestoreClick(service),
                variant: "emerald",
                icon: <RotateCcw size={12} />,
              },
              {
                label: t("admin.common.view"),
                show: true,
                onClick: () =>
                  window.open(`/admin/service/${service.id}`, "_blank"),
                variant: "outline",
              },
            ]}
          />
        ),
      },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      <DashboardHeader
        title={t("admin.services.title")}
        subtitle={t("admin.services.auditSubtitle")}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title={t("admin.services.metrics.total")}
          amount={metrics.totalServices}
          icon={Layers}
          variant="default"
        />
        <MetricCard
          title={t("admin.services.metrics.live")}
          amount={metrics.totalLiveServices}
          icon={CheckCircle}
          variant="green"
        />
        <MetricCard
          title={t("admin.status.pendingReview")}
          amount={metrics.totalPendingServices}
          icon={Clock}
          variant="yellow"
          isCount
        />
        <MetricCard
          title={t("admin.status.rejected")}
          amount={metrics.totalRejectedServices}
          icon={XCircle}
          variant="red"
        />
      </div>

      <div className="space-y-4 rounded-3xl border border-paper-line bg-white p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-500"
              size={16}
            />
            <input
              type="text"
              placeholder={t("admin.services.searchPlaceholder")}
              className="w-full rounded-2xl border border-ink-300 bg-white py-2.5 pl-11 pr-4 text-sm placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 transition-all"
              value={filters.title}
              onChange={(e) =>
                setFilters((p) => ({ ...p, title: e.target.value, page: 1 }))
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterToggle
              label={t("admin.status.all")}
              active={filters.status === undefined}
              onClick={() =>
                setFilters((p) => ({ ...p, status: undefined, page: 1 }))
              }
            />
            <FilterToggle
              label={t("admin.status.pending")}
              variant="amber"
              active={filters.status === "pending"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "pending", page: 1 }))
              }
            />
            <FilterToggle
              label={t("admin.status.approved")}
              variant="emerald"
              active={filters.status === "approved"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "approved", page: 1 }))
              }
            />
            <FilterToggle
              label={t("admin.status.rejected")}
              variant="red"
              active={filters.status === "rejected"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "rejected", page: 1 }))
              }
            />
            <FilterToggle
              label={t("admin.services.filters.drafts")}
              active={filters.status === "draft"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "draft", page: 1 }))
              }
            />

            <div className="mx-1 hidden h-6 w-[1px] bg-paper-line md:block" />

            <FilterToggle
              label={t("admin.status.paused")}
              variant="amber"
              active={filters.isPaused === true}
              onClick={() =>
                setFilters((p) => ({
                  ...p,
                  isPaused: p.isPaused === true ? undefined : true,
                  page: 1,
                }))
              }
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-paper-line bg-white">
        <MultiUseTable
          columns={adminColumns}
          data={services}
          loading={loading}
          pagination={meta}
          onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
        />
      </div>

      <StatusModal
        {...statusModalCon}
        onClose={() => setStatusModalCon(null)}
      />
    </div>
  );
}

const FilterToggle = ({ label, active, onClick, variant = "default" }) => {
  const variants = {
    default: active
      ? "border-solid bg-solid text-white"
      : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950",
    emerald: active
      ? "border-emerald-600 bg-emerald-600 text-white"
      : "border-ink-300 bg-white text-ink-600 hover:border-emerald-600 hover:text-ink-950",
    amber: active
      ? "border-amber-600 bg-amber-600 text-white"
      : "border-ink-300 bg-white text-ink-600 hover:border-amber-600 hover:text-ink-950",
    red: active
      ? "border-red-600 bg-red-600 text-white"
      : "border-ink-300 bg-white text-ink-600 hover:border-red-600 hover:text-ink-950",
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-xs font-semibold transition-all duration-200 ${variants[variant]}`}
    >
      {label}
    </button>
  );
};
