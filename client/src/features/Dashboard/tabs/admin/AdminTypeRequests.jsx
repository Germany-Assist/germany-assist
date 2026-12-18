import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
} from "lucide-react";

import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import StatusModal from "../../../../components/ui/StatusModal";
import DashboardHeader from "../../../../components/ui/dashboard/DashboardHeader";

import {
  approveProviderTypeRequest,
  getAdminProviderTypeRequests,
  rejectProviderTypeRequest,
  downloadAdminProviderTypeRequestDocument,
} from "../../../../api/providerTypeRequestsApi";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import { downloadBlob } from "../../../../utils/downloadBlob";
import { formatDateTime } from "../../clientUi";

const STATUS_TABS = ["all", "pending", "approved", "rejected"];

/**
 * Admin review queue for provider type change requests (freelancer →
 * company/school). Approving applies the requested type and the reviewed
 * legal details to the provider profile; rejecting stores an optional reason
 * the provider can read in their profile editor.
 */
export default function AdminTypeRequests() {
  const t = useT();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [downloadingAsset, setDownloadingAsset] = useState(null);
  const [statusModalCon, setStatusModalCon] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAdminProviderTypeRequests();
      setRequests(response?.data || []);
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        message: getErrorMessage(err, t("admin.common.couldNotLoad")),
        buttonText: t("common.close"),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const counts = useMemo(() => {
    const result = { all: requests.length, pending: 0, approved: 0, rejected: 0 };
    for (const request of requests) {
      if (result[request.status] !== undefined) result[request.status] += 1;
    }
    return result;
  }, [requests]);

  const visibleRequests = useMemo(
    () =>
      activeTab === "all"
        ? requests
        : requests.filter((request) => request.status === activeTab),
    [requests, activeTab],
  );

  const statusText = (status) => {
    switch (status) {
      case "pending":
        return t("admin.status.pending");
      case "approved":
        return t("admin.status.approved");
      case "rejected":
        return t("admin.status.rejected");
      default:
        return t("admin.typeRequests.all");
    }
  };

  const typeText = (type) =>
    type === "school"
      ? t("admin.typeRequests.typeSchool")
      : t("admin.typeRequests.typeCompany");

  const handleApprove = async (request) => {
    setProcessingId(request.id);
    try {
      await approveProviderTypeRequest(request.id);
      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.typeRequests.approveSuccess", {
          name: request.provider?.name || "",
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

  const handleReject = async (request, reason) => {
    setProcessingId(request.id);
    try {
      await rejectProviderTypeRequest(request.id, reason);
      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.typeRequests.rejectSuccess"),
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

  const handleDownloadAsset = async (request, doc) => {
    if (!doc?.assetId) return;
    const key = `${request.id}:${doc.assetId}`;
    setDownloadingAsset(key);
    try {
      const blob = await downloadAdminProviderTypeRequestDocument(
        request.id,
        doc.assetId,
      );
      downloadBlob(
        blob,
        doc.fileName || t("admin.typeRequests.downloadDocument"),
      );
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        message: getErrorMessage(err),
        buttonText: t("common.close"),
      });
    } finally {
      setDownloadingAsset(null);
    }
  };

  const columns = [
    {
      header: t("admin.typeRequests.table.provider"),
      render: (request) => (
        <div className="flex min-w-[200px] items-start gap-3">
          <div className="rounded-xl bg-paper-subtle p-2 text-ink-600">
            <Building2 size={16} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink-950">
              {request.provider?.name || "—"}
            </p>
            <p className="truncate text-xs text-ink-500">
              {request.provider?.email || "—"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
              <span>
                {t("admin.typeRequests.requestTitle", { id: request.id })}
              </span>
              <span>
                {t("admin.typeRequests.submittedOn", {
                  date: formatDateTime(request.createdAt),
                })}
              </span>
              {request.provider?.id && (
                <Link
                  to={`/service-provider/${request.provider.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 items-center gap-1 rounded text-brand-700 transition-colors hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("admin.typeRequests.viewProfile")}
                  <ExternalLink size={10} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: t("admin.typeRequests.table.requestedType"),
      render: (request) => (
        <div className="space-y-1">
          <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {typeText(request.requestedType)}
          </span>
          <p className="text-xs text-ink-500">
            {t("admin.typeRequests.currentType", {
              type: request.provider?.type || "—",
            })}
          </p>
        </div>
      ),
    },
    {
      header: t("admin.typeRequests.table.legalDetails"),
      render: (request) => (
        <dl className="min-w-[220px] max-w-[320px] space-y-1 text-xs">
          <div className="flex gap-2">
            <dt className="shrink-0 font-semibold text-ink-700">
              {t("admin.typeRequests.legalName")}
            </dt>
            <dd className="min-w-0 break-words text-ink-600">
              {request.legalName}
            </dd>
          </div>
          {request.registrationNumber && (
            <div className="flex gap-2">
              <dt className="shrink-0 font-semibold text-ink-700">
                {t("admin.typeRequests.registrationNumber")}
              </dt>
              <dd className="min-w-0 break-words text-ink-600">
                {request.registrationNumber}
              </dd>
            </div>
          )}
          {request.vatId && (
            <div className="flex gap-2">
              <dt className="shrink-0 font-semibold text-ink-700">
                {t("admin.typeRequests.vatId")}
              </dt>
              <dd className="min-w-0 break-words text-ink-600">
                {request.vatId}
              </dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="shrink-0 font-semibold text-ink-700">
              {t("admin.typeRequests.legalAddress")}
            </dt>
            <dd className="min-w-0 break-words text-ink-600">
              {request.legalAddress}
            </dd>
          </div>
          {request.notes && (
            <div className="flex gap-2">
              <dt className="shrink-0 font-semibold text-ink-700">
                {t("admin.typeRequests.notes")}
              </dt>
              <dd className="min-w-0 break-words text-ink-600">
                {request.notes}
              </dd>
            </div>
          )}
          {request.rejectionReason && (
            <div className="flex gap-2">
              <dt className="shrink-0 font-semibold text-rose-700">
                {t("admin.typeRequests.rejectionReason")}
              </dt>
              <dd className="min-w-0 break-words text-rose-700">
                {request.rejectionReason}
              </dd>
            </div>
          )}
        </dl>
      ),
    },
    {
      header: t("admin.typeRequests.table.documents"),
      render: (request) => (
        <div className="flex flex-col gap-2">
          {(request.documents || []).map((doc, index) => {
            const key = `${request.id}:${doc.assetId}`;
            const isDownloading = downloadingAsset === key;
            return (
              <button
                key={doc.assetId ?? index}
                type="button"
                onClick={() => handleDownloadAsset(request, doc)}
                disabled={isDownloading}
                className="inline-flex min-h-11 max-w-[220px] items-center gap-2 rounded-xl border border-ink-300 bg-white px-2.5 py-1.5 text-left transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-wait disabled:opacity-60"
                title={t("admin.typeRequests.downloadDocument")}
                aria-label={t("admin.typeRequests.downloadDocument")}
              >
                {isDownloading ? (
                  <Loader2
                    size={16}
                    className="shrink-0 animate-spin text-ink-500"
                    aria-hidden="true"
                  />
                ) : (
                  <FileText
                    size={16}
                    className="shrink-0 text-ink-500"
                    aria-hidden="true"
                  />
                )}
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-600">
                  {doc.fileName ||
                    t("admin.typeRequests.downloadDocument")}
                </span>
                <Download
                  size={12}
                  className="shrink-0 text-ink-400"
                  aria-hidden="true"
                />
              </button>
            );
          })}
          {(!request.documents || request.documents.length === 0) && (
            <span className="text-xs font-medium text-ink-500">
              {t("admin.typeRequests.noDocuments")}
            </span>
          )}
        </div>
      ),
    },
    {
      header: t("admin.common.status"),
      render: (request) => {
        const statusMap = {
          pending: {
            color: "border-amber-200 bg-amber-50 text-amber-700",
            dot: "bg-amber-500",
          },
          approved: {
            color: "border-emerald-200 bg-emerald-50 text-emerald-700",
            dot: "bg-emerald-500",
          },
          rejected: {
            color: "border-red-200 bg-red-50 text-red-700",
            dot: "bg-red-500",
          },
        };
        const s = statusMap[request.status] || statusMap.pending;
        return (
          <div
            className={`flex w-fit items-center gap-2 rounded-full border px-3 py-1 ${s.color}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
            <span className="text-xs font-semibold">
              {statusText(request.status)}
            </span>
          </div>
        );
      },
    },
    {
      header: t("admin.common.action"),
      align: "right",
      render: (request) => {
        if (processingId === request.id) {
          return (
            <Loader2 className="mr-4 animate-spin text-ink-500" size={20} />
          );
        }
        if (request.status !== "pending") return null;
        return (
          <ActionGroup
            actions={[
              {
                label: t("admin.services.approve"),
                onClick: () => handleApprove(request),
                variant: "success",
              },
              {
                label: t("admin.services.reject"),
                onClick: () =>
                  setStatusModalCon({
                    isOpen: true,
                    type: "input",
                    title: t("admin.typeRequests.confirmRejection"),
                    message: t("admin.typeRequests.rejectPrompt"),
                    buttonText: t("admin.typeRequests.confirmRejection"),
                    secondaryButtonText: t("common.cancel"),
                    showInput: true,
                    inputPlaceholder: t(
                      "admin.typeRequests.rejectionPlaceholder",
                    ),
                    onConfirm: (reason) => handleReject(request, reason),
                    onClose: () => setStatusModalCon(null),
                  }),
                variant: "danger",
              },
            ]}
          />
        );
      },
    },
  ];

  return (
    <div className="max-w-8xl mx-auto space-y-6 p-6">
      <DashboardHeader
        title={t("admin.typeRequests.title")}
        subtitle={t("admin.typeRequests.subtitle")}
      />

      <div
        role="group"
        aria-label={t("admin.typeRequests.statusFilter")}
        className="no-scrollbar flex w-full gap-1 overflow-x-auto border-b border-paper-line lg:w-auto"
      >
        {STATUS_TABS.map((status) => {
          const active = activeTab === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveTab(status)}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                active ? "text-ink-950" : "text-ink-500 hover:text-ink-950"
              }`}
            >
              <span>{statusText(status)}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                  active
                    ? "bg-solid text-on-solid"
                    : "bg-ink-900/5 text-ink-500"
                }`}
              >
                {counts[status] ?? 0}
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

      <MultiUseTable
        columns={columns}
        data={visibleRequests}
        loading={loading}
        emptyMessage={t("admin.typeRequests.empty")}
      />

      <StatusModal
        {...statusModalCon}
        onClose={() => setStatusModalCon(null)}
      />
    </div>
  );
}
