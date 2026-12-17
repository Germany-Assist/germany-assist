import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Ban, ExternalLink, Save } from "lucide-react";
import {
  addAdminAccountDeletionNote,
  cancelAdminAccountDeletion,
  fetchAdminAccountDeletion,
} from "../../../../api/adminAccountDeletionApi";
import { useT } from "../../../../i18n";
import ModalPortal from "../../../../components/ui/ModalPortal";
import { useDialogA11y } from "../../../../components/ui/useDialogA11y";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  InlineNotice,
  LinkButton,
  LoadingState,
  PageHeader,
  StatusBadge,
  Textarea,
  errorText,
  formatDateTime,
  formatMoney,
  humanize,
  roleLabel,
} from "../../clientUi";

const STATUS_TONES = {
  scheduled: "amber",
  blocked: "red",
  completed: "green",
  cancelled: "slate",
};

const STATUS_KEYS = {
  scheduled: "admin.accountDeletions.status.scheduled",
  blocked: "admin.accountDeletions.status.blocked",
  completed: "admin.accountDeletions.status.completed",
  cancelled: "admin.accountDeletions.status.cancelled",
};

const REASON_KEYS = {
  no_longer_needed: "admin.accountDeletions.reason.noLongerNeeded",
  privacy_concern: "admin.accountDeletions.reason.privacyConcern",
  too_expensive: "admin.accountDeletions.reason.tooExpensive",
  switched_service: "admin.accountDeletions.reason.switchedService",
  other: "admin.accountDeletions.reason.other",
};

const ACTOR_KEYS = {
  admin: "admin.accountDeletions.actor.admin",
  super_admin: "admin.accountDeletions.actor.superAdmin",
  superAdmin: "admin.accountDeletions.actor.superAdmin",
  user: "admin.accountDeletions.actor.user",
  client: "admin.accountDeletions.actor.user",
  service_provider: "admin.accountDeletions.actor.provider",
  service_provider_root: "admin.accountDeletions.actor.provider",
  service_provider_rep: "admin.accountDeletions.actor.provider",
  system: "admin.accountDeletions.actor.system",
};

const WITHDRAWAL_STATUS_KEYS = {
  requested: "admin.accountDeletions.withdrawalStatus.requested",
  processing: "admin.accountDeletions.withdrawalStatus.processing",
  paid: "admin.accountDeletions.withdrawalStatus.paid",
  failed: "admin.accountDeletions.withdrawalStatus.failed",
  cancelled: "admin.accountDeletions.withdrawalStatus.cancelled",
  pending: "admin.accountDeletions.withdrawalStatus.pending",
};

const WITHDRAWAL_TONES = {
  requested: "amber",
  processing: "indigo",
  paid: "green",
  failed: "red",
  cancelled: "slate",
  pending: "amber",
};

function statusLabel(status, t) {
  const key = STATUS_KEYS[status];
  return key ? t(key) : status || "";
}

function reasonLabel(category, t) {
  const key = REASON_KEYS[category];
  return key ? t(key) : t("admin.accountDeletions.reason.other");
}

function actorLabel(type, t) {
  if (!type) return "—";
  const key = ACTOR_KEYS[type];
  return key ? t(key) : humanize(type);
}

function withdrawalStatusLabel(status, t) {
  const key = WITHDRAWAL_STATUS_KEYS[status];
  return key ? t(key) : humanize(status || "");
}

function formatTimeRemaining(ms, status, t) {
  if (status !== "scheduled") return "—";
  const numeric = Number(ms);
  if (ms === null || ms === undefined || !Number.isFinite(numeric)) return "—";
  if (numeric <= 0) return t("admin.accountDeletions.time.dueNow");
  const totalMinutes = Math.floor(numeric / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return t("admin.accountDeletions.duration.daysHours", { days, hours });
  }
  if (hours > 0) {
    return t("admin.accountDeletions.duration.hoursMinutes", {
      hours,
      minutes,
    });
  }
  if (minutes > 0) {
    return t("admin.accountDeletions.duration.minutes", { minutes });
  }
  return t("admin.accountDeletions.duration.underMinute");
}

