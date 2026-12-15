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
import { serviceProviderGetAllOrders } from "../../../api/serviceProviderApis";
import { useT } from "../../../i18n";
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
  return STATUS[status]?.labelKey || status || "provider.status.unknown";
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

function ResponseAttachments({ attachments, t }) {
  const list = Array.isArray(attachments) ? attachments : [];
  if (list.length === 0) return null;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        marginTop: "8px",
      }}
    >
      {list.map((attachment) => {
        const key = attachment.id || attachment.key || attachment.name;
        const label =
          attachment.name || t("provider.disputes.attachmentFallback");
        const isImage =
          attachment.mediaType === "image" && Boolean(attachment.url);
        if (isImage) {
          return (
            <a
              key={key}
              href={attachment.url}
              target="_blank"
              rel="noreferrer noopener"
              title={label}
              style={{ display: "block" }}
            >
              <img
                src={attachment.url}
                alt={label}
                style={{
                  width: "76px",
                  height: "76px",
                  objectFit: "cover",
                  borderRadius: "7px",
                  border: `1px solid ${C.border}`,
                }}
              />
            </a>
          );
        }
        return (
          <a
            key={key}
            href={attachment.url || undefined}
            target="_blank"
            rel="noreferrer noopener"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              maxWidth: "100%",
              padding: "5px 8px",
              borderRadius: "7px",
              background: C.light,
              border: `1px solid ${C.border}`,
              fontSize: "10.5px",
              color: C.muted,
              textDecoration: "none",
            }}
          >
            <FileText size={12} style={{ flexShrink: 0 }} />
            <span
              style={{
                maxWidth: "180px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {label}
            </span>
            {attachment.size ? (
              <span style={{ flexShrink: 0 }}>
                {formatBytes(attachment.size)}
              </span>
            ) : null}
          </a>
        );
      })}
    </div>
  );
}

export default function Disputes() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [disputes, setDisputes] = useState([]);
  const [ordersById, setOrdersById] = useState({});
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
        const [disputeData, orderData] = await Promise.all([
          getProviderDisputes(params),
          serviceProviderGetAllOrders({ page: 1, limit: 100 }).catch(() => ({
            data: [],
          })),
        ]);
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
        const map = {};
        (orderData?.data || []).forEach((order) => {
          map[String(order.orderId)] = order;
        });
        setOrdersById(map);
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
    if (trimmed.length > 500) {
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
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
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
            const order = ordersById[String(dispute.orderId)];
            const client = order?.client || dispute.client || null;
            const serviceTitle = order?.serviceTitle || dispute.serviceTitle;
            const displayStatus = disputeStatus(dispute);
            return (
              <Card key={dispute.id} style={{ padding: "14px 16px" }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "9px",
                      background: "rgb(var(--c-red-600) / 0.08)",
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
                        {dispute.reason || t("provider.disputes.fallback")}
                      </span>
                      <Badge tone={STATUS[displayStatus]?.tone || "gray"}>
                        {t(statusKey(displayStatus))}
                      </Badge>
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>
                      {t("provider.disputes.opened", {
                        date: formatDateTime(dispute.createdAt),
                      })}
                      {dispute.resolvedAt
                        ? t("provider.disputes.resolvedSuffix", {
                            date: formatDateTime(dispute.resolvedAt),
                          })
                        : ""}
                    </div>
                    <div style={{ fontSize: "12.5px", color: C.text, lineHeight: 1.6, marginTop: "8px", whiteSpace: "pre-wrap" }}>
                      {dispute.description || t("provider.disputes.noDescription")}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: "4px",
                        marginTop: "10px",
                        fontSize: "11.5px",
                        color: C.muted,
                      }}
                    >
                      <div>
                        {t("provider.disputes.orderLabel")}{" "}
                        <Link
                          to={`/dashboard/orders/${dispute.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{dispute.orderId}
                        </Link>
                      </div>
                      <div>
                        {t("provider.disputes.clientLabel")}{" "}
                        {client?.name ? (
                          <span style={{ color: C.text }}>
                            {client.name}
                            {client.email ? ` · ${client.email}` : ""}
                          </span>
                        ) : (
                          t("provider.disputes.clientUnavailable")
                        )}
                      </div>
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
                      {dispute.resolutionNote && (
                        <div>
                          <span style={{ color: C.text }}>
                            {dispute.resolutionNote}
                          </span>
                        </div>
                      )}
                    </div>

                    {dispute.providerResponse ||
                    (dispute.providerResponseAttachments || []).length > 0 ? (
                      <div
                        style={{
                          marginTop: "10px",
                          background: C.light,
                          border: `1px solid ${C.border}`,
                          borderRadius: "8px",
                          padding: "9px 11px",
                          fontSize: "11.5px",
                          color: C.text,
                          lineHeight: 1.55,
                        }}
                      >
                        <strong>{t("provider.disputes.yourResponse")}</strong>{" "}
                        {dispute.providerResponse}
                        <ResponseAttachments
                          attachments={dispute.providerResponseAttachments}
                          t={t}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <Link to={`/dashboard/orders/${dispute.orderId}`}>
                      <Button
                        variant="secondary"
                        icon={ExternalLink}
                        style={{ padding: "6px 10px", fontSize: "11px" }}
                      >
                        {t("provider.disputes.orderButton")}
                      </Button>
                    </Link>
                    {!["resolved", "cancelled"].includes(displayStatus) && (
                      <Button
                        variant="primary"
                        icon={MessageSquare}
                        onClick={() => openResponse(dispute)}
                        style={{ padding: "6px 10px", fontSize: "11px" }}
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
          style={{ marginTop: "10px", border: `1px solid ${C.border}`, borderRadius: "9px", background: "rgb(var(--paper))" }}
        />
        </>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={t("provider.disputes.respondTitle")}
        subtitle={
          target
            ? t("provider.disputes.respondSubtitle", {
                reason: target.reason || t("provider.disputes.fallback"),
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
            maxLength={500}
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            placeholder={t("provider.disputes.responsePlaceholder")}
          />
        </Field>
        <div style={{ fontSize: "11px", color: C.muted }}>
          {t("provider.disputes.charCount", { count: response.length })}
        </div>

        <div style={{ marginTop: "14px" }}>
          <div style={{ fontSize: "11.5px", fontWeight: 600, color: C.text }}>
            {t("provider.disputes.attachmentsLabel")}
          </div>
          <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>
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
              style={{ padding: "6px 10px", fontSize: "11px" }}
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
                  fontSize: "10.5px",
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
