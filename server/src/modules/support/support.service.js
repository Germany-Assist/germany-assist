import crypto from "node:crypto";
import { Op, fn, col } from "sequelize";
import db from "../../database/index.js";
import emailService from "../../services/email/email.service.js";
import {
  SUPPORT_CONTACT_EMAIL,
  SUPPORT_REPORT_CATEGORIES,
  SUPPORT_REPORT_RECIPIENTS,
} from "../../configs/support.config.js";
import { FRONTEND_URL } from "../../configs/serverConfig.js";
import { supportReportEmail } from "../../services/email/templates/supportReportTemplate.js";
import {
  supportAcknowledgementEmail,
  supportAcknowledgementSubject,
} from "../../services/email/templates/supportAcknowledgementTemplate.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { recordServerEvent } from "../analytics/ingestion/ingestion.service.js";
import { EVENTS } from "../analytics/analytics.constants.js";

const REFERENCE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const REFERENCE_LENGTH = 6;
const REFERENCE_MAX_ATTEMPTS = 5;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LOCALES = ["en", "de", "ar"];
const THEMES = ["light", "dark"];
const STATUSES = ["received", "in_review", "resolved"];
const ALLOWED_TRANSITIONS = {
  received: ["in_review"],
  in_review: ["resolved"],
  resolved: ["in_review"],
};

const isProviderRole = (role) =>
  typeof role === "string" && role.startsWith("service_provider");
const isAdminRole = (role) => role === "admin" || role === "super_admin";

const roleLabel = (role = "") =>
  String(role)
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const singleLine = (value = "") =>
  String(value)
    .replace(/\s+/g, " ")
    .trim();

const frontendBase = () => String(FRONTEND_URL || "").replace(/\/+$/, "");

function generateReference(now = new Date()) {
  const year = now.getUTCFullYear();
  let suffix = "";
  for (let index = 0; index < REFERENCE_LENGTH; index += 1) {
    suffix += REFERENCE_ALPHABET[crypto.randomInt(REFERENCE_ALPHABET.length)];
  }
  return `SR-${year}-${suffix}`;
}

function normalizeInternalPath(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  if (!candidate || candidate.length > 300) return null;
  if (CONTROL_CHARS.test(candidate)) return null;
  if (candidate.includes("\\")) return null;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return null;
  const pathOnly = candidate.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  // The report form's own address is never useful context.
  if (pathOnly === "/dashboard/report") return null;
  return candidate;
}

function normalizeShortId(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  if (!candidate) return null;
  if (CONTROL_CHARS.test(candidate)) return null;
  return candidate.slice(0, 64);
}

function normalizeContext(payload) {
  const rawContext =
    payload.clientContext &&
    typeof payload.clientContext === "object" &&
    !Array.isArray(payload.clientContext)
      ? payload.clientContext
      : {};
  const pick = (key) => {
    if (payload[key] !== undefined && payload[key] !== null && payload[key] !== "") {
      return payload[key];
    }
    return rawContext[key];
  };

  const rawLocale = pick("locale");
  const localeValue = typeof rawLocale === "string" ? rawLocale.trim() : "";
  const locale = LOCALES.includes(localeValue) ? localeValue : null;

  const rawTheme = pick("theme");
  const themeValue = typeof rawTheme === "string" ? rawTheme.trim() : "";
  const theme = THEMES.includes(themeValue) ? themeValue : null;

  const rawBuild = pick("build");
  const buildValue =
    typeof rawBuild === "string" && !CONTROL_CHARS.test(rawBuild)
      ? rawBuild.trim().slice(0, 64)
      : null;

  const context = {};
  if (locale) context.locale = locale;
  if (theme) context.theme = theme;
  if (buildValue) context.build = buildValue;
  return Object.keys(context).length > 0 ? context : null;
}