function briefValue(value) {
  if (value === null || value === undefined || value === "") return "";
  let text;
  if (typeof value === "string") text = value;
  else {
    try {
      text = JSON.stringify(value);
    } catch {
      text = String(value);
    }
  }
  return text.length > 280 ? `${text.slice(0, 280)}…` : text;
}

function detailsText(details) {
  if (details === null || details === undefined || details === "") return "";
  if (typeof details === "string") return details;
  try {
    return JSON.stringify(details);
  } catch {
    return String(details);
  }
}

function cancelledByLabel(request, t) {
  if (request.cancelledByAdminId) {
    return t("admin.accountDeletions.detail.cancelledByAdmin", {
      id: request.cancelledByAdminId,
    });
  }
  const who = request.cancelledBy;
  if (!who) return "";
  if (who === "user" || who === "client") {
    return t("admin.accountDeletions.detail.cancelledByUser");
  }
  if (who === "admin" || who === "super_admin") {
    return t("admin.accountDeletions.detail.cancelledByAdminNoId");
  }
  if (who === "system") {
    return t("admin.accountDeletions.detail.cancelledBySystem");
  }
  return humanize(who);
}

function DeletionStatusBadge({ status }) {
  const t = useT();
  return (
    <Badge tone={STATUS_TONES[status] || "slate"}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {statusLabel(status, t)}
    </Badge>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-[13px] leading-6 text-ink-900">
        {children}
      </dd>
    </div>
  );
}

function FinanceLink({ href, label }) {
  const baseClasses =
    "inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";
  if (typeof href !== "string" || !href.trim()) return null;
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={baseClasses}>
        {label}
        <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={baseClasses}
    >
      {label}
      <ExternalLink size={14} aria-hidden="true" />
    </a>
  );
}

