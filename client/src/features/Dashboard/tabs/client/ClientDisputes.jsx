import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Reply,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  cancelClientDispute,
  fetchClientDisputes,
  replyToClientDispute,
} from "../../../../api/clientUserApis";
import DisputeThread from "../../../../components/ui/dashboard/DisputeThread";
import { useT } from "../../../../i18n/index.jsx";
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
  disputeReasonLabel,
  errorText,
  formatDateTime,
  resolutionLabel,
  statusLabel,
} from "../../clientUi";
import { Modal } from "../../../updatedDashboard/ui";

const STATUS_FILTERS = [
  { value: "", label: "client.disputes.all" },
  { value: "open", label: "client.status.open" },
  { value: "in_review", label: "client.status.inReview" },
  { value: "resolved", label: "client.status.resolved" },
  { value: "cancelled", label: "client.status.cancelled" },
];

const MAX_REPLY_FILES = 5;
const MAX_REPLY_FILE_BYTES = 5 * 1024 * 1024;
const MAX_REPLY_TEXT = 2000;

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyFiles, setReplyFiles] = useState([]);
  const [replyError, setReplyError] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const replyFileInputRef = useRef(null);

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

  const openReply = (dispute) => {
    setReplyTarget(dispute);
    setReplyText("");
    setReplyFiles([]);
    setReplyError("");
  };

  const pickReplyFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;
    setReplyError("");
    setReplyFiles((current) => {
      const next = [...current];
      for (const file of picked) {
        if (next.length >= MAX_REPLY_FILES) {
          setReplyError(
            t("client.disputes.tooManyFiles", "You can attach at most {count} files.", {
              count: MAX_REPLY_FILES,
            }),
          );
          break;
        }
        if (file.size > MAX_REPLY_FILE_BYTES) {
          setReplyError(
            t("client.disputes.fileTooLarge", "{name} is larger than 5 MB.", {
              name: file.name,
            }),
          );
          continue;
        }
        const duplicate = next.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        );
        if (!duplicate) next.push(file);
      }
      return next;
    });
  };

  const submitReply = async () => {
    if (!replyTarget) return;
    const trimmed = replyText.trim();
    if (trimmed.length < 2 && replyFiles.length === 0) {
      setReplyError(
        t(
          "client.disputes.replyRequired",
          "Add a reply or at least one evidence file.",
        ),
      );
      return;
    }
    setReplySubmitting(true);
    setReplyError("");
    try {
      await replyToClientDispute(replyTarget.id, trimmed, replyFiles);
      setReplyTarget(null);
      setReplyText("");
      setReplyFiles([]);
      setNoticeTone("success");
      setNotice(t("client.disputes.replySent", "Reply sent to the dispute."));
      setReloadKey((key) => key + 1);
    } catch (err) {
      setReplyError(errorText(err, t("client.disputes.replyError"), t));
    } finally {
      setReplySubmitting(false);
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
              const isActiveCase = ["open", "in_review"].includes(
                dispute.status,
              );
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
                          {Number(dispute.reopenCount || 0) > 0 && (
                            <Badge tone="slate">
                              {t("client.disputes.reopenedBadge", "Reopened")}
                            </Badge>
                          )}
                        </div>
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
                      {isActiveCase && dispute.responseDeadline && (
                        <div className="sm:col-span-2">
                          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {t(
                              "client.disputes.responseDeadline",
                              "Provider response deadline",
                            )}
                          </dt>
                          <dd className="mt-1 text-sm text-ink-700">
                            {formatDateTime(dispute.responseDeadline)}
                          </dd>
                        </div>
                      )}
                      {dispute.resolution &&
                        dispute.resolutionAmount !== null &&
                        dispute.resolutionAmount !== undefined && (
                          <div>
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                              {t("client.disputes.refundAmount", "Refund amount")}
                            </dt>
                            <dd className="mt-1 text-sm text-ink-700">
                              {Number(dispute.resolutionAmount).toFixed(2)} €
                            </dd>
                          </div>
                        )}
                    </dl>

                    <div className="border-t border-ink-100 bg-paper-subtle/60 px-5 py-4">
                      <div className="flex items-start gap-2">
                        <MessageSquare
                          size={17}
                          className="mt-0.5 shrink-0 text-ink-500"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {t("client.disputes.activity", "Case history")}
                          </p>
                          <div className="mt-2">
                            <DisputeThread dispute={dispute} />
                          </div>
                        </div>
                      </div>

                      {(isActiveCase || isOpen) && (
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {isActiveCase && (
                            <Button
                              variant="secondary"
                              icon={Reply}
                              onClick={() => openReply(dispute)}
                            >
                              {t(
                                "client.disputes.addReply",
                                "Add reply or evidence",
                              )}
                            </Button>
                          )}
                          {isOpen && (
                            confirmId === dispute.id ? (
                              <div className="w-full rounded-xl border border-rose-200 bg-white p-4">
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
                            )
                          )}
                          {dispute.status === "in_review" && (
                            <p className="text-xs leading-5 text-ink-500">
                              {t(
                                "client.disputes.inReviewLocked",
                                "An admin is reviewing this dispute. You can still add evidence, but the dispute can no longer be cancelled from here.",
                              )}
                            </p>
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

      <Modal
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        preventClose={replySubmitting}
        title={t("client.disputes.replyTitle", "Add information to this dispute")}
        subtitle={
          replyTarget
            ? `${disputeReasonLabel(replyTarget.reason, t)} · #${replyTarget.orderId}`
            : undefined
        }
        width={520}
      >
        {replyError && (
          <div
            role="alert"
            className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
          >
            {replyError}
          </div>
        )}
        <label
          htmlFor="client-dispute-reply"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
        >
          {t("client.disputes.replyLabel", "Your reply")}
        </label>
        <textarea
          id="client-dispute-reply"
          rows={5}
          maxLength={MAX_REPLY_TEXT}
          value={replyText}
          onChange={(event) => setReplyText(event.target.value)}
          placeholder={t(
            "client.disputes.replyPlaceholder",
            "Add facts, dates or a response to the provider…",
          )}
          className="w-full rounded-xl border border-ink-300 bg-white p-3 text-sm text-ink-950 outline-none focus:border-solid focus:ring-2 focus:ring-solid/20"
        />
        <div className="mt-1 text-right text-xs text-ink-500">
          {replyText.length}/{MAX_REPLY_TEXT}
        </div>
        <div className="mt-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            {t("client.disputes.replyEvidence", "Evidence (optional)")}
          </div>
          <p className="mt-1 text-xs text-ink-500">
            {t(
              "client.disputes.replyEvidenceHint",
              "PDF, JPG, PNG or WebP, up to 5 MB each. Five files per submission; ten attachments per dispute in total.",
            )}
          </p>
          <input
            ref={replyFileInputRef}
            type="file"
            multiple
            hidden
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            onChange={pickReplyFiles}
            data-testid="client-dispute-reply-files"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => replyFileInputRef.current?.click()}
              disabled={replySubmitting}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-ink-300 bg-white px-3 py-2 text-xs font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
            >
              <Paperclip size={14} aria-hidden="true" />
              {t("client.disputes.attach", "Attach evidence")}
            </button>
            {replyFiles.map((file, index) => (
              <span
                key={`${file.name}-${file.size}-${file.lastModified}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50 py-1 pl-2 pr-1 text-xs text-ink-600"
              >
                <FileText size={12} className="shrink-0" aria-hidden="true" />
                <span className="max-w-[140px] truncate">{file.name}</span>
                <span className="shrink-0">{formatBytes(file.size)}</span>
                <button
                  type="button"
                  onClick={() =>
                    setReplyFiles((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                  aria-label={t("client.disputes.removeFile", "Remove {name}", {
                    name: file.name,
                  })}
                  className="inline-flex h-5 w-5 items-center justify-center rounded border-0 bg-transparent p-0 text-ink-500 hover:text-ink-900"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setReplyTarget(null)}>
            {t("common.cancel")}
          </Button>
          <Button loading={replySubmitting} onClick={submitReply} icon={CheckCircle2}>
            {t("client.disputes.sendReply", "Send reply")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
