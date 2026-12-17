import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  RefreshCw,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
  Paperclip,
  X,
  FileText,
} from "lucide-react";
import {
  getProviderDisputes,
  respondToDispute,
} from "../../../api/providerPortalApi";
import DisputeThread from "../../../components/ui/dashboard/DisputeThread";
import { useT } from "../../../i18n";
import {
  orderStatusLabel,
  orderStatusTone,
  providerBadgeTone,
} from "../../../utils/orderStatus";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Textarea,
  Field,
  Tabs,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  Pagination,
  formatDateTime,
  disputeResolutionLabel,
  disputeReasonLabel,
  money,
  useSnack,
  errorText,
  C,
} from "../ui";

const STATUS = {
  open: { labelKey: "provider.status.open", tone: "warn" },
  in_review: { labelKey: "provider.status.inReview", tone: "blue" },
  resolved: { labelKey: "provider.status.resolved", tone: "green" },
  cancelled: { labelKey: "provider.status.cancelled", tone: "gray" },
};

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "open", labelKey: "provider.status.open" },
  { value: "in_review", labelKey: "provider.status.inReview" },
  { value: "resolved", labelKey: "provider.status.resolved" },
  { value: "cancelled", labelKey: "provider.status.cancelled" },
];

const disputeStatus = (dispute) =>
  dispute?.status === "resolved" && dispute?.resolution === "cancelled"
    ? "cancelled"
    : dispute?.status;

function statusKey(status) {
  return STATUS[status]?.labelKey || "provider.status.unknown";
}

function orderStatusMeta(value, t) {
  const key = String(value || "").trim();
  if (!key) return null;
  return {
    label: orderStatusLabel(key, t),
    tone: providerBadgeTone(orderStatusTone(key)),
  };
}

