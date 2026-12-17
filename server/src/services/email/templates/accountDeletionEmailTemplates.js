import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const COPY = {
  en: {
    greeting: (name) => `Hi ${name || "there"},`,
    footerHelp:
      "If you did not request this change, contact Germany Assist support immediately.",
    cancelLabel: "Cancel deletion",
    request: {
      subject: "Account deletion scheduled — Germany Assist",
      title: "Your account deletion is scheduled",
      intro:
        "We received your request to delete your Germany Assist account. Your account is deactivated immediately and will be permanently anonymized after the 14-day grace period.",
      scheduledLabel: "Deletion scheduled for",
      cancelHelp:
        "You can cancel any time before that date using the one-time link below. Signing in and cancelling restores your account and paused services.",
    },
    reminder: {
      subject: "Reminder: your account will be deleted in 48 hours",
      title: "Your account deletion is approaching",
      intro:
        "This is a reminder that your Germany Assist account is scheduled for deletion within the next 48 hours.",
      scheduledLabel: "Deletion scheduled for",
      cancelHelp:
        "If you want to keep your account, sign in and cancel the deletion before the scheduled time.",
    },
    blocked: {
      subject: "Account deletion paused — action required",
      title: "Your account deletion could not be completed",
      intro:
        "Your scheduled account deletion could not run because some preconditions are not resolved yet. Your account has not been deleted.",
      reasonLabel: "What is blocking deletion",
      help:
        "Resolve the items above and submit a new deletion request once they are cleared. A new request starts a fresh 14-day grace period.",
    },
    cancelled: {
      subject: "Your account deletion was cancelled",
      title: "Account deletion cancelled",
      intro:
        "Your scheduled account deletion was cancelled. Your account is active again and any services paused for the deletion have been restored.",
    },
    cancelledByAdmin: {
      subject: "Your account deletion was cancelled by support",
      title: "Account deletion cancelled by support",
      intro:
        "A Germany Assist administrator cancelled your scheduled account deletion. Your account is active again and any services paused for the deletion have been restored.",
    },
    completed: {
      subject: "Your Germany Assist account has been deleted",
      title: "Account deletion completed",
      intro:
        "Your Germany Assist account has been permanently deactivated and your personal profile data has been anonymized.",
      retention:
        "Financial records such as orders, invoices, payouts, withdrawals and disputes are retained in anonymized form where legally required.",
    },
    otp: {
      subject: "Your account deletion verification code",
      title: "Confirm your account deletion",
      intro:
        "Use the one-time verification code below to confirm your account deletion request.",
      codeLabel: "Verification code",
      expires: "This code expires in 10 minutes and can be used once.",
    },
  },
  de: {
    greeting: (name) => `Hallo ${name || "zusammen"},`,
    footerHelp:
      "Wenn du diese Änderung nicht veranlasst hast, kontaktiere bitte sofort den Germany Assist Support.",
    cancelLabel: "Löschung abbrechen",
    request: {
      subject: "Kontolöschung geplant — Germany Assist",
      title: "Deine Kontolöschung ist geplant",
      intro:
        "Wir haben deinen Antrag zur Löschung deines Germany Assist Kontos erhalten. Dein Konto wird sofort deaktiviert und nach der 14-tägigen Frist dauerhaft anonymisiert.",
      scheduledLabel: "Löschung geplant für",
      cancelHelp:
        "Du kannst bis zu diesem Zeitpunkt jederzeit über den einmaligen Link unten abbrechen. Nach dem Anmelden und Abbrechen werden dein Konto und pausierte Dienste wiederhergestellt.",
    },
    reminder: {
      subject: "Erinnerung: Dein Konto wird in 48 Stunden gelöscht",
      title: "Deine Kontolöschung steht bevor",
      intro:
        "Dies ist eine Erinnerung, dass dein Germany Assist Konto innerhalb der nächsten 48 Stunden zur Löschung vorgesehen ist.",
      scheduledLabel: "Löschung geplant für",
      cancelHelp:
        "Wenn du dein Konto behalten möchtest, melde dich an und brich die Löschung vor dem geplanten Zeitpunkt ab.",
    },
    blocked: {
      subject: "Kontolöschung pausiert — Handlung erforderlich",
      title: "Deine Kontolöschung konnte nicht abgeschlossen werden",
      intro:
        "Deine geplante Kontolöschung konnte nicht ausgeführt werden, weil einige Voraussetzungen noch nicht erfüllt sind. Dein Konto wurde nicht gelöscht.",
      reasonLabel: "Was die Löschung blockiert",
      help:
        "Kläre die oben genannten Punkte und stelle danach einen neuen Löschantrag. Ein neuer Antrag startet eine neue 14-tägige Frist.",
    },
    cancelled: {
      subject: "Deine Kontolöschung wurde abgebrochen",
      title: "Kontolöschung abgebrochen",
      intro:
        "Deine geplante Kontolöschung wurde abgebrochen. Dein Konto ist wieder aktiv und alle für die Löschung pausierten Dienste wurden wiederhergestellt.",
    },
    cancelledByAdmin: {
      subject: "Deine Kontolöschung wurde vom Support abgebrochen",
      title: "Kontolöschung durch den Support abgebrochen",
      intro:
        "Ein Administrator von Germany Assist hat deine geplante Kontolöschung abgebrochen. Dein Konto ist wieder aktiv und alle für die Löschung pausierten Dienste wurden wiederhergestellt.",
    },
    completed: {
      subject: "Dein Germany Assist Konto wurde gelöscht",
      title: "Kontolöschung abgeschlossen",
      intro:
        "Dein Germany Assist Konto wurde dauerhaft deaktiviert und deine persönlichen Profildaten wurden anonymisiert.",
      retention:
        "Finanzunterlagen wie Bestellungen, Rechnungen, Auszahlungen, Abhebungen und Streitfälle werden, soweit gesetzlich erforderlich, in anonymisierter Form aufbewahrt.",
    },
    otp: {
      subject: "Dein Bestätigungscode für die Kontolöschung",
      title: "Kontolöschung bestätigen",
      intro:
        "Verwende den folgenden einmaligen Bestätigungscode, um deinen Antrag zur Kontolöschung zu bestätigen.",
      codeLabel: "Bestätigungscode",
      expires: "Dieser Code läuft in 10 Minuten ab und kann nur einmal verwendet werden.",
    },
  },
  ar: {
    greeting: (name) => `مرحباً ${name || "بك"},`,
    footerHelp:
      "إذا لم تطلب هذا التغيير، فتواصل مع دعم Germany Assist فوراً.",
    cancelLabel: "إلغاء الحذف",
    request: {
      subject: "تمت جدولة حذف الحساب — Germany Assist",
      title: "تمت جدولة حذف حسابك",
      intro:
        "لقد استلمنا طلبك لحذف حسابك في Germany Assist. سيتم تعطيل حسابك فوراً وسيتم إخفاء هويتك نهائياً بعد فترة السماح البالغة 14 يوماً.",
      scheduledLabel: "موعد الحذف المقرر",
      cancelHelp:
        "يمكنك إلغاء الطلب في أي وقت قبل ذلك الموعد عبر الرابط لاستخدام مرة واحدة أدناه. تسجيل الدخول والإلغاء يستعيدان حسابك والخدمات المتوقفة.",
    },
    reminder: {
      subject: "تذكير: سيتم حذف حسابك خلال 48 ساعة",
      title: "موعد حذف حسابك يقترب",
      intro:
        "هذا تذكير بأن حسابك في Germany Assist مجدول للحذف خلال الـ 48 ساعة القادمة.",
      scheduledLabel: "موعد الحذف المقرر",
      cancelHelp:
        "إذا كنت ترغب في الاحتفاظ بحسابك، فسجّل الدخول وألغِ الحذف قبل الموعد المقرر.",
    },
    blocked: {
      subject: "تم إيقاف حذف الحساب — مطلوب إجراء",
      title: "تعذر إكمال حذف حسابك",
      intro:
        "تعذر تنفيذ حذف حسابك المجدول لأن بعض المتطلبات لم تُحل بعد. لم يتم حذف حسابك.",
      reasonLabel: "ما يمنع الحذف",
      help:
        "يرجى حل العناصر أعلاه ثم تقديم طلب حذف جديد بعد إزالتها. يبدأ الطلب الجديد فترة سماح جديدة مدتها 14 يوماً.",
    },
    cancelled: {
      subject: "تم إلغاء حذف حسابك",
      title: "تم إلغاء حذف الحساب",
      intro:
        "تم إلغاء حذف حسابك المجدول. حسابك نشط مرة أخرى وتمت استعادة أي خدمات تم إيقافها بسبب الحذف.",
    },
    cancelledByAdmin: {
      subject: "تم إلغاء حذف حسابك بواسطة الدعم",
      title: "تم إلغاء حذف الحساب بواسطة الدعم",
      intro:
        "ألغى أحد مسؤولي Germany Assist حذف حسابك المجدول. حسابك نشط مرة أخرى وتمت استعادة أي خدمات تم إيقافها بسبب الحذف.",
    },
    completed: {
      subject: "تم حذف حسابك في Germany Assist",
      title: "اكتمل حذف الحساب",
      intro:
        "تم تعطيل حسابك في Germany Assist نهائياً وتم إخفاء هوية بيانات ملفك الشخصي.",
      retention:
        "يتم الاحتفاظ بالسجلات المالية مثل الطلبات والفواتير والمدفوعات والسحوبات والنزاعات بصيغة مجهولة الهوية حيثما يقتضي القانون ذلك.",
    },
    otp: {
      subject: "رمز التحقق لحذف حسابك",
      title: "تأكيد حذف حسابك",
      intro:
        "استخدم رمز التحقق لاستخدام مرة واحدة أدناه لتأكيد طلب حذف حسابك.",
      codeLabel: "رمز التحقق",
      expires: "تنتهي صلاحية هذا الرمز خلال 10 دقائق ويمكن استخدامه مرة واحدة فقط.",
    },
  },
};

