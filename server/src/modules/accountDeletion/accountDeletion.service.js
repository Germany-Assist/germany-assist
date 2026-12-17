import crypto from "node:crypto";
import { Op, fn, col } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { FRONTEND_URL } from "../../configs/serverConfig.js";
import emailService from "../../services/email/email.service.js";
import { anonymizeAccount } from "./accountDeletion.anonymize.js";

export { anonymizeAccount };
import {
  accountDeletionSubjectLine,
  accountDeletionRequestEmail,
  accountDeletionReminderEmail,
  accountDeletionBlockedEmail,
  accountDeletionCancelledEmail,
  accountDeletionAdminCancelledEmail,
  accountDeletionCompletedEmail,
  accountDeletionOtpEmail,
} from "../../services/email/templates/accountDeletionEmailTemplates.js";
import { AppError } from "../../utils/error.class.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import payoutService from "../payouts/payout.services.js";
import providerSettingServices from "../providerSettings/providerSetting.services.js";
import adminTwoFactorService from "../auth/adminTwoFactor.service.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import socketNotificationServices from "../../sockets/services/notificationService.js";
import { getIO } from "../../sockets/index.js";
import {
  ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
  ACCOUNT_DELETION_GRACE_PERIOD_HOURS,
  ACCOUNT_DELETION_REMINDER_HOURS,
  ACTIVE_STATUSES,
  ACCOUNT_DELETION_REASON_CATEGORIES,
  ACCOUNT_DELETION_CONFIRMATION_PHRASES,
  ACCOUNT_DELETION_LOCALES,
  ACCOUNT_DELETION_TOKEN_TYPES,
  ACCOUNT_DELETION_AUDIT_ACTIONS,
  ACCOUNT_DELETION_ENTITY_TYPE,
  ACCOUNT_DELETION_LOCK_WINDOW_HOURS,
  ACCOUNT_DELETION_OTP_TTL_MS,
  ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD,
  ACCOUNT_DELETION_MAX_REASON_TEXT,
  ACCOUNT_DELETION_MAX_ADMIN_NOTE,
  ACCOUNT_DELETION_ADMIN_URL,
  ACCOUNT_DELETION_FINANCE_LINK,
  ACCOUNT_DELETION_PROFILE_LINK,
  PROVIDER_ROLES,
  ADMIN_ROLES,
} from "./accountDeletion.constants.js";

const OPEN_ORDER_STATUSES = [
  "pending_acceptance",
  "active",
  "pending_completion",
];
const OPEN_DISPUTE_STATUSES = ["open", "in_review"];
const AUTH_CHANGE_TOKEN_TYPES = ["passwordReset", "passwordChange"];

const isProviderRole = (role) =>
  typeof role === "string" && PROVIDER_ROLES.includes(role);
const isAdminRole = (role) =>
  typeof role === "string" && ADMIN_ROLES.includes(role);

const assertSelfServiceAllowed = (role) => {
  if (!isAdminRole(role)) return;
  const error = new AppError(
    403,
    "Administrator accounts cannot use self-service account deletion",
    true,
    "Administrator accounts cannot use self-service account deletion.",
  );
  error.code = "ADMIN_NOT_ELIGIBLE";
  throw error;
};

const normalizeMetadata = (value) =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {};

const hashToken = (value) =>
  crypto.createHash("sha256").update(String(value)).digest("hex");

const generateOtpCode = () =>
  String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

const frontendBase = () => String(FRONTEND_URL || "").trim().replace(/\/+$/, "");

const buildAccountDeletionCancelUrl = (token) => {
  const path = `${ACCOUNT_DELETION_PROFILE_LINK}?cancelToken=${encodeURIComponent(
    token,
  )}`;
  const base = frontendBase();
  return base ? `${base}${path}` : path;
};

const buildAccountDeletionProfileUrl = () => {
  const base = frontendBase();
  return base ? `${base}${ACCOUNT_DELETION_PROFILE_LINK}` : ACCOUNT_DELETION_PROFILE_LINK;
};

const validateOptionalLocale = (value, fallback = "en") => {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") {
    throw new AppError(422, "Invalid locale", true, "Invalid locale");
  }
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (!ACCOUNT_DELETION_LOCALES.includes(trimmed)) {
    throw new AppError(422, "Invalid locale", true, "Invalid locale");
  }
  return trimmed;
};

const validateReasonCategory = (value) => {
  if (typeof value !== "string") {
    throw new AppError(422, "Invalid reason category", true, "Invalid reason category");
  }
  const trimmed = value.trim();
  if (!ACCOUNT_DELETION_REASON_CATEGORIES.includes(trimmed)) {
    throw new AppError(422, "Invalid reason category", true, "Invalid reason category");
  }
  return trimmed;
};

const validateReasonText = (value, category) => {
  if (value !== undefined && value !== null && typeof value !== "string") {
    throw new AppError(422, "Invalid reason text", true, "Invalid reason text");
  }
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (category === "other" && !trimmed) {
    throw new AppError(
      422,
      "Reason text is required for the other category",
      true,
      "Please describe your reason",
    );
  }
  if (trimmed.length > ACCOUNT_DELETION_MAX_REASON_TEXT) {
    throw new AppError(
      422,
      `Reason text must be ${ACCOUNT_DELETION_MAX_REASON_TEXT} characters or fewer`,
      true,
      `Reason text must be ${ACCOUNT_DELETION_MAX_REASON_TEXT} characters or fewer`,
    );
  }
  return trimmed || null;
};

const validateConfirmationPhrase = (value) => {
  const accepted = Object.values(ACCOUNT_DELETION_CONFIRMATION_PHRASES);
  if (typeof value !== "string" || !accepted.includes(value.trim())) {
    throw new AppError(
      422,
      "Confirmation phrase does not match",
      true,
      "Please type the exact confirmation phrase.",
    );
  }
  return true;
};

const validateAcknowledgements = (value) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    value.gracePeriod !== true ||
    value.immediateDeactivation !== true ||
    value.financialRecordsRetained !== true
  ) {
    throw new AppError(
      422,
      "All acknowledgements must be accepted",
      true,
      "All acknowledgements must be accepted",
    );
  }
  return true;
};

const validateAdminNote = (value) => {
  if (typeof value !== "string") {
    throw new AppError(422, "Note is required", true, "Note is required");
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError(422, "Note is required", true, "Note is required");
  }
  if (trimmed.length > ACCOUNT_DELETION_MAX_ADMIN_NOTE) {
    throw new AppError(
      422,
      `Note must be ${ACCOUNT_DELETION_MAX_ADMIN_NOTE} characters or fewer`,
      true,
      `Note must be ${ACCOUNT_DELETION_MAX_ADMIN_NOTE} characters or fewer`,
    );
  }
  return trimmed;
};

const userDisplayName = (user) => {
  if (!user) return "Deleted user";
  const name = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (name) return name;
  const email = String(user.email || "");
  if (/^deleted-\d+@deleted\.invalid$/i.test(email)) return "Deleted user";
  return email || "Deleted user";
};

async function getUserRole(user, { transaction } = {}) {
  if (user?.UserRole) return user.UserRole;
  if (!user?.id) return null;
  return db.UserRole.findOne({
    where: { userId: user.id },
    transaction,
  });
}

const resolveActorType = (role) => {
  if (isAdminRole(role)) return "admin";
  if (isProviderRole(role)) return "provider";
  return "client";
};

const decodeEntityId = (raw) => {
  if (raw === null || raw === undefined) return null;
  const value = String(raw).trim();
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const numeric = Number(value);
    return Number.isSafeInteger(numeric) && numeric > 0 ? numeric : null;
  }
  const decoded = hashIdUtil.hashIdDecode(value);
  return Number.isInteger(decoded) && decoded > 0 ? decoded : null;
};

const escapeLike = (value) => value.replace(/[\\%_]/g, "\\$&");

function buildAuditSnapshot(request) {
  const plain = request?.toJSON ? request.toJSON() : request || {};
  return {
    id: plain.id,
    userId: plain.userId,
    status: plain.status,
    reasonCategory: plain.reasonCategory,
    reasonText: plain.reasonText ?? null,
    requestedAt: plain.requestedAt ?? null,
    scheduledFor: plain.scheduledFor ?? null,
    blockedAt: plain.blockedAt ?? null,
    blockedReason: plain.blockedReason ?? null,
    cancelledAt: plain.cancelledAt ?? null,
    cancelledBy: plain.cancelledBy ?? null,
    cancelledByAdminId: plain.cancelledByAdminId ?? null,
    completedAt: plain.completedAt ?? null,
    adminNote: plain.adminNote ?? null,
    reminderSentAt: plain.reminderSentAt ?? null,
  };
}

