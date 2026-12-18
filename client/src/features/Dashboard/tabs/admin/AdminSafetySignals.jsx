import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  getSafetySignals,
  updateSafetySignalStatus,
} from "../../../../api/adminSafetyApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  formatDateTime,
} from "../../../Dashboard/clientUi";
import { useSnack } from "../../../updatedDashboard/ui";
import {
  SEVERITY_TONES,
  SIGNAL_TYPE_ICONS,
  STATUS_TONES,
  ScoreMeter,
  severityKey,
  signalTypeKey,
  statusKey,
} from "./adminSafetyShared";

const SIGNAL_TYPES = [
  "contact_share",
  "payment_steering",
  "cancellation_after_chat",
  "review_burst",
  "velocity_anomaly",
  "multi_account",
  "chargeback_spike",
  "self_dealing",
];
const SEVERITIES = ["low", "medium", "high", "critical"];
const STATUSES = ["open", "reviewing", "dismissed", "confirmed", "escalated"];

/**
 * Tab 1 (ADR 0013): real-time feed of detected signals, filterable by type,
 * severity and status, with quick triage actions.
 */
export default function AdminSafetySignals() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [signalType, setSignalType] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSafetySignals({
        page,
        limit: 20,
        ...(signalType ? { signalType } : {}),
        ...(severity ? { severity } : {}),
        ...(status ? { status } : {}),
      });
      setRows(data?.data || []);
      setMeta(data?.meta || { page, totalPages: 1, total: 0 });
    } catch (err) {
      setError(
        err?.response?.data?.message || t("admin.common.couldNotLoad"),
      );
    } finally {
      setLoading(false);
    }
  }, [page, signalType, severity, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  const setSignalStatus = async (row, nextStatus) => {
    setWorkingId(row.id);
    try {
      await updateSafetySignalStatus(row.id, nextStatus);
      showSnack(t("admin.safety.signals.statusUpdated"));
      // Refresh the sidebar unread badge.
      window.dispatchEvent(new Event("ga:safety-updated"));
      await load();
    } catch (err) {
      showSnack(
        err?.response?.data?.message || t("admin.safety.signals.actionError"),
        "error",
      );
    } finally {
      setWorkingId(null);
    }
  };

  const resetFilters = () => {
    setSignalType("");
    setSeverity("");
    setStatus("");
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title={t("admin.safety.signals.title")}
        description={t("admin.safety.signals.subtitle")}
        actions={
          <Button variant="secondary" onClick={load} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("admin.common.refresh")}
          </Button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[160px] flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-600">
              {t("admin.safety.signals.filterType")}
            </span>
            <Select
              value={signalType}
              onChange={(event) => {
                setSignalType(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("admin.status.all")}</option>
              {SIGNAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(signalTypeKey(type))}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex min-w-[140px] flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-600">
              {t("admin.safety.signals.filterSeverity")}
            </span>
            <Select
              value={severity}
              onChange={(event) => {
                setSeverity(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("admin.status.all")}</option>
              {SEVERITIES.map((value) => (
                <option key={value} value={value}>
                  {t(severityKey(value))}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex min-w-[140px] flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-600">
              {t("admin.safety.signals.filterStatus")}
            </span>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("admin.status.all")}</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(statusKey(value))}
                </option>
              ))}
            </Select>
          </label>
          {(signalType || severity || status) && (
            <Button variant="ghost" onClick={resetFilters}>
              {t("admin.safety.signals.clearFilters")}
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <LoadingState label={t("admin.safety.common.loading")} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title={t("admin.safety.signals.emptyTitle")}
          description={t("admin.safety.signals.emptyDescription")}
        />
      ) : (
        <Card>
          <ul className="divide-y divide-paper-line">
            {rows.map((row) => {
              const Icon = SIGNAL_TYPE_ICONS[row.signalType] || ShieldAlert;
              const busy = workingId === row.id;
              return (
                <li key={row.id} className="px-5 py-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper-line bg-paper-subtle text-ink-700">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-ink-950">
                            {t(signalTypeKey(row.signalType))}
                          </p>
                          <Badge tone={SEVERITY_TONES[row.severity] || "slate"}>
                            {t(severityKey(row.severity))}
                          </Badge>
                          <Badge tone={STATUS_TONES[row.status] || "slate"}>
                            {t(statusKey(row.status))}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[12.5px] text-ink-500">
                          {t("admin.safety.signals.entityLine", {
                            entityType: row.entityType,
                            entityId: row.entityId,
                          })}
                          {" · "}
                          {formatDateTime(row.createdAt)}
                        </p>
                        {row.metadata?.kind && (
                          <p className="mt-0.5 text-[12px] text-ink-500">
                            {t("admin.safety.signals.kindLine", {
                              kind: row.metadata.kind,
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                      <ScoreMeter
                        score={row.score}
                        label={t("admin.safety.common.riskScore")}
                      />
                      <div className="flex flex-wrap gap-2">
                        {row.status === "open" && (
                          <Button
                            variant="secondary"
                            disabled={busy}
                            onClick={() => setSignalStatus(row, "reviewing")}
                          >
                            <Eye size={14} aria-hidden="true" />
                            {t("admin.safety.actions.review")}
                          </Button>
                        )}
                        {["open", "reviewing"].includes(row.status) && (
                          <>
                            <Button
                              variant="secondary"
                              disabled={busy}
                              onClick={() => setSignalStatus(row, "confirmed")}
                            >
                              <CheckCircle2 size={14} aria-hidden="true" />
                              {t("admin.safety.actions.confirm")}
                            </Button>
                            <Button
                              variant="secondary"
                              disabled={busy}
                              onClick={() => setSignalStatus(row, "escalated")}
                            >
                              <ShieldAlert size={14} aria-hidden="true" />
                              {t("admin.safety.actions.escalate")}
                            </Button>
                            <Button
                              variant="ghost"
                              disabled={busy}
                              onClick={() => setSignalStatus(row, "dismissed")}
                            >
                              <XCircle size={14} aria-hidden="true" />
                              {t("admin.safety.actions.dismiss")}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {meta.totalPages > 1 && (
        <div className="mt-4">
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onChange={setPage}
            label={t("admin.safety.signals.paginationLabel")}
          />
        </div>
      )}
      {snack}
    </div>
  );
}
