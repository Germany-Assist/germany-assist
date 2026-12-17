import React, { useEffect, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  Badge,
  Button,
  C,
  Card,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Textarea,
  TYPE_SCALE,
  formatDateTime,
} from "../updatedDashboard/ui";
import { useReportProblem } from "./useReportProblem";

const MUTED_BUTTON_STYLE = {
  textDecoration: "underline",
  textUnderlineOffset: "3px",
  color: C.text,
};

const STATUS_META = {
  received: { key: "support.report.historyStatus.received", tone: "warn" },
  in_review: { key: "support.report.historyStatus.inReview", tone: "blue" },
  resolved: { key: "support.report.historyStatus.resolved", tone: "green" },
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
  return { label: t(meta.key), tone: meta.tone };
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
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        outline: "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
        <CheckCircle2
          size={18}
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: "2px", color: C.green }}
        />
        <div style={{ minWidth: 0 }}>
          <h2
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.sectionTitle + 2}px`,
              fontWeight: 600,
              color: C.text,
              lineHeight: 1.35,
            }}
          >
            {t("support.report.successTitle")}
          </h2>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: `${TYPE_SCALE.body}px`,
              lineHeight: 1.55,
              color: C.text,
            }}
          >
            {successText}
          </p>
        </div>
      </div>

      {reference && (
        <div
          style={{
            borderRadius: "10px",
            border: `1px solid ${C.border}`,
            background: C.light,
            padding: "12px 14px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.meta}px`,
              fontWeight: 600,
              color: C.muted,
            }}
          >
            {t("support.report.reference")}
          </p>
          <p
            className="font-mono"
            dir="ltr"
            style={{
              margin: "4px 0 0",
              fontSize: "15px",
              fontWeight: 600,
              color: C.text,
              overflowWrap: "anywhere",
            }}
          >
            {reference}
          </p>
        </div>
      )}

      <dl
        className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-[120px_1fr]"
        style={{
          margin: 0,
          borderRadius: "10px",
          border: `1px solid ${C.border}`,
          padding: "12px 14px",
          fontSize: `${TYPE_SCALE.body}px`,
          lineHeight: 1.5,
        }}
      >
        <dt style={{ color: C.muted }}>{t("support.report.category")}</dt>
        <dd
          style={{
            margin: 0,
            fontWeight: 600,
            color: C.text,
            overflowWrap: "anywhere",
          }}
        >
          {categoryLabelFor(categories, sentReport?.category, t)}
        </dd>
        <dt style={{ color: C.muted }}>{t("support.report.subject")}</dt>
        <dd
          style={{
            margin: 0,
            fontWeight: 600,
            color: C.text,
            overflowWrap: "anywhere",
          }}
        >
          {sentReport?.subject}
        </dd>
        {replyEmail && (
          <>
            <dt style={{ color: C.muted }}>{t("support.report.replyTo")}</dt>
            <dd
              dir="ltr"
              style={{
                margin: 0,
                fontWeight: 600,
                color: C.text,
                overflowWrap: "anywhere",
              }}
            >
              {replyEmail}
            </dd>
          </>
        )}
      </dl>

      {attached.length > 0 && (
        <div>
          <p
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.meta}px`,
              fontWeight: 600,
              color: C.muted,
            }}
          >
            {t("support.report.historyAttached")}
          </p>
          <dl
            style={{
              margin: "6px 0 0",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              fontSize: `${TYPE_SCALE.meta}px`,
            }}
          >
            {attached.map((item) => (
              <div
                key={item.label}
                style={{ display: "flex", flexWrap: "wrap", gap: "4px 8px" }}
              >
                <dt style={{ color: C.muted }}>{item.label}</dt>
                <dd
                  className="font-mono"
                  dir="ltr"
                  style={{
                    margin: 0,
                    color: C.text,
                    overflowWrap: "anywhere",
                  }}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px 16px",
        }}
      >
        <a
          href="#reports"
          onClick={scrollToReports}
          className="ga-target-link"
          style={{
            fontSize: `${TYPE_SCALE.body}px`,
            fontWeight: 600,
            color: C.blue,
            textDecoration: "underline",
          }}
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
    <form
      onSubmit={rp.submit}
      noValidate
      style={{ display: "flex", flexDirection: "column", gap: "16px" }}
    >
      {rp.category === "abuse" && (
        <div
          role="note"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            borderRadius: "10px",
            border: "1px solid rgb(var(--c-amber-200))",
            background: "rgb(var(--c-amber-50))",
            color: "rgb(var(--c-amber-700))",
            padding: "12px 14px",
            fontSize: `${TYPE_SCALE.body}px`,
            lineHeight: 1.5,
          }}
        >
          <AlertTriangle
            size={16}
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: "2px" }}
          />
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>
              {t("support.report.safetyTitle")}
            </p>
            <p style={{ margin: "4px 0 0" }}>{t("support.report.safetyBody")}</p>
          </div>
        </div>
      )}

      {rp.error && <ErrorBox>{rp.error}</ErrorBox>}

      {rp.draftRestored && (
        <div
          role="status"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            borderRadius: "10px",
            border: "1px solid rgb(var(--c-amber-200))",
            background: "rgb(var(--c-amber-50))",
            color: "rgb(var(--c-amber-700))",
            padding: "8px 12px",
            fontSize: `${TYPE_SCALE.body}px`,
            lineHeight: 1.5,
          }}
        >
          <span>{t("support.report.draftRestored")}</span>
          <Button
            variant="ghost"
            onClick={rp.discardDraft}
            style={MUTED_BUTTON_STYLE}
          >
            {t("support.report.draftDiscard")}
          </Button>
        </div>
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

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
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
        <p
          style={{
            margin: 0,
            textAlign: "end",
            fontSize: `${TYPE_SCALE.meta}px`,
            fontVariantNumeric: "tabular-nums",
            color: C.muted,
          }}
        >
          {form.subject.length}/150
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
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
        <p
          style={{
            margin: 0,
            textAlign: "end",
            fontSize: `${TYPE_SCALE.meta}px`,
            fontVariantNumeric: "tabular-nums",
            color: C.muted,
          }}
        >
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
        <div
          style={{
            borderRadius: "10px",
            border: `1px solid ${C.border}`,
            background: C.light,
            padding: "10px 12px",
            fontSize: `${TYPE_SCALE.meta}px`,
            lineHeight: 1.5,
            color: C.muted,
          }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: 600,
            }}
          >
            {t("support.report.contextTitle")}
          </p>
          {showOrigin && (
            <div
              style={{
                marginTop: "6px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "6px",
              }}
            >
              <span
                className="font-mono"
                dir="ltr"
                style={{
                  minWidth: 0,
                  fontSize: `${TYPE_SCALE.meta}px`,
                  color: C.text,
                  overflowWrap: "anywhere",
                }}
              >
                {rp.sourcePath}
              </span>
              <Button
                variant="ghost"
                onClick={rp.removeSourcePath}
                style={MUTED_BUTTON_STYLE}
              >
                {t("support.report.contextRemove")}
              </Button>
            </div>
          )}
          {showTechnicalAuto && (
            <div style={{ marginTop: "6px", display: "grid", gap: "4px" }}>
              {rp.sourcePath && (
                <span
                  className="font-mono"
                  dir="ltr"
                  style={{
                    minWidth: 0,
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.text,
                    overflowWrap: "anywhere",
                  }}
                >
                  {rp.sourcePath}
                </span>
              )}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "6px",
                }}
              >
                <span>{t("support.report.contextAuto")}</span>
                <Button
                  variant="ghost"
                  onClick={rp.removeDiagnostics}
                  style={MUTED_BUTTON_STYLE}
                >
                  {t("support.report.contextRemove")}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div
          style={{
            flex: "1 1 200px",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "3px",
            fontSize: `${TYPE_SCALE.body}px`,
            lineHeight: 1.5,
            color: C.muted,
          }}
        >
          <p style={{ margin: 0 }}>
            {rp.profileEmail
              ? t("support.report.replyHint", { email: rp.profileEmail })
              : t("support.report.replyHintGeneric")}
          </p>
          {rp.draftSaved && (
            <p style={{ margin: 0 }}>{t("support.report.draftSaved")}</p>
          )}
        </div>
        <Button
          type="submit"
          icon={Send}
          loading={rp.status === "sending"}
          disabled={rp.status === "sending"}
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
  const metaLine = [categoryLabel, formatDateTime(report.createdAt)]
    .filter(Boolean)
    .join(" · ");

  return (
    <li style={{ padding: "14px 16px" }}>
      <details className="group">
        <summary
          className="flex min-h-11 cursor-pointer list-none flex-wrap items-start justify-between gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 [&::-webkit-details-marker]:hidden"
        >
          <div style={{ minWidth: 0, flex: "1 1 200px" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "6px 10px",
              }}
            >
              <span
                className="font-mono"
                dir="ltr"
                style={{
                  fontSize: `${TYPE_SCALE.meta}px`,
                  fontWeight: 600,
                  color: C.text,
                }}
              >
                {report.reference}
              </span>
              <Badge tone={status.tone}>
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full bg-current"
                />
                {status.label}
              </Badge>
            </div>
            <p
              style={{
                margin: "5px 0 0",
                fontSize: `${TYPE_SCALE.body + 0.5}px`,
                fontWeight: 600,
                color: C.text,
                lineHeight: 1.4,
                overflowWrap: "anywhere",
              }}
            >
              {report.subject}
            </p>
            <p
              style={{
                margin: "3px 0 0",
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.muted,
                lineHeight: 1.45,
              }}
            >
              {metaLine}
            </p>
          </div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              minHeight: 44,
              fontSize: `${TYPE_SCALE.meta}px`,
              fontWeight: 600,
              color: C.text,
            }}
          >
            {t("support.report.historyDetails")}
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div
          style={{
            marginTop: "8px",
            paddingTop: "12px",
            borderTop: `1px solid ${C.border}`,
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <p
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              fontSize: `${TYPE_SCALE.body}px`,
              lineHeight: 1.6,
              color: C.text,
            }}
          >
            {report.message}
          </p>
          {attached.length > 0 && (
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: `${TYPE_SCALE.meta}px`,
                  fontWeight: 600,
                  color: C.muted,
                }}
              >
                {t("support.report.historyAttached")}
              </p>
              <dl
                style={{
                  margin: "6px 0 0",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: `${TYPE_SCALE.meta}px`,
                }}
              >
                {attached.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "4px 8px",
                    }}
                  >
                    <dt style={{ color: C.muted }}>{item.label}</dt>
                    <dd
                      className="font-mono"
                      dir="ltr"
                      style={{
                        margin: 0,
                        color: C.text,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {report.status === "resolved" && report.resolvedAt && (
            <p
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.muted,
              }}
            >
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
      className="scroll-mt-6"
      style={{ display: "flex", flexDirection: "column", gap: "10px" }}
    >
      <h2
        id="reports-heading"
        tabIndex={-1}
        style={{
          margin: 0,
          fontSize: `${TYPE_SCALE.sectionTitle + 2}px`,
          fontWeight: 600,
          color: C.text,
          letterSpacing: "-0.01em",
          outline: "none",
        }}
      >
        {t("support.report.historyTitle")}
      </h2>
      <Card className="overflow-hidden">
        {historyStatus === "loading" && (
          <Loading label={t("support.report.historyLoading")} />
        )}
        {historyStatus === "error" && (
          <div style={{ padding: "12px" }}>
            <ErrorBox>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: "10px",
                }}
              >
                <span>{t("support.report.historyError")}</span>
                <Button
                  variant="secondary"
                  icon={RefreshCw}
                  onClick={reloadHistory}
                >
                  {t("support.report.historyRetry")}
                </Button>
              </div>
            </ErrorBox>
          </div>
        )}
        {historyStatus === "ready" && reports.length === 0 && (
          <EmptyState title={t("support.report.historyEmpty")} />
        )}
        {historyStatus === "ready" && reports.length > 0 && (
          <ul className="divide-y divide-paper-line" style={{ margin: 0, padding: 0, listStyle: "none" }}>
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

export default function ProviderReportProblem() {
  const rp = useReportProblem({ role: "provider" });
  const { t, status, supportEmail } = rp;

  return (
    <div className="ga-page-enter">
      <div className="mx-auto w-full max-w-[720px] space-y-5">
        <PageHeader
          title={t("support.report.title")}
          subtitle={t("support.report.subtitle")}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <Card style={{ padding: "16px" }}>
            {status === "sent" ? (
              <SuccessPanel rp={rp} />
            ) : (
              <ReportForm rp={rp} />
            )}
          </Card>

          {supportEmail && (
            <p
              style={{
                margin: 0,
                padding: "0 4px",
                fontSize: `${TYPE_SCALE.body}px`,
                lineHeight: 1.5,
                color: C.muted,
              }}
            >
              <a
                href={`mailto:${supportEmail}`}
                className="ga-target-link"
                style={{
                  color: C.blue,
                  fontWeight: 600,
                  textDecoration: "underline",
                  overflowWrap: "anywhere",
                  maxWidth: "100%",
                }}
              >
                {t("support.report.emailFallback", { email: supportEmail })}
              </a>
            </p>
          )}
        </div>

        <HistorySection rp={rp} />
      </div>
    </div>
  );
}