export async function createAccountDeletionAuditLog({
  action,
  actorType = "system",
  actorId = null,
  actorSnapshot = null,
  request,
  oldValue = null,
  newValue = null,
  reason = null,
  transaction,
}) {
  if (!request?.id) return null;
  return auditLogsRepository.createNewLogRecord(
    {
      orderId: null,
      action,
      reason: reason ? String(reason).slice(0, 255) : null,
      actorSnapshot,
      oldValue,
      newValue,
      actorType,
      actorId: actorId ?? null,
      entityType: ACCOUNT_DELETION_ENTITY_TYPE,
      entityId: request.id,
    },
    transaction,
  );
}

export function serializeAccountDeletionRequest(
  row,
  { now = new Date(), blockers = [], financeLink = null } = {},
) {
  if (!row) return null;
  const plain = row?.toJSON ? row.toJSON() : row;
  const metadata = normalizeMetadata(plain.metadata);
  const scheduledFor = plain.scheduledFor ? new Date(plain.scheduledFor) : null;
  const isActive = ACTIVE_STATUSES.includes(plain.status);
  const timeRemainingMs =
    isActive && scheduledFor && !Number.isNaN(scheduledFor.getTime())
      ? Math.max(0, scheduledFor.getTime() - now.getTime())
      : 0;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    status: plain.status,
    reasonCategory: plain.reasonCategory ?? null,
    reasonText: plain.reasonText ?? null,
    requestedAt: plain.requestedAt ?? null,
    scheduledFor: plain.scheduledFor ?? null,
    blockedAt: plain.blockedAt ?? null,
    blockedReason: plain.blockedReason ?? null,
    cancelledAt: plain.cancelledAt ?? null,
    cancelledBy: plain.cancelledBy ?? null,
    cancelledByAdminId: plain.cancelledByAdminId ?? null,
    completedAt: plain.completedAt ?? null,
    blockers: Array.isArray(blockers) ? blockers : [],
    financeLink: financeLink || null,
    reminderSentAt: plain.reminderSentAt ?? null,
    timeRemainingMs,
    createdAt: plain.createdAt ?? null,
    updatedAt: plain.updatedAt ?? null,
  };
}

function serializeAdminRequest(row, { user = null, role = null, blockers = null, now = new Date() } = {}) {
  if (!row) return null;
  const plain = row?.toJSON ? row.toJSON() : row;
  const metadata = normalizeMetadata(plain.metadata);
  const resolvedUser = user || plain.User || null;
  const resolvedRole =
    role ||
    resolvedUser?.UserRole?.role ||
    metadata.role ||
    null;
  const blockerList = Array.isArray(blockers) ? blockers : [];
  return {
    ...serializeAccountDeletionRequest(plain, { now }),
    adminNote: plain.adminNote ?? null,
    adminNotes: Array.isArray(metadata.adminNotes) ? metadata.adminNotes : [],
    user: resolvedUser
      ? {
          id: hashIdUtil.hashIdEncode(resolvedUser.id),
          name: userDisplayName(resolvedUser),
          email: resolvedUser.email || null,
          role: resolvedRole,
        }
      : {
          id: hashIdUtil.hashIdEncode(plain.userId),
          name: "Deleted user",
          email: null,
          role: resolvedRole,
        },
    blockersCount: blockerList.length,
    blockers: blockerList,
  };
}

async function verifyCancelToken(request, rawToken) {
  const metadata = normalizeMetadata(request.metadata);
  const storedHash = metadata.cancelTokenHash;
  const token = typeof rawToken === "string" ? rawToken.trim() : "";
  if (!storedHash || !token) {
    throw new AppError(
      403,
      "Invalid cancellation token",
      true,
      "Invalid or expired cancellation link",
    );
  }
  const candidateHash = hashToken(token);
  const storedBuffer = Buffer.from(String(storedHash), "utf8");
  const candidateBuffer = Buffer.from(candidateHash, "utf8");
  const sameLength = storedBuffer.length === candidateBuffer.length;
  const matches =
    sameLength && crypto.timingSafeEqual(storedBuffer, candidateBuffer);
  if (!matches) {
    throw new AppError(
      403,
      "Invalid cancellation token",
      true,
      "Invalid or expired cancellation link",
    );
  }
  if (metadata.cancelTokenExpiresAt) {
    const expiresAt = new Date(metadata.cancelTokenExpiresAt);
    if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
      throw new AppError(
        403,
        "Cancellation token expired",
        true,
        "Invalid or expired cancellation link",
      );
    }
  }
  return true;
}

async function getReauthRequirements(user, { transaction, roleRow = null } = {}) {
  const resolvedRoleRow = roleRow || (await getUserRole(user, { transaction }));
  const role = resolvedRoleRow?.role || "client";
  let requiresTotp = false;
  if (isProviderRole(role) && resolvedRoleRow?.relatedId) {
    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: resolvedRoleRow.relatedId },
      attributes: ["id", "twoFactorEnabled", "twoFactorSecret"],
      transaction,
    });
    requiresTotp = Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);
  } else if (!isAdminRole(role)) {
    const setting = await db.UserTwoFactorSetting.findOne({
      where: { userId: user.id },
      attributes: ["id", "twoFactorEnabled", "twoFactorSecret"],
      transaction,
    });
    requiresTotp = Boolean(setting?.twoFactorEnabled && setting?.twoFactorSecret);
  }
  return {
    requiresPassword: Boolean(user.password),
    requiresEmailCode: !user.password,
    requiresTotp,
  };
}

async function verifyReauthentication(
  user,
  { roleRow, payload = {}, transaction, now = new Date() },
) {
  const role = roleRow?.role || "client";
  const requirements = await getReauthRequirements(user, {
    transaction,
    roleRow,
  });

  if (requirements.requiresPassword) {
    const password = payload.password;
    if (typeof password !== "string" || !password) {
      throw new AppError(
        422,
        "Password is required",
        true,
        "Enter your current password to continue",
      );
    }
    const valid = await bcryptUtil.hashCompareAsync(password, user.password);
    if (!valid) {
      throw new AppError(401, "Invalid password", true, "Invalid password");
    }
  } else if (requirements.requiresEmailCode) {
    const rawCode =
      typeof payload.emailCode === "string" ? payload.emailCode.trim() : "";
    if (!rawCode) {
      throw new AppError(
        422,
        "Email verification code is required",
        true,
        "Enter the verification code sent to your email",
      );
    }
    const tokenHash = hashToken(rawCode);
    const token = await db.Token.findOne({
      where: {
        userId: user.id,
        type: ACCOUNT_DELETION_TOKEN_TYPES.OTP,
        token: tokenHash,
        isValid: true,
      },
      transaction,
    });
    if (
      !token ||
      !token.expiresAt ||
      new Date(token.expiresAt).getTime() <= now.getTime()
    ) {
      throw new AppError(
        401,
        "Invalid or expired email verification code",
        true,
        "Invalid or expired verification code",
      );
    }
    await db.Token.update(
      { isValid: false },
      {
        where: { userId: user.id, type: ACCOUNT_DELETION_TOKEN_TYPES.OTP },
        transaction,
      },
    );
  }

  if (requirements.requiresTotp) {
    const code =
      typeof payload.totpCode === "string" ? payload.totpCode.trim() : "";
    if (!code) {
      throw new AppError(
        422,
        "Two-factor authentication code is required",
        true,
        "Enter your two-factor authentication code",
      );
    }
    let valid = false;
    if (isProviderRole(role) && roleRow?.relatedId) {
      valid = await providerSettingServices.verifySecondFactor(
        roleRow.relatedId,
        code,
        { consumeRecoveryCode: true },
      );
    } else {
      valid = await adminTwoFactorService.verifySecondFactor(user.id, code, {
        consumeRecoveryCode: true,
      });
    }
    if (!valid) {
      throw new AppError(
        401,
        "Invalid two-factor authentication code",
        true,
        "Invalid authentication code",
      );
    }
  }
  return requirements;
}

/**
 * Compute every server-side precondition blocker for a user.
 *
 * Returns an array of blocker objects. The array also carries non-enumerable
 * metadata properties (availableBalance, currency, financeLink,
 * finalBalanceWithdrawal, existingRequest, recentAuthLockUntil,
 * adminExcluded, blockers) so both callers that treat it as a list and callers
 * that need the precheck summary can use the same helper.
 */