export default function AdminAccountDeletionDetail() {
  const t = useT();
  const { requestId } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState("");
  const [noteFeedback, setNoteFeedback] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelNote, setCancelNote] = useState("");
  const [cancelFieldError, setCancelFieldError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState(null);
  const cancelPanelRef = useRef(null);
  const cancelTitleId = useId();
  const cancelDescId = useId();

  const load = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const response = await fetchAdminAccountDeletion(requestId);
        const full = response?.data || response;
        setRequest(full || null);
      } catch {
        if (!silent) setError(t("admin.accountDeletions.detail.loadError"));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [requestId, t],
  );

  useEffect(() => {
    load();
  }, [load]);

  const requestCloseCancel = useCallback(() => {
    if (cancelPending) return;
    setCancelOpen(false);
    setCancelFieldError("");
    setCancelError("");
  }, [cancelPending]);

  useDialogA11y(cancelOpen, requestCloseCancel, cancelPanelRef);

  const openCancelDialog = () => {
    setCancelNote("");
    setCancelFieldError("");
    setCancelError("");
    setCancelFeedback(null);
    setCancelOpen(true);
  };

  const submitCancel = async (event) => {
    event.preventDefault();
    if (cancelPending) return;
    const trimmed = cancelNote.trim();
    if (!trimmed) {
      setCancelFieldError(
        t("admin.accountDeletions.detail.actions.cancelNoteRequired"),
      );
      return;
    }
    setCancelPending(true);
    setCancelFieldError("");
    setCancelError("");
    try {
      const response = await cancelAdminAccountDeletion(requestId, {
        note: trimmed,
      });
      const updated = response?.data || response;
      if (updated) {
        setRequest((current) =>
          current
            ? {
                ...current,
                ...updated,
                blockers: updated.blockers ?? current.blockers,
                auditHistory: updated.auditHistory ?? current.auditHistory,
                related: updated.related ?? current.related,
              }
            : updated,
        );
      }
      setCancelOpen(false);
      setCancelNote("");
      setCancelFeedback({
        tone: "success",
        message: t("admin.accountDeletions.detail.actions.cancelSuccess"),
      });
      await load(true);
    } catch (err) {
      const status = err?.response?.status;
      setCancelError(
        status === 409
          ? t("admin.accountDeletions.detail.actions.cancelConflict")
          : errorText(
              err,
              t("admin.accountDeletions.detail.actions.cancelError"),
              t,
            ),
      );
      if (status === 409) await load(true);
    } finally {
      setCancelPending(false);
    }
  };

  const submitNote = async (event) => {
    event.preventDefault();
    if (noteSaving) return;
    const trimmed = noteText.trim();
    if (!trimmed) {
      setNoteError(t("admin.accountDeletions.detail.note.required"));
      return;
    }
    setNoteSaving(true);
    setNoteError("");
    setNoteFeedback(null);
    try {
      const response = await addAdminAccountDeletionNote(requestId, {
        note: trimmed,
      });
      const updated = response?.data || response;
      if (updated) {
        setRequest((current) =>
          current
            ? {
                ...current,
                ...updated,
                blockers: updated.blockers ?? current.blockers,
                auditHistory: updated.auditHistory ?? current.auditHistory,
                related: updated.related ?? current.related,
              }
            : updated,
        );
      }
      setNoteText("");
      setNoteFeedback({
        tone: "success",
        message: t("admin.accountDeletions.detail.note.saved"),
      });
      await load(true);
    } catch (err) {
      setNoteFeedback({
        tone: "error",
        message: errorText(
          err,
          t("admin.accountDeletions.detail.note.error"),
          t,
        ),
      });
    } finally {
      setNoteSaving(false);
    }
  };

  const backLink = (
    <Link
      to="/dashboard/account-deletions"
      className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <ArrowLeft size={16} aria-hidden="true" className="rtl:rotate-180" />
      {t("admin.accountDeletions.detail.back")}
    </Link>
  );

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        <PageHeader title={t("admin.accountDeletions.detail.heading")} />
        <LoadingState
          label={t("admin.accountDeletions.detail.loading")}
          rows={3}
        />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        <PageHeader title={t("admin.accountDeletions.detail.heading")} />
        <ErrorState
          message={error || t("admin.accountDeletions.detail.loadError")}
          onRetry={() => load(false)}
        />
      </div>
    );
  }

  const user = request.user || {};
  const related = request.related || {};
  const relatedUser = related.user || user;
  const blockers = Array.isArray(request.blockers) ? request.blockers : [];
  const auditHistory = Array.isArray(request.auditHistory)
    ? request.auditHistory
    : [];
  const notifications = Array.isArray(request.notifications)
    ? request.notifications
    : [];
  const withdrawals = Array.isArray(related.withdrawals)
    ? related.withdrawals
    : [];
  const orders = Array.isArray(related.orders) ? related.orders : [];
  const adminNotes = Array.isArray(request.adminNotes)
    ? request.adminNotes
    : [];
  const notes = adminNotes.length
    ? adminNotes
    : request.adminNote
      ? [
          {
            note: request.adminNote,
            adminId: null,
            createdAt: request.updatedAt || null,
          },
        ]
      : [];

  const displayName =
    user.name || user.email || t("admin.accountDeletions.userFallback");
  const remaining = formatTimeRemaining(
    request.timeRemainingMs,
    request.status,
    t,
  );
  const canCancel =
    request.status === "scheduled" || request.status === "blocked";
  const cancelledBy = cancelledByLabel(request, t);

  const headerMeta = [];
  if (user.name && user.email) {
    headerMeta.push(
      <span key="email" className="block break-all">
        {user.email}
      </span>,
    );
  }
  if (user.role) {
    headerMeta.push(
      <span key="role" className="block">
        {roleLabel(user.role, t)}
      </span>,
    );
  }

  const dateRows = [
    {
      key: "requestedAt",
      label: t("admin.accountDeletions.detail.dates.requestedAt"),
      value: request.requestedAt,
    },
    {
      key: "scheduledFor",
      label: t("admin.accountDeletions.detail.dates.scheduledFor"),
      value: request.scheduledFor,
    },
    {
      key: "blockedAt",
      label: t("admin.accountDeletions.detail.dates.blockedAt"),
      value: request.blockedAt,
    },
    {
      key: "cancelledAt",
      label: t("admin.accountDeletions.detail.dates.cancelledAt"),
      value: request.cancelledAt,
    },
    {
      key: "completedAt",
      label: t("admin.accountDeletions.detail.dates.completedAt"),
      value: request.completedAt,
    },
    {
      key: "reminderSentAt",
      label: t("admin.accountDeletions.detail.dates.reminderSentAt"),
      value: request.reminderSentAt,
    },
  ];

  const timelineEntries = [];
  const pushTimelineEntry = (value, label, details = []) => {
    if (!value) return;
    timelineEntries.push({
      key: `date-${label}-${value}`,
      at: value,
      sort: new Date(value).getTime() || 0,
      label,
      details: details.filter(Boolean),
    });
  };
  pushTimelineEntry(
    request.requestedAt,
    t("admin.accountDeletions.detail.timeline.requested"),
  );
  pushTimelineEntry(
    request.scheduledFor,
    t("admin.accountDeletions.detail.timeline.scheduledFor"),
  );
  pushTimelineEntry(
    request.reminderSentAt,
    t("admin.accountDeletions.detail.timeline.reminderSent"),
  );
  pushTimelineEntry(
    request.blockedAt,
    t("admin.accountDeletions.detail.timeline.blocked"),
    [request.blockedReason],
  );
  pushTimelineEntry(
    request.cancelledAt,
    t("admin.accountDeletions.detail.timeline.cancelled"),
    [cancelledBy],
  );
  pushTimelineEntry(
    request.completedAt,
    t("admin.accountDeletions.detail.timeline.completed"),
  );
  auditHistory.forEach((entry, index) => {
    if (!entry?.createdAt) return;
    timelineEntries.push({
      key: `audit-${entry.id || index}-${entry.createdAt}`,
      at: entry.createdAt,
      sort: new Date(entry.createdAt).getTime() || 0,
      label: t("admin.accountDeletions.detail.audit.entryLabel", {
        action: humanize(entry.action || ""),
      }),
      details: [entry.reason, briefValue(entry.newValue)].filter(Boolean),
    });
  });
  timelineEntries.sort((a, b) => b.sort - a.sort);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {backLink}
      <PageHeader
        title={displayName}
        description={headerMeta.length ? headerMeta : undefined}
        actions={<DeletionStatusBadge status={request.status} />}
      />

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.requestSummary")}
        />
        <dl className="space-y-3 px-5 py-4">
          <DetailRow label={t("admin.accountDeletions.detail.requestId")}>
            <code
              dir="ltr"
              className="break-all font-mono text-[12.5px] text-ink-900"
            >
              {request.id}
            </code>
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.timeRemaining")}>
            <span
              className={`tabular-nums ${
                remaining === "—" ? "text-ink-400" : "text-ink-900"
              }`}
            >
              {remaining}
            </span>
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.reasonCategory")}>
            {reasonLabel(request.reasonCategory, t)}
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.reasonText")}>
            {request.reasonText ? (
              <span className="whitespace-pre-wrap break-words">
                {request.reasonText}
              </span>
            ) : (
              <span className="text-ink-500">
                {t("admin.accountDeletions.detail.reasonEmpty")}
              </span>
            )}
          </DetailRow>
          {request.blockedReason && (
            <DetailRow label={t("admin.accountDeletions.detail.blockedReason")}>
              <span className="whitespace-pre-wrap break-words">
                {request.blockedReason}
              </span>
            </DetailRow>
          )}
          {(request.cancelledAt || request.cancelledBy) && cancelledBy && (
            <DetailRow label={t("admin.accountDeletions.detail.cancelledBy")}>
              {cancelledBy}
            </DetailRow>
          )}
        </dl>
      </Card>

      <Card>
        <CardHeader title={t("admin.accountDeletions.detail.blockers")} />
        {blockers.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ink-500">
            {t("admin.accountDeletions.detail.blockersEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-paper-line px-5">
            {blockers.map((blocker, index) => {
              const details = detailsText(blocker.details);
              const hasCount =
                blocker.count !== null && blocker.count !== undefined;
              const hasAmount =
                blocker.amount !== null && blocker.amount !== undefined;
              return (
                <li
                  key={`${blocker.code || "blocker"}-${index}`}
                  className="space-y-2 py-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="break-words text-[13px] font-medium text-ink-950">
                      {blocker.message ||
                        blocker.code ||
                        t("admin.accountDeletions.detail.blockersEmpty")}
                    </p>
                    {blocker.code && (
                      <code
                        dir="ltr"
                        className="font-mono text-[12px] text-ink-500"
                      >
                        {blocker.code}
                      </code>
                    )}
                  </div>
                  {(hasAmount || hasCount || details || blocker.financeLink) && (
                    <dl className="grid gap-1.5 text-[13px] sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-x-3">
                      {hasAmount && (
                        <>
                          <dt className="text-xs font-medium text-ink-500">
                            {t("admin.accountDeletions.detail.blockerAmount")}
                          </dt>
                          <dd className="min-w-0 break-words text-ink-900 tabular-nums">
                            <bdi dir="ltr">
                              {formatMoney(
                                blocker.amount,
                                blocker.currency || "EUR",
                              )}
                            </bdi>
                          </dd>
                        </>
                      )}
                      {hasCount && (
                        <>
                          <dt className="text-xs font-medium text-ink-500">
                            {t("admin.accountDeletions.detail.blockerCount")}
                          </dt>
                          <dd className="min-w-0 break-words text-ink-900 tabular-nums">
                            {blocker.count}
                          </dd>
                        </>
                      )}
                      {details && (
                        <>
                          <dt className="text-xs font-medium text-ink-500">
                            {t("admin.accountDeletions.detail.blockerDetails")}
                          </dt>
                          <dd className="min-w-0 break-words text-ink-800">
                            {details}
                          </dd>
                        </>
                      )}
                      {blocker.financeLink && (
                        <>
                          <dt className="text-xs font-medium text-ink-500">
                            {t(
                              "admin.accountDeletions.detail.blockerFinanceLinkLabel",
                            )}
                          </dt>
                          <dd className="min-w-0">
                            <FinanceLink
                              href={blocker.financeLink}
                              label={t(
                                "admin.accountDeletions.detail.blockerFinanceLink",
                              )}
                            />
                          </dd>
                        </>
                      )}
                    </dl>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title={t("admin.accountDeletions.detail.actions.heading")} />
        <div className="space-y-3 px-5 py-4">
          <p className="text-[13px] leading-6 text-ink-600">
            {t("admin.accountDeletions.detail.actions.policy")}
          </p>
          {canCancel ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="danger-outline"
                icon={Ban}
                onClick={openCancelDialog}
              >
                {t("admin.accountDeletions.detail.actions.cancel")}
              </Button>
            </div>
          ) : (
            <p className="text-[13px] text-ink-500">
              {t("admin.accountDeletions.detail.actions.cancelUnavailable", {
                status: statusLabel(request.status, t),
              })}
            </p>
          )}
          {cancelFeedback && (
            <InlineNotice tone={cancelFeedback.tone}>
              {cancelFeedback.message}
            </InlineNotice>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.note.heading")}
          description={t("admin.accountDeletions.detail.note.description")}
        />
        <form onSubmit={submitNote} className="space-y-3 px-5 py-4">
          <Field
            label={t("admin.accountDeletions.detail.note.label")}
            hint={t("admin.accountDeletions.detail.note.hint")}
            required
            error={noteError}
          >
            <Textarea
              rows={4}
              value={noteText}
              maxLength={1000}
              placeholder={t("admin.accountDeletions.detail.note.placeholder")}
              onChange={(event) => {
                setNoteText(event.target.value);
                if (noteError) setNoteError("");
              }}
              disabled={noteSaving}
            />
          </Field>
          <p className="text-end text-xs font-medium tabular-nums text-ink-500">
            {noteText.length}/1000
          </p>
          <div>
            <Button
              type="submit"
              icon={Save}
              loading={noteSaving}
              disabled={noteSaving}
            >
              {noteSaving
                ? t("admin.accountDeletions.detail.note.saving")
                : t("admin.accountDeletions.detail.note.save")}
            </Button>
          </div>
          {noteFeedback && (
            <InlineNotice tone={noteFeedback.tone}>
              {noteFeedback.message}
            </InlineNotice>
          )}
        </form>
        <div className="border-t border-paper-line px-5 py-4">
          <h3 className="text-[13px] font-semibold text-ink-950">
            {t("admin.accountDeletions.detail.note.historyHeading")}
          </h3>
          {notes.length === 0 ? (
            <p className="mt-2 text-[13px] text-ink-500">
              {t("admin.accountDeletions.detail.note.empty")}
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {notes.map((item, index) => (
                <li
                  key={`${item.createdAt || "note"}-${index}`}
                  className="rounded-xl border border-paper-line bg-paper-subtle px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-500">
                    <span>
                      {item.createdAt
                        ? formatDateTime(item.createdAt)
                        : t("admin.accountDeletions.detail.note.undated")}
                    </span>
                    {item.adminId && (
                      <span
                        className="break-all font-mono"
                        dir="ltr"
                      >
                        {t("admin.accountDeletions.detail.note.adminId", {
                          id: item.adminId,
                        })}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 text-ink-800">
                    {item.note}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.accountDeletions.detail.dates.heading")} />
        <dl className="grid gap-3 px-5 py-4 text-[13px] sm:grid-cols-2">
          {dateRows.map((row) => (
            <div key={row.key} className="min-w-0">
              <dt className="text-ink-500">{row.label}</dt>
              <dd
                className={`mt-0.5 break-words ${
                  row.value ? "text-ink-900" : "text-ink-400"
                }`}
              >
                {formatDateTime(row.value)}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.timeline.heading")}
        />
        <div className="px-5 py-4">
          {timelineEntries.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              {t("admin.accountDeletions.detail.timeline.empty")}
            </p>
          ) : (
            <ol className="space-y-4">
              {timelineEntries.map((entry) => (
                <li key={entry.key} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <p className="break-words text-[13px] font-medium text-ink-950">
                        {entry.label}
                      </p>
                      <p className="whitespace-nowrap font-mono text-[12px] text-ink-500">
                        {formatDateTime(entry.at)}
                      </p>
                    </div>
                    {entry.details.length > 0 && (
                      <div className="mt-1 space-y-0.5 text-[12.5px] leading-5 text-ink-600">
                        {entry.details.map((detail, index) => (
                          <p key={index} className="break-words">
                            {detail}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.accountDeletions.detail.audit.heading")} />
        {auditHistory.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ink-500">
            {t("admin.accountDeletions.detail.audit.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-paper-line px-5">
            {auditHistory.map((entry, index) => {
              const actor = actorLabel(entry.actorType, t);
              const actorText = entry.actorId
                ? `${actor} #${entry.actorId}`
                : actor;
              const next = briefValue(entry.newValue);
              const before = briefValue(entry.oldValue);
              return (
                <li
                  key={entry.id || `${entry.createdAt}-${index}`}
                  className="space-y-2 py-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <p className="break-words text-[13px] font-medium text-ink-950">
                      {t("admin.accountDeletions.detail.audit.entryLabel", {
                        action: humanize(entry.action || ""),
                      })}
                    </p>
                    <p className="whitespace-nowrap font-mono text-[12px] text-ink-500">
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>
                  <dl className="grid gap-1.5 text-[12.5px] sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-x-3">
                    <dt className="text-xs font-medium text-ink-500">
                      {t("admin.accountDeletions.detail.audit.actor")}
                    </dt>
                    <dd className="min-w-0 break-words text-ink-800">
                      {actorText}
                    </dd>
                    {entry.reason && (
                      <>
                        <dt className="text-xs font-medium text-ink-500">
                          {t("admin.accountDeletions.detail.audit.reason")}
                        </dt>
                        <dd className="min-w-0 break-words text-ink-800">
                          {entry.reason}
                        </dd>
                      </>
                    )}
                    {before && (
                      <>
                        <dt className="text-xs font-medium text-ink-500">
                          {t("admin.accountDeletions.detail.audit.oldValue")}
                        </dt>
                        <dd className="min-w-0 break-words text-ink-800">
                          {before}
                        </dd>
                      </>
                    )}
                    {next && (
                      <>
                        <dt className="text-xs font-medium text-ink-500">
                          {t("admin.accountDeletions.detail.audit.newValue")}
                        </dt>
                        <dd className="min-w-0 break-words text-ink-800">
                          {next}
                        </dd>
                      </>
                    )}
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.notifications.heading")}
        />
        {notifications.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ink-500">
            {t("admin.accountDeletions.detail.notifications.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-paper-line px-5">
            {notifications.map((notification, index) => (
              <li
                key={notification.id || `${notification.createdAt}-${index}`}
                className="space-y-1 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <p className="break-words text-[13px] font-medium text-ink-950">
                    {notification.title ||
                      t("admin.accountDeletions.detail.notifications.untitled")}
                  </p>
                  <p className="whitespace-nowrap font-mono text-[12px] text-ink-500">
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>
                {notification.message && (
                  <p className="break-words text-[12.5px] leading-5 text-ink-700">
                    {notification.message}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.related.user")}
          actions={
            <LinkButton to="/dashboard/users" variant="secondary">
              {t("admin.accountDeletions.detail.related.openUsers")}
            </LinkButton>
          }
        />
        <dl className="space-y-3 px-5 py-4">
          <DetailRow label={t("admin.accountDeletions.detail.related.name")}>
            {relatedUser.name || "—"}
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.related.email")}>
            {relatedUser.email ? (
              <span className="break-all">{relatedUser.email}</span>
            ) : (
              "—"
            )}
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.related.role")}>
            {relatedUser.role ? roleLabel(relatedUser.role, t) : "—"}
          </DetailRow>
          <DetailRow label={t("admin.accountDeletions.detail.related.id")}>
            {relatedUser.id ? (
              <code
                dir="ltr"
                className="break-all font-mono text-[12.5px] text-ink-900"
              >
                {relatedUser.id}
              </code>
            ) : (
              "—"
            )}
          </DetailRow>
        </dl>
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.related.withdrawals")}
          actions={
            <LinkButton to="/dashboard/withdrawals" variant="secondary">
              {t("admin.accountDeletions.detail.related.openWithdrawals")}
            </LinkButton>
          }
        />
        {withdrawals.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ink-500">
            {t("admin.accountDeletions.detail.related.noWithdrawals")}
          </p>
        ) : (
          <ul className="divide-y divide-paper-line px-5">
            {withdrawals.map((withdrawal) => (
              <li key={withdrawal.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <code
                    dir="ltr"
                    className="min-w-0 max-w-full break-all font-mono text-[12px] text-ink-600"
                  >
                    {withdrawal.id}
                  </code>
                  <span className="text-[13px] font-medium tabular-nums text-ink-950">
                    <bdi dir="ltr">
                      {formatMoney(
                        withdrawal.amount,
                        withdrawal.currency || "EUR",
                      )}
                    </bdi>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <Badge
                    tone={WITHDRAWAL_TONES[withdrawal.status] || "slate"}
                  >
                    {withdrawalStatusLabel(withdrawal.status, t)}
                  </Badge>
                  {withdrawal.isFinalBalance && (
                    <Badge tone="indigo">
                      {t("admin.accountDeletions.detail.related.finalBalance")}
                    </Badge>
                  )}
                  <span>{formatDateTime(withdrawal.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={t("admin.accountDeletions.detail.related.orders")}
          actions={
            <LinkButton to="/dashboard/orders" variant="secondary">
              {t("admin.accountDeletions.detail.related.openOrders")}
            </LinkButton>
          }
        />
        {orders.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-ink-500">
            {t("admin.accountDeletions.detail.related.noOrders")}
          </p>
        ) : (
          <ul className="divide-y divide-paper-line px-5">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3"
              >
                <Link
                  to={`/dashboard/orders?order=${encodeURIComponent(order.id)}`}
                  aria-label={t(
                    "admin.accountDeletions.detail.related.orderLink",
                    { id: order.id },
                  )}
                  className="inline-flex min-h-11 min-w-0 max-w-full items-center break-all font-mono text-[12.5px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <bdi dir="ltr">#{order.id}</bdi>
                </Link>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <StatusBadge status={order.status} />
                  <span>{formatDateTime(order.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {cancelOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/50 p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) requestCloseCancel();
            }}
          >
            <div
              ref={cancelPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={cancelTitleId}
              aria-describedby={cancelDescId}
              tabIndex={-1}
              className="w-full max-w-lg rounded-2xl border border-paper-line bg-white p-5 shadow-lift focus:outline-none"
            >
              <h2
                id={cancelTitleId}
                className="text-[16px] font-semibold tracking-[-0.01em] text-ink-950"
              >
                {t("admin.accountDeletions.detail.actions.cancelDialogTitle")}
              </h2>
              <p
                id={cancelDescId}
                className="mt-2 text-[13px] leading-6 text-ink-600"
              >
                {t("admin.accountDeletions.detail.actions.cancelDialogBody")}
              </p>
              <form onSubmit={submitCancel} className="mt-4 space-y-4">
                <Field
                  label={t(
                    "admin.accountDeletions.detail.actions.cancelNoteLabel",
                  )}
                  hint={t(
                    "admin.accountDeletions.detail.actions.cancelNoteHint",
                  )}
                  required
                  error={cancelFieldError}
                >
                  <Textarea
                    rows={4}
                    value={cancelNote}
                    maxLength={1000}
                    data-autofocus
                    placeholder={t(
                      "admin.accountDeletions.detail.actions.cancelNotePlaceholder",
                    )}
                    onChange={(event) => {
                      setCancelNote(event.target.value);
                      if (cancelFieldError) setCancelFieldError("");
                    }}
                    disabled={cancelPending}
                  />
                </Field>
                <p className="text-end text-xs font-medium tabular-nums text-ink-500">
                  {cancelNote.length}/1000
                </p>
                {cancelError && <InlineNotice tone="error">{cancelError}</InlineNotice>}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    variant="secondary"
                    onClick={requestCloseCancel}
                    disabled={cancelPending}
                  >
                    {t("admin.accountDeletions.detail.actions.cancelClose")}
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    icon={Ban}
                    loading={cancelPending}
                    disabled={cancelPending}
                  >
                    {cancelPending
                      ? t("admin.accountDeletions.detail.actions.cancelConfirming")
                      : t("admin.accountDeletions.detail.actions.cancelConfirm")}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
