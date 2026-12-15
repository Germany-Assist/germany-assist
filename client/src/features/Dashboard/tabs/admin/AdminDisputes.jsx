import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Scale, ShieldCheck } from "lucide-react";
import {
  getAdminDisputes,
  markAdminDisputeInReview,
  resolveAdminDispute,
} from "../../../../api/adminApis";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DisputeResponseAttachments,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  Textarea,
  disputeReasonLabel,
  formatDateTime,
  resolutionLabel,
} from "../../../Dashboard/clientUi";
import { Modal, useSnack } from "../../../updatedDashboard/ui";

const TABS = ["all", "open", "in_review", "resolved"];

export default function AdminDisputes() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);
  const [resolution, setResolution] = useState("buyer_won");
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminDisputes({
        page,
        limit: 20,
        ...(tab !== "all" ? { status: tab } : {}),
      });
      setRows(data?.data || []);
      setMeta(data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err?.response?.data?.message || t("admin.common.couldNotLoad"));
    } finally {
      setLoading(false);
    }
  }, [page, tab, t]);

  useEffect(() => {
    load();
  }, [load]);

  const markInReview = async (row) => {
    setWorking(true);
    try {
      await markAdminDisputeInReview(row.id);
      showSnack(t("admin.disputes.reviewing"));
      await load();
    } catch (err) {
      showSnack(err?.response?.data?.message || t("admin.disputes.actionError"), "error");
    } finally {
      setWorking(false);
    }
  };

  const resolve = async () => {
    if (!target) return;
    setWorking(true);
    try {
      const result = await resolveAdminDispute(target.id, {
        resolution,
        note: note.trim() || undefined,
      });
      const warning = result?.releaseError;
      if (warning) {
        showSnack(
          t("admin.disputes.resolvedWithWarning", { warning }),
          "error",
        );
      } else if (result?.refundId) {
        showSnack(t("admin.disputes.refundCreated", { id: result.refundId }));
      } else {
        showSnack(t("admin.disputes.resolved"));
      }
      setTarget(null);
      setNote("");
      await load();
    } catch (err) {
      showSnack(err?.response?.data?.message || t("admin.disputes.actionError"), "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-5">
      {snack}
      <PageHeader
        title={t("admin.disputes.title")}
        description={t("admin.disputes.subtitle")}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((value) => (
          <Button
            key={value}
            variant={tab === value ? "primary" : "secondary"}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
          >
            {t(`admin.disputes.tab.${value}`)}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <LoadingState label={t("provider.disputes.loading")} rows={3} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={t("admin.disputes.empty")}
            description={t("admin.disputes.emptyHint")}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id}>
              <CardHeader
                title={disputeReasonLabel(row.reason, t)}
                description={t("admin.disputes.orderLine", {
                  order: row.orderId,
                  date: formatDateTime(row.createdAt),
                })}
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={row.status} />
                    {row.resolution && (
                      <Badge tone="indigo">{resolutionLabel(row.resolution, t)}</Badge>
                    )}
                  </div>
                }
              />
              <div className="space-y-3 p-5">
                <p className="whitespace-pre-line text-sm leading-6 text-ink-700">
                  {row.description || t("provider.disputes.noDescription")}
                </p>
                {(row.providerResponse ||
                  (row.providerResponseAttachments || []).length > 0) && (
                  <div className="rounded-xl border border-ink-200 bg-ink-50 p-3 text-sm text-ink-700">
                    <strong>{t("admin.disputes.providerResponse")}:</strong>{" "}
                    {row.providerResponse}
                    <DisputeResponseAttachments
                      attachments={row.providerResponseAttachments}
                    />
                  </div>
                )}
                {row.resolutionNote && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <strong>{t("admin.disputes.note")}:</strong> {row.resolutionNote}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {row.status === "open" && (
                    <Button
                      variant="secondary"
                      icon={Scale}
                      loading={working}
                      onClick={() => markInReview(row)}
                    >
                      {t("admin.disputes.markInReview")}
                    </Button>
                  )}
                  {row.status !== "resolved" && (
                    <Button
                      icon={CheckCircle2}
                      onClick={() => {
                        setTarget(row);
                        setResolution(
                          row.refundable === false
                            ? row.orderStatus === "pending_completion"
                              ? "provider_won"
                              : "cancelled"
                            : "buyer_won",
                        );
                        setNote(row.resolutionNote || "");
                      }}
                    >
                      {t("admin.disputes.resolve")}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onChange={setPage}
      />

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={t("admin.disputes.resolveTitle")}
        subtitle={
          target
            ? `${disputeReasonLabel(target.reason, t)} · #${target.orderId}`
            : undefined
        }
        width={520}
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle size={16} className="mr-1 inline" aria-hidden="true" />
            {t("admin.disputes.resolveWarning")}
          </div>
          <Field label={t("admin.disputes.resolution")} required>
            <Select
              value={resolution}
              onChange={(event) => setResolution(event.target.value)}
            >
              <option
                value="buyer_won"
                disabled={target?.refundable === false}
              >
                {t("admin.disputes.buyerWon")}
              </option>
              <option
                value="provider_won"
                disabled={target?.orderStatus !== "pending_completion"}
              >
                {t("admin.disputes.providerWon")}
              </option>
              <option value="cancelled">{t("admin.disputes.cancelled")}</option>
            </Select>
          </Field>
          {target?.orderStatus && target.orderStatus !== "pending_completion" && (
            <p className="text-xs text-amber-800">
              {t("admin.disputes.providerWonNeedsDelivery")}
            </p>
          )}
          {target?.orderStatus === "refunded" && (
            <p className="text-xs text-amber-800">
              {t("admin.disputes.refundedOrderHint")}
            </p>
          )}
          {target?.refundable === false && target?.orderStatus !== "refunded" && (
            <p className="text-xs text-amber-800">
              {t("admin.disputes.notRefundableHint")}
            </p>
          )}
          <Field label={t("admin.disputes.note")}>
            <Textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("admin.disputes.notePlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button loading={working} onClick={resolve}>
              {t("admin.disputes.confirmResolve")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
