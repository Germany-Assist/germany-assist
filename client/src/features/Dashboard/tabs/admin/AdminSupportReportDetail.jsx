import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Save } from "lucide-react";
import {
  fetchAdminSupportReport,
  updateAdminSupportReport,
} from "../../../../api/supportApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  InlineNotice,
  LoadingState,
  PageHeader,
  Textarea,
  formatDateTime,
  roleLabel,
} from "../../clientUi";

const CATEGORY_KEYS = {
  account: "admin.supportReports.category.account",
  payment: "admin.supportReports.category.payment",
  order: "admin.supportReports.category.order",
  technical: "admin.supportReports.category.technical",
  abuse: "admin.supportReports.category.abuse",
  other: "admin.supportReports.category.other",
};

const STATUS_TONES = {
  received: "amber",
  in_review: "indigo",
  resolved: "green",
};

const STATUS_KEYS = {
  received: "admin.supportReports.status.received",
  in_review: "admin.supportReports.status.in_review",
  resolved: "admin.supportReports.status.resolved",
};

const TRANSITIONS = {
  received: {
    next: "in_review",
    labelKey: "admin.supportReports.detail.startReview",
    variant: "primary",
  },
  in_review: {
    next: "resolved",
    labelKey: "admin.supportReports.detail.markResolved",
    variant: "primary",
  },
  resolved: {
    next: "in_review",
    labelKey: "admin.supportReports.detail.reopen",
    variant: "secondary",
  },
};

function categoryLabel(category, t) {
  const key = CATEGORY_KEYS[category];
  return key ? t(key) : t("admin.supportReports.category.other");
}

function statusLabel(status, t) {
  const key = STATUS_KEYS[status];
  return key ? t(key) : status || "";
}