const copyFor = (locale) => COPY[locale] || COPY.en;

function parseDateValue(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAccountDeletionDate(value, locale = "en") {
  const date = parseDateValue(value);
  if (!date) return "";
  const localeTag = locale === "de" ? "de-DE" : locale === "ar" ? "ar" : "en-GB";
  try {
    return new Intl.DateTimeFormat(localeTag, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function scheduledForHtml({ scheduledFor, locale, label }) {
  const date = parseDateValue(scheduledFor);
  if (!date) return "";
  const iso = date.toISOString();
  const human = formatAccountDeletionDate(date, locale);
  return `
    <p style="margin:12px 0;"><strong>${escapeHtml(label)}:</strong>
      <time datetime="${escapeHtml(iso)}">${escapeHtml(human)}</time>
    </p>
  `;
}

function cancelLinkHtml(cancelUrl, label) {
  if (!cancelUrl) return "";
  return `
    <p style="margin:18px 0;">
      <a href="${escapeHtml(cancelUrl)}" style="color:#1d4ed8; font-weight:600;">${escapeHtml(label)}</a>
    </p>
  `;
}

export function accountDeletionSubjectLine({
  type = "request",
  locale = "en",
} = {}) {
  const copy = copyFor(locale);
  const entry = copy[type] || copy.request;
  return String(entry.subject || "").replace(/[\r\n]+/g, " ").trim();
}

export function accountDeletionRequestEmail({
  locale = "en",
  name,
  scheduledFor,
  cancelUrl,
  requestedAt,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.request;
  const requestLine = requestedAt
    ? `<p style="margin:4px 0; color:#777; font-size:13px;">${escapeHtml(
        new Date(requestedAt).toISOString(),
      )}</p>`
    : "";
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    ${scheduledForHtml({
      scheduledFor,
      locale,
      label: section.scheduledLabel,
    })}
    ${requestLine}
    <p>${escapeHtml(section.cancelHelp)}</p>
    ${cancelLinkHtml(cancelUrl, copy.cancelLabel)}
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

export function accountDeletionReminderEmail({
  locale = "en",
  name,
  scheduledFor,
  cancelUrl,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.reminder;
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    ${scheduledForHtml({
      scheduledFor,
      locale,
      label: section.scheduledLabel,
    })}
    <p>${escapeHtml(section.cancelHelp)}</p>
    ${cancelLinkHtml(cancelUrl, copy.cancelLabel)}
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

const BLOCKER_COPY = {
  en: {
    available_balance:
      "You still have an available balance. Withdraw or settle it before deleting your account.",
    pending_withdrawal:
      "A withdrawal is still being processed. Wait until it is paid.",
    open_orders:
      "You have {count} open order(s). Wait until they are completed, cancelled or refunded.",
    open_disputes:
      "You have {count} open dispute(s). Wait until they are resolved.",
    pending_earnings:
      "You still have unsettled pending earnings. Wait for them to settle or withdraw them first.",
    provider_org:
      "Your organisation still has remaining team members, active services or active events. Remove, transfer or close them first.",
    pending_request: "A deletion request is already pending for this account.",
    auth_change_lock:
      "A recent password or two-factor change locks account deletion for 24 hours. Please try again after the lock expires.",
    admin_not_eligible:
      "Administrator accounts cannot use self-service account deletion.",
    missing_user: "The account record could not be found.",
  },
  de: {
    available_balance:
      "Du hast noch ein verfügbares Guthaben. Hebe es ab oder gleiche es aus, bevor du dein Konto löschst.",
    pending_withdrawal:
      "Eine Auszahlung wird noch bearbeitet. Warte, bis sie bezahlt wurde.",
    open_orders:
      "Du hast {count} offene Bestellung(en). Warte, bis sie abgeschlossen, storniert oder erstattet sind.",
    open_disputes:
      "Du hast {count} offene Streitfälle. Warte, bis sie gelöst sind.",
    pending_earnings:
      "Du hast noch nicht abgerechnete Einnahmen. Warte auf die Abrechnung oder hebe sie zuerst ab.",
    provider_org:
      "Deine Organisation hat noch Teammitglieder, aktive Leistungen oder aktive Events. Entferne, übertrage oder schließe sie zuerst.",
    pending_request:
      "Für dieses Konto ist bereits eine Löschanfrage ausstehend.",
    auth_change_lock:
      "Eine kürzliche Passwort- oder Zwei-Faktor-Änderung sperrt die Kontolöschung für 24 Stunden.",
    admin_not_eligible:
      "Administratorkonten können die Selbstlöschung nicht nutzen.",
    missing_user: "Der Kontodatensatz konnte nicht gefunden werden.",
  },
  ar: {
    available_balance:
      "لا يزال لديك رصيد متاح. اسحبه أو سوّه قبل حذف حسابك.",
    pending_withdrawal:
      "لا يزال هناك طلب سحب قيد المعالجة. انتظر حتى يتم دفعه.",
    open_orders:
      "لديك {count} طلب/طلبات مفتوحة. انتظر حتى تكتمل أو تُلغى أو تُسترد.",
    open_disputes:
      "لديك {count} نزاع/نزاعات مفتوحة. انتظر حتى تتم تسويتها.",
    pending_earnings:
      "لا تزال لديك أرباح معلّقة غير مسوّاة. انتظر تسويتها أو اسحبها أولًا.",
    provider_org:
      "لا تزال مؤسستك تضم أعضاء فريق أو خدمات نشطة أو فعاليات نشطة. أزلهم أو انقلهم أو أغلقهم أولًا.",
    pending_request: "يوجد بالفعل طلب حذف معلّق لهذا الحساب.",
    auth_change_lock:
      "تغيير حديث لكلمة المرور أو المصادقة الثنائية يقفل حذف الحساب لمدة 24 ساعة.",
    admin_not_eligible:
      "لا يمكن لحسابات المسؤولين استخدام الحذف الذاتي.",
    missing_user: "تعذّر العثور على سجل الحساب.",
  },
};

function blockerReasonText(blocker, locale) {
  if (!blocker) return "";
  if (typeof blocker === "string") return blocker;
  const code = typeof blocker.code === "string" ? blocker.code : "";
  const copy = BLOCKER_COPY[locale] || BLOCKER_COPY.en;
  const template = copy[code];
  if (template) {
    return template.replace(/\{count\}/g, String(blocker.count ?? ""));
  }
  return blocker.message || code;
}

export function accountDeletionBlockedEmail({
  locale = "en",
  name,
  blockedReason,
  blockers = [],
} = {}) {
  const copy = copyFor(locale);
  const section = copy.blocked;
  const reasons = [];
  if (Array.isArray(blockers)) {
    for (const blocker of blockers) {
      if (!blocker) continue;
      const message = blockerReasonText(blocker, locale);
      if (message && !reasons.includes(message)) reasons.push(message);
    }
  }
  if (reasons.length === 0 && blockedReason) reasons.push(String(blockedReason));
  const list =
    reasons.length > 0
      ? `<ul style="margin:8px 0 16px 18px; padding:0;">${reasons
          .map((reason) => `<li style="margin:4px 0;">${escapeHtml(reason)}</li>`)
          .join("")}</ul>`
      : "";
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    <p style="margin:12px 0 4px;"><strong>${escapeHtml(
      section.reasonLabel,
    )}:</strong></p>
    ${list}
    <p>${escapeHtml(section.help)}</p>
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

export function accountDeletionCancelledEmail({
  locale = "en",
  name,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.cancelled;
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

export function accountDeletionAdminCancelledEmail({
  locale = "en",
  name,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.cancelledByAdmin;
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

export function accountDeletionCompletedEmail({
  locale = "en",
  name,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.completed;
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    <p>${escapeHtml(section.retention)}</p>
  `;
  return baseLayout({ title: section.title, content });
}

export function accountDeletionOtpEmail({
  locale = "en",
  name,
  code,
  expiresInMinutes = 10,
} = {}) {
  const copy = copyFor(locale);
  const section = copy.otp;
  const expires = String(section.expires || "").replace(
    "10",
    String(expiresInMinutes),
  );
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(section.intro)}</p>
    <p style="margin:16px 0; font-size:13px; color:#777;">${escapeHtml(
      section.codeLabel,
    )}</p>
    <p style="margin:0 0 16px; font-size:28px; letter-spacing:6px; font-weight:700;">${escapeHtml(
      code ?? "",
    )}</p>
    <p>${escapeHtml(expires)}</p>
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({ title: section.title, content });
}

const accountDeletionEmailTemplates = {
  accountDeletionSubjectLine,
  accountDeletionRequestEmail,
  accountDeletionReminderEmail,
  accountDeletionBlockedEmail,
  accountDeletionCancelledEmail,
  accountDeletionAdminCancelledEmail,
  accountDeletionCompletedEmail,
  accountDeletionOtpEmail,
};

export default accountDeletionEmailTemplates;
