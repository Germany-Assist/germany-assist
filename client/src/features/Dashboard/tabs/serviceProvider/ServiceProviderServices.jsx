import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  Box,
  Search,
  PauseCircle,
  PlayCircle,
  FileEdit,
} from "lucide-react";
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import StatusModal from "../../../../components/ui/StatusModal";
import serviceProviderApis from "../../../../api/serviceProviderApis";
import DashboardHeader from "../../../../components/ui/dashboard/DashboardHeader";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import { useT } from "../../../../i18n";

/**
 * Standardized Status Helper
 * Matches Admin logic for visual consistency
 */
const getServiceStatus = (service) => {
  const { status, isPaused } = service;

  if (isPaused) {
    return {
      labelKey: "provider.status.paused",
      color: "text-amber-500 bg-amber-500/10 border-amber-500/20",
      dot: "bg-amber-500",
      icon: PauseCircle,
    };
  }

  switch (status) {
    case "approved":
      return {
        labelKey: "provider.status.live",
        color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
        dot: "bg-emerald-500 animate-pulse",
        icon: CheckCircle2,
      };
    case "pending":
      return {
        labelKey: "provider.status.pendingReview",
        color: "text-amber-500 bg-amber-500/10 border-amber-500/20",
        dot: "bg-amber-500",
        icon: Clock,
      };
    case "rejected":
      return {
        labelKey: "provider.status.rejected",
        color: "text-red-500 bg-red-500/10 border-red-500/20",
        dot: "bg-red-500",
        icon: AlertCircle,
      };
    case "draft":
      return {
        labelKey: "provider.status.draft",
        color: "text-zinc-400 bg-zinc-400/10 border-zinc-400/20",
        dot: "bg-zinc-400",
        icon: FileEdit,
      };
    default:
      return {
        labelKey: "provider.status.unknown",
        color: "text-zinc-300 bg-zinc-300/10 border-zinc-300/20",
        dot: "bg-zinc-300",
        icon: Clock,
      };
  }
};

