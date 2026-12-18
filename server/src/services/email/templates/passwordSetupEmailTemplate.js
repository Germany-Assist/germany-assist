import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

/**
 * Localized copy for the first-time password setup code email. The message
 * states the security purpose, that the code goes to the account's existing
 * email address, the 10-minute expiry, single use, and that requesting a
 * newer code invalidates this one.
 */
const COPY = {
  en: {
    greeting: (name) => `Hi ${name || "there"},`,
    subject: "Your password setup code — Germany Assist",
    title: "Set up your password",
    intro:
      "Use the one-time code below to set the first password for your Germany Assist account. You requested this code while signed in, so it was sent to this account's existing email address.",
    codeLabel: "Password setup code",
    expires: "This code expires in 10 minutes and can be used once.",
    latest: "Requesting a newer code invalidates this one.",
    footerHelp:
      "If you did not request this code, contact Germany Assist support immediately.",
  },
  de: {
    greeting: (name) => `Hallo ${name || "zusammen"},`,
    subject: "Dein Code zum Einrichten des Passworts — Germany Assist",
    title: "Passwort einrichten",
    intro:
      "Verwende den einmaligen Code unten, um das erste Passwort für dein Germany Assist Konto festzulegen. Du hast diesen Code im angemeldeten Zustand angefordert, daher wurde er an die vorhandene E-Mail-Adresse dieses Kontos gesendet.",
    codeLabel: "Code zum Einrichten des Passworts",
    expires:
      "Dieser Code läuft in 10 Minuten ab und kann nur einmal verwendet werden.",
    latest: "Wenn du einen neueren Code anforderst, wird dieser Code ungültig.",
    footerHelp:
      "Wenn du diesen Code nicht angefordert hast, kontaktiere bitte sofort den Germany Assist Support.",
  },
  ar: {
    greeting: (name) => `مرحباً ${name || "بك"},`,
    subject: "رمز إعداد كلمة المرور — Germany Assist",
    title: "إعداد كلمة المرور",
    intro:
      "استخدم الرمز ذي الاستخدام الواحد أدناه لتعيين أول كلمة مرور لحسابك في Germany Assist. لقد طلبت هذا الرمز أثناء تسجيل الدخول، لذلك أُرسل إلى البريد الإلكتروني الحالي الخاص بهذا الحساب.",
    codeLabel: "رمز إعداد كلمة المرور",
    expires: "تنتهي صلاحية هذا الرمز خلال 10 دقائق ويمكن استخدامه مرة واحدة فقط.",
    latest: "يؤدي طلب رمز أحدث إلى إبطال هذا الرمز.",
    footerHelp:
      "إذا لم تطلب هذا الرمز، فتواصل مع دعم Germany Assist فوراً.",
  },
};

const copyFor = (locale) => COPY[locale] || COPY.en;

export function passwordSetupSubjectLine({ locale = "en" } = {}) {
  return String(copyFor(locale).subject || "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

export function passwordSetupCodeEmail({
  locale = "en",
  name,
  code,
  expiresInMinutes = 10,
} = {}) {
  const resolvedLocale = Object.hasOwn(COPY, locale) ? locale : "en";
  const copy = COPY[resolvedLocale];
  const expires = String(copy.expires || "").replace(
    "10",
    String(expiresInMinutes),
  );
  const content = `
    <p>${escapeHtml(copy.greeting(name))}</p>
    <p>${escapeHtml(copy.intro)}</p>
    <p style="margin:16px 0; font-size:13px; color:#777;">${escapeHtml(
      copy.codeLabel,
    )}</p>
    <p style="margin:0 0 16px; font-size:28px; letter-spacing:6px; font-weight:700;">${escapeHtml(
      code ?? "",
    )}</p>
    <p>${escapeHtml(expires)}</p>
    <p>${escapeHtml(copy.latest)}</p>
    <p style="margin-top:18px; font-size:13px; color:#777;">${escapeHtml(
      copy.footerHelp,
    )}</p>
  `;
  return baseLayout({
    title: copy.title,
    content,
    lang: resolvedLocale,
    dir: resolvedLocale === "ar" ? "rtl" : "ltr",
  });
}

const passwordSetupEmailTemplate = {
  passwordSetupSubjectLine,
  passwordSetupCodeEmail,
};

export default passwordSetupEmailTemplate;
