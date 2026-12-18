import crypto from "node:crypto";
import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { roleTemplates } from "../../database/templates.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { AppError } from "../../utils/error.class.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import { orderAmountCents } from "../../utils/money.util.js";
import {
  AFFILIATE_PAYOUT_MINIMUM_EUR,
  FRONTEND_URL,
  NODE_ENV,
} from "../../configs/serverConfig.js";
import { AUDIT_LOGS_CONSTANTS, NOTIFICATION_EVENTS } from "../../configs/constants.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import authServices from "../auth/auth.service.js";
import permissionServices from "../permission/permission.services.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import ledgerService from "../../services/ledger.service.js";

export const REFERRAL_COOKIE = "ga_ref";
export const REFERRAL_COOKIE_DAYS = 30;

const secureCookie =
  NODE_ENV === "production" || NODE_ENV === "staging"
    ? true
    : process.env.COOKIE_SECURE === "true";

export const referralCookieOptions = {
  // Not HttpOnly by design (ADR 0014 D2): the signup flow reads the cookie.
  httpOnly: false,
  secure: secureCookie,
  sameSite: "lax",
  maxAge: REFERRAL_COOKIE_DAYS * 24 * 60 * 60 * 1000,
  path: "/",
};

const generateCode = (bytes = 9) =>
  crypto.randomBytes(bytes).toString("base64url").slice(0, 16);

// SEPA zone (ADR 0014 D5): 27 EU member states + the additional SEPA
// countries. Affiliates need a SEPA-zone IBAN in v1.
const SEPA_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE", "IS", "LI", "NO", "CH", "GB", "AD", "MC", "SM", "VA",
  "AL", "MD", "ME", "MK", "RS",
]);

/**
 * IBAN validation: basic shape, mod-97 checksum (ISO 13616) and SEPA-zone
 * country check. Returns { valid, reason, country }.
 */
export function validateSepaIban(iban) {
  const normalized = String(iban || "").replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(normalized)) {
    return { valid: false, reason: "format" };
  }
  const country = normalized.slice(0, 2);
  if (!SEPA_COUNTRIES.has(country)) {
    return { valid: false, reason: "non-sepa", country };
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (ch) =>
    String(ch.charCodeAt(0) - 55),
  );
  // Mod-97 on a potentially long digit string, chunked to stay exact.
  let remainder = 0;
  for (const chunk of numeric.match(/.{1,7}/g) || []) {
    remainder = Number(String(remainder) + chunk) % 97;
  }
  if (remainder !== 1) return { valid: false, reason: "checksum", country };
  return { valid: true, country };
}

/** Mask an IBAN for display: keep the country and the last 4 characters. */
export function maskIban(iban) {
  const normalized = String(iban || "").replace(/\s+/g, "").toUpperCase();
  if (normalized.length < 8) return "••••";
  return `${normalized.slice(0, 2)}••••${normalized.slice(-4)}`;
}

// ---------------------------------------------------------------------------
// Referral attribution (D2)
// ---------------------------------------------------------------------------

export async function getActiveProfileByReferralCode(code) {
  const normalized = String(code || "").trim();
  if (!normalized) return null;
  const profile = await db.AffiliateProfile.findOne({
    where: { referralCode: normalized, status: "active" },
    include: [{ model: db.User, as: "user", attributes: ["id", "email"] }],
  });
  return profile || null;
}

/**
 * Resolve the ga_ref cookie to an affiliate profile id for a signing-up
 * client. Returns null when the cookie is absent/invalid, the affiliate is
 * not active, or the signup email belongs to the affiliate (self-referral).
 * First touch wins: callers only apply this at account creation.
 */
export async function resolveReferralAttribution(cookieValue, signupEmail) {
  const profileId = Number(cookieValue);
  if (!Number.isInteger(profileId) || profileId <= 0) return null;
  const profile = await db.AffiliateProfile.findByPk(profileId, {
    include: [{ model: db.User, as: "user", attributes: ["id", "email"] }],
  });
  if (!profile || profile.status !== "active") return null;
  const email = String(signupEmail || "").trim().toLowerCase();
  const affiliateEmail = String(profile.user?.email || "").trim().toLowerCase();
  if (email && affiliateEmail && email === affiliateEmail) return null;
  return profile.id;
}

// ---------------------------------------------------------------------------
// Invites (D6/D7)
// ---------------------------------------------------------------------------

export async function getPendingInviteByCode(code) {
  const normalized = String(code || "").trim();
  if (!normalized) return null;
  return db.AffiliateInvite.findOne({
    where: { code: normalized, status: "pending" },
  });
}

