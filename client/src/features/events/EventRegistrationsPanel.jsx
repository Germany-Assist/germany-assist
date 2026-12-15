import React, { useCallback, useEffect, useState } from "react";
import { Download, Search, Users } from "lucide-react";
import {
  exportEventRegistrations,
  getEventRegistrations,
  updateEventRegistration,
} from "../../api/providerPortalApi";
import { useT } from "../../i18n";
import {
  Badge,
  Button,
  ErrorBox,
  Pagination,
  errorText,
  formatDate,
} from "../updatedDashboard/ui";

const STATUS_FILTERS = ["all", "confirmed", "cancelled"];

export default function EventRegistrationsPanel({
  scope = "provider",
  eventId,
  onChanged,
  namespace = "provider",
}) {
  const t = useT();
  const keyPrefix = namespace === "admin" ? "admin" : "provider";
  const tr = useCallback(
    (key, fallback, vars) =>
      t(`${keyPrefix}.events.registrations.${key}`, fallback, vars),
    [keyPrefix, t],
  );
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [confirmId, setConfirmId] = useState("");
  const [workingId, setWorkingId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (targetPage = 1) => {
      if (!eventId) return;
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 10 };
        if (debouncedSearch) params.search = debouncedSearch;
        if (status !== "all") params.status = status;
        const data = await getEventRegistrations(scope, eventId, params);
        setRows(Array.isArray(data?.data) ? data.data : []);
        setMeta(
          data?.meta || {
            page: targetPage,
            totalPages: 1,
            total: Array.isArray(data?.data) ? data.data.length : 0,
          },
        );
      } catch (err) {
        setRows([]);
        setError(errorText(err, t));
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, eventId, scope, status, t],
  );

  useEffect(() => {
    if (eventId) load(page);
  }, [eventId, load, page]);

  const cancelRegistration = async (registrationId) => {
    setWorkingId(registrationId);
    setError("");
    setNotice("");
    try {
      await updateEventRegistration(scope, eventId, registrationId, "cancel");
      setConfirmId("");
      setNotice(tr("cancelledNotice", "Registration cancelled and the seat is free again."));
      await load(page);
      onChanged?.();
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setWorkingId("");
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setError("");
    setNotice("");
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (status !== "all") params.status = status;
      const csv = await exportEventRegistrations(scope, eventId, params);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `event-${eventId}-registrations.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice(tr("exported", "Registrations exported as CSV."));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setExporting(false);
    }
  };

  return (
    <section
      aria-labelledby={`event-registrations-${eventId}`}
      style={{
        marginTop: "18px",
        borderTop: "1px solid rgb(var(--ink-900) / 0.10)",
        paddingTop: "14px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <h3
          id={`event-registrations-${eventId}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            margin: 0,
            fontSize: "13.5px",
            fontWeight: 700,
          }}
        >
          <Users size={15} aria-hidden="true" />
          {tr("title", "Registrations")}
          <span style={{ fontSize: "11.5px", fontWeight: 500, color: "rgb(var(--ink-500))" }}>
            {meta.total || 0}
          </span>
        </h3>
        <Button
          variant="secondary"
          icon={Download}
          loading={exporting}
          disabled={meta.total === 0 || loading}
          onClick={exportCsv}
        >
          {tr("exportCsv", "Export CSV")}
        </Button>
      </div>

      <div style={{ marginTop: "10px", display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
        <div style={{ position: "relative", flex: "1 1 200px", minWidth: "180px" }}>
          <label htmlFor={`registrations-search-${eventId}`} className="sr-only">
            {tr("searchLabel", "Search registrations")}
          </label>
          <Search
            size={14}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "rgb(var(--ink-400))",
            }}
          />
          <input
            id={`registrations-search-${eventId}`}
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={tr("searchPlaceholder", "Search name, email or profession")}
            className="ga-input"
            style={{ paddingLeft: "30px", minHeight: "40px" }}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
          {STATUS_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={status === item}
              onClick={() => {
                setStatus(item);
                setPage(1);
              }}
              className={`ga-tab ${status === item ? "active" : ""}`}
            >
              {item === "all"
                ? tr("statusAll", "All")
                : item === "confirmed"
                  ? tr("statusConfirmed", "Confirmed")
                  : tr("statusCancelled", "Cancelled")}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <p role="status" style={{ margin: "8px 0 0", fontSize: "12px", color: "rgb(var(--c-emerald-600))" }}>
          {notice}
        </p>
      )}
      {error && (
        <div role="alert" style={{ marginTop: "8px" }}>
          <ErrorBox>{error}</ErrorBox>
        </div>
      )}

      {loading ? (
        <p role="status" style={{ margin: "10px 0 0", fontSize: "12px", color: "rgb(var(--ink-500))" }}>
          {tr("loading", "Loading registrations…")}
        </p>
      ) : rows.length === 0 && !error ? (
        <p style={{ margin: "10px 0 0", fontSize: "12px", color: "rgb(var(--ink-500))" }}>
          {tr("empty", "No registrations yet.")}
        </p>
      ) : (
        <div style={{ marginTop: "10px", maxHeight: "240px", overflowY: "auto", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ textAlign: "left", color: "rgb(var(--ink-500))" }}>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colName", "Name")}</th>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colEmail", "Email")}</th>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colProfession", "Profession")}</th>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colRegistered", "Registered")}</th>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colStatus", "Status")}</th>
                <th style={{ padding: "6px 8px", fontWeight: 600 }}>{tr("colAction", "Action")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} style={{ borderTop: "1px solid rgb(var(--ink-900) / 0.06)" }}>
                  <td style={{ padding: "7px 8px", fontWeight: 600 }}>{row.name}</td>
                  <td style={{ padding: "7px 8px", wordBreak: "break-all" }}>{row.email}</td>
                  <td style={{ padding: "7px 8px" }}>{row.profession || "—"}</td>
                  <td style={{ padding: "7px 8px", whiteSpace: "nowrap" }}>{formatDate(row.createdAt)}</td>
                  <td style={{ padding: "7px 8px" }}>
                    <Badge tone={row.status === "cancelled" ? "red" : "green"}>
                      {row.status === "cancelled"
                        ? tr("statusCancelled", "Cancelled")
                        : tr("statusConfirmed", "Confirmed")}
                    </Badge>
                  </td>
                  <td style={{ padding: "7px 8px" }}>
                    {row.status === "confirmed" ? (
                      confirmId === row.id ? (
                        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            disabled={workingId === row.id}
                            onClick={() => cancelRegistration(row.id)}
                            className="ga-btn ga-btn-danger"
                            style={{ minHeight: "32px", padding: "4px 9px", fontSize: "11px" }}
                          >
                            {workingId === row.id
                              ? tr("cancelling", "Cancelling…")
                              : tr("confirmCancel", "Confirm cancel")}
                          </button>
                          <button
                            type="button"
                            disabled={workingId === row.id}
                            onClick={() => setConfirmId("")}
                            className="ga-btn ga-btn-secondary"
                            style={{ minHeight: "32px", padding: "4px 9px", fontSize: "11px" }}
                          >
                            {tr("keep", "Keep")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(row.id)}
                          className="ga-btn ga-btn-ghost"
                          style={{ minHeight: "32px", padding: "4px 9px", fontSize: "11px" }}
                        >
                          {tr("cancelRegistration", "Cancel registration")}
                        </button>
                      )
                    ) : (
                      <span style={{ color: "rgb(var(--ink-500))" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={meta.page || page}
            pages={meta.totalPages || 1}
            loading={loading}
            onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
            onNext={() => setPage((meta.page || page) + 1)}
            style={{ marginTop: "6px", borderTop: "1px solid rgb(var(--ink-900) / 0.08)" }}
          />
        </div>
      )}
    </section>
  );
}
