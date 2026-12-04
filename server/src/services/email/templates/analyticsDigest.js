import baseEmailLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";

/**
 * Super Admin analytics digests. Both builders are pure functions: the cron
 * gathers the numbers and passes a plain object, this module only renders.
 */

const numberFormatter = new Intl.NumberFormat("en-IE");
const moneyFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const asNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) => numberFormatter.format(asNumber(value));
const formatMoney = (value) => moneyFormatter.format(asNumber(value));
const formatAverage = (value) => {
  const average = asNumber(value);
  return Number.isInteger(average)
    ? formatNumber(average)
    : average.toFixed(1);
};

const row = (label, value) => `
  <tr>
    <td style="padding:6px 12px 6px 0; color:#666;">${escapeHtml(label)}</td>
    <td style="padding:6px 0; color:#111; font-weight:600; text-align:right;">${escapeHtml(
      value,
    )}</td>
  </tr>`;

const table = (rows) => `
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; margin:12px 0;">
    ${rows.join("")}
  </table>`;

const kpiRows = (data) => [
  row("Visitors", formatNumber(data.visitors)),
  row("Sessions", formatNumber(data.sessions)),
  row("Registrations", formatNumber(data.registrations)),
  row("Verified registrations", formatNumber(data.verifiedRegistrations)),
  row("Activated users", formatNumber(data.activatedUsers)),
  row("Paid orders", formatNumber(data.paidOrders)),
  row("GMV", formatMoney(data.gmvEur)),
  row("Net platform revenue", formatMoney(data.netRevenueEur)),
  row("Failed payments", formatNumber(data.failedPayments)),
  row("New disputes", formatNumber(data.disputesOpened)),
  row("Verification backlog (>48h)", formatNumber(data.verificationBacklog)),
];

const alertBlock = (alert) => {
  if (!alert) return "";
  const severity = String(alert.severity || "warning").toUpperCase();
  return `
    <div style="margin:16px 0; padding:12px 14px; border-left:4px solid ${
      alert.severity === "critical" ? "#b91c1c" : "#d97706"
    }; background:#fef3c7;">
      <p style="margin:0 0 4px; font-weight:700; color:#111;">
        ${escapeHtml(severity)} · ${escapeHtml(alert.title)}
      </p>
      <p style="margin:0; color:#444;">${escapeHtml(alert.detail)}</p>
    </div>`;
};

const sectionTitle = (label) =>
  `<h3 style="margin:18px 0 4px; font-size:15px; color:#111;">${escapeHtml(
    label,
  )}</h3>`;

const countriesSection = (countries) => {
  if (!Array.isArray(countries) || countries.length === 0) return "";
  return `
    ${sectionTitle("Top countries (last 7 days)")}
    ${table(
      countries.map((item) =>
        row(
          item.country || "unknown",
          `${formatNumber(item.visitors)} visits · ${formatNumber(
            item.registrations,
          )} registrations`,
        ),
      ),
    )}`;
};

const channelsSection = (channels) => {
  if (!Array.isArray(channels) || channels.length === 0) return "";
  return `
    ${sectionTitle("Channels (last 7 days)")}
    ${table(
      channels.map((item) =>
        row(
          item.channel || "direct",
          `${formatNumber(item.visitors)} visitors · ${formatNumber(
            item.sessions,
          )} sessions`,
        ),
      ),
    )}`;
};

const guardrailsSection = (guardrails) => {
  if (!guardrails || Object.keys(guardrails).length === 0) return "";
  const percent = (value) => `${asNumber(value).toFixed(1)}%`;
  const hours = (value) => `${asNumber(value).toFixed(1)}h`;
  return `
    ${sectionTitle("Guardrails")}
    ${table([
      row("Dispute rate", percent(guardrails.disputeRate)),
      row("Refund rate", percent(guardrails.refundRate)),
      row("Payment failure rate", percent(guardrails.paymentFailureRate)),
      row("Median provider response", hours(guardrails.medianResponseHours)),
      row("Verification backlog age", hours(guardrails.backlogAgeHours)),
      row("Top-10 provider share", percent(guardrails.top10ProviderShare)),
    ])}`;
};

const footerNote = `
  <p style="margin:18px 0 0; font-size:13px; color:#666;">
    Open the
    <a href="${FRONTEND_URL}/dashboard/analytics" style="color:#1d4ed8;">analytics dashboard</a>
    for the full breakdown.
  </p>`;

export function dailyDigest(data = {}) {
  const date = data.date || data.periodLabel || "yesterday";
  const content = `
    <p style="margin-top:0;">Yesterday at a glance — <strong>${escapeHtml(
      date,
    )}</strong> (UTC).</p>
    ${table(kpiRows(data))}
    ${countriesSection(data.topCountries)}
    ${channelsSection(data.channels)}
    ${guardrailsSection(data.guardrails)}
    ${data.topAlert ? `<p style="margin:0 0 6px; font-weight:600;">Top alert</p>${alertBlock(data.topAlert)}` : '<p style="margin:12px 0; color:#166534;">No threshold alerts fired.</p>'}
    ${footerNote}
  `;

  return baseEmailLayout({
    title: `Daily pulse · ${date}`,
    content,
  });
}

export function weeklyDigest(data = {}) {
  const label = data.periodLabel || `${data.from || ""} – ${data.to || ""}`;
  const days = asNumber(data.days) || 7;
  const averages = [
    row("Visitors / day", formatAverage(asNumber(data.visitors) / days)),
    row("Registrations / day", formatAverage(asNumber(data.registrations) / days)),
    row("GMV / day", formatMoney(asNumber(data.gmvEur) / days)),
  ];

  const content = `
    <p style="margin-top:0;">Business review — <strong>${escapeHtml(
      label,
    )}</strong> (UTC).</p>
    <h3 style="margin:16px 0 4px; font-size:15px; color:#111;">Totals</h3>
    ${table(kpiRows(data))}
    <h3 style="margin:16px 0 4px; font-size:15px; color:#111;">Daily averages</h3>
    ${table(averages)}
    ${data.topAlert ? `<p style="margin:0 0 6px; font-weight:600;">Top alert</p>${alertBlock(data.topAlert)}` : '<p style="margin:12px 0; color:#166534;">No threshold alerts fired.</p>'}
    ${footerNote}
  `;

  return baseEmailLayout({
    title: `Weekly business review · ${label}`,
    content,
  });
}

export default { dailyDigest, weeklyDigest };
