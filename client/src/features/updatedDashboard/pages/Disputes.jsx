import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  RefreshCw,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { getProviderDisputes } from "../../../api/providerPortalApi";
import { serviceProviderGetAllOrders } from "../../../api/serviceProviderApis";
import { api } from "../../../api/client";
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
  formatDateTime,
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
];

function statusKey(status) {
  return STATUS[status]?.labelKey || status || "provider.status.unknown";
}

export default function Disputes() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [disputes, setDisputes] = useState([]);
  const [ordersById, setOrdersById] = useState({});
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);
  const [response, setResponse] = useState("");
  const [responseError, setResponseError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [disputeData, orderData] = await Promise.all([
        getProviderDisputes({ limit: 100 }),
        serviceProviderGetAllOrders({ page: 1, limit: 100 }).catch(() => ({ data: [] })),
      ]);
      setDisputes(Array.isArray(disputeData?.data) ? disputeData.data : []);
      const map = {};
      (orderData?.data || []).forEach((order) => {
        map[String(order.orderId)] = order;
      });
      setOrdersById(map);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (tab === "all" ? disputes : disputes.filter((item) => item.status === tab)),
    [disputes, tab],
  );

  const counts = useMemo(
    () => ({
      all: disputes.length,
      open: disputes.filter((item) => item.status === "open").length,
      in_review: disputes.filter((item) => item.status === "in_review").length,
      resolved: disputes.filter((item) => item.status === "resolved").length,
    }),
    [disputes],
  );

  const openResponse = (dispute) => {
    setTarget(dispute);
    setResponse(dispute.providerResponse || "");
    setResponseError("");
  };

  const submitResponse = async () => {
    if (!target) return;
    const trimmed = response.trim();
    if (trimmed.length < 2) {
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
      await api.post(`/dispute/provider/response/${target.id}`, { response: trimmed });
      showSnack(t("provider.disputes.responseSent"));
      setTarget(null);
      setResponse("");
      await load();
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
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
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
        onChange={setTab}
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
        <div style={{ display: "grid", gap: "10px" }}>
          {filtered.map((dispute) => {
            const order = ordersById[String(dispute.orderId)];
            return (
              <Card key={dispute.id} style={{ padding: "14px 16px" }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "9px",
                      background: "rgba(220,38,38,0.08)",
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
                      <Badge tone={STATUS[dispute.status]?.tone || "gray"}>
                        {t(statusKey(dispute.status))}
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
                          to={`/updated-dashboard/orders/${dispute.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{dispute.orderId}
                        </Link>
                      </div>
                      <div>
                        {t("provider.disputes.clientLabel")}{" "}
                        {order?.client?.name ? (
                          <span style={{ color: C.text }}>
                            {order.client.name}
                            {order.client.email ? ` · ${order.client.email}` : ""}
                          </span>
                        ) : (
                          t("provider.disputes.clientUnavailable")
                        )}
                      </div>
                      {order?.serviceTitle && (
                        <div>
                          {t("provider.disputes.serviceLabel")} {order.serviceTitle}
                        </div>
                      )}
                      {dispute.resolution && (
                        <div>
                          {t("provider.disputes.resolutionLabel")}{" "}
                          <span style={{ color: C.text }}>{dispute.resolution}</span>
                        </div>
                      )}
                    </div>

                    {dispute.providerResponse && (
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
                        <strong>{t("provider.disputes.yourResponse")}</strong> {dispute.providerResponse}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <Link to={`/updated-dashboard/orders/${dispute.orderId}`}>
                      <Button
                        variant="secondary"
                        icon={ExternalLink}
                        style={{ padding: "6px 10px", fontSize: "11px" }}
                      >
                        {t("provider.disputes.orderButton")}
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      icon={MessageSquare}
                      onClick={() => openResponse(dispute)}
                      style={{ padding: "6px 10px", fontSize: "11px" }}
                    >
                      {dispute.providerResponse
                        ? t("provider.disputes.updateResponse")
                        : t("provider.disputes.respond")}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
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