function decodeEntityId(raw) {
  if (raw === null || raw === undefined) return null;
  const value = String(raw).trim();
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const numeric = Number(value);
    return Number.isSafeInteger(numeric) && numeric > 0 ? numeric : null;
  }
  const decoded = hashIdUtil.hashIdDecode(value);
  return Number.isInteger(decoded) && decoded > 0 ? decoded : null;
}

async function validateRelatedEntities(auth, { orderId, serviceId }) {
  let order = null;
  let service = null;
  const role = auth.role;

  if (orderId) {
    const orderPk = decodeEntityId(orderId);
    if (!orderPk) {
      throw new AppError(
        422,
        "Invalid related order",
        true,
        "The related order could not be found.",
      );
    }
    order = await db.Order.findByPk(orderPk, {
      attributes: ["id", "userId", "serviceProviderId", "serviceId"],
    });
    if (!order) {
      throw new AppError(
        422,
        "Related order not found",
        true,
        "The related order could not be found.",
      );
    }
    let ownsOrder = false;
    if (isProviderRole(role)) {
      ownsOrder = order.serviceProviderId === auth.relatedId;
    } else if (isAdminRole(role)) {
      ownsOrder = true;
    } else {
      ownsOrder = order.userId === auth.id;
    }
    if (!ownsOrder) {
      throw new AppError(
        403,
        "Unauthorized related order",
        true,
        "You can only attach your own orders.",
      );
    }
  }

  if (serviceId) {
    const servicePk = decodeEntityId(serviceId);
    if (!servicePk) {
      throw new AppError(
        422,
        "Invalid related service",
        true,
        "The related service could not be found.",
      );
    }
    service = await db.Service.findByPk(servicePk, {
      attributes: ["id", "userId", "serviceProviderId"],
    });
    if (!service) {
      throw new AppError(
        422,
        "Related service not found",
        true,
        "The related service could not be found.",
      );
    }
    let ownsService = false;
    if (isProviderRole(role)) {
      ownsService = service.serviceProviderId === auth.relatedId;
    } else if (isAdminRole(role)) {
      ownsService = true;
    } else if (order) {
      ownsService = service.id === order.serviceId;
    } else {
      const ownedOrder = await db.Order.findOne({
        where: { userId: auth.id, serviceId: service.id },
        attributes: ["id"],
      });
      ownsService = Boolean(ownedOrder);
    }
    if (!ownsService) {
      throw new AppError(
        403,
        "Unauthorized related service",
        true,
        "You can only attach your own services.",
      );
    }
  }
}

async function loadReporter(auth) {
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "email", "firstName", "lastName"],
  });
  if (!user) {
    throw new AppError(401, "Reporter not found", true, "Reporter not found");
  }

  let provider = null;
  if (isProviderRole(auth.role) && auth.relatedId) {
    provider = await db.ServiceProvider.findByPk(auth.relatedId, {
      attributes: ["id", "name"],
    });
  }

  const userName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return {
    id: user.id,
    name: userName || user.email,
    email: user.email,
    role: auth.role || "client",
    roleLabel: roleLabel(auth.role || "client"),
    providerId: provider?.id ?? null,
    providerName: provider?.name || "",
  };
}

async function createReportWithReference(values) {
  for (let attempt = 1; attempt <= REFERENCE_MAX_ATTEMPTS; attempt += 1) {
    const reference = generateReference();
    try {
      return await db.SupportReport.create({ ...values, reference });
    } catch (error) {
      const isUniqueCollision =
        error?.name === "SequelizeUniqueConstraintError" ||
        error?.name === "UniqueConstraintError";
      if (isUniqueCollision && attempt < REFERENCE_MAX_ATTEMPTS) continue;
      if (!isUniqueCollision) {
        errorLogger(
          `support report create failed for category ${values.category}`,
          { errorName: error?.name || "Error" },
        );
      }
      throw new AppError(
        500,
        "Support report persistence failed",
        true,
        "We could not save your report. Please try again later.",
      );
    }
  }
  throw new AppError(
    500,
    "Support report reference generation failed",
    true,
    "We could not save your report. Please try again later.",
  );
}

