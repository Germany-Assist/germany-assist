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
  useMediaQuery,
} from "../updatedDashboard/ui";

const STATUS_FILTERS = ["all", "confirmed", "cancelled"];

export default function EventRegistrationsPanel({
  scope = "provider",
  eventId,
  onChanged,
  onCountChange,
  namespace = "provider",
  eventStatus,
}) {
  const t = useT();
  const isDesktop = useMediaQuery("(min-width: 640px)");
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
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [working, setWorking] = useState(null);

  const restoreAllowed = !["cancelled", "archived"].includes(eventStatus);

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
        const nextRows = Array.isArray(data?.data) ? data.data : [];
        const nextMeta = data?.meta || {
          page: targetPage,
          totalPages: 1,
          total: nextRows.length,
        };
        setRows(nextRows);
        setMeta(nextMeta);
        onCountChange?.(Number(nextMeta.total ?? nextRows.length) || 0);
      } catch (err) {
        setRows([]);
        setError(errorText(err, t));
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, eventId, onCountChange, scope, status, t],
  );

  useEffect(() => {
    if (eventId) load(page);
  }, [eventId, load, page]);

  const cancelRegistration = async (registrationId) => {
    setWorking({ id: registrationId, action: "cancel" });
    setError("");
    setNotice("");
    try {
      await updateEventRegistration(scope, eventId, registrationId, "cancel");
      setConfirmTarget(null);
      setNotice(
        tr("cancelledNotice", "Registration cancelled and the seat is free again."),
      );
      await load(page);
      onChanged?.();
    } catch (err) {
      setConfirmTarget(null);
      setError(errorText(err, t));
    } finally {
      setWorking(null);
    }
  };

  const restoreRegistration = async (registrationId) => {
    setWorking({ id: registrationId, action: "restore" });
    setError("");
    setNotice("");
    try {
      await updateEventRegistration(scope, eventId, registrationId, "restore");
      setConfirmTarget(null);
      setNotice(
        tr(
          "restoredNotice",
          "Registration restored and the seat is reserved again.",
        ),
      );
      await load(page);
      onChanged?.();
    } catch (err) {
      setConfirmTarget(null);
      setError(errorText(err, t));
    } finally {
      setWorking(null);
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

  const confirmationText = (row) =>
    row.confirmationSentAt
      ? tr("confirmationSent", "Confirmation sent {date}", {
          date: formatDate(row.confirmationSentAt),
        })
      : tr("confirmationPending", "Confirmation pending");

  // Mail status line (ADR-DESIGN-EVENTS-02 D7.2): confirmation plus any
  // reminder flags the API returns — never invented client-side.
  const mailStatusText = (row) => {
    const parts = [confirmationText(row)];
    if (row.reminder24SentAt) {
      parts.push(
        tr("reminder24Sent", "Reminder 24h sent {date}", {
          date: formatDate(row.reminder24SentAt),
        }),
      );
    }
    if (row.reminder1SentAt) {
      parts.push(
        tr("reminder1Sent", "Reminder 1h sent {date}", {
          date: formatDate(row.reminder1SentAt),
        }),
      );
    }
    return parts.join(" · ");
  };

  const statusLabel = (row) =>
    row.status === "cancelled"
      ? tr("statusCancelled", "Cancelled")
      : tr("statusConfirmed", "Confirmed");

  const renderActions = (row, { stacked = false } = {}) => {
    const confirm =
      confirmTarget?.id === row.id ? confirmTarget : null;
    const rowWorking = working?.id === row.id;
    const fullWidth = stacked ? { width: "100%" } : undefined;

    if (row.status === "confirmed") {
      if (confirm?.action === "cancel") {
        return (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              ...(stacked
                ? { flexDirection: "column", alignItems: "stretch" }
                : {}),
            }}
          >
            <Button
              variant="danger"
              disabled={rowWorking}
              onClick={() => cancelRegistration(row.id)}
              style={fullWidth}
            >
              {rowWorking
                ? tr("cancelling", "Cancelling…")
                : tr("confirmCancel", "Confirm cancel")}
            </Button>
            <Button
              variant="secondary"
              disabled={rowWorking}
              onClick={() => setConfirmTarget(null)}
              style={fullWidth}
            >
              {tr("keep", "Keep")}
            </Button>
          </div>
        );
      }
      return (
        <Button
          variant="ghost"
          onClick={() => setConfirmTarget({ id: row.id, action: "cancel" })}
          style={fullWidth}
        >
          {tr("cancelRegistration", "Cancel registration")}
        </Button>
      );
    }

    if (row.status === "cancelled" && restoreAllowed) {
      if (confirm?.action === "restore") {
        return (
          <div
            style={{
              display: "grid",
              gap: "6px",
              maxWidth: stacked ? "100%" : "180px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: "12px",
                color: "rgb(var(--ink-700))",
                lineHeight: 1.45,
                whiteSpace: "normal",
              }}
            >
              {tr(
                "restoreConfirm",
                "Restore {name}'s seat? The seat is reserved again and capacity updates.",
                { name: row.name },
              )}
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "6px",
                ...(stacked
                  ? { flexDirection: "column", alignItems: "stretch" }
                  : {}),
              }}
            >
              <Button
                variant="primary"
                disabled={rowWorking}
                onClick={() => restoreRegistration(row.id)}
                style={fullWidth}
              >
                {rowWorking
                  ? tr("restoring", "Restoring…")
                  : tr("confirmRestore", "Confirm restore")}
              </Button>
              <Button
                variant="secondary"
                disabled={rowWorking}
                onClick={() => setConfirmTarget(null)}
                style={fullWidth}
              >
                {tr("keep", "Keep")}
              </Button>
            </div>
          </div>
        );
      }
      return (
        <Button
          variant="secondary"
          onClick={() => setConfirmTarget({ id: row.id, action: "restore" })}
          style={fullWidth}
        >
          {tr("restoreRegistration", "Restore registration")}
        </Button>
      );
    }

    return null;
  };

  return (
    <section
      aria-labelledby={`event-registrations-${eventId}`}
      style={{
        marginTop: "18px",
        borderTop: "1px solid rgb(var(--paper-line))",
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
          <span
            style={{
              fontSize: "12px",
              fontWeight: 500,
              color: "rgb(var(--ink-500))",
            }}
          >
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

      <div
        style={{
          marginTop: "10px",
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          alignItems: "center",
        }}
      >
        <div
          style={{
            position: "relative",
            flex: "1 1 200px",
            minWidth: 0,
            maxWidth: "100%",
          }}
        >
          <label
            htmlFor={`registrations-search-${eventId}`}
            className="sr-only"
          >
            {tr("searchLabel", "Search registrations")}
          </label>
          <Search
            size={14}
            aria-hidden="true"
            style={{
              position: "absolute",
              insetInlineStart: "10px",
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
            placeholder={tr(
              "searchPlaceholder",
              "Search name, email or profession",
            )}
            className="ga-input"
            style={{ paddingInlineStart: "30px" }}
          />
        </div>
        <div
          role="group"
          aria-label={tr("statusFilterLabel", "Filter by status")}
          style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}
        >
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
        <p
          role="status"
          aria-live="polite"
          style={{
            margin: "8px 0 0",
            fontSize: "12px",
            color: "rgb(var(--c-emerald-700))",
          }}
        >
          {notice}
        </p>
      )}
      {error && (
        <div style={{ marginTop: "8px" }}>
          <ErrorBox>{error}</ErrorBox>
        </div>
      )}

      {loading ? (
        <p
          role="status"
          style={{
            margin: "10px 0 0",
            fontSize: "12px",
            color: "rgb(var(--ink-500))",
          }}
        >
          {tr("loading", "Loading registrations…")}
        </p>
      ) : rows.length === 0 ? (
        error ? null : (
          <p
            style={{
              margin: "10px 0 0",
              fontSize: "12px",
              color: "rgb(var(--ink-500))",
            }}
          >
            {tr("empty", "No registrations yet.")}
          </p>
        )
      ) : (
        <>
          {isDesktop ? (
            <div style={{ marginTop: "10px" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "12px",
                }}
              >
                <caption className="sr-only">
                  {tr("tableCaption", "Event registrations")}
                </caption>
                <thead>
                  <tr
                    style={{
                      textAlign: "start",
                      color: "rgb(var(--ink-500))",
                    }}
                  >
                    {[
                      ["colName", "Name"],
                      ["colEmail", "Email"],
                      ["colProfession", "Profession"],
                      ["colRegistered", "Registered"],
                      ["colStatus", "Status"],
                      ["colAction", "Action"],
                    ].map(([key, fallback]) => (
                      <th
                        key={key}
                        scope="col"
                        style={{
                          padding: "6px 6px",
                          fontWeight: 600,
                          textAlign: "start",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {tr(key, fallback)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      style={{
                        borderTop: "1px solid rgb(var(--ink-200))",
                        height: "44px",
                      }}
                    >
                      <td
                        style={{
                          padding: "8px 6px",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.name}
                      </td>
                      <td
                        style={{
                          padding: "8px 6px",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {row.email}
                      </td>
                      <td style={{ padding: "8px 6px" }}>
                        {row.profession || "—"}
                      </td>
                      <td
                        style={{
                          padding: "8px 6px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <div>{formatDate(row.createdAt)}</div>
                        <div
                          style={{
                            marginTop: "2px",
                            fontSize: "11px",
                            color: "rgb(var(--ink-500))",
                            whiteSpace: "normal",
                          }}
                        >
                          {mailStatusText(row)}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "8px 6px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <Badge
                          tone={row.status === "cancelled" ? "red" : "green"}
                        >
                          {statusLabel(row)}
                        </Badge>
                      </td>
                      <td style={{ padding: "8px 6px" }}>
                        {renderActions(row)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <ul
              style={{
                listStyle: "none",
                margin: "10px 0 0",
                padding: 0,
                display: "grid",
                gap: "8px",
              }}
            >
              {rows.map((row) => {
                const actions = renderActions(row, { stacked: true });
                return (
                  <li
                    key={row.id}
                    style={{
                      border: "1px solid rgb(var(--paper-line))",
                      borderRadius: "10px",
                      padding: "10px 12px",
                      background: "rgb(var(--white))",
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "6px",
                      }}
                    >
                      <div
                        style={{
                          minWidth: 0,
                          fontWeight: 600,
                          fontSize: "13px",
                          color: "rgb(var(--ink-900))",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {row.name}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Badge
                          tone={row.status === "cancelled" ? "red" : "green"}
                        >
                          {statusLabel(row)}
                        </Badge>
                        <span
                          style={{
                            fontSize: "12px",
                            color: "rgb(var(--ink-500))",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatDate(row.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div
                      style={{
                        marginTop: "6px",
                        fontSize: "12px",
                        color: "rgb(var(--ink-700))",
                        wordBreak: "break-word",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {row.email}
                    </div>
                    <div
                      style={{
                        marginTop: "4px",
                        fontSize: "12px",
                        color: "rgb(var(--ink-500))",
                      }}
                    >
                      {row.profession || "—"}
                    </div>
                    <div
                      style={{
                        marginTop: "4px",
                        fontSize: "11px",
                        color: "rgb(var(--ink-500))",
                      }}
                    >
                      {mailStatusText(row)}
                    </div>
                    {actions && (
                      <div style={{ marginTop: "8px" }}>{actions}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination
            page={meta.page || page}
            pages={meta.totalPages || 1}
            loading={loading}
            onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
            onNext={() => setPage((meta.page || page) + 1)}
            style={{ marginTop: "10px" }}
          />
        </>
      )}
    </section>
  );
}