const MAX_RESPONSE_FILES = 5;
const MAX_RESPONSE_FILE_BYTES = 5 * 1024 * 1024;

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Disputes() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [disputes, setDisputes] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: null,
  });
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);
  const [response, setResponse] = useState("");
  const [responseFiles, setResponseFiles] = useState([]);
  const [responseError, setResponseError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const responseFileInputRef = useRef(null);
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1, status = "all") => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 20 };
        if (status !== "all") params.status = status;
        const disputeData = await getProviderDisputes(params);
        if (requestId !== loadRequestRef.current) return;
        setDisputes(Array.isArray(disputeData?.data) ? disputeData.data : []);
        setMeta(
          disputeData?.meta || {
            page: targetPage,
            totalPages: 1,
            total: Array.isArray(disputeData?.data)
              ? disputeData.data.length
              : 0,
            counts: null,
          },
        );
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    load(page, tab);
  }, [load, page, tab]);

  const filtered = disputes;

  const counts = meta.counts || {
    all: disputes.length,
    open: disputes.filter((item) => item.status === "open").length,
    in_review: disputes.filter((item) => item.status === "in_review").length,
    resolved: disputes.filter(
      (item) =>
        item.status === "resolved" && item.resolution !== "cancelled",
    ).length,
    cancelled: disputes.filter(
      (item) =>
        item.status === "resolved" && item.resolution === "cancelled",
    ).length,
  };

  const openResponse = (dispute) => {
    setTarget(dispute);
    setResponse(dispute.providerResponse || "");
    setResponseFiles([]);
    setResponseError("");
  };

  const pickResponseFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;

    setResponseError("");
    setResponseFiles((current) => {
      const next = [...current];
      for (const file of picked) {
        if (next.length >= MAX_RESPONSE_FILES) {
          setResponseError(
            t("provider.disputes.tooManyFiles", { count: MAX_RESPONSE_FILES }),
          );
          break;
        }
        if (file.size > MAX_RESPONSE_FILE_BYTES) {
          setResponseError(
            t("provider.disputes.fileTooLarge", { name: file.name }),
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

  const removeResponseFile = (index) => {
    setResponseFiles((current) => current.filter((_, i) => i !== index));
    setResponseError("");
  };

  const submitResponse = async () => {
    if (!target) return;
    const trimmed = response.trim();
    if (trimmed.length < 2 && responseFiles.length === 0) {
      setResponseError(t("provider.disputes.responseMin"));
      return;
    }
    if (trimmed.length > 2000) {
      setResponseError(t("provider.disputes.responseMax"));
      return;
    }
    setSubmitting(true);
    setResponseError("");
    try {
      await respondToDispute(target.id, trimmed, responseFiles);
      showSnack(t("provider.disputes.responseSent"));
      setTarget(null);
      setResponse("");
      setResponseFiles([]);
      await load(page, tab);
    } catch (err) {
      setResponseError(errorText(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("provider.nav.disputes")}
        subtitle={t("provider.disputes.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={() => load(page, tab)}
          >
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Tabs
        items={TABS.map((item) => ({
          ...item,
          label: t(item.labelKey),
          count: counts[item.value],
        }))}
        value={tab}
        onChange={(nextTab) => {
          setTab(nextTab);
          setPage(1);
        }}
      />

      {loading ? (
        <Loading label={t("provider.disputes.loading")} />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title={t("provider.disputes.emptyTitle")}
            text={t("provider.disputes.emptyText")}
          />
        </Card>
      ) : (
        <>
        <div style={{ display: "grid", gap: "10px" }}>
          {filtered.map((dispute) => {
            const client = dispute.client || null;
            const hasClientDetails = Boolean(client?.name || client?.email);
            const serviceTitle = dispute.serviceTitle;
            const displayStatus = disputeStatus(dispute);
            const orderMeta = orderStatusMeta(dispute.orderStatus, t);
            const activeCase = ["open", "in_review"].includes(displayStatus);
            return (
              <Card key={dispute.id} style={{ padding: "14px 16px" }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "9px",
                      background: "rgb(var(--c-red-50))",
                      color: C.red,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <AlertTriangle size={16} />
                  </div>
                  <div style={{ flex: 1, minWidth: "220px" }}>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700 }}>
                        {disputeReasonLabel(dispute.reason, t) ||
                          t("provider.disputes.fallback")}
                      </span>
                      <Badge tone={STATUS[displayStatus]?.tone || "gray"}>
                        {t(statusKey(displayStatus))}
                      </Badge>
                      {Number(dispute.reopenCount || 0) > 0 && (
                        <Badge tone="gray">
                          {t("provider.disputes.reopenedBadge", "Reopened")}
                        </Badge>
                      )}
                    </div>
                    <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>
                      {t("provider.disputes.opened", {
                        date: formatDateTime(dispute.createdAt),
                      })}
                      {dispute.resolvedAt
                        ? t("provider.disputes.resolvedSuffix", {
                            date: formatDateTime(dispute.resolvedAt),
                          })
                        : ""}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: "4px",
                        marginTop: "10px",
                        fontSize: "12px",
                        color: C.muted,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "4px 6px",
                        }}
                      >
                        <span>{t("provider.disputes.orderLabel")}</span>
                        <Link
                          to={`/dashboard/orders/${dispute.orderId}`}
                          className="inline-flex min-h-11 items-center -my-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{dispute.orderId}
                        </Link>
                        {orderMeta && (
                          <Badge tone={orderMeta.tone}>
                            {orderMeta.label}
                          </Badge>
                        )}
                        {dispute.orderAmount !== null && dispute.orderAmount !== undefined && (
                          <bdi dir="ltr">
                            {money(dispute.orderAmount, dispute.currency || "EUR")}
                          </bdi>
                        )}
                      </div>
                      {hasClientDetails && (
                        <div>
                          {t("provider.disputes.clientLabel")}{" "}
                          <span style={{ color: C.text }}>
                            {client.name || ""}
                            {client.name && client.email ? " · " : ""}
                            {client.email ? <bdi dir="ltr">{client.email}</bdi> : ""}
                          </span>
                        </div>
                      )}
                      {serviceTitle && (
                        <div>
                          {t("provider.disputes.serviceLabel")} {serviceTitle}
                        </div>
                      )}
                      {dispute.resolution && (
                        <div>
                          {t("provider.disputes.resolutionLabel")}{" "}
                          <span style={{ color: C.text }}>
                            {disputeResolutionLabel(dispute.resolution, t)}
                          </span>
                        </div>
                      )}
                      {activeCase && dispute.responseDeadline && (
                        <div>
                          {t(
                            "provider.disputes.responseDeadline",
                            "Response deadline: {date}",
                            { date: formatDateTime(dispute.responseDeadline) },
                          )}
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: "10px" }}>
                      <DisputeThread dispute={dispute} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <Button to={`/dashboard/orders/${dispute.orderId}`}
                        variant="secondary"
                        icon={ExternalLink}
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                      >
                        {t("provider.disputes.orderButton")}
                      </Button>
                    {!["resolved", "cancelled"].includes(displayStatus) && (
                      <Button
                        variant="primary"
                        icon={MessageSquare}
                        onClick={() => openResponse(dispute)}
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                      >
                        {dispute.providerResponse ||
                        (dispute.providerResponseAttachments || []).length > 0
                          ? t("provider.disputes.updateResponse")
                          : t("provider.disputes.respond")}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        <Pagination
          page={meta.page || page}
          pages={meta.totalPages || 1}
          loading={loading}
          onPrevious={() =>
            setPage(Math.max((meta.page || page) - 1, 1))
          }
          onNext={() => setPage((meta.page || page) + 1)}
          style={{ marginTop: "10px", border: `1px solid ${C.border}`, borderRadius: "9px", background: C.white }}
        />
        </>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        preventClose={submitting}
        title={t("provider.disputes.respondTitle")}
        subtitle={
          target
            ? t("provider.disputes.respondSubtitle", {
                reason: disputeReasonLabel(target.reason, t) || t("provider.disputes.fallback"),
                orderId: target.orderId,
              })
            : undefined
        }
        width={520}
      >
        <ErrorBox>{responseError}</ErrorBox>
        <Field
          label={t("provider.disputes.responseLabel")}
          required
          hint={t("provider.disputes.responseHint")}
        >
          <Textarea
            rows={5}
            maxLength={2000}
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            placeholder={t("provider.disputes.responsePlaceholder")}
          />
        </Field>
        <div style={{ fontSize: "12px", color: C.muted }}>
          {t("provider.disputes.charCount", { count: response.length })}
        </div>

        <div style={{ marginTop: "14px" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: C.text }}>
            {t("provider.disputes.attachmentsLabel")}
          </div>
          <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>
            {t("provider.disputes.attachmentsHint", {
              count: MAX_RESPONSE_FILES,
            })}
          </div>
          <input
            ref={responseFileInputRef}
            type="file"
            multiple
            hidden
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            onChange={pickResponseFiles}
            data-testid="dispute-response-files"
          />
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              marginTop: "8px",
              alignItems: "center",
            }}
          >
            <Button
              variant="secondary"
              icon={Paperclip}
              onClick={() => responseFileInputRef.current?.click()}
              disabled={submitting}
              style={{ padding: "6px 10px", fontSize: "12px" }}
            >
              {t("provider.disputes.attach")}
            </Button>
            {responseFiles.map((file, index) => (
              <span
                key={`${file.name}-${file.size}-${file.lastModified}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  maxWidth: "100%",
                  padding: "4px 5px 4px 8px",
                  borderRadius: "7px",
                  background: C.light,
                  border: `1px solid ${C.border}`,
                  fontSize: "12px",
                  color: C.muted,
                }}
              >
                <FileText size={12} style={{ flexShrink: 0 }} />
                <span
                  style={{
                    maxWidth: "150px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {file.name}
                </span>
                <span style={{ flexShrink: 0 }}>
                  {formatBytes(file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => removeResponseFile(index)}
                  aria-label={t("provider.disputes.removeAttachment", {
                    name: file.name,
                  })}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "18px",
                    height: "18px",
                    border: "none",
                    borderRadius: "5px",
                    background: "transparent",
                    color: C.muted,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setTarget(null)}>
            {t("common.cancel")}
          </Button>
          <Button loading={submitting} onClick={submitResponse}>
            {t("provider.disputes.sendResponse")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
