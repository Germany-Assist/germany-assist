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
  open: { label: "Open", tone: "warn" },
  in_review: { label: "In review", tone: "blue" },
  resolved: { label: "Resolved", tone: "green" },
  cancelled: { label: "Cancelled", tone: "gray" },
};

const TABS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_review", label: "In review" },
  { value: "resolved", label: "Resolved" },
];

function statusMeta(status) {
  return STATUS[status] || { label: status || "Unknown", tone: "gray" };
}

export default function Disputes() {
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
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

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
      setResponseError("Write at least 2 characters for your response.");
      return;
    }
    if (trimmed.length > 500) {
      setResponseError("Responses are limited to 500 characters.");
      return;
    }
    setSubmitting(true);
    setResponseError("");
    try {
      await api.post(`/dispute/provider/response/${target.id}`, { response: trimmed });
      showSnack("Your response was sent to the dispute team.");
      setTarget(null);
      setResponse("");
      await load();
    } catch (err) {
      setResponseError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Disputes"
        subtitle="Real disputes opened against your orders. The dispute API does not expose a client name, so it is shown only when the related order is available."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Tabs
        items={TABS.map((item) => ({ ...item, count: counts[item.value] }))}
        value={tab}
        onChange={setTab}
      />

      {loading ? (
        <Loading label="Loading disputes…" />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title="No disputes in this view"
            text="If a client opens a dispute it will appear here with the real reason, description and order reference."
          />
        </Card>
      ) : (
        <div style={{ display: "grid", gap: "10px" }}>
          {filtered.map((dispute) => {
            const meta = statusMeta(dispute.status);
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
                        {dispute.reason || "Dispute"}
                      </span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>
                      Opened {formatDateTime(dispute.createdAt)}
                      {dispute.resolvedAt ? ` · Resolved ${formatDateTime(dispute.resolvedAt)}` : ""}
                    </div>
                    <div style={{ fontSize: "12.5px", color: C.text, lineHeight: 1.6, marginTop: "8px", whiteSpace: "pre-wrap" }}>
                      {dispute.description || "No description was provided."}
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
                        Order:{" "}
                        <Link
                          to={`/updated-dashboard/orders/${dispute.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{dispute.orderId}
                        </Link>
                      </div>
                      <div>
                        Client:{" "}
                        {order?.client?.name ? (
                          <span style={{ color: C.text }}>
                            {order.client.name}
                            {order.client.email ? ` · ${order.client.email}` : ""}
                          </span>
                        ) : (
                          "not exposed by the dispute endpoint"
                        )}
                      </div>
                      {order?.serviceTitle && <div>Service: {order.serviceTitle}</div>}
                      {dispute.resolution && (
                        <div>
                          Resolution: <span style={{ color: C.text }}>{dispute.resolution}</span>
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
                        <strong>Your response:</strong> {dispute.providerResponse}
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
                        Order
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      icon={MessageSquare}
                      onClick={() => openResponse(dispute)}
                      style={{ padding: "6px 10px", fontSize: "11px" }}
                    >
                      {dispute.providerResponse ? "Update response" : "Respond"}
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
        title="Respond to this dispute"
        subtitle={target ? `${target.reason || "Dispute"} · Order #${target.orderId}` : undefined}
        width={520}
      >
        <ErrorBox>{responseError}</ErrorBox>
        <Field
          label="Your response"
          required
          hint="Explain what happened and what you delivered. 2–500 characters."
        >
          <Textarea
            rows={5}
            maxLength={500}
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            placeholder="Describe your side of the order and any evidence you can share."
          />
        </Field>
        <div style={{ fontSize: "11px", color: C.muted }}>
          {response.length}/500 characters
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setTarget(null)}>
            Cancel
          </Button>
          <Button loading={submitting} onClick={submitResponse}>
            Send response
          </Button>
        </div>
      </Modal>
    </div>
  );
}