export default function ServiceProviderServices() {
  const t = useT();
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [statusModalCon, setStatusModalCon] = useState(null);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    title: "",
    status: undefined,
    isPaused: undefined,
  });

  const navigate = useNavigate();
  const location = useLocation();

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== undefined && v !== ""),
      );
      const response = await serviceProviderApis.getAllServices(cleanParams);
      if (response) {
        setServices(response.data || []);
        setMeta({
          page: response.page || 1,
          totalPages: response.totalPages || 1,
          total: response.total || 0,
        });
      }
    } catch (err) {
      const message = getErrorMessage(err, t("provider.legacy.operationFailed"));
      setStatusModalCon({
        isOpen: true,
        type: "error",
        onClose: () => setStatusModalCon(null),
        message: message,
        buttonText: t("provider.legacy.retry"),
      });
    } finally {
      setLoading(false);
    }
  }, [filters, t]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleTogglePause = async (id, currentIsPaused) => {
    const targetAction = currentIsPaused ? "resume" : "pause";
    try {
      await serviceProviderApis.pauseResumeService(id, targetAction);

      // OPTIMISTIC STATE PATCH
      setServices((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, isPaused: !currentIsPaused } : s,
        ),
      );
    } catch (error) {
      const message = getErrorMessage(error, t("provider.legacy.operationFailed"));
      setStatusModalCon({
        isOpen: true,
        type: "error",
        onClose: () => setStatusModalCon(null),
        message: message,
        buttonText: t("provider.legacy.retry"),
      });
    }
  };

  const handleRequestApproval = async (id) => {
    try {
      await serviceProviderApis.requestApproval(id);

      // OPTIMISTIC STATE PATCH
      setServices((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: "pending" } : s)),
      );

      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("provider.legacy.serviceSubmitted"),
      });
    } catch (error) {
      const message = getErrorMessage(error, t("provider.legacy.operationFailed"));
      setStatusModalCon({
        isOpen: true,
        type: "error",
        onClose: () => setStatusModalCon(null),
        message: message,
        buttonText: t("provider.legacy.retry"),
      });
    }
  };

  const handleViewRejection = (reason) => {
    setStatusModalCon({
      isOpen: true,
      type: "info",
      title: t("provider.legacy.rejectionDetails"),
      message: reason || t("provider.legacy.noRejectionReason"),
      buttonText: t("provider.legacy.understood"),
      onClose: () => setStatusModalCon(null),
    });
  };

  const serviceColumns = useMemo(
    () => [
      {
        header: t("provider.table.service"),
        render: (service) => (
          <TransactionCell
            title={service.title}
            subtext={`${service.category || t("provider.common.service")} • ID: ${service.id}`}
            icon={Box}
          />
        ),
      },
      {
        header: t("provider.legacy.platformStatus"),
        render: (service) => {
          const status = getServiceStatus(service);
          return (
            <div className="flex flex-col gap-1">
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-full border w-fit ${status.color}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                <span className="text-[10px] font-black uppercase tracking-tight">
                  {t(status.labelKey)}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        header: t("provider.legacy.performance"),
        render: (service) => (
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-sm font-black italic">
              <Eye size={12} className="text-zinc-400" />
              {service.views || 0}
            </div>
            <div className="flex items-center gap-1 text-[9px] font-bold text-zinc-400 uppercase">
              <span className="text-amber-500">{service.rating || 0} ★</span>
              <span>•</span>
              <span>
                {t("provider.profile.reviews", {
                  count: service.totalReviews || 0,
                })}
              </span>
            </div>
          </div>
        ),
      },
      {
        header: t("provider.table.action"),
        align: "right",
        render: (service) => (
          <ActionGroup
            actions={[
              {
                label: t("provider.legacy.requestApproval"),
                show:
                  service.status === "draft" || service.status === "rejected",
                onClick: () => handleRequestApproval(service.id),
                variant: "emerald",
              },
              {
                label: t("provider.legacy.viewReason"),
                show: !!service.rejectionReason,
                onClick: () => handleViewRejection(service.rejectionReason),
                variant: "outline",
              },
              {
                label: service.isPaused
                  ? t("provider.myServices.resume")
                  : t("provider.myServices.pause"),
                show: service.status === "approved",
                onClick: () => handleTogglePause(service.id, service.isPaused),
                variant: service.isPaused ? "success" : "danger",
              },
              {
                label: t("provider.common.edit"),
                show:
                  service.status === "draft" || service.status === "rejected",
                onClick: () =>
                  navigate(`/dashboard/services/create?id=${service.id}`),
                variant: "outline",
              },
              {
                label: t("provider.common.view"),
                onClick: () => navigate(`/dashboard/services/${service.id}`),
                variant: "outline",
              },
            ]}
          />
        ),
      },
    ],
    [navigate, services, t],
  );

  if (
    /^\/dashboard\/services\/(?:variants|timelines|create)\/?$/.test(
      location.pathname,
    )
  )
    return <Outlet />;

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      <DashboardHeader
        title={t("provider.myServices.title")}
        subtitle={t("provider.legacy.servicesSubtitle")}
      />

      <div className="bg-white dark:bg-zinc-950 p-4 rounded-3xl border border-zinc-100 dark:border-white/5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
              size={16}
            />
            <input
              type="text"
              placeholder={t("provider.legacy.searchByTitle")}
              className="w-full pl-11 pr-4 py-2.5 bg-zinc-50 dark:bg-white/5 border-none rounded-2xl text-sm focus:ring-2 ring-blue-500/20 transition-all"
              value={filters.title}
              onChange={(e) =>
                setFilters((p) => ({ ...p, title: e.target.value, page: 1 }))
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterToggleChip
              label={t("provider.common.all")}
              active={filters.status === undefined}
              onClick={() =>
                setFilters((p) => ({ ...p, status: undefined, page: 1 }))
              }
            />
            <FilterToggleChip
              label={t("provider.status.live")}
              variant="emerald"
              active={filters.status === "approved"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "approved", page: 1 }))
              }
            />
            <FilterToggleChip
              label={t("provider.status.pending")}
              variant="amber"
              active={filters.status === "pending"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "pending", page: 1 }))
              }
            />
            <FilterToggleChip
              label={t("provider.status.rejected")}
              variant="red"
              active={filters.status === "rejected"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "rejected", page: 1 }))
              }
            />
            <FilterToggleChip
              label={t("provider.myServices.drafts")}
              active={filters.status === "draft"}
              onClick={() =>
                setFilters((p) => ({ ...p, status: "draft", page: 1 }))
              }
            />

            <div className="w-[1px] h-6 bg-zinc-200 dark:bg-white/10 mx-1 hidden md:block" />

            <FilterToggleChip
              label={t("provider.status.paused")}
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

      <div className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-100 dark:border-white/5 overflow-hidden">
        <MultiUseTable
          columns={serviceColumns}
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

const FilterToggleChip = ({ label, active, onClick, variant = "default" }) => {
  const variants = {
    default: active
      ? "bg-zinc-900 text-white dark:bg-white dark:text-black"
      : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5",
    emerald: active
      ? "bg-emerald-500 text-white border-emerald-500"
      : "text-zinc-500 hover:border-emerald-500/50",
    amber: active
      ? "bg-amber-500 text-white border-amber-500"
      : "text-zinc-500 hover:border-amber-500/50",
    red: active
      ? "bg-red-500 text-white border-red-500"
      : "text-zinc-500 hover:border-red-500/50",
  };

  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border border-transparent transition-all duration-200 ${variants[variant] || variants.default} ${!active && "border-zinc-100 dark:border-white/5"}`}
    >
      {label}
    </button>
  );
};
