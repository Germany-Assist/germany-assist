import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  MessageSquare,
  RefreshCw,
  Scale,
  ShieldCheck,
} from "lucide-react";
import {
  cancelClientDispute,
  fetchClientDisputes,
} from "../../../../api/clientUserApis";
import { useT } from "../../../../i18n/index.jsx";
import {
  Badge,
  Button,
  Card,
  DisputeResponseAttachments,
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  disputeReasonLabel,
  errorText,
  formatDateTime,
  resolutionLabel,
  statusLabel,
} from "../../clientUi";

const STATUS_FILTERS = [
  { value: "", label: "client.disputes.all" },
  { value: "open", label: "client.status.open" },
  { value: "in_review", label: "client.status.inReview" },
  { value: "resolved", label: "client.status.resolved" },
  { value: "cancelled", label: "client.status.cancelled" },
];

export default function ClientDisputes() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const orderFilter = searchParams.get("order") || "";
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [disputes, setDisputes] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 10 };
      if (status) params.status = status;
      if (orderFilter) params.orderId = orderFilter;
      const response = await fetchClientDisputes(params);
      setDisputes(response?.data || []);
      setMeta(response?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(errorText(err, t("client.disputes.loadError"), t));
    } finally {
      setLoading(false);
    }
  }, [page, status, orderFilter, t]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const openCount = useMemo(
    () =>
      disputes.filter(
        (dispute) =>
          dispute.status === "open" || dispute.status === "in_review",
      ).length,
    [disputes],
  );

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleCancel = async (dispute) => {
    setCancellingId(dispute.id);
    setNotice("");
    setNoticeTone("success");
    try {
      await cancelClientDispute(dispute.id);
      setDisputes((current) =>
        current.map((item) =>
          item.id === dispute.id
            ? {
                ...item,
                status: "resolved",
                resolution: "cancelled",
                resolvedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
      setConfirmId(null);
      setNotice(t("client.disputes.cancelledNotice"));
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.disputes.cancelError"), t));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("client.common.disputeCentre")}
        description={t("client.disputes.description")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => setReloadKey((key) => key + 1)}
            loading={loading}
          >
            {t("client.common.refresh")}
          </Button>
        }
      />

      {orderFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950">
          <span>
            {t("client.disputes.showingForOrder", null, { id: orderFilter })}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchParams({});
              setStatus("");
              setPage(1);
            }}
            className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-2"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            {t("client.disputes.showAll")}
          </button>
        </div>
      )}

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={t("client.disputes.filterAria")}
      >
        {STATUS_FILTERS.map((filter) => {
          const active = status === filter.value;
          return (
            <button
              key={filter.value || "all"}
              type="button"
              onClick={() => handleStatusChange(filter.value)}
              aria-pressed={active}
              className={`inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                active
                  ? "border-solid bg-solid text-white"
                  : "border-ink-300 bg-white text-ink-600 hover:border-ink-500 hover:text-ink-900"
              }`}
            >
              {t(filter.label)}
            </button>
          );
        })}
      </div>

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : loading ? (
        <LoadingState label={t("client.disputes.loading")} rows={3} />
      ) : disputes.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={
              status || orderFilter
                ? t("client.disputes.emptyFilteredTitle")
                : t("client.disputes.emptyTitle")
            }
            description={
              status || orderFilter
                ? t("client.disputes.emptyFilteredBody")
                : t("client.disputes.emptyBody")
            }
            action={
              <Link
                to="/dashboard/orders"
                className="inline-flex min-h-11 items-center rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("client.disputes.goOrders")}
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <p className="text-sm text-ink-500">
            {t("client.disputes.count", null, {
              count: meta.total ?? disputes.length,
            })}
            {openCount > 0
              ? t("client.disputes.awaiting", null, { count: openCount })
              : ""}
          </p>
          <ul className="space-y-3">
            {disputes.map((dispute) => {
              const isOpen = dispute.status === "open";
              const busy = cancellingId === dispute.id;
              return (
                <li key={dispute.id}>
                  <Card className="overflow-hidden">
                    <div className="flex flex-col gap-4 border-b border-ink-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Scale
                            size={18}
                            className="text-rose-600"
                            aria-hidden="true"
                          />
                          <h2 className="text-base font-semibold text-ink-950">
                            {disputeReasonLabel(dispute.reason, t)}
                          </h2>
                          <StatusBadge status={dispute.status} />
                          {dispute.resolution && (
                            <Badge tone="indigo">
                              {resolutionLabel(dispute.resolution, t)}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-600">
                          {dispute.description ||
                            t("client.disputes.noDescription")}
                        </p>
                      </div>
                      <Link
                        to={`/dashboard/orders/${dispute.orderId}`}
                        className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-ink-300 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {t("client.disputes.viewOrder", null, {
                          id: dispute.orderId,
                        })}
                      </Link>
                    </div>

                    <dl className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                          {t("client.disputes.opened")}
                        </dt>
                        <dd className="mt-1 text-sm text-ink-700">
                          {formatDateTime(dispute.createdAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                          {t("client.disputes.lastUpdate")}
                        </dt>
                        <dd className="mt-1 text-sm text-ink-700">
                          {formatDateTime(
                            dispute.updatedAt ||
                              dispute.resolvedAt ||
                              dispute.createdAt,
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                          {t("client.disputes.order")}
                        </dt>
                        <dd className="mt-1 text-sm text-ink-700">
                          {dispute.orderId}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                          {t("client.disputes.status")}
                        </dt>
                        <dd className="mt-1 text-sm text-ink-700">
                          {statusLabel(dispute.status || "unknown", t)}
                        </dd>
                      </div>
                    </dl>

                    <div className="border-t border-ink-100 bg-ink-50/60 px-5 py-4">
                      <div className="flex items-start gap-2">
                        <MessageSquare
                          size={17}
                          className="mt-0.5 shrink-0 text-ink-500"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {t("client.disputes.providerResponse")}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink-700">
                            {dispute.providerResponse ||
                            (dispute.providerResponseAttachments || []).length >
                              0
                              ? dispute.providerResponse || ""
                              : t("client.disputes.noResponse")}
                          </p>
                          <DisputeResponseAttachments
                            attachments={dispute.providerResponseAttachments}
                          />
                        </div>
                      </div>

                      {isOpen && (
                        <div className="mt-4">
                          {confirmId === dispute.id ? (
                            <div className="rounded-xl border border-rose-200 bg-white p-4">
                              <p className="text-sm font-medium text-ink-900">
                                {t("client.disputes.cancelConfirm")}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <Button
                                  variant="danger"
                                  loading={busy}
                                  onClick={() => handleCancel(dispute)}
                                >
                                  {t("client.disputes.cancelYes")}
                                </Button>
                                <Button
                                  variant="secondary"
                                  onClick={() => setConfirmId(null)}
                                  disabled={busy}
                                >
                                  {t("client.disputes.cancelKeep")}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              variant="danger"
                              icon={AlertTriangle}
                              onClick={() => setConfirmId(dispute.id)}
                            >
                              {t("client.disputes.cancel")}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
          <Card>
            <Pagination
              page={meta.page || page}
              totalPages={meta.totalPages || meta.pages || 1}
              onChange={setPage}
              label={t("client.disputes.pagination")}
            />
          </Card>
        </>
      )}
    </div>
  );
}
