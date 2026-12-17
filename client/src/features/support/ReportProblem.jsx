import React, { useEffect, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  History,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  LoadingState,
  PageHeader,
  Select,
  Textarea,
  formatDateTime,
} from "../Dashboard/clientUi";
import { useReportProblem } from "./useReportProblem";

const SAFETY_PANEL_CLASS =
  "rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] leading-6 text-amber-900";

const MUTED_BUTTON_CLASS =
  "inline-flex min-h-11 shrink-0 items-center px-1 text-xs font-semibold text-ink-700 underline underline-offset-4 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

const PRIMARY_LINK_CLASS =
  "inline-flex min-h-11 items-center text-[13px] font-semibold text-ink-900 underline underline-offset-4 hover:text-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

const STATUS_META = {
  received: {
    key: "support.report.historyStatus.received",
    dot: "bg-amber-500",
  },
  in_review: {
    key: "support.report.historyStatus.inReview",
    dot: "bg-blue-500",
  },
  resolved: {
    key: "support.report.historyStatus.resolved",
    dot: "bg-emerald-600",
  },
};

function parseReportContext(raw) {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? raw : {};
}

function reportStatusMeta(status, t) {
  const meta = STATUS_META[status] || STATUS_META.received;
  return { label: t(meta.key), dot: meta.dot };
}

function categoryLabelFor(categories, value, t) {
  const entry = categories.find((item) => item.value === value);
  return entry ? t(entry.labelKey) : "";
}

function attachedItemsForReport(report, t) {
  const items = [];
  if (report.sourcePath) {
    items.push({
      label: t("support.report.contextPage"),
      value: report.sourcePath,
    });
  }
  if (report.orderId) {
    items.push({
      label: t("support.report.contextOrder"),
      value: report.orderId,
    });
  }
  if (report.serviceId) {
    items.push({
      label: t("support.report.contextService"),
      value: report.serviceId,
    });
  }
  const context = parseReportContext(report.context);
  const locale = report.locale || context.locale;
  const theme = report.theme || context.theme;
  if (locale) {
    items.push({
      label: t("support.report.contextLocale"),
      value: String(locale),
    });
  }
  if (theme) {
    items.push({
      label: t("support.report.contextTheme"),
      value: String(theme),
    });
  }
  return items;
}

function scrollToReports() {
  if (typeof document === "undefined") return;
  const heading = document.getElementById("reports-heading");
  if (!heading || typeof heading.focus !== "function") return;
  // Let the native #reports anchor jump scroll; move focus to the heading for
  // keyboard and screen-reader users once the jump is queued.
  setTimeout(() => heading.focus({ preventScroll: true }), 0);
}