export async function computeBlockers(
  user,
  { excludeRequestId = null, transaction, now = new Date() } = {},
) {
  const roleRow = await getUserRole(user, { transaction });
  const role = roleRow?.role || user?.role || "client";
  const blockers = [];

  let availableBalance = 0;
  let currency = "eur";
  let financeLink = null;
  let finalBalanceWithdrawal = {
    eligible: false,
    amount: 0,
    currency: "eur",
    canWithdraw: false,
  };
  let adminExcluded = false;
  let recentAuthLockUntil = null;
  let existingRequest = null;
  let providerPayoutMethod = null;

  if (isAdminRole(role)) {
    adminExcluded = true;
    blockers.push({
      code: "admin_not_eligible",
      message:
        "Administrator accounts cannot use self-service account deletion. Contact operations for a manual audited procedure.",
    });
  } else if (isProviderRole(role)) {
    financeLink = ACCOUNT_DELETION_FINANCE_LINK;
    const providerId = roleRow?.relatedId ?? null;
    if (providerId) {
      const summary = await payoutService.getSummary(providerId, {
        transaction,
      });
      availableBalance = Number(summary?.available) || 0;
      const availableRounded = Number(availableBalance.toFixed(2));
      availableBalance = availableRounded;

      if (availableBalance > 0) {
        blockers.push({
          code: "available_balance",
          message: `You still have €${availableBalance.toFixed(
            2,
          )} available in your provider balance. Withdraw or settle it before deleting your account.`,
          amount: availableBalance,
          currency: "eur",
          financeLink,
        });
      }

      const pendingWithdrawals = await db.Withdrawal.findAll({
        where: {
          serviceProviderId: providerId,
          status: { [Op.in]: ["requested", "processing"] },
        },
        attributes: ["id", "amount", "status"],
        transaction,
      });
      if (pendingWithdrawals.length > 0) {
        const pendingAmount = Number(
          pendingWithdrawals
            .reduce((total, row) => total + (Number(row.amount) || 0), 0)
            .toFixed(2),
        );
        blockers.push({
          code: "pending_withdrawal",
          message: `You have ${pendingWithdrawals.length} withdrawal request(s) still being processed${pendingAmount > 0 ? ` (€${pendingAmount.toFixed(2)})` : ""}. Wait until they are paid.`,
          count: pendingWithdrawals.length,
          amount: pendingAmount,
          currency: "eur",
          financeLink,
        });
      }

      const openOrdersCount = await db.Order.count({
        where: {
          serviceProviderId: providerId,
          status: { [Op.in]: OPEN_ORDER_STATUSES },
        },
        transaction,
      });
      if (openOrdersCount > 0) {
        blockers.push({
          code: "open_orders",
          message: `You have ${openOrdersCount} open order(s) that must be completed, cancelled or refunded first.`,
          count: openOrdersCount,
          financeLink,
        });
      }

      const openDisputesCount = await db.Dispute.count({
        where: {
          serviceProviderId: providerId,
          status: { [Op.in]: OPEN_DISPUTE_STATUSES },
        },
        transaction,
      });
      if (openDisputesCount > 0) {
        blockers.push({
          code: "open_disputes",
          message: `You have ${openDisputesCount} open dispute(s) that must be resolved first.`,
          count: openDisputesCount,
          financeLink,
        });
      }

      const pendingPayoutCount = await db.Payout.count({
        where: { serviceProviderId: providerId, status: "pending" },
        transaction,
      });
      const pendingOrderEarningsCount = Number(
        summary?.orderBreakdown?.pendingEarnings?.count ??
          summary?.pendingEarnings?.count ??
          0,
      ) || 0;
      // A pending Payout row represents the provider's withdrawable balance.
      // Once that balance has been fully paid out (available 0 and no
      // requested/processing withdrawal) the row itself is historical and must
      // not keep the deletion blocked forever.
      const hasUnsettledPayoutBalance =
        pendingPayoutCount > 0 &&
        (availableBalance > 0 || pendingWithdrawals.length > 0);
      if (hasUnsettledPayoutBalance || pendingOrderEarningsCount > 0) {
        blockers.push({
          code: "pending_earnings",
          message:
            "You still have pending earnings that have not settled. Wait for them to settle or withdraw them first.",
          count:
            pendingOrderEarningsCount > 0
              ? pendingOrderEarningsCount
              : pendingPayoutCount,
          details: {
            pendingPayouts: pendingPayoutCount,
            pendingOrders: pendingOrderEarningsCount,
          },
          financeLink,
        });
      }

      const isSubThresholdBalance =
        availableBalance > 0 &&
        availableBalance < ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD;
      finalBalanceWithdrawal = {
        eligible: isSubThresholdBalance,
        amount: availableBalance,
        currency: "eur",
        threshold: ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD,
        canWithdraw: false,
      };

      if (role === "service_provider_root") {
        const [teamMembersCount, activeServicesCount, activeEventsCount] =
          await Promise.all([
            db.UserRole.count({
              where: {
                relatedType: "ServiceProvider",
                relatedId: providerId,
                role: { [Op.in]: PROVIDER_ROLES },
                isActive: true,
                userId: { [Op.ne]: user.id },
              },
              transaction,
            }),
            db.Service.count({
              where: {
                serviceProviderId: providerId,
                status: "approved",
                isPaused: false,
              },
              transaction,
            }),
            db.ProviderEvent.count({
              where: { serviceProviderId: providerId, status: "active" },
              transaction,
            }),
          ]);
        if (
          teamMembersCount > 0 ||
          activeServicesCount > 0 ||
          activeEventsCount > 0
        ) {
          const parts = [];
          if (teamMembersCount > 0) {
            parts.push(
              `${teamMembersCount} active team member(s)`,
            );
          }
          if (activeServicesCount > 0) {
            parts.push(`${activeServicesCount} active approved service(s)`);
          }
          if (activeEventsCount > 0) {
            parts.push(`${activeEventsCount} active event commitment(s)`);
          }
          blockers.push({
            code: "provider_org",
            message: `Your organisation still has ${parts.join(
              ", ",
            )}. Remove, transfer or close them before deleting the organisation owner account.`,
            count:
              teamMembersCount + activeServicesCount + activeEventsCount,
            details: {
              teamMembers: teamMembersCount,
              activeServices: activeServicesCount,
              activeEvents: activeEventsCount,
            },
          });
        }
      }
    }
  } else {
    const openOrdersCount = await db.Order.count({
      where: {
        userId: user.id,
        status: { [Op.in]: OPEN_ORDER_STATUSES },
      },
      transaction,
    });
    if (openOrdersCount > 0) {
      blockers.push({
        code: "open_orders",
        message: `You have ${openOrdersCount} open order(s). Wait until they are completed, cancelled or refunded.`,
        count: openOrdersCount,
      });
    }
    const openDisputesCount = await db.Dispute.count({
      where: {
        userId: user.id,
        status: { [Op.in]: OPEN_DISPUTE_STATUSES },
      },
      transaction,
    });
    if (openDisputesCount > 0) {
      blockers.push({
        code: "open_disputes",
        message: `You have ${openDisputesCount} open dispute(s). Wait until they are resolved.`,
        count: openDisputesCount,
      });
    }
  }

  const pendingWhere = {
    userId: user.id,
    status: { [Op.in]: ACTIVE_STATUSES },
  };
  if (excludeRequestId) {
    pendingWhere.id = { [Op.ne]: excludeRequestId };
  }
  const pendingRequest = await db.AccountDeletionRequest.findOne({
    where: pendingWhere,
    order: [["createdAt", "DESC"]],
    transaction,
  });
  if (pendingRequest) {
    existingRequest = pendingRequest;
    blockers.push({
      code: "pending_request",
      message: "A deletion request is already pending for this account.",
      details: {
        requestId: hashIdUtil.hashIdEncode(pendingRequest.id),
        status: pendingRequest.status,
        scheduledFor: pendingRequest.scheduledFor,
      },
    });
  }

  const lockThreshold = new Date(
    now.getTime() - ACCOUNT_DELETION_LOCK_WINDOW_HOURS * 60 * 60 * 1000,
  );
  const recentToken = await db.Token.findOne({
    where: {
      userId: user.id,
      type: { [Op.in]: AUTH_CHANGE_TOKEN_TYPES },
      [Op.or]: [
        { createdAt: { [Op.gte]: lockThreshold } },
        { updatedAt: { [Op.gte]: lockThreshold } },
      ],
    },
    attributes: ["id", "type", "createdAt", "updatedAt"],
    order: [["createdAt", "DESC"]],
    transaction,
  });
  let lockUntilMs = null;
  if (recentToken) {
    const timestamps = [recentToken.createdAt, recentToken.updatedAt]
      .map((value) => (value ? new Date(value).getTime() : Number.NaN))
      .filter((value) => Number.isFinite(value));
    if (timestamps.length > 0) {
      lockUntilMs =
        Math.max(...timestamps) +
        ACCOUNT_DELETION_LOCK_WINDOW_HOURS * 60 * 60 * 1000;
    }
  }

  if (isProviderRole(role) && roleRow?.relatedId) {
    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: roleRow.relatedId },
      attributes: [
        "id",
        "twoFactorEnabled",
        "twoFactorSecret",
        "twoFactorUpdatedAt",
        "payoutMethod",
      ],
      transaction,
    });
    providerPayoutMethod = setting?.payoutMethod || null;
    const twoFactorChangedAt = setting?.twoFactorUpdatedAt
      ? new Date(setting.twoFactorUpdatedAt).getTime()
      : Number.NaN;
    if (
      setting?.twoFactorEnabled &&
      setting?.twoFactorSecret &&
      Number.isFinite(twoFactorChangedAt) &&
      twoFactorChangedAt >= lockThreshold.getTime()
    ) {
      const until =
        twoFactorChangedAt +
        ACCOUNT_DELETION_LOCK_WINDOW_HOURS * 60 * 60 * 1000;
      lockUntilMs = lockUntilMs === null ? until : Math.max(lockUntilMs, until);
    }
  } else if (!isAdminRole(role)) {
    const setting = await db.UserTwoFactorSetting.findOne({
      where: { userId: user.id },
      attributes: [
        "id",
        "twoFactorEnabled",
        "twoFactorSecret",
        "updatedAt",
      ],
      transaction,
    });
    if (
      setting?.twoFactorEnabled &&
      setting?.twoFactorSecret &&
      setting.updatedAt &&
      new Date(setting.updatedAt).getTime() >= lockThreshold.getTime()
    ) {
      const until =
        new Date(setting.updatedAt).getTime() +
        ACCOUNT_DELETION_LOCK_WINDOW_HOURS * 60 * 60 * 1000;
      lockUntilMs = lockUntilMs === null ? until : Math.max(lockUntilMs, until);
    }
  }

  if (lockUntilMs !== null && lockUntilMs > now.getTime()) {
    recentAuthLockUntil = new Date(lockUntilMs).toISOString();
    blockers.push({
      code: "auth_change_lock",
      message:
        "A recent password or two-factor change locks account deletion for 24 hours. Please try again after the lock expires.",
      details: { lockUntil: recentAuthLockUntil },
    });
  }

  if (isProviderRole(role) && roleRow?.relatedId) {
    const financialCodes = new Set([
      "available_balance",
      "pending_earnings",
      "pending_request",
    ]);
    const holder = String(providerPayoutMethod?.holder || "").trim();
    const iban = String(providerPayoutMethod?.iban || "").replace(/\s+/g, "");
    const hasPayoutMethod = Boolean(holder && iban);
    const hasOtherBlockers = blockers.some(
      (blocker) => !financialCodes.has(blocker.code),
    );
    finalBalanceWithdrawal = {
      ...finalBalanceWithdrawal,
      canWithdraw:
        Boolean(finalBalanceWithdrawal.eligible) &&
        role === "service_provider_root" &&
        hasPayoutMethod &&
        !hasOtherBlockers,
      hasPayoutMethod,
    };
  }

  const result = blockers;
  Object.defineProperties(result, {
    blockers: { value: result, enumerable: false },
    availableBalance: { value: availableBalance, enumerable: false },
    currency: { value: currency, enumerable: false },
    financeLink: { value: financeLink, enumerable: false },
    finalBalanceWithdrawal: {
      value: finalBalanceWithdrawal,
      enumerable: false,
    },
    adminExcluded: { value: adminExcluded, enumerable: false },
    recentAuthLockUntil: {
      value: recentAuthLockUntil,
      enumerable: false,
    },
    existingRequest: { value: existingRequest, enumerable: false },
  });
  return result;
}