async function deliverEmail(payload, label, { reference, category }) {
  try {
    const result = await emailService.sendEmail(payload);
    if (result?.sent === false && !result?.skipped) {
      errorLogger(
        `support report ${reference} (${category}) ${label} email not delivered`,
      );
      return false;
    }
    return true;
  } catch {
    errorLogger(
      `support report ${reference} (${category}) ${label} email not delivered`,
    );
    return false;
  }
}

export async function submitReport(auth, payload = {}) {
  const reporter = await loadReporter(auth);

  const categoryKey =
    typeof payload.category === "string" ? payload.category.trim() : "";
  const category = SUPPORT_REPORT_CATEGORIES[categoryKey]
    ? categoryKey
    : "other";
  const categoryLabel = SUPPORT_REPORT_CATEGORIES[category];
  const subject = singleLine(payload.subject).slice(0, 150);
  const message = String(payload.message || "").trim();
  const sourcePath =
    normalizeInternalPath(payload.sourcePath) ||
    normalizeInternalPath(payload.pageUrl);
  const orderId = normalizeShortId(payload.orderId);
  const serviceId = normalizeShortId(payload.serviceId);

  await validateRelatedEntities(auth, { orderId, serviceId });

  const context = normalizeContext(payload);

  let report;
  try {
    report = await createReportWithReference({
      reporterUserId: auth.id,
      reporterRole: reporter.role,
      providerId: reporter.providerId,
      category,
      subject,
      message,
      sourcePath,
      orderId,
      serviceId,
      context,
      status: "received",
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    errorLogger(`support report create failed for category ${category}`);
    throw new AppError(
      500,
      "Support report persistence failed",
      true,
      "We could not save your report. Please try again later.",
    );
  }

  // Authoritative analytics event: role/category only, never message or PII.
  // recordServerEvent never throws; awaiting keeps tests and rollups deterministic.
  await recordServerEvent(EVENTS.SUPPORT_TICKET_CREATED, {
    userId: auth.id,
    props: { category, reporter_role: reporter.role },
  });

  const submittedAt = new Date().toISOString();
  const baseUrl = frontendBase();
  const adminDetailPath = `/dashboard/support-reports/${report.id}`;
  const adminDetailUrl = baseUrl
    ? `${baseUrl}${adminDetailPath}`
    : adminDetailPath;
  const reportsUrl = baseUrl
    ? `${baseUrl}/dashboard/report#reports`
    : "/dashboard/report#reports";
  const locale = context?.locale || "en";

  const opsSubject = singleLine(
    category === "abuse"
      ? `[Report · SAFETY ${report.reference}] ${categoryLabel} — ${subject}`
      : `[Report ${report.reference}] ${categoryLabel} — ${subject}`,
  );

  const opsHtml = supportReportEmail({
    reference: report.reference,
    categoryLabel,
    subject,
    message,
    reporterName: reporter.name,
    reporterEmail: reporter.email,
    reporterRole: reporter.roleLabel,
    providerName: reporter.providerName,
    sourcePath,
    orderId,
    serviceId,
    context,
    submittedAt,
    adminDetailUrl,
  });

  const ackSubject = supportAcknowledgementSubject({
    locale,
    reference: report.reference,
    subject,
  });
  const ackHtml = supportAcknowledgementEmail({
    reference: report.reference,
    subject,
    message,
    locale,
    reportsUrl,
    supportEmail: SUPPORT_CONTACT_EMAIL,
    submittedAt,
  });

  const opsOk = await deliverEmail(
    {
      to: SUPPORT_REPORT_RECIPIENTS,
      replyTo: reporter.email,
      subject: opsSubject,
      html: opsHtml,
    },
    "operations",
    { reference: report.reference, category },
  );
  const ackOk = await deliverEmail(
    {
      to: reporter.email,
      replyTo: SUPPORT_CONTACT_EMAIL,
      subject: ackSubject,
      html: ackHtml,
    },
    "acknowledgement",
    { reference: report.reference, category },
  );

  if (!opsOk || !ackOk) {
    try {
      await report.update({ notificationFailedAt: new Date() });
    } catch {
      errorLogger(
        `support report ${report.reference} (${category}) failed to record notification failure`,
      );
    }
  }

  return { success: true, reference: report.reference };
}

const publicAttributes = [
  "id",
  "reference",
  "category",
  "subject",
  "message",
  "status",
  "sourcePath",
  "orderId",
  "serviceId",
  "context",
  "resolvedAt",
  "createdAt",
  "updatedAt",
];

const serializePublic = (row) => ({
  id: row.id,
  reference: row.reference,
  category: row.category,
  subject: row.subject,
  message: row.message,
  status: row.status,
  sourcePath: row.sourcePath,
  orderId: row.orderId,
  serviceId: row.serviceId,
  context: row.context,
  resolvedAt: row.resolvedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export async function listMyReports(auth) {
  const rows = await db.SupportReport.findAll({
    where: { reporterUserId: auth.id },
    attributes: publicAttributes,
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: 20,
  });
  return rows.map(serializePublic);
}

const reporterDisplayName = (reporter, fallbackEmail) => {
  const name = [reporter?.firstName, reporter?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || reporter?.email || fallbackEmail || "Unknown reporter";
};

const serializeListItem = (row) => ({
  id: row.id,
  reference: row.reference,
  category: row.category,
  subject: row.subject,
  status: row.status,
  reporter: {
    id: row.reporterUserId,
    name: reporterDisplayName(row.reporter, row.reporter?.email),
    email: row.reporter?.email || null,
    role: row.reporterRole,
  },
  providerName: row.provider?.name || null,
  sourcePath: row.sourcePath,
  orderId: row.orderId,
  serviceId: row.serviceId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  resolvedAt: row.resolvedAt,
  notificationFailedAt: row.notificationFailedAt,
});

const serializeDetail = (row) => ({
  id: row.id,
  reference: row.reference,
  reporterUserId: row.reporterUserId,
  reporterRole: row.reporterRole,
  reporter: {
    id: row.reporterUserId,
    name: reporterDisplayName(row.reporter, row.reporter?.email),
    email: row.reporter?.email || null,
    role: row.reporterRole,
  },
  providerId: row.providerId,
  providerName: row.provider?.name || null,
  category: row.category,
  subject: row.subject,
  message: row.message,
  sourcePath: row.sourcePath,
  orderId: row.orderId,
  serviceId: row.serviceId,
  context: row.context,
  status: row.status,
  internalNote: row.internalNote,
  resolvedAt: row.resolvedAt,
  notificationFailedAt: row.notificationFailedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const reporterInclude = {
  model: db.User,
  as: "reporter",
  attributes: ["id", "firstName", "lastName", "email"],
  paranoid: false,
  required: false,
};

const providerInclude = {
  model: db.ServiceProvider,
  as: "provider",
  attributes: ["id", "name"],
  paranoid: false,
  required: false,
};

const escapeLike = (value) => value.replace(/[\\%_]/g, "\\$&");

async function buildBaseWhere({ category, q }) {
  const where = {};
  if (typeof category === "string" && SUPPORT_REPORT_CATEGORIES[category]) {
    where.category = category;
  }
  const term = typeof q === "string" ? q.trim().slice(0, 120) : "";
  if (term) {
    const pattern = `%${escapeLike(term)}%`;
    const matchingReporters = await db.User.findAll({
      where: {
        [Op.or]: [
          { firstName: { [Op.iLike]: pattern } },
          { lastName: { [Op.iLike]: pattern } },
          { email: { [Op.iLike]: pattern } },
        ],
      },
      attributes: ["id"],
      paranoid: false,
      raw: true,
    });
    const reporterIds = matchingReporters
      .map((user) => user.id)
      .filter((id) => Number.isInteger(id));
    const orClauses = [
      { subject: { [Op.iLike]: pattern } },
      { message: { [Op.iLike]: pattern } },
      { reference: { [Op.iLike]: pattern } },
    ];
    if (reporterIds.length > 0) {
      orClauses.push({ reporterUserId: { [Op.in]: reporterIds } });
    }
    where[Op.or] = orClauses;
  }
  return where;
}

export async function listAdminReports(query = {}) {
  const parsedPage = Number.parseInt(query.page, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const parsedLimit = Number.parseInt(query.limit, 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 20;

  const baseWhere = await buildBaseWhere({
    category: query.category,
    q: query.q,
  });
  const statusFilter =
    typeof query.status === "string" && STATUSES.includes(query.status)
      ? query.status
      : null;
  const listWhere = statusFilter
    ? { ...baseWhere, status: statusFilter }
    : baseWhere;

  const [listResult, countRows] = await Promise.all([
    db.SupportReport.findAndCountAll({
      where: listWhere,
      include: [reporterInclude, providerInclude],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    }),
    db.SupportReport.findAll({
      where: baseWhere,
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      group: ["status"],
      raw: true,
    }),
  ]);

  const counts = {
    all: 0,
    received: 0,
    in_review: 0,
    resolved: 0,
  };
  for (const countRow of countRows) {
    const status = countRow.status;
    const total = Number(countRow.count) || 0;
    if (Object.prototype.hasOwnProperty.call(counts, status)) {
      counts[status] = total;
      counts.all += total;
    }
  }

  const total = Number(listResult.count) || 0;
  return {
    data: listResult.rows.map(serializeListItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      counts,
    },
  };
}

function parseReportId(raw) {
  const value = String(raw ?? "").trim();
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function loadReportDetail(id) {
  if (!id) return null;
  return db.SupportReport.findByPk(id, {
    include: [reporterInclude, providerInclude],
  });
}

export async function getAdminReport(rawId) {
  const id = parseReportId(rawId);
  const report = await loadReportDetail(id);
  if (!report) {
    throw new AppError(
      404,
      "Support report not found",
      true,
      "Support report not found",
    );
  }
  return serializeDetail(report);
}

export async function updateAdminReport(rawId, payload = {}) {
  const id = parseReportId(rawId);
  const report = await loadReportDetail(id);
  if (!report) {
    throw new AppError(
      404,
      "Support report not found",
      true,
      "Support report not found",
    );
  }

  const updates = {};
  let nextStatus = report.status;

  if (
    Object.prototype.hasOwnProperty.call(payload, "status") &&
    payload.status !== null &&
    payload.status !== undefined
  ) {
    const requested =
      typeof payload.status === "string" ? payload.status.trim() : "";
    if (requested !== report.status) {
      const allowed = ALLOWED_TRANSITIONS[report.status] || [];
      if (!allowed.includes(requested)) {
        throw new AppError(
          409,
          "Invalid support report status transition",
          true,
          "This status change is not allowed.",
        );
      }
      updates.status = requested;
      nextStatus = requested;
      if (requested === "resolved") {
        updates.resolvedAt = new Date();
      } else if (report.status === "resolved" && requested === "in_review") {
        updates.resolvedAt = null;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, "internalNote")) {
    const raw = payload.internalNote;
    if (raw === null || raw === undefined) {
      updates.internalNote = null;
    } else {
      const trimmed =
        typeof raw === "string" ? raw.trim().slice(0, 5000) : "";
      updates.internalNote = trimmed ? trimmed : null;
    }
  }

  if (Object.keys(updates).length > 0) {
    await report.update(updates);
  }

  if (nextStatus === "resolved" && updates.status === "resolved") {
    await recordServerEvent(EVENTS.SUPPORT_TICKET_RESOLVED, {
      userId: report.reporterUserId,
      props: {
        category: report.category,
        reporter_role: report.reporterRole,
      },
    });
  }

  const refreshed = await loadReportDetail(id);
  return serializeDetail(refreshed);
}

export default {
  submitReport,
  listMyReports,
  listAdminReports,
  getAdminReport,
  updateAdminReport,
};