export async function adminListInvites() {
  const invites = await db.AffiliateInvite.findAll({
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: db.AffiliateProfile,
        as: "affiliateProfile",
        attributes: ["id", "referralCode"],
        include: [{ model: db.User, as: "user", attributes: ["email", "firstName", "lastName"] }],
        required: false,
      },
    ],
  });
  return invites.map((invite) => ({
    id: invite.id,
    code: invite.code,
    email: invite.email,
    commissionRate: invite.commissionRate === null ? null : Number(invite.commissionRate),
    status: invite.status,
    createdAt: invite.createdAt,
    acceptedAt: invite.acceptedAt,
    affiliateEmail: invite.affiliateProfile?.user?.email || null,
  }));
}

export async function adminCreateInvite({ email = null, commissionRate = null }, adminId) {
  const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
  if (normalizedEmail) {
    const existingUser = await db.User.findOne({
      where: { email: normalizedEmail },
      attributes: ["id"],
    });
    if (existingUser) {
      throw new AppError(409, "User already exists", true, "Email already in use");
    }
  }
  let rate = null;
  if (commissionRate !== null && commissionRate !== undefined && commissionRate !== "") {
    rate = Number(commissionRate);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1) {
      throw new AppError(422, "Invalid commission rate", true, "Invalid commission rate");
    }
  }
  const invite = await db.AffiliateInvite.create({
    code: generateCode(),
    email: normalizedEmail,
    commissionRate: rate,
    status: "pending",
    createdByAdminId: adminId,
  });
  await auditLogsRepository.createNewLogRecord({
    action: "affiliate.invite_created",
    reason: "Affiliate invite generated",
    entityType: "AffiliateInvite",
    entityId: invite.id,
    newValue: { id: invite.id, email: invite.email, commissionRate: invite.commissionRate },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: adminId,
  });
  return {
    id: invite.id,
    code: invite.code,
    email: invite.email,
    commissionRate: invite.commissionRate === null ? null : Number(invite.commissionRate),
    status: invite.status,
    signupUrl: `${String(FRONTEND_URL || "").replace(/\/$/, "")}/affiliate-signup/${invite.code}`,
  };
}

export async function adminRevokeInvite(inviteId, adminId) {
  const invite = await db.AffiliateInvite.findByPk(inviteId);
  if (!invite) throw new AppError(404, "Invite not found", true, "Invite not found");
  if (invite.status !== "pending") {
    throw new AppError(409, "Only pending invites can be revoked", true, "Invite is not pending");
  }
  await invite.update({ status: "revoked" });
  await auditLogsRepository.createNewLogRecord({
    action: "affiliate.invite_revoked",
    reason: "Affiliate invite revoked",
    entityType: "AffiliateInvite",
    entityId: invite.id,
    oldValue: { status: "pending" },
    newValue: { status: "revoked" },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: adminId,
  });
  return { id: invite.id, status: invite.status };
}

// ---------------------------------------------------------------------------
// Affiliate signup (D7)
// ---------------------------------------------------------------------------

/**
 * Create the affiliate account from a pending invite: User + UserRole
 * (affiliate) + AffiliateProfile, mark the invite accepted, send the
 * verification email. Google signups pass a resolved googleIdentity and skip
 * the password + verification email (Google emails are verified).
 */
