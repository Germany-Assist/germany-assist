import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";

// Standard UI Components from your project
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import StatusModal from "../../../../components/ui/StatusModal";
import DashboardHeader from "../../../../components/ui/dashboard/DashboardHeader";

// API & Utils
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useMeta } from "../../../../contexts/MetadataContext";
import { useT } from "../../../../i18n";

const STATUS_TABS = ["pending", "approved", "adminRequest", "rejected"];

/* ---------------- MAIN COMPONENT ---------------- */

export default function AdminVerificationManager() {
  const t = useT();
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null); // To show loading on specific actions
  const [statusModalCon, setStatusModalCon] = useState(null);
  const { categories } = useMeta();
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: "pending",
    type: undefined,
  });

  /* ---------------- DATA FETCHING ---------------- */

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(
          ([, value]) => value !== undefined && value !== "",
        ),
      );

      const response = await adminApis.getAllRequests(cleanParams);
      if (response) {
        setRequests(response.data || []);
        setMeta(response.meta || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        message: getErrorMessage(err),
        buttonText: t("common.close"),
      });
    } finally {
      setLoading(false);
    }
  }, [filters, t]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value === "" ? undefined : value,
      page: key === "page" ? value : 1, // Reset to page 1 on filter change
    }));
  };

  const handleUpdateStatus = async (id, status, note = "") => {
    setProcessingId(id);
    try {
      await adminApis.updateRequest(id, { status, adminNote: note });
      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.verification.statusUpdated", undefined, {
          status: statusText(status),
        }),
        buttonText: t("common.close"),
      });
      fetchRequests();
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        message: getErrorMessage(err),
        buttonText: t("common.close"),
      });
    } finally {
      setProcessingId(null);
    }
  };

  const statusText = (status) => {
    switch (status) {
      case "pending":
        return t("admin.status.pending");
      case "approved":
        return t("admin.status.approved");
      case "rejected":
        return t("admin.status.rejected");
      case "adminRequest":
        return t("admin.verification.status.adminRequested");
      default:
        return status;
    }
  };

  const typeText = (type) => {
    switch (type) {
      case "identity":
        return t("admin.verification.type.identity");
      case "category":
        return t("admin.verification.type.category");
      case "badge":
        return t("admin.verification.type.badge", "Badge");
      default:
        return type;
    }
  };

  const getCategory = (id) => {
    const cat = categories.find((i) => i.id === id);
    return cat ? cat.title : null;
  };
  /* ---------------- TABLE COLUMNS ---------------- */

  const verificationColumns = [
    {
      header: t("admin.verification.table.request"),
      render: (req) => (
        <TransactionCell
          title={t("admin.verification.requestTitle", undefined, {
            id: req.id,
          })}
          subtext={t("admin.verification.providerLabel", undefined, {
            id: req.serviceProviderId || "—",
          })}
          icon={ShieldCheck}
          variant={req.status === "rejected" ? "danger" : "default"}
        />
      ),
    },
    {
      header: t("admin.verification.table.type"),
      render: (req) => {
        const category =
          req.relatedId && req.type !== "identity"
            ? getCategory(req.relatedId)
            : null;
        return (
          <span className="text-[10px] font-semibold uppercase px-2.5 py-1 bg-ink-500/5 text-blue-400 rounded-lg border border-blue-500/10 tracking-widest">
            {category
              ? t("admin.verification.typeWithCategory", undefined, {
                  type: typeText(req.type),
                  category,
                })
              : typeText(req.type)}
            {req.credentialKey && (
              <span className="ml-2 normal-case tracking-normal text-ink-600">
                {req.credentialKey}
              </span>
            )}
          </span>
        );
      },
    },
    {
      header: t("admin.verification.table.attachments"),
      render: (req) => (
        <div className="flex flex-col gap-2">
          {req.assets?.map((asset, idx) => {
            const url = asset.url;
            const isPdf = url.toLowerCase().includes(".pdf");
            return (
              <div key={idx} className="flex items-center gap-2">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-paper-line bg-paper-subtle p-2 transition-colors hover:bg-paper-muted"
                  title={
                    isPdf
                      ? t("admin.verification.openDocument")
                      : t("admin.verification.openImage")
                  }
                >
                  {isPdf ? (
                    <FileText size={16} className="text-purple-400" />
                  ) : (
                    <ImageIcon size={16} className="text-blue-400" />
                  )}
                </a>
                {asset.label && (
                  <span className="rounded bg-paper-subtle px-2 py-1 text-[10px] font-semibold text-ink-600">
                    {asset.label}
                  </span>
                )}
              </div>
            );
          })}
          {(!req.assets || req.assets.length === 0) && (
            <span className="text-[10px] font-bold uppercase italic text-ink-400">
              {t("admin.verification.noAssets")}
            </span>
          )}
        </div>
      ),
    },
    {
      header: t("admin.common.status"),
      render: (req) => {
        const statusMap = {
          pending: {
            color: "text-amber-500",
            dot: "bg-amber-500",
            label: t("admin.verification.status.reviewRequired"),
          },
          adminRequest: {
            color: "text-amber-500",
            dot: "bg-amber-500",
            label: t("admin.verification.status.adminRequested"),
          },
          approved: {
            color: "text-emerald-500",
            dot: "bg-emerald-500",
            label: t("admin.status.approved"),
          },
          rejected: {
            color: "text-red-500",
            dot: "bg-red-500",
            label: t("admin.status.rejected"),
          },
        };
        const s = statusMap[req.status] || statusMap.pending;
        return (
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full border border-current bg-transparent w-fit ${s.color} opacity-90`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            <span className="text-[10px] font-semibold uppercase tracking-tight">
              {s.label}
            </span>
          </div>
        );
      },
    },
    {
      header: t("admin.common.action"),
      align: "right",
      render: (req) => {
        if (processingId === req.id)
          return (
            <Loader2 className="mr-4 animate-spin text-ink-500" size={20} />
          );

        return (
          <ActionGroup
            actions={[
              {
                label: t("admin.verification.notes"),
                show: Boolean(req.adminNote),
                onClick: () =>
                  setStatusModalCon({
                    isOpen: true,
                    type: "info",
                    message: req.adminNote
                      ? req.adminNote
                      : t("admin.verification.noNotes"),
                    buttonText: t("common.close"),
                  }),
                variant: "default",
              },
              {
                label: t("admin.verification.leaveNote"),
                show: req.status === "pending" || req.status === "adminRequest",
                onClick: () =>
                  setStatusModalCon({
                    isOpen: true,
                    type: "input",
                    title: t("admin.verification.leaveNote"),
                    message: t("admin.verification.leaveNote"),
                    buttonText: t("admin.verification.submit"),
                    secondaryButtonText: t("common.cancel"),
                    showInput: true,
                    inputPlaceholder: req.adminNote
                      ? req.adminNote
                      : t("admin.verification.notePlaceholder"),
                    onConfirm: (note) =>
                      handleUpdateStatus(req.id, "adminRequest", note),
                    onClose: setStatusModalCon(null),
                  }),
                variant: "alert",
              },
              {
                label: t("admin.services.approve"),
                show: req.status === "pending" || req.status === "adminRequest",
                onClick: () => handleUpdateStatus(req.id, "approved"),
                variant: "success",
              },
              {
                label: t("admin.services.reject"),
                show: req.status === "pending" || req.status === "adminRequest",
                onClick: () => {
                  setStatusModalCon({
                    isOpen: true,
                    type: "input",
                    title: t("admin.verification.confirmRejection"),
                    message: t("admin.verification.rejectPrompt"),
                    buttonText: t("admin.verification.confirmRejection"),
                    secondaryButtonText: t("common.cancel"),
                    showInput: true,
                    onConfirm: (note) =>
                      handleUpdateStatus(req.id, "rejected", note),
                  });
                },
                variant: "danger",
              },
            ]}
          />
        );
      },
    },
  ];

  const statusCounts = meta.counts || {};

  return (
    <div className="max-w-8xl mx-auto space-y-6 p-6">
      <DashboardHeader
        title={t("admin.verification.title")}
        subtitle={t("admin.verification.subtitle")}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div
          role="group"
          aria-label={t("admin.verification.statusFilter")}
          className="no-scrollbar flex w-full gap-1 overflow-x-auto border-b border-paper-line lg:w-auto"
        >
          {STATUS_TABS.map((status) => {
            const active = filters.status === status;
            const count = statusCounts[status];
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => handleFilterChange("status", status)}
                className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                  active
                    ? "text-ink-950"
                    : "text-ink-500 hover:text-ink-950"
                }`}
              >
                <span>{statusText(status)}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? "bg-solid text-on-solid"
                      : "bg-ink-900/5 text-ink-500"
                  }`}
                >
                  {count ?? 0}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full transition-colors ${
                    active ? "bg-solid" : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 lg:shrink-0">
          <label
            htmlFor="verification-type-filter"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500"
          >
            {t("admin.verification.typeLabel")}
          </label>
          <select
            id="verification-type-filter"
            value={filters.type || ""}
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="field min-h-11 w-full lg:w-auto"
          >
            <option value="">{t("admin.verification.allTypes")}</option>
            <option value="identity">
              {t("admin.verification.type.identity")}
            </option>
            <option value="category">
              {t("admin.verification.type.category")}
            </option>
          </select>
        </div>
      </div>

      <MultiUseTable
        columns={verificationColumns}
        data={requests}
        loading={loading}
        pagination={meta}
        emptyMessage={t("admin.verification.empty")}
        onPageChange={(newPage) => handleFilterChange("page", newPage)}
      />

      <StatusModal
        {...statusModalCon}
        onClose={() => setStatusModalCon(null)}
      />
    </div>
  );
}