async function sendAccountDeletionEmailSafe({ to, subject, html, label }) {
  if (!to) return false;
  try {
    const result = await emailService.sendEmail({ to, subject, html });
    return result?.sent !== false || Boolean(result?.skipped);
  } catch (error) {
    errorLogger(`account deletion ${label || "email"} delivery failed`, {
      errorName: error?.name || "Error",
    });
    return false;
  }
}

async function notifyAdminAccountDeletion({
  request,
  status,
  type = "warning",
  title,
  message,
  templateKey,
  templateParams = {},
}) {
  try {
    const requestHash = hashIdUtil.hashIdEncode(request.id);
    const metadata = {
      accountDeletionRequestId: requestHash,
      status,
      templateKey,
      templateParams,
    };
    const notification = await db.Notification.create({
      isAdmin: true,
      title,
      message,
      url: ACCOUNT_DELETION_ADMIN_URL,
      type,
      category: "account",
      tag: "account_deletion",
      metadata,
    });
    try {
      socketNotificationServices.sendSocketNotificationAdmin({
        id: hashIdUtil.hashIdEncode(notification.id),
        title,
        message,
        url: ACCOUNT_DELETION_ADMIN_URL,
        type,
        category: "account",
        tag: "account_deletion",
        metadata,
      });
    } catch {
      // Realtime delivery is best effort.
    }
    return notification;
  } catch (error) {
    errorLogger("account deletion admin notification failed", {
      errorName: error?.name || "Error",
    });
    return null;
  }
}

async function pauseProviderServices(serviceProviderId, { transaction } = {}) {
  if (!serviceProviderId) return [];
  const services = await db.Service.findAll({
    where: {
      serviceProviderId,
      status: "approved",
      isPaused: false,
    },
    attributes: ["id"],
    transaction,
  });
  const ids = services.map((service) => service.id);
  if (ids.length > 0) {
    await db.Service.update(
      { isPaused: true },
      {
        where: { id: { [Op.in]: ids } },
        transaction,
      },
    );
  }
  return ids;
}

async function unpauseProviderServices(pausedServiceIds, { transaction } = {}) {
  const ids = Array.isArray(pausedServiceIds)
    ? pausedServiceIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
    : [];
  if (ids.length === 0) return 0;
  const [count] = await db.Service.update(
    { isPaused: false },
    {
      where: { id: { [Op.in]: ids }, isPaused: true },
      transaction,
    },
  );
  return Number(count) || 0;
}

const userIncludeWithRole = {
  model: db.User,
  paranoid: false,
  required: false,
  attributes: [
    "id",
    "firstName",
    "lastName",
    "email",
    "isDeactivated",
    "isVerified",
  ],
  include: [
    {
      model: db.UserRole,
      required: false,
      attributes: ["role", "relatedId", "relatedType", "isActive"],
    },
  ],
};

export async function getCurrentAccountDeletion(auth) {
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "isDeactivated"],
    include: [{ model: db.UserRole, required: false }],
    paranoid: false,
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const roleRow = await getUserRole(user);
  const role = roleRow?.role || auth?.role || "client";
  assertSelfServiceAllowed(role);

  const latestRequest = await db.AccountDeletionRequest.findOne({
    where: { userId: auth.id },
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });
  let blockers = [];
  let financeLink = isProviderRole(role) ? ACCOUNT_DELETION_FINANCE_LINK : null;
  if (latestRequest && ACTIVE_STATUSES.includes(latestRequest.status)) {
    const transaction = await sequelize.transaction();
    try {
      const computed = await computeBlockers(user, {
        excludeRequestId: latestRequest.id,
        transaction,
      });
      blockers = Array.from(computed);
      financeLink = computed.financeLink || financeLink;
      await transaction.commit();
    } catch (error) {
      if (!transaction.finished) await transaction.rollback();
      throw error;
    }
  }

  return {
    request: latestRequest
      ? serializeAccountDeletionRequest(latestRequest, {
          blockers,
          financeLink,
        })
      : null,
    gracePeriodDays: ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
    gracePeriodHours: ACCOUNT_DELETION_GRACE_PERIOD_HOURS,
    deactivated: Boolean(user.isDeactivated),
  };
}