export async function registerAffiliate({
  firstName,
  lastName,
  email,
  password,
  inviteCode,
  googleIdentity = null,
}) {
  const invite = await getPendingInviteByCode(inviteCode);
  if (!invite) {
    throw new AppError(410, "Invite is not valid", true, "This affiliate invite is not valid or has already been used.");
  }
  const normalizedEmail = String(
    googleIdentity?.email || email || invite.email || "",
  ).trim().toLowerCase();
  if (!normalizedEmail) {
    throw new AppError(422, "Email is required", true, "Email is required");
  }
  // A targeted invite is bound to its email address.
  if (invite.email && invite.email.toLowerCase() !== normalizedEmail) {
    throw new AppError(403, "Invite email mismatch", true, "This invite was issued for a different email address.");
  }
  const existing = await db.User.findOne({
    where: { email: normalizedEmail },
    attributes: ["id"],
  });
  if (existing) {
    throw new AppError(409, "User already exists", false, "Email already in use");
  }

  const t = await sequelize.transaction();
  try {
    // Defense in depth behind affiliateSignupValidators: never hand an
    // absent password to bcrypt (previously a 500 instead of a 422).
    if (!googleIdentity && !String(password ?? "").trim()) {
      throw new AppError(422, "Password is required", true, "Password is required");
    }
    const hashedPassword = googleIdentity
      ? null
      : await bcryptUtil.hashPasswordAsync(password);
    const user = await db.User.create(
      {
        firstName: firstName || googleIdentity?.firstName || null,
        lastName: lastName || googleIdentity?.lastName || null,
        email: normalizedEmail,
        password: hashedPassword,
        googleId: googleIdentity?.googleId || null,
        isVerified: Boolean(googleIdentity),
        UserRole: { role: "affiliate", relatedType: "Affiliate", relatedId: null },
      },
      {
        transaction: t,
        include: [{ model: db.UserRole }],
      },
    );
    const profile = await db.AffiliateProfile.create(
      {
        userId: user.id,
        referralCode: generateCode(8),
        commissionRate: invite.commissionRate ?? 0.01,
        status: "active",
        cookieDays: REFERRAL_COOKIE_DAYS,
      },
      { transaction: t },
    );
    await user.UserRole.update(
      { relatedId: profile.id, relatedType: "Affiliate" },
      { transaction: t },
    );
    await permissionServices.initPermissions(user.id, roleTemplates.affiliate, t);
    await invite.update(
      {
        status: "accepted",
        acceptedAt: new Date(),
        affiliateProfileId: profile.id,
      },
      { transaction: t },
    );
    await t.commit();

    if (!googleIdentity) {
      await authServices.sendVerificationEmail(normalizedEmail, user.id);
    } else {
      // Google identities are verified at creation: send the welcome email
      // (with the referral link) right away. Password signups get it after
      // email verification (see verifyAccountConfirm).
      await notificationQueue
        .add(NOTIFICATION_EVENTS.AFFILIATE.WELCOME, { userId: user.id })
        .catch((error) =>
          errorLogger("Failed to queue affiliate welcome notification:", error),
        );
    }
    // Reload with the role for token generation.
    const freshUser = await db.User.findByPk(user.id, {
      include: [{ model: db.UserRole }],
    });
    // ADR 0016: a password signup does not receive a session before email
    // verification. Google signups are verified at creation and keep theirs.
    const tokens = googleIdentity ? jwtUtils.generateTokens(freshUser) : null;
    return {
      user: {
        id: freshUser.id,
        email: freshUser.email,
        firstName: freshUser.firstName,
        lastName: freshUser.lastName,
        role: "affiliate",
      },
      ...(tokens
        ? { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
        : {}),
      referralCode: profile.referralCode,
    };
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Affiliate portal (D4) — never exposes client PII
// ---------------------------------------------------------------------------

async function getProfileForUser(userId) {
  const profile = await db.AffiliateProfile.findOne({ where: { userId } });
  if (!profile) {
    throw new AppError(404, "Affiliate profile not found", true, "Affiliate profile not found");
  }
  return profile;
}

const commissionDto = (row) => ({
  id: row.id,
  date: row.createdAt,
  // Service title only — never client name/email (privacy by design, §4.1).
  serviceTitle: row.order?.Service?.title || row.order?.serviceTitle || null,
  orderGrossCents: row.orderGrossCents,
  amountCents: row.amountCents,
  currency: row.currency,
  status: row.status,
  paidAt: row.paidAt,
});

export async function getPortalOverview(userId) {
  const profile = await getProfileForUser(userId);
  const [commissions, inReviewOrders, recent] = await Promise.all([
    db.AffiliateCommission.findAll({
      where: { affiliateProfileId: profile.id },
      attributes: ["status", "amountCents"],
    }),
    // Orders of referred clients still inside the review window: estimated
    // pending commissions (no commission row exists until completion).
    db.Order.findAll({
      where: { status: "pending_completion" },
      include: [
        {
          model: db.User,
          attributes: ["id", "referredByAffiliateId"],
          where: { referredByAffiliateId: profile.id },
        },
        { model: db.Service, attributes: ["id", "title"] },
      ],
    }),
    db.AffiliateCommission.findAll({
      where: { affiliateProfileId: profile.id },
      order: [["createdAt", "DESC"]],
      limit: 10,
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: ["id"],
          include: [{ model: db.Service, attributes: ["id", "title"] }],
        },
      ],
    }),
  ]);

  const sum = (statuses) =>
    commissions
      .filter((c) => statuses.includes(c.status))
      .reduce((acc, c) => acc + (Number(c.amountCents) || 0), 0);
  const rate = Number(profile.commissionRate) || 0.01;
  const pendingReviewCents = inReviewOrders.reduce(
    (acc, order) => acc + Math.round(orderAmountCents(order) * rate),
    0,
  );
  const payableCents = sum(["pending", "payable"]);
  const paidCents = sum(["paid"]);
  const [referralCount, completedOrderCount] = await Promise.all([
    db.User.count({
      where: { referredByAffiliateId: profile.id },
    }),
    // ADR 0018 D2: every commission row maps 1:1 to a completed order
    // (ADR 0014 D3 idempotency guarantee). Count all non-clawed-back rows
    // for an honest lifetime volume metric.
    db.AffiliateCommission.count({
      where: {
        affiliateProfileId: profile.id,
        status: { [Op.ne]: "clawed_back" },
      },
    }),
  ]);

  return {
    profile: {
      referralCode: profile.referralCode,
      commissionRate: Number(profile.commissionRate),
      status: profile.status,
      cookieDays: profile.cookieDays,
    },
    referralUrl: `${String(FRONTEND_URL || "").replace(/\/$/, "")}/r/${profile.referralCode}`,
    stats: {
      pendingReviewCents,
      payableCents,
      paidCents,
      referralCount,
      completedOrderCount,
      payoutMinimumCents: Math.round(AFFILIATE_PAYOUT_MINIMUM_EUR * 100),
      // Balance that counts toward the next batch: completed, not yet paid.
      pendingBalanceCents: sum(["pending"]),
    },
    recentCommissions: recent.map(commissionDto),
  };
}

export async function listPortalCommissions(userId, { status = "all", page = 1, limit = 20 } = {}) {
  const profile = await getProfileForUser(userId);
  const where = { affiliateProfileId: profile.id };
  if (status && status !== "all") {
    if (!["pending", "payable", "paid", "clawed_back"].includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 20));
  const { rows, count } = await db.AffiliateCommission.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
    include: [
      {
        model: db.Order,
        as: "order",
        attributes: ["id"],
        include: [{ model: db.Service, attributes: ["id", "title"] }],
      },
    ],
  });
  return {
    data: rows.map(commissionDto),
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

// ---------------------------------------------------------------------------
// Affiliate portal — referrals (ADR 0018 D1). Never exposes client PII.
// Only aggregate counts and relative signup time are returned.
// ---------------------------------------------------------------------------

export async function listPortalReferrals(userId, { page = 1, limit = 20 } = {}) {
  const profile = await getProfileForUser(userId);
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 20));

  const { rows: referrals, count } = await db.User.findAndCountAll({
    where: { referredByAffiliateId: profile.id },
    attributes: ["id", "createdAt"], // Never select PII columns (ADR 0018 §4.1)
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
  });

  const data = await Promise.all(
    referrals.map(async (user) => {
      const [orderCount, completedOrderCount, commissionCents] = await Promise.all([
        db.Order.count({ where: { userId: user.id } }),
        db.Order.count({ where: { userId: user.id, status: "completed" } }),
        db.AffiliateCommission.sum("amountCents", {
          where: {
            affiliateProfileId: profile.id,
            clientUserId: user.id,
            status: { [Op.ne]: "clawed_back" },
          },
        }),
      ]);
      // ADR 0018 §4.1: only aggregate counts and the signup date are
      // exposed — never the referred client's user id or any other
      // identifying field.
      return {
        signedUpAt: user.createdAt,
        orderCount,
        completedOrderCount,
        commissionCents: Number(commissionCents) || 0,
        // Derived status — no PII, just an aggregate signal.
        status: orderCount > 0 ? "active" : "signed_up",
      };
    }),
  );

  // Summary strip: total signups, total orders, conversion rate.
  // ADR 0018 D1: conversion = referred clients with ≥1 completed order
  // over total signups (a client with several orders still counts once).
  const [totalSignups, totalOrders, totalCompletedOrders, convertedClients] =
    await Promise.all([
      db.User.count({ where: { referredByAffiliateId: profile.id } }),
      db.Order.count({
        include: [
          {
            model: db.User,
            attributes: [],
            where: { referredByAffiliateId: profile.id },
          },
        ],
      }),
      db.Order.count({
        where: { status: "completed" },
        include: [
          {
            model: db.User,
            attributes: [],
            where: { referredByAffiliateId: profile.id },
          },
        ],
      }),
      db.Order.count({
        where: { status: "completed" },
        include: [
          {
            model: db.User,
            attributes: [],
            where: { referredByAffiliateId: profile.id },
          },
        ],
        // With an include, Sequelize prefixes `col` with the model name and
        // skips field→column mapping, so the underscored column name is used.
        distinct: true,
        col: "user_id",
      }),
    ]);

  return {
    data,
    summary: {
      totalSignups,
      totalOrders,
      totalCompletedOrders,
      conversionRate:
        totalSignups > 0
          ? Math.round((convertedClients / totalSignups) * 100)
          : 0,
    },
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

const batchDto = (row) => ({
  id: row.id,
  periodMonth: row.periodMonth,
  amountCents: row.amountCents,
  currency: row.currency,
  status: row.status,
  reference: row.reference,
  paidAt: row.paidAt,
  createdAt: row.createdAt,
});

export async function getPortalPayouts(userId) {
  const profile = await getProfileForUser(userId);
  const batches = await db.AffiliatePayoutBatch.findAll({
    where: { affiliateProfileId: profile.id },
    order: [["createdAt", "DESC"]],
  });
  const pendingBalance = await db.AffiliateCommission.sum("amountCents", {
    where: { affiliateProfileId: profile.id, status: "pending" },
  });
  const payoutMethod = profile.payoutMethod || null;
  return {
    payoutMethod: payoutMethod
      ? {
          bank: payoutMethod.bank || "",
          holder: payoutMethod.holder || "",
          iban: maskIban(payoutMethod.iban),
          hasIban: Boolean(payoutMethod.iban),
        }
      : null,
    payoutMinimumCents: Math.round(AFFILIATE_PAYOUT_MINIMUM_EUR * 100),
    pendingBalanceCents: Number(pendingBalance) || 0,
    batches: batches.map(batchDto),
  };
}

export async function updatePayoutMethod(userId, { bank, iban, holder } = {}) {
  const profile = await getProfileForUser(userId);
  const normalizedIban = String(iban || "").replace(/\s+/g, "").toUpperCase();
  const check = validateSepaIban(normalizedIban);
  if (!check.valid) {
    const message =
      check.reason === "non-sepa"
        ? "Payouts require a SEPA-zone IBAN."
        : "Enter a valid IBAN.";
    throw new AppError(422, "Invalid IBAN", true, message);
  }
  if (!String(holder || "").trim()) {
    throw new AppError(422, "Account holder is required", true, "Account holder is required");
  }
  profile.payoutMethod = {
    bank: String(bank || "").trim(),
    iban: normalizedIban,
    holder: String(holder).trim(),
  };
  await profile.save();
  return {
    payoutMethod: {
      bank: profile.payoutMethod.bank,
      holder: profile.payoutMethod.holder,
      iban: maskIban(profile.payoutMethod.iban),
      hasIban: true,
    },
  };
}

// ---------------------------------------------------------------------------
// Monthly payout batches (D5) — used by affiliatePayout.cron.js
// ---------------------------------------------------------------------------

/**
 * Generate the monthly payout batches for `periodMonth` (YYYY-MM). For every
 * active affiliate: below-threshold balances roll over (no batch), eligible
 * balances become a pending batch (or a skipped batch when no payout method
 * is on file). Idempotent per affiliate+month via the unique index.
 */
export async function generateMonthlyPayoutBatches(periodMonth) {
  const thresholdCents = Math.round(AFFILIATE_PAYOUT_MINIMUM_EUR * 100);
  const profiles = await db.AffiliateProfile.findAll({
    where: { status: "active" },
  });
  const results = { created: 0, skipped: 0, rolledOver: 0, errors: 0 };
  for (const profile of profiles) {
    try {
      const pending = await db.AffiliateCommission.findAll({
        where: { affiliateProfileId: profile.id, status: "pending" },
      });
      const totalCents = pending.reduce(
        (acc, c) => acc + (Number(c.amountCents) || 0),
        0,
      );
      if (totalCents <= 0) continue;
      if (totalCents < thresholdCents) {
        // Below threshold: roll over to next month, no batch, no email.
        results.rolledOver += 1;
        continue;
      }
      const hasPayoutMethod = Boolean(profile.payoutMethod?.iban);
      const t = await sequelize.transaction();
      try {
        const [batch, created] = await db.AffiliatePayoutBatch.findOrCreate({
          where: { affiliateProfileId: profile.id, periodMonth },
          defaults: {
            affiliateProfileId: profile.id,
            periodMonth,
            amountCents: totalCents,
            currency: "eur",
            status: hasPayoutMethod ? "pending" : "skipped",
          },
          transaction: t,
        });
        if (!created) {
          await t.rollback();
          continue;
        }
        if (hasPayoutMethod) {
          await db.AffiliateCommission.update(
            { status: "payable", payoutBatchId: batch.id },
            {
              where: { affiliateProfileId: profile.id, status: "pending" },
              transaction: t,
            },
          );
          // Reserve the amount on the affiliate's ledger (negative debit).
          await ledgerService.postEntry(
            {
              userId: profile.userId,
              kind: "affiliate_payout",
              amount: -(totalCents / 100),
              currency: "eur",
              description: `Affiliate payout batch ${periodMonth}`,
              reference: `affiliate-batch:${batch.id}:payout`,
              metadata: { batchId: batch.id, periodMonth },
              actorType: "system",
            },
            t,
          );
          results.created += 1;
        } else {
          results.skipped += 1;
        }
        await t.commit();
        if (!hasPayoutMethod) {
          await notificationQueue
            .add(NOTIFICATION_EVENTS.AFFILIATE.PAYOUT_HOLD, { batchId: batch.id })
            .catch((error) =>
              errorLogger("Failed to queue affiliate payout-hold notification:", error),
            );
        }
      } catch (error) {
        if (!t.finished) await t.rollback();
        throw error;
      }
    } catch (error) {
      results.errors += 1;
      errorLogger(`Affiliate payout batch failed for profile ${profile.id}:`, error);
    }
  }
  infoLogger(
    `Affiliate payout batches for ${periodMonth}: ${results.created} created, ${results.skipped} skipped, ${results.rolledOver} rolled over, ${results.errors} errors`,
  );
  return results;
}

/**
 * Queue the monthly summary email for every active affiliate. Called by the
 * cron after batch generation. Idempotent per affiliate+month: the
 * deterministic BullMQ jobId deduplicates retries and cron misfires
 * (ADR 0014 D8 idempotency requirement).
 */
export async function queueMonthlySummaries(periodMonth) {
  const profiles = await db.AffiliateProfile.findAll({
    where: { status: "active" },
    include: [{ model: db.User, as: "user", attributes: ["id", "email"] }],
  });
  for (const profile of profiles) {
    if (!profile.user?.id) continue;
    await notificationQueue
      .add(
        NOTIFICATION_EVENTS.AFFILIATE.MONTHLY_SUMMARY,
        {
          affiliateProfileId: profile.id,
          periodMonth,
        },
        { jobId: `affiliate-monthly-summary:${profile.id}:${periodMonth}` },
      )
      .catch((error) =>
        errorLogger("Failed to queue affiliate monthly summary:", error),
      );
  }
}

// ---------------------------------------------------------------------------
// Admin (D6)
// ---------------------------------------------------------------------------

export async function adminListAffiliates({ status = "all", page = 1, limit = 20 } = {}) {
  const where = {};
  if (status && status !== "all") {
    if (!["active", "suspended", "terminated"].includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 20));
  const { rows, count } = await db.AffiliateProfile.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
    include: [{ model: db.User, as: "user", attributes: ["id", "email", "firstName", "lastName"] }],
  });
  const data = await Promise.all(
    rows.map(async (profile) => {
      const [referralCount, commissionRows] = await Promise.all([
        db.User.count({ where: { referredByAffiliateId: profile.id } }),
        db.AffiliateCommission.findAll({
          where: { affiliateProfileId: profile.id },
          attributes: ["status", "amountCents"],
        }),
      ]);
      const sum = (statuses) =>
        commissionRows
          .filter((c) => statuses.includes(c.status))
          .reduce((acc, c) => acc + (Number(c.amountCents) || 0), 0);
      return {
        id: profile.id,
        name: [profile.user?.firstName, profile.user?.lastName].filter(Boolean).join(" ") || null,
        email: profile.user?.email || null,
        referralCode: profile.referralCode,
        commissionRate: Number(profile.commissionRate),
        status: profile.status,
        createdAt: profile.createdAt,
        referralCount,
        lifetimeCommissionCents: sum(["pending", "payable", "paid"]),
        payableBalanceCents: sum(["pending", "payable"]),
        paidCents: sum(["paid"]),
      };
    }),
  );
  return {
    data,
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

export async function adminGetAffiliate(affiliateProfileId) {
  const profile = await db.AffiliateProfile.findByPk(affiliateProfileId, {
    include: [{ model: db.User, as: "user", attributes: ["id", "email", "firstName", "lastName"] }],
  });
  if (!profile) throw new AppError(404, "Affiliate not found", true, "Affiliate not found");

  const [referrals, commissions, batches] = await Promise.all([
    db.User.findAll({
      where: { referredByAffiliateId: profile.id },
      attributes: ["id", "email", "firstName", "lastName", "createdAt"],
      order: [["createdAt", "DESC"]],
    }),
    db.AffiliateCommission.findAll({
      where: { affiliateProfileId: profile.id },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: ["id"],
          include: [{ model: db.Service, attributes: ["id", "title"] }],
        },
        {
          model: db.User,
          as: "clientUser",
          attributes: ["id", "email", "firstName", "lastName"],
        },
      ],
    }),
    db.AffiliatePayoutBatch.findAll({
      where: { affiliateProfileId: profile.id },
      order: [["createdAt", "DESC"]],
    }),
  ]);

  // Admins see PII (ADR 0014 D6): referral list with client name + totals.
  const referralDtos = await Promise.all(
    referrals.map(async (user) => {
      const [orderCount, generated] = await Promise.all([
        db.Order.count({ where: { userId: user.id } }),
        db.AffiliateCommission.sum("amountCents", {
          where: { affiliateProfileId: profile.id, clientUserId: user.id },
        }),
      ]);
      return {
        id: user.id,
        email: user.email,
        name: [user.firstName, user.lastName].filter(Boolean).join(" ") || null,
        signedUpAt: user.createdAt,
        orderCount,
        commissionCents: Number(generated) || 0,
      };
    }),
  );

  return {
    id: profile.id,
    name: [profile.user?.firstName, profile.user?.lastName].filter(Boolean).join(" ") || null,
    email: profile.user?.email || null,
    referralCode: profile.referralCode,
    commissionRate: Number(profile.commissionRate),
    status: profile.status,
    cookieDays: profile.cookieDays,
    createdAt: profile.createdAt,
    payoutMethod: profile.payoutMethod
      ? {
          bank: profile.payoutMethod.bank || "",
          holder: profile.payoutMethod.holder || "",
          iban: maskIban(profile.payoutMethod.iban),
        }
      : null,
    referrals: referralDtos,
    commissions: commissions.map((row) => ({
      ...commissionDto(row),
      clientEmail: row.clientUser?.email || null,
      clientName:
        [row.clientUser?.firstName, row.clientUser?.lastName]
          .filter(Boolean)
          .join(" ") || null,
    })),
    batches: batches.map(batchDto),
  };
}