function SupportStatusBadge({ status }) {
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

function parseContext(raw) {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export default function AdminSupportReportDetail() {
  const t = useT();
  const { reportId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteFeedback, setNoteFeedback] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchAdminSupportReport(reportId);
      const full = response?.data || response;
      setReport(full || null);
      setNote(full?.internalNote || "");
      setNoteFeedback(null);
      setStatusFeedback(null);
    } catch {
      setError(t("admin.supportReports.detail.loadError"));
    } finally {
      setLoading(false);
    }
  }, [reportId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const saveNote = async (event) => {
    event.preventDefault();
    if (noteSaving) return;
    setNoteSaving(true);
    setNoteFeedback(null);
    try {
      const response = await updateAdminSupportReport(reportId, {
        internalNote: note.trim(),
      });
      const updated = response?.data || response;
      if (updated) {
        setReport(updated);
        setNote(updated.internalNote || "");
      }
      setNoteFeedback({
        tone: "success",
        message: t("admin.supportReports.detail.noteSaved"),
      });
    } catch {
      setNoteFeedback({
        tone: "error",
        message: t("admin.supportReports.detail.noteError"),
      });
    } finally {
      setNoteSaving(false);
    }
  };

  const updateStatus = async (nextStatus) => {
    if (statusSaving) return;
    setStatusSaving(true);
    setStatusFeedback(null);
    try {
      const response = await updateAdminSupportReport(reportId, {
        status: nextStatus,
      });
      const updated = response?.data || response;
      if (updated) setReport(updated);
      setStatusFeedback({
        tone: "success",
        message: t("admin.supportReports.detail.statusUpdated", null, {
          status: statusLabel(nextStatus, t),
        }),
      });
    } catch {
      setStatusFeedback({
        tone: "error",
        message: t("admin.supportReports.detail.statusError"),
      });
    } finally {
      setStatusSaving(false);
    }
  };

  const backLink = (
    <Link
      to="/dashboard/support-reports"
      className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <ArrowLeft
        size={16}
        aria-hidden="true"
        className="rtl:rotate-180"
      />
      {t("admin.supportReports.detail.back")}
    </Link>
  );

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        <PageHeader title={t("admin.supportReports.detail.heading")} />
        <LoadingState
          label={t("admin.supportReports.detail.loading")}
          rows={3}
        />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {backLink}
        <PageHeader title={t("admin.supportReports.detail.heading")} />
        <ErrorState
          message={
            error || t("admin.supportReports.detail.loadError")
          }
          onRetry={load}
        />
      </div>
    );
  }

  const reporter = report.reporter || {};
  const reporterNameValue =
    reporter.name ||
    reporter.email ||
    t("admin.supportReports.reporterFallback");
  const reporterRole = reporter.role || report.reporterRole;
  const context = parseContext(report.context);
  const transition = TRANSITIONS[report.status];

  const contextRows = [];
  if (report.sourcePath) {
    contextRows.push({
      key: "sourcePath",
      label: t("admin.supportReports.detail.sourcePath"),
      value: (
        <code
          className="break-all font-mono text-[12.5px] text-ink-900"
          dir="ltr"
        >
          {report.sourcePath}
        </code>
      ),
    });
  }
  if (report.orderId) {
    contextRows.push({
      key: "orderId",
      label: t("admin.supportReports.detail.order"),
      value: (
        <span
          className="break-all font-mono text-[12.5px] text-ink-900"
          dir="ltr"
        >
          {report.orderId}
        </span>
      ),
    });
  }
  if (report.serviceId) {
    contextRows.push({
      key: "serviceId",
      label: t("admin.supportReports.detail.service"),
      value: (
        <span
          className="break-all font-mono text-[12.5px] text-ink-900"
          dir="ltr"
        >
          {report.serviceId}
        </span>
      ),
    });
  }
  if (context.locale) {
    contextRows.push({
      key: "locale",
      label: t("admin.supportReports.detail.locale"),
      value: context.locale,
    });
  }
  if (context.theme) {
    contextRows.push({
      key: "theme",
      label: t("admin.supportReports.detail.theme"),
      value: context.theme,
    });
  }
  if (context.build) {
    contextRows.push({
      key: "build",
      label: t("admin.supportReports.detail.build"),
      value: context.build,
    });
  }

  const mailSubject = encodeURIComponent(
    `Re: [${report.reference}] ${report.subject}`,
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {backLink}
      <PageHeader title={t("admin.supportReports.detail.heading")} />

      {report.notificationFailedAt && (
        <InlineNotice tone="warning">
          {t("admin.supportReports.detail.notificationFailed")}
        </InlineNotice>
      )}

      <Card>
        <div className="space-y-2 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <code
              className="font-mono text-[13px] font-medium text-brand-800"
              dir="ltr"
            >
              {report.reference}
            </code>
            <SupportStatusBadge status={report.status} />
          </div>
          <h2 className="break-words text-lg font-semibold tracking-[-0.01em] text-ink-950">
            {report.subject}
          </h2>
          <p className="text-[13px] text-ink-500">
            {categoryLabel(report.category, t)}
          </p>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-500">
            <div className="flex gap-1.5">
              <dt>{t("admin.supportReports.detail.submitted")}</dt>
              <dd className="text-ink-700">
                {formatDateTime(report.createdAt)}
              </dd>
            </div>
            <div className="flex gap-1.5">
              <dt>{t("admin.supportReports.detail.updated")}</dt>
              <dd className="text-ink-700">
                {formatDateTime(report.updatedAt)}
              </dd>
            </div>
            {report.resolvedAt && (
              <div className="flex gap-1.5">
                <dt>{t("admin.supportReports.detail.resolvedAt")}</dt>
                <dd className="text-ink-700">
                  {formatDateTime(report.resolvedAt)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.supportReports.detail.actions")} />
        <div className="space-y-3 px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {transition && (
              <Button
                variant={transition.variant}
                loading={statusSaving}
                onClick={() => updateStatus(transition.next)}
              >
                {statusSaving
                  ? t("admin.supportReports.detail.updating")
                  : t(transition.labelKey)}
              </Button>
            )}
            {reporter.email && (
              <a
                href={`mailto:${reporter.email}?subject=${mailSubject}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 py-2.5 text-[13px] font-medium text-ink-700 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <Mail size={16} aria-hidden="true" />
                {t("admin.supportReports.detail.replyByEmail")}
              </a>
            )}
          </div>
          {statusFeedback && (
            <InlineNotice tone={statusFeedback.tone}>
              {statusFeedback.message}
            </InlineNotice>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.supportReports.detail.message")} />
        <div className="px-5 py-4">
          <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink-800">
            {report.message}
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.supportReports.detail.reporter")} />
        <dl className="space-y-2 px-5 py-4 text-[13px]">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="text-ink-500 sm:w-36 sm:shrink-0">
              {t("admin.supportReports.detail.reporterName")}
            </dt>
            <dd className="min-w-0 break-words text-ink-900">
              {reporterNameValue}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="text-ink-500 sm:w-36 sm:shrink-0">
              {t("admin.supportReports.detail.reporterEmail")}
            </dt>
            <dd className="min-w-0 break-all text-ink-900">
              {reporter.email || "—"}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="text-ink-500 sm:w-36 sm:shrink-0">
              {t("admin.supportReports.detail.reporterRole")}
            </dt>
            <dd className="min-w-0 break-words text-ink-900">
              {reporterRole ? roleLabel(reporterRole, t) : "—"}
            </dd>
          </div>
          {report.providerName && (
            <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
              <dt className="text-ink-500 sm:w-36 sm:shrink-0">
                {t("admin.supportReports.detail.provider")}
              </dt>
              <dd className="min-w-0 break-words text-ink-900">
                {report.providerName}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      <Card>
        <CardHeader title={t("admin.supportReports.detail.context")} />
        <div className="px-5 py-4">
          {contextRows.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              {t("admin.supportReports.detail.contextEmpty")}
            </p>
          ) : (
            <dl className="space-y-2 text-[13px]">
              {contextRows.map((row) => (
                <div
                  key={row.key}
                  className="flex flex-col gap-0.5 sm:flex-row sm:gap-3"
                >
                  <dt className="text-ink-500 sm:w-36 sm:shrink-0">
                    {row.label}
                  </dt>
                  <dd className="min-w-0 break-words text-ink-900">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.supportReports.detail.internalNote")} />
        <form onSubmit={saveNote} className="space-y-3 px-5 py-4">
          <Field
            label={t("admin.supportReports.detail.internalNote")}
            hint={t("admin.supportReports.detail.internalNoteHint")}
          >
            <Textarea
              rows={5}
              value={note}
              maxLength={5000}
              onChange={(event) => setNote(event.target.value)}
              disabled={noteSaving}
            />
          </Field>
          <p className="text-end text-xs font-medium tabular-nums text-ink-500">
            {note.length}/5000
          </p>
          <div>
            <Button
              type="submit"
              icon={Save}
              loading={noteSaving}
              disabled={noteSaving}
            >
              {noteSaving
                ? t("admin.supportReports.detail.savingNote")
                : t("admin.supportReports.detail.saveNote")}
            </Button>
          </div>
          {noteFeedback && (
            <InlineNotice tone={noteFeedback.tone}>
              {noteFeedback.message}
            </InlineNotice>
          )}
        </form>
      </Card>
    </div>
  );
}