function SuccessPanel({ rp }) {
  const panelRef = useRef(null);
  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  const { t, reference, sentReport, replyEmail, categories } = rp;
  const referenceValue = reference || "—";
  const successText = replyEmail
    ? t("support.report.successBody", {
        reference: referenceValue,
        email: replyEmail,
      })
    : t("support.report.successBodyNoEmail", {
        reference: referenceValue,
      });
  const attached = [];
  if (sentReport?.sourcePath) {
    attached.push({
      label: t("support.report.contextPage"),
      value: sentReport.sourcePath,
    });
  }
  if (sentReport?.orderId) {
    attached.push({
      label: t("support.report.contextOrder"),
      value: sentReport.orderId,
    });
  }
  if (sentReport?.serviceId) {
    attached.push({
      label: t("support.report.contextService"),
      value: sentReport.serviceId,
    });
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      className="space-y-5 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2
          size={20}
          className="mt-0.5 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold text-ink-950">
            {t("support.report.successTitle")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-700">{successText}</p>
        </div>
      </div>

      {reference && (
        <div className="rounded-xl border border-paper-line bg-paper-subtle px-4 py-3">
          <p className="text-xs font-medium text-ink-500">
            {t("support.report.reference")}
          </p>
          <p
            className="mt-1 break-all font-mono text-[15px] font-semibold text-ink-950"
            dir="ltr"
          >
            {reference}
          </p>
        </div>
      )}

      <dl className="grid gap-x-4 gap-y-2 rounded-xl border border-paper-line p-4 text-[13px] sm:grid-cols-[120px_1fr]">
        <dt className="text-ink-500">{t("support.report.category")}</dt>
        <dd className="break-words font-medium text-ink-900">
          {categoryLabelFor(categories, sentReport?.category, t)}
        </dd>
        <dt className="text-ink-500">{t("support.report.subject")}</dt>
        <dd className="break-words font-medium text-ink-900">
          {sentReport?.subject}
        </dd>
        {replyEmail && (
          <>
            <dt className="text-ink-500">{t("support.report.replyTo")}</dt>
            <dd
              className="break-all font-medium text-ink-900"
              dir="ltr"
            >
              {replyEmail}
            </dd>
          </>
        )}
      </dl>

      {attached.length > 0 && (
        <div>
          <p className="text-xs font-medium text-ink-500">
            {t("support.report.historyAttached")}
          </p>
          <dl className="mt-1.5 space-y-1 text-xs">
            {attached.map((item) => (
              <div key={item.label} className="flex flex-wrap gap-x-2 gap-y-0.5">
                <dt className="text-ink-500">{item.label}</dt>
                <dd
                  className="min-w-0 break-all font-mono text-[12px] text-ink-800"
                  dir="ltr"
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a
          href="#reports"
          onClick={scrollToReports}
          className={PRIMARY_LINK_CLASS}
        >
          {t("support.report.viewReports")}
        </a>
        <Button variant="secondary" onClick={rp.resetAnother}>
          {t("support.report.another")}
        </Button>
      </div>
    </div>
  );
}

function ReportForm({ rp }) {
  const { t, form, errors, refs, categories } = rp;
  const showOrigin =
    Boolean(rp.sourcePath) &&
    rp.category !== "technical" &&
    !rp.diagnosticsRemoved;
  const showTechnicalAuto =
    rp.category === "technical" && !rp.diagnosticsRemoved;
  const showContext = showOrigin || showTechnicalAuto;
  const selectedOrderMissing =
    Boolean(rp.orderId) &&
    !rp.relatedOrders.some((order) => order.orderId === rp.orderId);

  return (
    <form onSubmit={rp.submit} className="space-y-5" noValidate>
      {rp.category === "abuse" && (
        <div role="note" className={SAFETY_PANEL_CLASS}>
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">{t("support.report.safetyTitle")}</p>
              <p className="mt-1">{t("support.report.safetyBody")}</p>
            </div>
          </div>
        </div>
      )}

      {rp.error && (
        <InlineNotice tone="error">
          <p className="leading-6">{rp.error}</p>
        </InlineNotice>
      )}

      {rp.draftRestored && (
        <InlineNotice tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{t("support.report.draftRestored")}</span>
            <button
              type="button"
              onClick={rp.discardDraft}
              className={MUTED_BUTTON_CLASS}
            >
              {t("support.report.draftDiscard")}
            </button>
          </div>
        </InlineNotice>
      )}

      <Field
        label={t("support.report.category")}
        required
        error={errors.category}
      >
        <Select
          ref={(node) => {
            refs.current.category = node;
          }}
          value={form.category}
          onChange={(event) => rp.setCategory(event.target.value)}
        >
          <option value="">{t("support.report.categoryPlaceholder")}</option>
          {categories.map((category) => (
            <option key={category.value} value={category.value}>
              {t(category.labelKey)}
            </option>
          ))}
        </Select>
      </Field>

      <div className="space-y-1">
        <Field
          label={t("support.report.subject")}
          required
          error={errors.subject}
        >
          <Input
            ref={(node) => {
              refs.current.subject = node;
            }}
            value={form.subject}
            maxLength={150}
            autoComplete="off"
            onChange={(event) => rp.updateField("subject", event.target.value)}
            placeholder={t("support.report.subjectPlaceholder")}
          />
        </Field>
        <p className="text-end text-[11px] font-medium leading-4 tabular-nums text-ink-500">
          {form.subject.length}/150
        </p>
      </div>

      <div className="space-y-1">
        <Field
          label={t("support.report.message")}
          hint={t("support.report.messageHint")}
          required
          error={errors.message}
        >
          <Textarea
            ref={(node) => {
              refs.current.message = node;
            }}
            value={form.message}
            maxLength={5000}
            rows={6}
            onChange={(event) => rp.updateField("message", event.target.value)}
            placeholder={t("support.report.messagePlaceholder")}
          />
        </Field>
        <p className="text-end text-[11px] font-medium leading-4 tabular-nums text-ink-500">
          {form.message.length}/5000
        </p>
      </div>

      {rp.relatedCategory && (
        <Field label={t("support.report.contextRelated")}>
          <Select
            value={rp.orderId}
            onChange={(event) => rp.setOrderId(event.target.value)}
          >
            <option value="">{t("support.report.contextNone")}</option>
            {rp.relatedOrders.map((order) => (
              <option key={order.orderId} value={order.orderId}>
                {`${order.serviceTitle || t("support.report.contextOrder")} · ${order.orderId}`}
              </option>
            ))}
            {selectedOrderMissing && (
              <option value={rp.orderId}>
                {`${t("support.report.contextOrder")} · ${rp.orderId}`}
              </option>
            )}
          </Select>
        </Field>
      )}

      {showContext && (
        <div className="rounded-xl border border-paper-line bg-paper-subtle px-4 py-3 text-xs leading-5 text-ink-600">
          <p className="text-xs font-medium text-ink-500">
            {t("support.report.contextTitle")}
          </p>
          {showOrigin && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <span
                className="min-w-0 break-all font-mono text-[12px] text-ink-700"
                dir="ltr"
              >
                {rp.sourcePath}
              </span>
              <button
                type="button"
                onClick={rp.removeSourcePath}
                className={MUTED_BUTTON_CLASS}
              >
                {t("support.report.contextRemove")}
              </button>
            </div>
          )}
          {showTechnicalAuto && (
            <div className="mt-1.5 space-y-1">
              {rp.sourcePath && (
                <p
                  className="break-all font-mono text-[12px] text-ink-700"
                  dir="ltr"
                >
                  {rp.sourcePath}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t("support.report.contextAuto")}</span>
                <button
                  type="button"
                  onClick={rp.removeDiagnostics}
                  className={MUTED_BUTTON_CLASS}
                >
                  {t("support.report.contextRemove")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1 text-xs leading-5 text-ink-500">
          <p>
            {rp.profileEmail
              ? t("support.report.replyHint", { email: rp.profileEmail })
              : t("support.report.replyHintGeneric")}
          </p>
          {rp.draftSaved && <p>{t("support.report.draftSaved")}</p>}
        </div>
        <Button
          type="submit"
          icon={Send}
          loading={rp.status === "sending"}
          disabled={rp.status === "sending"}
          className="w-full sm:w-auto"
        >
          {rp.status === "sending"
            ? t("support.report.sending")
            : t("support.report.submit")}
        </Button>
      </div>
    </form>
  );
}

function HistoryRow({ report, t, categories }) {
  const status = reportStatusMeta(report.status, t);
  const attached = attachedItemsForReport(report, t);
  const categoryLabel = categoryLabelFor(categories, report.category, t);

  return (
    <li className="p-4 sm:p-5">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-start justify-between gap-x-4 gap-y-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span
                className="font-mono text-xs font-semibold text-ink-700"
                dir="ltr"
              >
                {report.reference}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-700">
                <span
                  className={`h-2 w-2 rounded-full ${status.dot}`}
                  aria-hidden="true"
                />
                {status.label}
              </span>
            </div>
            <p className="break-words text-sm font-medium text-ink-950">
              {report.subject}
            </p>
            <p className="text-xs text-ink-500">
              {[categoryLabel, formatDateTime(report.createdAt)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <span className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-ink-700 group-open:text-ink-950">
            {t("support.report.historyDetails")}
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="mt-2 space-y-3 border-t border-paper-line pt-3">
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-800">
            {report.message}
          </p>
          {attached.length > 0 && (
            <div>
              <p className="text-xs font-medium text-ink-500">
                {t("support.report.historyAttached")}
              </p>
              <dl className="mt-1.5 space-y-1 text-xs">
                {attached.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-wrap gap-x-2 gap-y-0.5"
                  >
                    <dt className="text-ink-500">{item.label}</dt>
                    <dd
                      className="min-w-0 break-all font-mono text-[12px] text-ink-800"
                      dir="ltr"
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {report.status === "resolved" && report.resolvedAt && (
            <p className="text-xs text-ink-500">
              {`${t("support.report.historyStatus.resolved")} · ${formatDateTime(report.resolvedAt)}`}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}

function HistorySection({ rp }) {
  const { t, historyStatus, reports, reloadHistory, categories } = rp;

  return (
    <section
      id="reports"
      aria-labelledby="reports-heading"
      className="scroll-mt-6 space-y-3"
    >
      <h2
        id="reports-heading"
        tabIndex={-1}
        className="text-[17px] font-semibold tracking-[-0.01em] text-ink-950 outline-none"
      >
        {t("support.report.historyTitle")}
      </h2>
      <Card className="overflow-hidden">
        {historyStatus === "loading" && (
          <div className="p-5">
            <LoadingState label={t("support.report.historyLoading")} rows={2} />
          </div>
        )}
        {historyStatus === "error" && (
          <div className="p-4">
            <InlineNotice tone="error">
              <div className="flex flex-col items-start gap-3">
                <p className="leading-6">
                  {t("support.report.historyError")}
                </p>
                <Button
                  variant="secondary"
                  icon={RefreshCw}
                  onClick={reloadHistory}
                >
                  {t("support.report.historyRetry")}
                </Button>
              </div>
            </InlineNotice>
          </div>
        )}
        {historyStatus === "ready" && reports.length === 0 && (
          <EmptyState
            icon={History}
            title={t("support.report.historyEmpty")}
          />
        )}
        {historyStatus === "ready" && reports.length > 0 && (
          <ul className="divide-y divide-paper-line">
            {reports.map((report, index) => (
              <HistoryRow
                key={report.id || report.reference || index}
                report={report}
                t={t}
                categories={categories}
              />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

export default function ReportProblem() {
  const rp = useReportProblem({ role: "client" });
  const { t, status, supportEmail } = rp;

  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6">
      <PageHeader
        title={t("support.report.title")}
        description={t("support.report.subtitle")}
      />

      <div className="space-y-3">
        <Card className="p-5 sm:p-6">
          {status === "sent" ? <SuccessPanel rp={rp} /> : <ReportForm rp={rp} />}
        </Card>

        {supportEmail && (
          <p className="px-1 text-sm leading-6 text-ink-600">
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex min-h-11 max-w-full items-center break-all font-medium text-ink-900 underline underline-offset-4 hover:text-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("support.report.emailFallback", { email: supportEmail })}
            </a>
          </p>
        )}
      </div>

      <HistorySection rp={rp} />
    </div>
  );
}
