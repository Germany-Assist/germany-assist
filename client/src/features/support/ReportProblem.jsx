import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { submitSupportReport } from "../../api/supportApi";
import { useT } from "../../i18n";
import {
  Button,
  Card,
  Field,
  InlineNotice,
  Input,
  PageHeader,
  Select,
  Textarea,
  errorText,
} from "../Dashboard/clientUi";

const SUPPORT_EMAILS = ["amer@germany-assist.de", "amr@germany-assist.de"];

const CATEGORIES = [
  { value: "account", labelKey: "support.report.category.account" },
  { value: "payment", labelKey: "support.report.category.payment" },
  { value: "order", labelKey: "support.report.category.order" },
  { value: "technical", labelKey: "support.report.category.technical" },
  { value: "abuse", labelKey: "support.report.category.abuse" },
  { value: "other", labelKey: "support.report.category.other" },
];

const EMPTY_FORM = {
  category: "account",
  subject: "",
  message: "",
};

export function ReportProblemForm({ onSent }) {
  const t = useT();
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (form.subject.trim().length < 3 || form.message.trim().length < 10) {
      setError(t("support.report.validation"));
      return;
    }

    setStatus("sending");
    setError("");
    try {
      await submitSupportReport({
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
        pageUrl:
          typeof window === "undefined"
            ? ""
            : `${window.location.pathname}${window.location.search}`,
      });
      setStatus("sent");
      setForm(EMPTY_FORM);
      onSent?.();
    } catch (err) {
      setStatus("idle");
      setError(errorText(err, t("support.report.error"), t));
    }
  };

  if (status === "sent") {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t("support.report.successTitle")}</p>
            <p className="mt-1 leading-6">{t("support.report.successBody")}</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setStatus("idle")}>
          {t("support.report.another")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && <InlineNotice tone="error">{error}</InlineNotice>}

      <Field label={t("support.report.category")} required>
        <Select
          value={form.category}
          onChange={(event) => update("category", event.target.value)}
        >
          {CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {t(category.labelKey)}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t("support.report.subject")} required>
        <Input
          value={form.subject}
          maxLength={150}
          onChange={(event) => update("subject", event.target.value)}
          placeholder={t("support.report.subjectPlaceholder")}
        />
      </Field>

      <Field
        label={t("support.report.message")}
        hint={t("support.report.messageHint")}
        required
      >
        <Textarea
          value={form.message}
          maxLength={5000}
          rows={6}
          onChange={(event) => update("message", event.target.value)}
          placeholder={t("support.report.messagePlaceholder")}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-ink-500">
          {t("support.report.replyHint")}
        </p>
        <Button
          type="submit"
          icon={Send}
          loading={status === "sending"}
          disabled={status === "sending"}
        >
          {t("support.report.submit")}
        </Button>
      </div>
    </form>
  );
}

export default function ReportProblem() {
  const t = useT();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("support.report.title")}
        description={t("support.report.subtitle")}
      />

      <Card className="p-5 sm:p-6">
        <ReportProblemForm />
      </Card>

      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          {t("support.report.emailTitle")}
        </p>
        <p className="mt-2 text-sm leading-6 text-ink-700">
          {t("support.report.emailBody")}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {SUPPORT_EMAILS.map((email) => (
            <a
              key={email}
              href={`mailto:${email}`}
              className="text-sm font-semibold text-ink-900 underline underline-offset-2 hover:text-ink-700"
            >
              {email}
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