export async function adminSetAffiliateStatus(affiliateProfileId, status, adminId) {
  if (!["active", "suspended", "terminated"].includes(status)) {
    throw new AppError(422, "Invalid status", true, "Invalid status");
  }
  const profile = await db.AffiliateProfile.findByPk(affiliateProfileId);
  if (!profile) throw new AppError(404, "Affiliate not found", true, "Affiliate not found");
  const oldStatus = profile.status;
  if (oldStatus === status) return { id: profile.id, status };
  await profile.update({ status });
  await auditLogsRepository.createNewLogRecord({
    action: `affiliate.status_${status}`,
    reason: `Affiliate marked ${status}`,
    entityType: "AffiliateProfile",
    entityId: profile.id,
    oldValue: { status: oldStatus },
    newValue: { status },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: adminId,
  });
  return { id: profile.id, status };
}

export async function adminListPayoutBatches({ status = "all", page = 1, limit = 20 } = {}) {
  const where = {};
  if (status && status !== "all") {
    if (!["pending", "processing", "paid", "failed", "skipped"].includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 20));
  const { rows, count } = await db.AffiliatePayoutBatch.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
    include: [
      {
        model: db.AffiliateProfile,
        as: "affiliateProfile",
        attributes: ["id", "referralCode"],
        include: [{ model: db.User, as: "user", attributes: ["email", "firstName", "lastName"] }],
      },
    ],
  });
  return {
    data: rows.map((row) => ({
      ...batchDto(row),
      adminNote: row.adminNote,
      affiliateName:
        [row.affiliateProfile?.user?.firstName, row.affiliateProfile?.user?.lastName]
          .filter(Boolean)
          .join(" ") || null,
      affiliateEmail: row.affiliateProfile?.user?.email || null,
    })),
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

export async function adminMarkBatchPaid(batchId, { reference, adminNote } = {}, adminId) {
  const t = await sequelize.transaction();
  try {
    const batch = await db.AffiliatePayoutBatch.findByPk(batchId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!batch) throw new AppError(404, "Batch not found", true, "Batch not found");
    if (!["pending", "processing"].includes(batch.status)) {
      throw new AppError(409, "Only pending or processing batches can be paid", true, "Batch cannot be marked paid");
    }
    if (!String(reference || "").trim()) {
      throw new AppError(422, "Reference is required", true, "Bank transfer reference is required");
    }
    const oldStatus = batch.status;
    const now = new Date();
    await batch.update(
      { status: "paid", reference: String(reference).trim(), adminNote: adminNote || null, paidAt: now },
      { transaction: t },
    );
    await db.AffiliateCommission.update(
      { status: "paid", paidAt: now },
      { where: { payoutBatchId: batch.id, status: "payable" }, transaction: t },
    );
    await auditLogsRepository.createNewLogRecord(
      {
        action: "affiliate.batch_paid",
        reason: "Affiliate payout batch marked paid",
        entityType: "AffiliatePayoutBatch",
        entityId: batch.id,
        oldValue: { status: oldStatus },
        newValue: { status: "paid", reference: batch.reference },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
      },
      t,
    );
    await t.commit();
    await notificationQueue
      .add(NOTIFICATION_EVENTS.AFFILIATE.PAYOUT_PAID, { batchId: batch.id })
      .catch((error) =>
        errorLogger("Failed to queue affiliate payout-paid notification:", error),
      );
    return { id: batch.id, status: batch.status, reference: batch.reference, paidAt: batch.paidAt };
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

export async function adminMarkBatchFailed(batchId, { adminNote } = {}, adminId) {
  if (!String(adminNote || "").trim()) {
    throw new AppError(422, "Admin note is required", true, "A note is required when marking a payout as failed");
  }
  const t = await sequelize.transaction();
  try {
    const batch = await db.AffiliatePayoutBatch.findByPk(batchId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!batch) throw new AppError(404, "Batch not found", true, "Batch not found");
    if (!["pending", "processing"].includes(batch.status)) {
      throw new AppError(409, "Only pending or processing batches can fail", true, "Batch cannot be marked failed");
    }
    const oldStatus = batch.status;
    await batch.update(
      { status: "failed", adminNote: String(adminNote).trim() },
      { transaction: t },
    );
    // Commissions return to pending so they roll into the next batch.
    await db.AffiliateCommission.update(
      { status: "pending", payoutBatchId: null },
      { where: { payoutBatchId: batch.id, status: "payable" }, transaction: t },
    );
    // Reverse the reservation posted at batch creation.
    const profile = await db.AffiliateProfile.findByPk(batch.affiliateProfileId, {
      attributes: ["id", "userId"],
      transaction: t,
    });
    if (profile?.userId && batch.amountCents > 0) {
      await ledgerService.postEntry(
        {
          userId: profile.userId,
          kind: "affiliate_payout",
          amount: batch.amountCents / 100,
          currency: batch.currency || "eur",
          description: `Affiliate payout batch ${batch.periodMonth} failed — amount released`,
          reference: `affiliate-batch:${batch.id}:payout-reversal`,
          metadata: { batchId: batch.id, periodMonth: batch.periodMonth },
          actorType: "admin",
          actorId: adminId,
        },
        t,
      );
    }
    await auditLogsRepository.createNewLogRecord(
      {
        action: "affiliate.batch_failed",
        reason: "Affiliate payout batch marked failed",
        entityType: "AffiliatePayoutBatch",
        entityId: batch.id,
        oldValue: { status: oldStatus },
        newValue: { status: "failed", adminNote: batch.adminNote },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
      },
      t,
    );
    await t.commit();
    await notificationQueue
      .add(NOTIFICATION_EVENTS.AFFILIATE.PAYOUT_FAILED, { batchId: batch.id })
      .catch((error) =>
        errorLogger("Failed to queue affiliate payout-failed notification:", error),
      );
    return { id: batch.id, status: batch.status };
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

const affiliatesServices = {
  REFERRAL_COOKIE,
  referralCookieOptions,
  validateSepaIban,
  maskIban,
  getActiveProfileByReferralCode,
  resolveReferralAttribution,
  getPendingInviteByCode,
  adminListInvites,
  adminCreateInvite,
  adminRevokeInvite,
  registerAffiliate,
  getPortalOverview,
  listPortalCommissions,
  listPortalReferrals,
  getPortalPayouts,
  updatePayoutMethod,
  generateMonthlyPayoutBatches,
  queueMonthlySummaries,
  adminListAffiliates,
  adminGetAffiliate,
  adminSetAffiliateStatus,
  adminListPayoutBatches,
  adminMarkBatchPaid,
  adminMarkBatchFailed,
};

export default affiliatesServices;