export async function precheckAccountDeletion(auth) {
  const user = await db.User.findByPk(auth.id, {
    include: [{ model: db.UserRole, required: false }],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const roleRow = await getUserRole(user);
  const role = roleRow?.role || auth?.role || "client";
  assertSelfServiceAllowed(role);

  const currentRequest = await db.AccountDeletionRequest.findOne({
    where: {
      userId: auth.id,
      status: { [Op.in]: ACTIVE_STATUSES },
    },
    order: [["createdAt", "DESC"]],
  });

  // A blocked request can be replaced by a fresh request once the user has
  // resolved its blockers. A scheduled request still shows the pending
  // duplicate blocker.
  const excludeRequestId =
    currentRequest?.status === "blocked" ? currentRequest.id : null;
  const transaction = await sequelize.transaction();
  let blockers;
  try {
    blockers = await computeBlockers(user, {
      excludeRequestId,
      transaction,
    });
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  const blockerList = Array.from(blockers);
  const reAuth = await getReauthRequirements(user, { roleRow });
  const recentAuthLockUntil = blockers.recentAuthLockUntil || null;
  const canRequest = blockerList.length === 0;
  let eligibilityReason = null;
  if (!canRequest) {
    if (blockers.adminExcluded) eligibilityReason = "admin_not_eligible";
    else if (recentAuthLockUntil) eligibilityReason = "recent_auth_lock";
    else eligibilityReason = blockerList[0]?.code || "blocked";
  }
  const finalBalance = blockers.finalBalanceWithdrawal || {
    eligible: false,
    amount: 0,
    currency: "eur",
    threshold: ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD,
    canWithdraw: false,
  };

  return {
    eligibility: {
      canRequest,
      reason: eligibilityReason,
      adminExcluded: Boolean(blockers.adminExcluded),
      recentAuthLockUntil,
    },
    blockers: blockerList,
    availableBalance: blockers.availableBalance ?? 0,
    currency: "eur",
    financeLink: blockers.financeLink ?? null,
    finalBalanceWithdrawal: {
      ...finalBalance,
      threshold:
        finalBalance.threshold ?? ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD,
    },
    currentRequest: currentRequest
      ? serializeAccountDeletionRequest(currentRequest)
      : null,
    reAuth,
  };
}

export async function requestAccountDeletionReauthCode(auth, payload = {}) {
  const locale = validateOptionalLocale(payload.locale, "en");
  const user = await db.User.findByPk(auth.id, {
    attributes: [
      "id",
      "firstName",
      "lastName",
      "email",
      "password",
      "isVerified",
      "isDeactivated",
    ],
    include: [{ model: db.UserRole, required: false }],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const roleRow = await getUserRole(user);
  const role = roleRow?.role || auth?.role || "client";
  if (isAdminRole(role)) {
    const error = new AppError(
      403,
      "Administrator accounts cannot use self-service account deletion",
      true,
      "Administrator accounts cannot use self-service account deletion.",
    );
    error.code = "ADMIN_NOT_ELIGIBLE";
    throw error;
  }

  // Password accounts re-authenticate with their current password. Keep a
  // generic success response instead of sending an unnecessary email code.
  if (user.password) {
    return { success: true };
  }

  const code = generateOtpCode();
  const tokenHash = hashToken(code);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ACCOUNT_DELETION_OTP_TTL_MS);

  await sequelize.transaction(async (transaction) => {
    await db.Token.update(
      { isValid: false },
      {
        where: { userId: user.id, type: ACCOUNT_DELETION_TOKEN_TYPES.OTP },
        transaction,
      },
    );
    await db.Token.create(
      {
        token: tokenHash,
        userId: user.id,
        oneTime: true,
        isValid: true,
        type: ACCOUNT_DELETION_TOKEN_TYPES.OTP,
        expiresAt,
      },
      { transaction },
    );
  });

  await sendAccountDeletionEmailSafe({
    to: user.email,
    subject: accountDeletionSubjectLine({ type: "otp", locale }),
    html: accountDeletionOtpEmail({
      locale,
      name: userDisplayName(user),
      code,
      expiresInMinutes: 10,
    }),
    label: "verification code",
  });

  return { success: true };
}

export async function submitAccountDeletion(auth, payload = {}) {
  const userId = auth?.id;
  if (!userId) {
    throw new AppError(401, "Unauthorized", true, "Unauthorized");
  }
  const locale = validateOptionalLocale(payload.locale, "en");
  const reasonCategory = validateReasonCategory(payload.reasonCategory);
  const reasonText = validateReasonText(payload.reasonText, reasonCategory);
  validateConfirmationPhrase(payload.confirmationPhrase);
  validateAcknowledgements(payload.acknowledgements);

  const requestedAt = new Date();
  const scheduledFor = new Date(
    requestedAt.getTime() +
      ACCOUNT_DELETION_GRACE_PERIOD_HOURS * 60 * 60 * 1000,
  );

  const transaction = await sequelize.transaction();
  let outcome;
  try {
    const lockedUser = await db.User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!lockedUser) {
      throw new AppError(404, "User not found", true, "User not found");
    }
    const roleRow = await getUserRole(lockedUser, { transaction });
    const role = roleRow?.role || auth?.role || "client";
    if (isAdminRole(role)) {
      const error = new AppError(
        403,
        "Administrator accounts cannot use self-service account deletion",
        true,
        "Administrator accounts cannot use self-service account deletion.",
      );
      error.code = "ADMIN_NOT_ELIGIBLE";
      throw error;
    }

    const existing = await db.AccountDeletionRequest.findOne({
      where: {
        userId,
        status: { [Op.in]: ACTIVE_STATUSES },
      },
      order: [["createdAt", "DESC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (existing && existing.status === "scheduled") {
      await transaction.commit();
      return {
        duplicate: true,
        request: serializeAccountDeletionRequest(existing),
      };
    }

    const blockers = await computeBlockers(lockedUser, {
      excludeRequestId: existing?.id || null,
      transaction,
      now: requestedAt,
    });
    if (blockers.length > 0) {
      const error = new AppError(
        409,
        "Account deletion is blocked by unresolved preconditions",
        true,
        "You cannot delete your account yet. Please resolve the listed items first.",
      );
      error.blockers = Array.from(blockers);
      throw error;
    }

    await verifyReauthentication(lockedUser, {
      roleRow,
      payload,
      transaction,
      now: requestedAt,
    });

    const isProviderRoot = role === "service_provider_root";
    let carriedPausedServiceIds = [];
    if (existing && existing.status === "blocked") {
      const oldMetadata = normalizeMetadata(existing.metadata);
      const oldSnapshot = buildAuditSnapshot(existing);
      const oldPausedServiceIds = Array.isArray(oldMetadata.pausedServiceIds)
        ? oldMetadata.pausedServiceIds
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0)
        : [];
      if (isProviderRoot) {
        carriedPausedServiceIds = oldPausedServiceIds;
      } else if (oldPausedServiceIds.length > 0) {
        // A representative closing only their own account must never leave
        // the active organisation's services paused.
        await unpauseProviderServices(oldPausedServiceIds, { transaction });
      }
      await existing.update(
        {
          status: "cancelled",
          cancelledAt: requestedAt,
          cancelledBy: "system",
          metadata: {
            ...oldMetadata,
            ...(isProviderRoot ? {} : { pausedServiceIds: [] }),
            cancelTokenHash: null,
            cancelTokenExpiresAt: null,
            supersededByNewRequest: true,
          },
        },
        { transaction },
      );
      await createAccountDeletionAuditLog({
        action: ACCOUNT_DELETION_AUDIT_ACTIONS.CANCELLED,
        actorType: "system",
        actorId: null,
        request: existing,
        oldValue: oldSnapshot,
        newValue: buildAuditSnapshot(existing),
        reason: "Superseded by a new account deletion request",
        transaction,
      });
    }

    // Only an organisation owner pauses the organisation's services; a
    // representative deletion leaves the active organisation online.
    let pausedServiceIds = isProviderRoot ? carriedPausedServiceIds : [];
    if (isProviderRoot && roleRow?.relatedId) {
      const newlyPaused = await pauseProviderServices(roleRow.relatedId, {
        transaction,
      });
      pausedServiceIds = [
        ...new Set([
          ...carriedPausedServiceIds,
          ...newlyPaused.map((id) => Number(id)),
        ]),
      ];
    }

    const cancelToken = crypto.randomBytes(32).toString("hex");
    const cancelTokenHash = hashToken(cancelToken);
    const metadata = {
      locale,
      role,
      cancelTokenHash,
      cancelTokenExpiresAt: scheduledFor.toISOString(),
      pausedServiceIds,
      adminNotes: [],
    };

    const request = await db.AccountDeletionRequest.create(
      {
        userId,
        status: "scheduled",
        reasonCategory,
        reasonText,
        requestedAt,
        scheduledFor,
        metadata,
      },
      { transaction },
    );

    await lockedUser.update(
      { isDeactivated: true },
      { transaction },
    );

    await createAccountDeletionAuditLog({
      action: ACCOUNT_DELETION_AUDIT_ACTIONS.REQUESTED,
      actorType: resolveActorType(role),
      actorId: userId,
      actorSnapshot: { id: userId, role },
      request,
      oldValue: null,
      newValue: buildAuditSnapshot(request),
      reason: reasonCategory,
      transaction,
    });

    await transaction.commit();
    outcome = {
      request,
      user: lockedUser,
      locale,
      cancelToken,
      role,
    };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  const cancelUrl = buildAccountDeletionCancelUrl(outcome.cancelToken);
  await sendAccountDeletionEmailSafe({
    to: outcome.user.email,
    subject: accountDeletionSubjectLine({ type: "request", locale: outcome.locale }),
    html: accountDeletionRequestEmail({
      locale: outcome.locale,
      name: userDisplayName(outcome.user),
      scheduledFor: outcome.request.scheduledFor,
      cancelUrl,
      requestedAt: outcome.request.requestedAt,
    }),
    label: "confirmation",
  });

  await notifyAdminAccountDeletion({
    request: outcome.request,
    status: "scheduled",
    type: "warning",
    title: "Account deletion requested",
    message: `Account deletion request #${outcome.request.id} was scheduled for ${new Date(
      outcome.request.scheduledFor,
    ).toISOString()} (14-day grace period).`,
    templateKey: "accountDeletion.requested",
    templateParams: {
      requestId: hashIdUtil.hashIdEncode(outcome.request.id),
      status: "scheduled",
      reasonCategory,
      scheduledFor: new Date(outcome.request.scheduledFor).toISOString(),
      role: outcome.role,
    },
  });

  return {
    duplicate: false,
    request: serializeAccountDeletionRequest(outcome.request),
  };
}

export async function cancelAccountDeletion(auth, payload = {}) {
  const localeInput = validateOptionalLocale(payload.locale, null);
  const rawToken =
    typeof payload.cancelToken === "string" ? payload.cancelToken.trim() : "";
  const isAuthenticated = Boolean(auth?.id);
  if (!isAuthenticated && !rawToken) {
    throw new AppError(
      401,
      "Unauthorized",
      true,
      "Please sign in or use the cancellation link from your email.",
    );
  }

  const transaction = await sequelize.transaction();
  let outcome;
  try {
    let request;
    if (isAuthenticated) {
      const authUser = await db.User.findByPk(auth.id, {
        attributes: ["id"],
        include: [{ model: db.UserRole, required: false }],
        transaction,
        paranoid: false,
      });
      const authRole = authUser?.UserRole?.role || auth?.role || "client";
      assertSelfServiceAllowed(authRole);
      request = await db.AccountDeletionRequest.findOne({
        where: { userId: auth.id },
        order: [
          ["createdAt", "DESC"],
          ["id", "DESC"],
        ],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!request) {
        throw new AppError(
          404,
          "No account deletion request found",
          true,
          "No account deletion request found",
        );
      }
      if (!ACTIVE_STATUSES.includes(request.status)) {
        throw new AppError(
          409,
          "Only pending account deletion requests can be cancelled",
          true,
          "This account deletion request can no longer be cancelled",
        );
      }
      if (rawToken) {
        await verifyCancelToken(request, rawToken);
      }
    } else {
      const tokenHash = hashToken(rawToken);
      request = await db.AccountDeletionRequest.findOne({
        where: {
          status: { [Op.in]: ACTIVE_STATUSES },
          [Op.and]: [
            sequelize.literal(
              `metadata->>'cancelTokenHash' = ${sequelize.escape(tokenHash)}`,
            ),
          ],
        },
        order: [["createdAt", "DESC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!request) {
        throw new AppError(
          403,
          "Invalid cancellation token",
          true,
          "Invalid or expired cancellation link",
        );
      }
      await verifyCancelToken(request, rawToken);
    }

    if (!ACTIVE_STATUSES.includes(request.status)) {
      throw new AppError(
        409,
        "Only pending account deletion requests can be cancelled",
        true,
        "This account deletion request can no longer be cancelled",
      );
    }
    const metadata = normalizeMetadata(request.metadata);
    const lockedUser = await db.User.findByPk(request.userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      paranoid: false,
    });
    const roleRow = lockedUser
      ? await getUserRole(lockedUser, { transaction })
      : null;
    const role = roleRow?.role || metadata.role || "client";
    const now = new Date();
    const oldSnapshot = buildAuditSnapshot(request);
    const nextMetadata = {
      ...metadata,
      cancelTokenHash: null,
      cancelTokenExpiresAt: null,
      cancelTokenUsedAt: now.toISOString(),
      cancelledByUser: true,
      cancelledViaEmailLink: !isAuthenticated,
    };
    await request.update(
      {
        status: "cancelled",
        cancelledAt: now,
        cancelledBy: "user",
        metadata: nextMetadata,
      },
      { transaction },
    );

    if (lockedUser) {
      await lockedUser.update(
        { isDeactivated: false },
        { transaction },
      );
      await unpauseProviderServices(metadata.pausedServiceIds, {
        transaction,
      });
    }

    await createAccountDeletionAuditLog({
      action: ACCOUNT_DELETION_AUDIT_ACTIONS.CANCELLED,
      actorType: resolveActorType(role),
      actorId: request.userId,
      actorSnapshot: { id: request.userId, role },
      request,
      oldValue: oldSnapshot,
      newValue: buildAuditSnapshot(request),
      reason: isAuthenticated
        ? "User cancelled account deletion request"
        : "User cancelled account deletion request via one-time email link",
      transaction,
    });

    await transaction.commit();
    outcome = {
      request,
      user: lockedUser,
      locale: localeInput || metadata.locale || "en",
      role,
      viaEmailLink: !isAuthenticated,
    };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  await sendAccountDeletionEmailSafe({
    to: outcome.user?.email,
    subject: accountDeletionSubjectLine({
      type: "cancelled",
      locale: outcome.locale,
    }),
    html: accountDeletionCancelledEmail({
      locale: outcome.locale,
      name: userDisplayName(outcome.user),
    }),
    label: "cancellation",
  });

  await notifyAdminAccountDeletion({
    request: outcome.request,
    status: "cancelled",
    type: "info",
    title: "Account deletion cancelled",
    message: `Account deletion request #${outcome.request.id} was cancelled by the user${
      outcome.viaEmailLink ? " via the one-time email link" : ""
    }.`,
    templateKey: "accountDeletion.cancelled",
    templateParams: {
      requestId: hashIdUtil.hashIdEncode(outcome.request.id),
      status: "cancelled",
      role: outcome.role,
    },
  });

  return serializeAccountDeletionRequest(outcome.request);
}

export async function listAdminDeletions(query = {}) {
  const parsedPage = Number.parseInt(query.page, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const parsedLimit = Number.parseInt(query.limit, 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 20;

  const baseWhere = {};
  const term =
    typeof query.search === "string" ? query.search.trim().slice(0, 120) : "";
  if (term) {
    const pattern = `%${escapeLike(term)}%`;
    const matchingUsers = await db.User.findAll({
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
    const userIds = matchingUsers
      .map((user) => user.id)
      .filter((id) => Number.isInteger(id));
    const orClauses = [{ reasonText: { [Op.iLike]: pattern } }];
    if (userIds.length > 0) {
      orClauses.push({ userId: { [Op.in]: userIds } });
    }
    baseWhere[Op.or] = orClauses;
  }
  const statusFilter =
    typeof query.status === "string" &&
    ["scheduled", "blocked", "completed", "cancelled"].includes(
      query.status.trim(),
    )
      ? query.status.trim()
      : null;
  const listWhere = statusFilter
    ? { ...baseWhere, status: statusFilter }
    : baseWhere;

  const [listResult, countRows] = await Promise.all([
    db.AccountDeletionRequest.findAndCountAll({
      where: listWhere,
      include: [userIncludeWithRole],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    }),
    db.AccountDeletionRequest.findAll({
      where: baseWhere,
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      group: ["status"],
      raw: true,
    }),
  ]);

  const counts = {
    scheduled: 0,
    blocked: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const row of countRows) {
    const total = Number(row.count) || 0;
    if (Object.prototype.hasOwnProperty.call(counts, row.status)) {
      counts[row.status] = total;
    }
  }

  const data = [];
  for (const row of listResult.rows) {
    let blockers = [];
    if (row.status === "scheduled" && row.User) {
      const computed = await computeBlockers(row.User, {
        excludeRequestId: row.id,
      });
      blockers = Array.from(computed);
    } else {
      const stored = normalizeMetadata(row.metadata).blockedBlockers;
      if (Array.isArray(stored)) blockers = stored;
    }
    data.push(
      serializeAdminRequest(row, {
        user: row.User,
        blockers,
      }),
    );
  }

  const total = Number(listResult.count) || 0;
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      counts,
    },
  };
}

async function loadAdminRequest(id) {
  const numericId = decodeEntityId(id);
  if (!numericId) return null;
  return db.AccountDeletionRequest.findByPk(numericId, {
    include: [userIncludeWithRole],
  });
}

export async function getAdminDeletionDetail(rawId) {
  const request = await loadAdminRequest(rawId);
  if (!request) {
    throw new AppError(
      404,
      "Account deletion request not found",
      true,
      "Account deletion request not found",
    );
  }
  const metadata = normalizeMetadata(request.metadata);
  const user = request.User || null;
  const role =
    user?.UserRole?.role || metadata.role || null;
  let blockers = [];
  if (request.status === "scheduled" && user) {
    const computed = await computeBlockers(user, {
      excludeRequestId: request.id,
    });
    blockers = Array.from(computed);
  } else if (Array.isArray(metadata.blockedBlockers)) {
    blockers = metadata.blockedBlockers;
  }

  const providerId =
    isProviderRole(role) && user?.UserRole?.relatedId
      ? user.UserRole.relatedId
      : null;
  const orderWhere = providerId
    ? { serviceProviderId: providerId }
    : { userId: request.userId };
  const requestHash = hashIdUtil.hashIdEncode(request.id);
  const [withdrawals, orders, auditRows, notificationRows] = await Promise.all([
    providerId
      ? db.Withdrawal.findAll({
          where: { serviceProviderId: providerId },
          order: [["createdAt", "DESC"]],
          limit: 50,
        })
      : Promise.resolve([]),
    db.Order.findAll({
      where: orderWhere,
      attributes: ["id", "status", "createdAt"],
      order: [["createdAt", "DESC"]],
      limit: 50,
    }),
    db.AuditLog.findAll({
      where: {
        entityType: ACCOUNT_DELETION_ENTITY_TYPE,
        entityId: request.id,
      },
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    }),
    db.Notification.findAll({
      where: {
        isAdmin: true,
        url: ACCOUNT_DELETION_ADMIN_URL,
        [Op.and]: [
          sequelize.literal(
            `"metadata"->>'accountDeletionRequestId' = ${sequelize.escape(
              requestHash,
            )}`,
          ),
        ],
      },
      attributes: ["id", "title", "message", "type", "url", "metadata", "createdAt"],
      order: [["createdAt", "DESC"]],
      limit: 100,
    }),
  ]);

  const adminSerialized = serializeAdminRequest(request, {
    user,
    role,
    blockers,
  });
  return {
    ...adminSerialized,
    blockers,
    auditHistory: auditRows.map((row) => {
      const plain = row.toJSON ? row.toJSON() : row;
      return {
        id: plain.id,
        action: plain.action,
        reason: plain.reason,
        actorType: plain.actorType,
        actorId: plain.actorId,
        actorSnapshot: plain.actorSnapshot,
        oldValue: plain.oldValue,
        newValue: plain.newValue,
        entityType: plain.entityType,
        entityId: plain.entityId,
        createdAt: plain.createdAt,
      };
    }),
    notifications: notificationRows
      .filter(
        (row) =>
          normalizeMetadata(row.metadata).accountDeletionRequestId ===
          requestHash,
      )
      .map((row) => {
        const plain = row.toJSON ? row.toJSON() : row;
        return {
          id: plain.id,
          title: plain.title || null,
          message: plain.message || null,
          type: plain.type || null,
          url: plain.url || null,
          createdAt: plain.createdAt,
        };
      }),
    related: {
      user: {
        id: hashIdUtil.hashIdEncode(request.userId),
        name: userDisplayName(user),
        email: user?.email || null,
        role,
      },
      withdrawals: withdrawals.map((withdrawal) => {
        const plain = withdrawal.toJSON ? withdrawal.toJSON() : withdrawal;
        return {
          id: hashIdUtil.hashIdEncode(plain.id),
          amount: Number(plain.amount),
          status: plain.status,
          isFinalBalance: Boolean(plain.isFinalBalance),
          createdAt: plain.createdAt,
        };
      }),
      orders: orders.map((order) => {
        const plain = order.toJSON ? order.toJSON() : order;
        return {
          id: hashIdUtil.hashIdEncode(plain.id),
          status: plain.status,
          createdAt: plain.createdAt,
        };
      }),
    },
  };
}

export async function adminCancelAccountDeletion(
  rawId,
  adminAuth,
  payload = {},
) {
  const note = validateAdminNote(payload.note);
  const numericId = decodeEntityId(rawId);
  if (!numericId) {
    throw new AppError(
      404,
      "Account deletion request not found",
      true,
      "Account deletion request not found",
    );
  }
  const adminId = adminAuth?.id ?? null;
  const transaction = await sequelize.transaction();
  let outcome;
  try {
    const request = await db.AccountDeletionRequest.findByPk(numericId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!request) {
      throw new AppError(
        404,
        "Account deletion request not found",
        true,
        "Account deletion request not found",
      );
    }
    if (!ACTIVE_STATUSES.includes(request.status)) {
      throw new AppError(
        409,
        "Only pending account deletion requests can be cancelled",
        true,
        "Only pending account deletion requests can be cancelled",
      );
    }
    const metadata = normalizeMetadata(request.metadata);
    const now = new Date();
    const oldSnapshot = buildAuditSnapshot(request);
    const lockedUser = await db.User.findByPk(request.userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const nextMetadata = {
      ...metadata,
      cancelTokenHash: null,
      cancelTokenExpiresAt: null,
      cancelTokenUsedAt: now.toISOString(),
      adminCancelNote: note,
      cancelledByAdminId: adminId,
    };
    await request.update(
      {
        status: "cancelled",
        cancelledAt: now,
        cancelledBy: "admin",
        cancelledByAdminId: adminId,
        adminNote: note,
        metadata: nextMetadata,
      },
      { transaction },
    );
    if (lockedUser) {
      await lockedUser.update(
        { isDeactivated: false },
        { transaction },
      );
      await unpauseProviderServices(metadata.pausedServiceIds, {
        transaction,
      });
    }
    await createAccountDeletionAuditLog({
      action: ACCOUNT_DELETION_AUDIT_ACTIONS.CANCELLED_BY_ADMIN,
      actorType: "admin",
      actorId: adminId,
      actorSnapshot: adminAuth
        ? { id: adminAuth.id, role: adminAuth.UserRole?.role || "admin" }
        : null,
      request,
      oldValue: oldSnapshot,
      newValue: buildAuditSnapshot(request),
      reason: note,
      transaction,
    });
    await transaction.commit();
    outcome = {
      request,
      user: lockedUser,
      locale: metadata.locale || "en",
      role: metadata.role || null,
    };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  await sendAccountDeletionEmailSafe({
    to: outcome.user?.email,
    subject: accountDeletionSubjectLine({
      type: "cancelledByAdmin",
      locale: outcome.locale,
    }),
    html: accountDeletionAdminCancelledEmail({
      locale: outcome.locale,
      name: userDisplayName(outcome.user),
    }),
    label: "admin cancellation",
  });

  await notifyAdminAccountDeletion({
    request: outcome.request,
    status: "cancelled",
    type: "info",
    title: "Account deletion cancelled by admin",
    message: `Account deletion request #${outcome.request.id} was cancelled by an administrator.`,
    templateKey: "accountDeletion.cancelledByAdmin",
    templateParams: {
      requestId: hashIdUtil.hashIdEncode(outcome.request.id),
      status: "cancelled",
      role: outcome.role || "",
    },
  });

  const fresh = await loadAdminRequest(numericId);
  const user = fresh?.User || outcome.user || null;
  return serializeAdminRequest(fresh || outcome.request, {
    user,
    role: user?.UserRole?.role || outcome.role,
    blockers: [],
  });
}

export async function addAdminDeletionNote(rawId, adminAuth, payload = {}) {
  const note = validateAdminNote(payload.note);
  const numericId = decodeEntityId(rawId);
  if (!numericId) {
    throw new AppError(
      404,
      "Account deletion request not found",
      true,
      "Account deletion request not found",
    );
  }
  const adminId = adminAuth?.id ?? null;
  const transaction = await sequelize.transaction();
  try {
    const request = await db.AccountDeletionRequest.findByPk(numericId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!request) {
      throw new AppError(
        404,
        "Account deletion request not found",
        true,
        "Account deletion request not found",
      );
    }
    const metadata = normalizeMetadata(request.metadata);
    const oldSnapshot = buildAuditSnapshot(request);
    const existingNotes = Array.isArray(metadata.adminNotes)
      ? metadata.adminNotes
      : [];
    const entry = {
      note,
      adminId,
      createdAt: new Date().toISOString(),
    };
    const adminNotes = [...existingNotes, entry];
    await request.update(
      {
        adminNote: note,
        metadata: { ...metadata, adminNotes },
      },
      { transaction },
    );
    await createAccountDeletionAuditLog({
      action: ACCOUNT_DELETION_AUDIT_ACTIONS.NOTE_ADDED,
      actorType: "admin",
      actorId: adminId,
      actorSnapshot: adminAuth
        ? { id: adminAuth.id, role: adminAuth.UserRole?.role || "admin" }
        : null,
      request,
      oldValue: { ...oldSnapshot, adminNotes: existingNotes },
      newValue: { ...buildAuditSnapshot(request), adminNotes },
      reason: note,
      transaction,
    });
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  return getAdminDeletionDetail(numericId);
}

export async function sendDeletionReminders({ now = new Date() } = {}) {
  const windowEnd = new Date(
    now.getTime() + ACCOUNT_DELETION_REMINDER_HOURS * 60 * 60 * 1000,
  );
  const requests = await db.AccountDeletionRequest.findAll({
    where: {
      status: "scheduled",
      reminderSentAt: null,
      scheduledFor: {
        [Op.gt]: now,
        [Op.lte]: windowEnd,
      },
    },
    include: [
      {
        model: db.User,
        required: false,
        paranoid: false,
        attributes: ["id", "firstName", "lastName", "email"],
      },
    ],
    order: [["scheduledFor", "ASC"]],
  });

  let remindersSent = 0;
  for (const request of requests) {
    try {
      const user = request.User || null;
      const metadata = normalizeMetadata(request.metadata);
      const locale = ACCOUNT_DELETION_LOCALES.includes(metadata.locale)
        ? metadata.locale
        : "en";
      let delivered = false;
      if (user?.email) {
        delivered = await sendAccountDeletionEmailSafe({
          to: user.email,
          subject: accountDeletionSubjectLine({
            type: "reminder",
            locale,
            scheduledFor: request.scheduledFor,
          }),
          html: accountDeletionReminderEmail({
            locale,
            name: userDisplayName(user),
            scheduledFor: request.scheduledFor,
            cancelUrl: buildAccountDeletionProfileUrl(),
          }),
          label: "reminder",
        });
      }
      if (delivered) {
        await request.update({ reminderSentAt: now });
        remindersSent += 1;
      }
    } catch (error) {
      errorLogger("account deletion reminder failed", {
        errorName: error?.name || "Error",
      });
    }
  }
  return { remindersSent };
}

export async function processDueDeletions({ now = new Date() } = {}) {
  const due = await db.AccountDeletionRequest.findAll({
    where: {
      status: "scheduled",
      scheduledFor: { [Op.lte]: now },
    },
    attributes: ["id"],
    order: [
      ["scheduledFor", "ASC"],
      ["id", "ASC"],
    ],
  });

  const summary = {
    processed: 0,
    completed: 0,
    blocked: 0,
    skipped: 0,
    errors: 0,
  };

  for (const item of due) {
    let outcome = null;
    try {
      await sequelize.transaction(async (transaction) => {
        const request = await db.AccountDeletionRequest.findByPk(item.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (
          !request ||
          request.status !== "scheduled" ||
          new Date(request.scheduledFor).getTime() > now.getTime()
        ) {
          outcome = { type: "skipped" };
          return;
        }
        const metadata = normalizeMetadata(request.metadata);
        const locale = ACCOUNT_DELETION_LOCALES.includes(metadata.locale)
          ? metadata.locale
          : "en";
        const user = await db.User.findByPk(request.userId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!user) {
          const blockedReason =
            "Account record could not be found for the scheduled deletion.";
          const oldSnapshot = buildAuditSnapshot(request);
          await request.update(
            {
              status: "blocked",
              blockedAt: now,
              blockedReason,
              metadata: {
                ...metadata,
                blockedCodes: ["missing_user"],
                blockedBlockers: [
                  { code: "missing_user", message: blockedReason },
                ],
              },
            },
            { transaction },
          );
          await createAccountDeletionAuditLog({
            action: ACCOUNT_DELETION_AUDIT_ACTIONS.BLOCKED,
            actorType: "system",
            actorId: null,
            request,
            oldValue: oldSnapshot,
            newValue: buildAuditSnapshot(request),
            reason: blockedReason,
            transaction,
          });
          outcome = {
            type: "blocked",
            request,
            user: null,
            locale,
            blockers: [{ code: "missing_user", message: blockedReason }],
          };
          return;
        }

        // Match requestWithdrawal()'s lock order so a concurrent withdrawal
        // or payout change cannot race the money precondition check.
        const workerRoleRow = await getUserRole(user, { transaction });
        if (
          isProviderRole(workerRoleRow?.role) &&
          workerRoleRow?.relatedId
        ) {
          await db.ServiceProvider.findByPk(workerRoleRow.relatedId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
        }
        const blockersResult = await computeBlockers(user, {
          excludeRequestId: request.id,
          transaction,
          now,
        });
        const blockers = Array.from(blockersResult);
        if (blockers.length > 0) {
          const blockedReason = blockers
            .map((blocker) => blocker.message || blocker.code)
            .join("; ");
          const oldSnapshot = buildAuditSnapshot(request);
          // A blocked request must not leave the account deactivated: the
          // user needs to be able to resolve the new blocker (dispute,
          // provider obligations, payout method, etc.) before resubmitting.
          await user.update({ isDeactivated: false }, { transaction });
          await unpauseProviderServices(metadata.pausedServiceIds, {
            transaction,
          });
          await request.update(
            {
              status: "blocked",
              blockedAt: now,
              blockedReason,
              metadata: {
                ...metadata,
                pausedServiceIds: [],
                blockedCodes: blockers.map((blocker) => blocker.code),
                blockedBlockers: blockers,
              },
            },
            { transaction },
          );
          await createAccountDeletionAuditLog({
            action: ACCOUNT_DELETION_AUDIT_ACTIONS.BLOCKED,
            actorType: "system",
            actorId: null,
            request,
            oldValue: oldSnapshot,
            newValue: buildAuditSnapshot(request),
            reason: blockedReason,
            transaction,
          });
          outcome = {
            type: "blocked",
            request,
            user,
            locale,
            blockers,
          };
          return;
        }

        const originalEmail = user.email;
        const originalName = userDisplayName(user);
        const oldSnapshot = buildAuditSnapshot(request);
        // Legacy/rep requests must never leave organisation services paused;
        // root deletion keeps the org hidden via the anonymized provider flag.
        if (
          workerRoleRow?.role !== "service_provider_root" &&
          Array.isArray(metadata.pausedServiceIds) &&
          metadata.pausedServiceIds.length > 0
        ) {
          await unpauseProviderServices(metadata.pausedServiceIds, {
            transaction,
          });
        }
        const erasureCounts = await anonymizeAccount(user, {
          transaction,
          now,
        });
        const nextMetadata = {
          ...metadata,
          cancelTokenHash: null,
          cancelTokenExpiresAt: null,
          pausedServiceIds: [],
          erasureCounts,
        };
        await request.update(
          {
            status: "completed",
            completedAt: now,
            metadata: nextMetadata,
          },
          { transaction },
        );
        await createAccountDeletionAuditLog({
          action: ACCOUNT_DELETION_AUDIT_ACTIONS.COMPLETED,
          actorType: "system",
          actorId: null,
          request,
          oldValue: oldSnapshot,
          newValue: { ...buildAuditSnapshot(request), erasureCounts },
          reason: "Account anonymized after grace period",
          transaction,
        });
        outcome = {
          type: "completed",
          request,
          user,
          originalEmail,
          originalName,
          locale,
          counts: erasureCounts,
        };
      });
    } catch (error) {
      errorLogger("account deletion processing failed", {
        errorName: error?.name || "Error",
      });
      summary.errors += 1;
      continue;
    }

    if (!outcome || outcome.type === "skipped") {
      summary.skipped += 1;
      continue;
    }
    summary.processed += 1;

    if (outcome.type === "completed") {
      summary.completed += 1;
      if (outcome.counts) {
        infoLogger(
          `Account deletion erasure counts: ${JSON.stringify(outcome.counts)}`,
        );
      }
      try {
        const io = getIO();
        const room = io?.in?.(`user:${outcome.request.userId}`);
        room?.disconnectSockets?.(true);
      } catch {
        // Socket server may not be initialized (worker/test process).
      }
      if (outcome.originalEmail) {
        await sendAccountDeletionEmailSafe({
          to: outcome.originalEmail,
          subject: accountDeletionSubjectLine({
            type: "completed",
            locale: outcome.locale,
          }),
          html: accountDeletionCompletedEmail({
            locale: outcome.locale,
            name: outcome.originalName,
          }),
          label: "completion",
        });
      }
      await notifyAdminAccountDeletion({
        request: outcome.request,
        status: "completed",
        type: "info",
        title: "Account deletion completed",
        message: `Account deletion request #${outcome.request.id} was completed and the account was anonymized.`,
        templateKey: "accountDeletion.completed",
        templateParams: {
          requestId: hashIdUtil.hashIdEncode(outcome.request.id),
          status: "completed",
        },
      });
    } else if (outcome.type === "blocked") {
      summary.blocked += 1;
      if (outcome.user?.email) {
        await sendAccountDeletionEmailSafe({
          to: outcome.user.email,
          subject: accountDeletionSubjectLine({
            type: "blocked",
            locale: outcome.locale,
          }),
          html: accountDeletionBlockedEmail({
            locale: outcome.locale,
            name: userDisplayName(outcome.user),
            blockedReason: outcome.request.blockedReason,
            blockers: outcome.blockers,
          }),
          label: "blocked",
        });
      }
      await notifyAdminAccountDeletion({
        request: outcome.request,
        status: "blocked",
        type: "warning",
        title: "Account deletion blocked",
        message: `Account deletion request #${outcome.request.id} was blocked because preconditions are not clear.`,
        templateKey: "accountDeletion.blocked",
        templateParams: {
          requestId: hashIdUtil.hashIdEncode(outcome.request.id),
          status: "blocked",
        },
      });
    }
  }
  return summary;
}

const accountDeletionService = {
  computeBlockers,
  getCurrentAccountDeletion,
  precheckAccountDeletion,
  requestAccountDeletionReauthCode,
  submitAccountDeletion,
  cancelAccountDeletion,
  listAdminDeletions,
  getAdminDeletionDetail,
  adminCancelAccountDeletion,
  addAdminDeletionNote,
  anonymizeAccount,
  serializeAccountDeletionRequest,
  sendDeletionReminders,
  processDueDeletions,
  buildAccountDeletionCancelUrl,
};

export default accountDeletionService;
