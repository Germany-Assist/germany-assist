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
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  errorText,
  formatDateTime,
  humanize,
} from "../../clientUi";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_review", label: "In review" },
  { value: "resolved", label: "Resolved" },
  { value: "cancelled", label: "Cancelled" },
];

export default function ClientDisputes() {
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
      setError(errorText(err, "Could not load your disputes."));
    } finally {
      setLoading(false);
    }
  }, [page, status, orderFilter]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const openCount = useMemo(
    () =>
      disputes.filter(
        (dispute) => dispute.status === "open" || dispute.status === "in_review",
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
            ? { ...item, status: "cancelled", updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      setConfirmId(null);
      setNotice("The dispute was cancelled. The order can continue normally.");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, "Could not cancel this dispute."));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispute centre"
        description="Track disputes you have opened, read the provider's response, and cancel an open dispute if you no longer need it."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => setReloadKey((key) => key + 1)}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {orderFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          <span>
            Showing disputes for order <strong>{orderFilter}</strong>.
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
            Show all disputes
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter disputes by status">
        {STATUS_FILTERS.map((filter) => {
          const active = status === filter.value;
          return (
            <button
              key={filter.value || "all"}
              type="button"
              onClick={() => handleStatusChange(filter.value)}
              aria-pressed={active}
              className={`inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                active
                  ? "border-sky-700 bg-sky-700 text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:border-sky-500 hover:text-sky-700"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : loading ? (
        <LoadingState label="Loading disputes" rows={3} />
      ) : disputes.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={status || orderFilter ? "No disputes match this view" : "No disputes"}
            description={
              status || orderFilter
                ? "Try another status filter, or show all disputes."
                : "If something goes wrong with an order, you can open a dispute from the order details page."
            }
            action={
              <Link
                to="/dashboard/orders"
                className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                Go to your orders
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {meta.total ?? disputes.length} dispute
            {(meta.total ?? disputes.length) === 1 ? "" : "s"}
            {openCount > 0 ? ` · ${openCount} awaiting action on this page` : ""}
          </p>
          <ul className="space-y-3">
            {disputes.map((dispute) => {
              const isOpen = dispute.status === "open";
              const busy = cancellingId === dispute.id;
              return (
                <li key={dispute.id}>
                  <Card className="overflow-hidden">
                    <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Scale size={18} className="text-rose-600" aria-hidden="true" />
                          <h2 className="text-base font-semibold text-slate-900">
                            {humanize(dispute.reason || "Dispute")}
                          </h2>
                          <StatusBadge status={dispute.status} />
                          {dispute.resolution && (
                            <Badge tone="indigo">{humanize(dispute.resolution)}</Badge>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                          {dispute.description || "No description was provided."}
                        </p>
                      </div>
                      <Link
                        to={`/dashboard/orders/${dispute.orderId}`}
                        className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                      >
                        View order {dispute.orderId}
                      </Link>
                    </div>

                    <dl className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Opened
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {formatDateTime(dispute.createdAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Last update
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {formatDateTime(dispute.updatedAt || dispute.resolvedAt || dispute.createdAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Order
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">{dispute.orderId}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Status
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {humanize(dispute.status || "unknown")}
                        </dd>
                      </div>
                    </dl>

                    <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                      <div className="flex items-start gap-2">
                        <MessageSquare
                          size={17}
                          className="mt-0.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Provider response
                          </p>
                          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-700">
                            {dispute.providerResponse || "The provider has not responded yet."}
                          </p>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="mt-4">
                          {confirmId === dispute.id ? (
                            <div className="rounded-xl border border-rose-200 bg-white p-4">
                              <p className="text-sm font-medium text-slate-800">
                                Cancel this dispute? This cannot be undone.
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <Button
                                  variant="danger"
                                  loading={busy}
                                  onClick={() => handleCancel(dispute)}
                                >
                                  Yes, cancel dispute
                                </Button>
                                <Button
                                  variant="secondary"
                                  onClick={() => setConfirmId(null)}
                                  disabled={busy}
                                >
                                  Keep dispute
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              variant="danger"
                              icon={AlertTriangle}
                              onClick={() => setConfirmId(dispute.id)}
                            >
                              Cancel dispute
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
              label="Disputes pagination"
            />
          </Card>
        </>
      )}
    </div>
  );
}
