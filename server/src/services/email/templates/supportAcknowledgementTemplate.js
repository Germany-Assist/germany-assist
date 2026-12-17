import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const COPY = {
  en: {
    title: "We received your report",
    intro: "We saved your report with reference",
    referenceLabel: "Reference",
    subjectLabel: "Subject",
    messageLabel: "Your message",
    submittedLabel: "Submitted",
    next:
      "The Germany Assist team will review your report and reply to the email address on your account.",
    viewReports: "View your reports",
    helper:
      "You can check the status of this report under Your reports. If you need to add something, email us at",
    subjectLine: "Report received",
  },
  de: {
    title: "Wir haben deinen Bericht erhalten",
    intro: "Wir haben deinen Bericht mit der Referenz gespeichert:",
    referenceLabel: "Referenz",
    subjectLabel: "Betreff",
    messageLabel: "Deine Nachricht",
    submittedLabel: "Eingereicht",
    next:
      "Das Team von Germany Assist prüft deinen Bericht und antwortet an die E-Mail-Adresse deines Kontos.",
    viewReports: "Deine Berichte anzeigen",
    helper:
      "Du kannst den Status dieses Berichts unter „Deine Berichte“ verfolgen. Wenn du etwas ergänzen möchtest, schreib uns an",
    subjectLine: "Bericht erhalten",
  },
  ar: {
    title: "لقد استلمنا بلاغك",
    intro: "تم حفظ بلاغك بالمرجع:",
    referenceLabel: "المرجع",
    subjectLabel: "الموضوع",
    messageLabel: "رسالتك",
    submittedLabel: "تاريخ الإرسال",
    next:
      "سيراجع فريق Germany Assist بلاغك ويرد على عنوان البريد الإلكتروني المرتبط بحسابك.",
    viewReports: "عرض بلاغاتك",
    helper:
      "يمكنك متابعة حالة هذا البلاغ ضمن «بلاغاتك». إذا أردت إضافة معلومة، راسلنا على",
    subjectLine: "تم استلام البلاغ",
  },
};

const copyFor = (locale) => COPY[locale] || COPY.en;

const singleLine = (value = "") =>
  String(value)
    .replace(/\s+/g, " ")
    .trim();

export function supportAcknowledgementSubject({ locale, reference, subject }) {
  const copy = copyFor(locale);
  return singleLine(
    `${copy.subjectLine} ${reference} — ${singleLine(subject)}`,
  );
}

export function supportAcknowledgementEmail({
  reference,
  subject,
  message,
  locale = "en",
  reportsUrl,
  supportEmail,
  submittedAt,
}) {
  const copy = copyFor(locale);
  const url = reportsUrl || "/dashboard/report#reports";
  const submittedRow = submittedAt
    ? `<tr>
        <td style="padding:2px 12px 2px 0; color:#777;">${escapeHtml(copy.submittedLabel)}</td>
        <td style="padding:2px 0;">${escapeHtml(submittedAt)}</td>
      </tr>`
    : "";

  const content = `
    <p>${escapeHtml(copy.intro)} <strong>${escapeHtml(reference)}</strong></p>

    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">${escapeHtml(copy.subjectLabel)}</td>
        <td style="padding:2px 0;"><strong>${escapeHtml(subject || "")}</strong></td>
      </tr>
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">${escapeHtml(copy.referenceLabel)}</td>
        <td style="padding:2px 0;"><strong>${escapeHtml(reference)}</strong></td>
      </tr>
      ${submittedRow}
    </table>

    <p style="margin:16px 0 8px; color:#777; font-size:13px;">${escapeHtml(copy.messageLabel)}</p>
    <div style="border-left:3px solid #0a0a0a; padding:8px 12px; background:#fafafa; white-space:pre-wrap;">${escapeHtml(
      message || "",
    )}</div>

    <p style="margin-top:18px;">${escapeHtml(copy.next)}</p>

    <p style="margin-top:18px; font-size:14px;">
      <a href="${escapeHtml(url)}" style="color:#1d4ed8;">${escapeHtml(copy.viewReports)}</a>
    </p>

    <p style="margin-top:18px; font-size:13px; color:#777;">
      ${escapeHtml(copy.helper)}
      <a href="mailto:${escapeHtml(supportEmail || "")}" style="color:#1d4ed8;">${escapeHtml(supportEmail || "")}</a>.
    </p>
  `;

  return baseLayout({
    title: copy.title,
    content,
  });
}

export default supportAcknowledgementEmail;
