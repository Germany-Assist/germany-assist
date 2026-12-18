import crypto from "crypto";
import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import authUtil from "../../utils/authorize.util.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import permissionServices from "../permission/permission.services.js";
import { roleTemplates } from "../../database/templates.js";
import { FRONTEND_URL } from "../../configs/serverConfig.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import providerTeamInviteTemplate from "../../services/email/templates/providerTeamInviteTemplate.js";
import userRepository from "../user/user.repository.js";
import userMapper from "../user/user.mapper.js";
import authServices from "../auth/auth.service.js";
import { stableDisplayImageUrl } from "../../configs/s3Configs.js";
import {
  getProviderAccess,
  isOrganizationProvider,
  PROVIDER_ROLES,
} from "./team.access.js";

const TEAM_ROLES = ["service_provider_root", "service_provider_rep"];
const ACCESS_LEVELS = ["operations", "operations_finance"];
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_INVITES = 20;
const FINANCIAL_PERMISSION = { action: "access", resource: "financial" };

const fullName = (user) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
  user?.email ||
  "Team member";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function rawToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

function buildJoinLink(token) {
  const base = (FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  return `${base}/join/team/${token}`;
}

function accessLabel(accessLevel) {
  return accessLevel === "operations_finance"
    ? "Team member with finance access"
    : "Team member";
}

function financialExtras(accessLevel) {
  return accessLevel === "operations_finance" ? [FINANCIAL_PERMISSION] : [];
}

function serializeInvite(invite, rawInviteToken = null) {
  const plain = invite.toJSON ? invite.toJSON() : invite;
  const result = {
    id: hashIdUtil.hashIdEncode(plain.id),
    email: plain.email,
    accessLevel: plain.accessLevel,
    status: plain.status,
    expiresAt: plain.expiresAt,
    lastSentAt: plain.lastSentAt,
    createdAt: plain.createdAt,
    acceptedAt: plain.acceptedAt,
    invitedBy: plain.invitedBy
      ? { name: fullName(plain.invitedBy), email: plain.invitedBy.email }
      : null,
    acceptedBy: plain.acceptedBy
      ? {
          id: hashIdUtil.hashIdEncode(plain.acceptedBy.id),
          name: fullName(plain.acceptedBy),
          email: plain.acceptedBy.email,
        }
      : null,
  };
  if (rawInviteToken) {
    result.link = buildJoinLink(rawInviteToken);
  }
  return result;
}

function serializeMember(user, { isOwner, financeAccess }) {
  const role = user.UserRole || user.roleRow;
  return {
    id: hashIdUtil.hashIdEncode(user.id),
    firstName: user.firstName,
    lastName: user.lastName,
    name: fullName(user),
    email: user.email,
    role: role?.role || null,
    isOwner,
    isActive: role?.isActive !== false,
    accessLevel: isOwner
      ? "owner"
      : financeAccess
        ? "operations_finance"
        : "operations",
    financeAccess: Boolean(financeAccess),
    joinedAt: user.createdAt,
    deactivatedAt: role?.deactivatedAt || null,
  };
}

function userHasFinancialAccess(permissions = []) {
  return permissions.some(
    (permission) =>
      permission.action === "access" && permission.resource === "financial",
  );
}

async function loadOwnerProvider(auth, { requireOrganization = true } = {}) {
  const user = await authUtil.checkRoleAndPermission(auth, [
    "service_provider_root",
  ]);
  const provider = await db.ServiceProvider.findByPk(auth.relatedId);
  if (!provider) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  if (requireOrganization && !isOrganizationProvider(provider)) {
    throw new AppError(
      403,
      "TEAM_NOT_AVAILABLE",
      true,
      "Team invitations are available for company and school accounts only",
    );
  }
  return { user, provider };
}

async function expireOldInvites(serviceProviderId) {
  await db.ProviderTeamInvite.update(
    { status: "expired" },
    {
      where: {
        serviceProviderId,
        status: "pending",
        expiresAt: { [Op.lt]: new Date() },
      },
    },
  );
}

async function loadInvite(inviteId) {
  return db.ProviderTeamInvite.findByPk(inviteId, {
    include: [
      {
        model: db.User,
        as: "invitedBy",
        attributes: ["id", "firstName", "lastName", "email"],
      },
      {
        model: db.User,
        as: "acceptedBy",
        attributes: ["id", "firstName", "lastName", "email"],
      },
    ],
  });
}

async function sendInviteEmail({ invite, provider, inviter, token }) {
  const link = buildJoinLink(token);
  const html = providerTeamInviteTemplate({
    inviteLink: link,
    providerName: provider.name,
    inviterName: fullName(inviter),
    accessLabel: accessLabel(invite.accessLevel),
    expiresAt: invite.expiresAt,
  });
  await emailQueue.add("sendEmail", {
    to: invite.email,
    subject: `You're invited to join ${provider.name} on Germany Assist`,
    html,
  });
  return link;
}

async function resolveInviteToken(rawInviteToken, { transaction } = {}) {
  if (typeof rawInviteToken !== "string" || !rawInviteToken.trim()) {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  const tokenHash = hashToken(rawInviteToken.trim());
  const invite = await db.ProviderTeamInvite.findOne({
    where: { tokenHash },
    include: [
      {
        model: db.ServiceProvider,
        as: "serviceProvider",
        attributes: ["id", "name", "image", "isVerified", "type"],
      },
      {
        model: db.User,
        as: "invitedBy",
        attributes: ["id", "firstName", "lastName", "email"],
      },
    ],
    transaction,
  });
  if (!invite) {
    throw new AppError(
      404,
      "Invite not found",
      true,
      "This invitation is not valid",
    );
  }
  if (
    invite.status === "accepted" ||
    invite.status === "revoked" ||
    invite.status === "expired"
  ) {
    const messages = {
      accepted: "This invitation has already been used",
      revoked: "This invitation has been revoked",
      expired: "This invitation has expired",
    };
    throw new AppError(410, invite.status, true, messages[invite.status]);
  }
  if (new Date(invite.expiresAt).getTime() <= Date.now()) {
    if (!transaction) {
      await invite.update({ status: "expired" });
    }
    throw new AppError(
      410,
      "Invite expired",
      true,
      "This invitation has expired. Ask the account owner to send a new one.",
    );
  }
  if (!invite.serviceProvider || !isOrganizationProvider(invite.serviceProvider)) {
    throw new AppError(
      410,
      "Team invitations unavailable",
      true,
      "This provider account cannot invite team members",
    );
  }
  return invite;
}

export async function getTeamOverview(auth, query = {}) {
  const { provider } = await loadOwnerProvider(auth);
  await expireOldInvites(provider.id);

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);
  const statusFilter = query.status || "all";
  const inviteWhere = { serviceProviderId: provider.id };
  if (statusFilter !== "all") inviteWhere.status = statusFilter;

  const [users, invitesResult, pendingInvites] = await Promise.all([
    db.User.findAll({
      attributes: { exclude: ["password"] },
      include: [
        {
          model: db.UserRole,
          required: true,
          where: {
            relatedId: provider.id,
            relatedType: "ServiceProvider",
            role: { [Op.in]: TEAM_ROLES },
            isActive: true,
          },
        },
        {
          model: db.Permission,
          as: "userToPermission",
          attributes: ["action", "resource"],
          through: { attributes: [] },
          required: false,
        },
      ],
      order: [["createdAt", "ASC"]],
    }),
    db.ProviderTeamInvite.findAndCountAll({
      where: inviteWhere,
      include: [
        {
          model: db.User,
          as: "invitedBy",
          attributes: ["id", "firstName", "lastName", "email"],
        },
        {
          model: db.User,
          as: "acceptedBy",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    }),
    db.ProviderTeamInvite.count({
      where: { serviceProviderId: provider.id, status: "pending" },
    }),
  ]);

  const members = [];
  const activeReps = [];
  for (const user of users) {
    const isOwner = user.UserRole.role === "service_provider_root";
    const finance = userHasFinancialAccess(user.userToPermission || []);
    const serialized = serializeMember(user, {
      isOwner,
      financeAccess: isOwner ? true : finance,
    });
    members.push(serialized);
    if (!isOwner) activeReps.push({ ...serialized, financeAccess: finance });
  }
  // Owners first, then active representatives by join date.
  members.sort((a, b) => Number(b.isOwner) - Number(a.isOwner));

  return {
    provider: {
      id: provider.id,
      name: provider.name,
      type: provider.type,
      isVerified: Boolean(provider.isVerified),
    },
    canInviteTeam: isOrganizationProvider(provider),
    members,
    invites: invitesResult.rows.map((invite) => serializeInvite(invite)),
    meta: {
      page,
      limit,
      total: invitesResult.count,
      totalPages: Math.ceil(invitesResult.count / limit) || 1,
    },
    stats: {
      members: activeReps.length,
      pendingInvites,
      financeMembers: activeReps.filter((member) => member.financeAccess).length,
    },
  };
}

export async function createTeamInvite(auth, body = {}) {
  const { user, provider } = await loadOwnerProvider(auth);
  await expireOldInvites(provider.id);
  const email = String(body.email || "").trim().toLowerCase();
  if (!emailRegex.test(email)) {
    throw new AppError(
      422,
      "Invalid email address",
      true,
      "Enter a valid email address",
    );
  }
  const normalizedAccess = body.accessLevel || "operations";
  if (!ACCESS_LEVELS.includes(normalizedAccess)) {
    throw new AppError(
      422,
      "Invalid access level",
      true,
      "Choose a valid access level",
    );
  }

  const existingUser = await db.User.findOne({
    where: { email: { [Op.iLike]: email } },
    include: [{ model: db.UserRole }],
  });
  if (existingUser) {
    const role = existingUser.UserRole;
    const isSameProviderRep =
      role?.role === "service_provider_rep" &&
      role?.relatedType === "ServiceProvider" &&
      Number(role?.relatedId) === Number(provider.id);
    if (!isSameProviderRep) {
      throw new AppError(
        409,
        "ACCOUNT_ROLE_CONFLICT",
        true,
        "This email already belongs to another Germany Assist account. Use a different email address or contact support.",
      );
    }
    if (role.isActive !== false) {
      throw new AppError(
        409,
        "ALREADY_MEMBER",
        true,
        "This person is already a member of your team",
      );
    }
  }

  const pendingExisting = await db.ProviderTeamInvite.findOne({
    where: {
      serviceProviderId: provider.id,
      status: "pending",
      email,
    },
  });
  if (!pendingExisting) {
    const pendingCount = await db.ProviderTeamInvite.count({
      where: { serviceProviderId: provider.id, status: "pending" },
    });
    if (pendingCount >= MAX_PENDING_INVITES) {
      throw new AppError(
        422,
        "Too many pending invitations",
        true,
        "You have reached the maximum number of pending invitations. Revoke one before sending another.",
      );
    }
  }

  const token = rawToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);
  const now = new Date();
  let invite;
  if (pendingExisting) {
    invite = await pendingExisting.update({
      accessLevel: normalizedAccess,
      tokenHash,
      status: "pending",
      expiresAt,
      lastSentAt: now,
    });
  } else {
    invite = await db.ProviderTeamInvite.create({
      serviceProviderId: provider.id,
      email,
      tokenHash,
      accessLevel: normalizedAccess,
      status: "pending",
      invitedByUserId: user.id,
      expiresAt,
      lastSentAt: now,
    });
  }

  const link = await sendInviteEmail({
    invite,
    provider,
    inviter: user,
    token,
  });
  const hydrated = await loadInvite(invite.id);
  return { ...serializeInvite(hydrated, token), link };
}

async function findOwnerInvite(auth, id) {
  const { provider } = await loadOwnerProvider(auth);
  const inviteId = typeof id === "number" ? id : hashIdUtil.hashIdDecode(id);
  if (!inviteId) {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  const invite = await db.ProviderTeamInvite.findOne({
    where: { id: inviteId, serviceProviderId: provider.id },
  });
  if (!invite) {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  return { invite, provider };
}

export async function resendTeamInvite(auth, id) {
  const { invite, provider } = await findOwnerInvite(auth, id);
  if (invite.status === "accepted") {
    throw new AppError(
      409,
      "Invite already accepted",
      true,
      "This invitation has already been accepted",
    );
  }
  if (invite.status === "revoked") {
    throw new AppError(
      409,
      "Invite revoked",
      true,
      "This invitation was revoked. Send a new invitation instead.",
    );
  }
  const token = rawToken();
  await invite.update({
    tokenHash: hashToken(token),
    status: "pending",
    expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    lastSentAt: new Date(),
  });
  const inviter = await db.User.findByPk(auth.id, {
    attributes: ["id", "firstName", "lastName", "email"],
  });
  const link = await sendInviteEmail({ invite, provider, inviter, token });
  const hydrated = await loadInvite(invite.id);
  return { ...serializeInvite(hydrated, token), link };
}

export async function revokeTeamInvite(auth, id) {
  const { invite } = await findOwnerInvite(auth, id);
  if (invite.status === "accepted") {
    throw new AppError(
      409,
      "Invite already accepted",
      true,
      "Accepted invitations cannot be revoked. Remove the team member instead.",
    );
  }
  if (invite.status !== "revoked") {
    await invite.update({ status: "revoked" });
  }
  const hydrated = await loadInvite(invite.id);
  return serializeInvite(hydrated);
}

async function findTeamMember(auth, memberId) {
  const { provider } = await loadOwnerProvider(auth);
  const decoded = typeof memberId === "number" ? memberId : hashIdUtil.hashIdDecode(memberId);
  if (!decoded) {
    throw new AppError(
      404,
      "Team member not found",
      true,
      "Team member not found",
    );
  }
  const member = await db.User.findByPk(decoded, {
    attributes: { exclude: ["password"] },
    include: [
      { model: db.UserRole },
      {
        model: db.Permission,
        as: "userToPermission",
        attributes: ["action", "resource"],
        through: { attributes: [] },
        required: false,
      },
    ],
  });
  const role = member?.UserRole;
  if (
    !member ||
    role?.role !== "service_provider_rep" ||
    role?.relatedType !== "ServiceProvider" ||
    Number(role?.relatedId) !== Number(provider.id) ||
    role?.isActive === false
  ) {
    throw new AppError(
      404,
      "Team member not found",
      true,
      "Team member not found",
    );
  }
  return { member, provider };
}

export async function updateTeamMemberAccess(auth, memberId, body = {}) {
  const accessLevel = body.accessLevel;
  if (!ACCESS_LEVELS.includes(accessLevel)) {
    throw new AppError(
      422,
      "Invalid access level",
      true,
      "Choose a valid access level",
    );
  }
  const { member } = await findTeamMember(auth, memberId);
  const transaction = await sequelize.transaction();
  try {
    await permissionServices.adjustPermission(
      member.id,
      FINANCIAL_PERMISSION.action,
      FINANCIAL_PERMISSION.resource,
      accessLevel === "operations_finance" ? "assign" : "revoke",
      transaction,
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  const financeAccess = accessLevel === "operations_finance";
  return serializeMember(member, { isOwner: false, financeAccess });
}

export async function removeTeamMember(auth, memberId) {
  const { member } = await findTeamMember(auth, memberId);
  const transaction = await sequelize.transaction();
  try {
    await member.UserRole.update(
      { isActive: false, deactivatedAt: new Date() },
      { transaction },
    );
    await db.UserPermission.destroy({
      where: { userId: member.id },
      transaction,
    });
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  return {
    success: true,
    id: hashIdUtil.hashIdEncode(member.id),
    status: "removed",
  };
}

async function getAccountStateForInvite(invite) {
  const existing = await db.User.findOne({
    where: { email: { [Op.iLike]: invite.email } },
    include: [{ model: db.UserRole }],
  });
  if (!existing) {
    return { accountExists: false, accountState: "new", existingUser: null };
  }
  const role = existing.UserRole;
  const sameProviderRep =
    role?.role === "service_provider_rep" &&
    role?.relatedType === "ServiceProvider" &&
    Number(role?.relatedId) === Number(invite.serviceProviderId);
  if (!sameProviderRep) {
    return {
      accountExists: true,
      accountState: "conflict",
      existingUser: existing,
    };
  }
  return {
    accountExists: true,
    accountState: role.isActive === false ? "inactive_member" : "already_member",
    existingUser: existing,
  };
}

export async function getJoinInvite(rawInviteToken) {
  const invite = await resolveInviteToken(rawInviteToken);
  const { accountExists, accountState } = await getAccountStateForInvite(invite);
  return {
    email: invite.email,
    accessLevel: invite.accessLevel,
    expiresAt: invite.expiresAt,
    provider: {
      id: invite.serviceProvider.id,
      name: invite.serviceProvider.name,
      // Resolve legacy stripped-S3-URL column values to the stable /media URL.
      image: stableDisplayImageUrl(invite.serviceProvider.image),
      type: invite.serviceProvider.type,
      isVerified: Boolean(invite.serviceProvider.isVerified),
    },
    inviter: invite.invitedBy
      ? { name: fullName(invite.invitedBy) }
      : null,
    accountExists,
    accountState,
  };
}

export async function registerViaTeamInvite(rawInviteToken, body = {}) {
  const firstPass = await resolveInviteToken(rawInviteToken);
  const inviteId = firstPass.id;
  const providerId = firstPass.serviceProviderId;
  const tokenHash = hashToken(rawInviteToken.trim());
  const transaction = await sequelize.transaction();
  let committed = false;
  let resultUser;
  let existingAccount = false;
  try {
    const invite = await db.ProviderTeamInvite.findOne({
      where: { id: inviteId, tokenHash },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!invite || invite.status !== "pending") {
      throw new AppError(
        410,
        "Invite unavailable",
        true,
        "This invitation is no longer available",
      );
    }
    if (new Date(invite.expiresAt).getTime() <= Date.now()) {
      throw new AppError(
        410,
        "Invite expired",
        true,
        "This invitation has expired. Ask the account owner to send a new one.",
      );
    }
    const provider = await db.ServiceProvider.findByPk(providerId, {
      transaction,
    });
    if (!provider || !isOrganizationProvider(provider)) {
      throw new AppError(
        410,
        "Team invitations unavailable",
        true,
        "This provider account cannot invite team members",
      );
    }

    const existingUser = await db.User.findOne({
      where: { email: { [Op.iLike]: invite.email } },
      include: [{ model: db.UserRole }],
      transaction,
    });
    const password = await bcryptUtil.hashPasswordAsync(body.password);
    const extras = financialExtras(invite.accessLevel);

    if (existingUser) {
      existingAccount = true;
      const role = existingUser.UserRole;
      const sameProviderRep =
        role?.role === "service_provider_rep" &&
        role?.relatedType === "ServiceProvider" &&
        Number(role?.relatedId) === Number(provider.id);
      if (!sameProviderRep) {
        throw new AppError(
          409,
          "ACCOUNT_ROLE_CONFLICT",
          true,
          "This email already belongs to another Germany Assist account. Use a different email address or contact support.",
        );
      }
      if (role.isActive !== false) {
        throw new AppError(
          409,
          "ALREADY_MEMBER",
          true,
          "This person is already a member of your team",
        );
      }
      await existingUser.update(
        {
          firstName: body.firstName,
          lastName: body.lastName,
          password,
        },
        { transaction },
      );
      await role.update(
        { isActive: true, deactivatedAt: null },
        { transaction },
      );
      await permissionServices.replacePermissions(
        existingUser.id,
        roleTemplates.service_provider_rep,
        transaction,
        { extras },
      );
      await invite.update(
        {
          status: "accepted",
          acceptedByUserId: existingUser.id,
          acceptedAt: new Date(),
        },
        { transaction },
      );
      resultUser = existingUser;
    } else {
      const user = await userRepository.createUser(
        {
          firstName: body.firstName,
          lastName: body.lastName,
          email: invite.email,
          password,
          isVerified: false,
          UserRole: {
            role: "service_provider_rep",
            relatedType: "ServiceProvider",
            relatedId: provider.id,
            isActive: true,
          },
        },
        transaction,
      );
      await permissionServices.replacePermissions(
        user.id,
        roleTemplates.service_provider_rep,
        transaction,
        { extras },
      );
      await invite.update(
        {
          status: "accepted",
          acceptedByUserId: user.id,
          acceptedAt: new Date(),
        },
        { transaction },
      );
      resultUser = user;
    }

    await transaction.commit();
    committed = true;

    const hydratedUser = await userRepository.getUserById(resultUser.id);
    const sanitized = await userMapper.sanitizeUser(hydratedUser);
    if (!hydratedUser.isVerified) {
      await authServices.sendVerificationEmail(
        resultUser.email,
        resultUser.id,
      );
    }
    return {
      user: sanitized,
      requiresVerification: !hydratedUser.isVerified,
      accountReactivated: existingAccount,
    };
  } catch (error) {
    if (!committed && !transaction.finished) await transaction.rollback();
    throw error;
  }
}

export async function acceptTeamInviteWithSession(auth, body = {}) {
  const rawInviteToken = String(body.token || "").trim();
  const invitePreview = await resolveInviteToken(rawInviteToken);
  const transaction = await sequelize.transaction();
  let committed = false;
  try {
    const invite = await db.ProviderTeamInvite.findOne({
      where: { id: invitePreview.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!invite || invite.status !== "pending") {
      throw new AppError(
        410,
        "Invite unavailable",
        true,
        "This invitation is no longer available",
      );
    }
    const user = await db.User.findByPk(auth.id, {
      include: [{ model: db.UserRole }],
      transaction,
    });
    if (
      !user?.email ||
      String(user.email).toLowerCase() !== String(invite.email).toLowerCase()
    ) {
      throw new AppError(
        403,
        "Email mismatch",
        true,
        "This invitation belongs to a different email address",
      );
    }
    const role = user.UserRole;
    const sameProviderRep =
      role?.role === "service_provider_rep" &&
      role?.relatedType === "ServiceProvider" &&
      Number(role?.relatedId) === Number(invite.serviceProviderId);
    if (!sameProviderRep) {
      throw new AppError(
        409,
        "ACCOUNT_ROLE_CONFLICT",
        true,
        "This email already belongs to another Germany Assist account. Use a different email address or contact support.",
      );
    }
    if (role.isActive === false) {
      await role.update({ isActive: true, deactivatedAt: null }, { transaction });
    }
    await permissionServices.replacePermissions(
      user.id,
      roleTemplates.service_provider_rep,
      transaction,
      { extras: financialExtras(invite.accessLevel) },
    );
    await invite.update(
      {
        status: "accepted",
        acceptedByUserId: user.id,
        acceptedAt: new Date(),
      },
      { transaction },
    );
    await transaction.commit();
    committed = true;
    const hydrated = await userRepository.getUserById(user.id);
    return {
      user: await userMapper.sanitizeUser(hydrated),
      accepted: true,
    };
  } catch (error) {
    if (!committed && !transaction.finished) await transaction.rollback();
    throw error;
  }
}

export async function getProviderAccessForAuth(auth) {
  await authUtil.checkRoleAndPermission(auth, PROVIDER_ROLES);
  const providerAccess = await getProviderAccess(auth.id);
  if (!providerAccess) {
    throw new AppError(
      404,
      "Provider account not found",
      true,
      "Provider account not found",
    );
  }
  return providerAccess;
}

export const teamServices = {
  isOrganizationProvider,
  getTeamOverview,
  createTeamInvite,
  resendTeamInvite,
  revokeTeamInvite,
  updateTeamMemberAccess,
  removeTeamMember,
  getJoinInvite,
  registerViaTeamInvite,
  acceptTeamInviteWithSession,
  getProviderAccessForAuth,
};

export default teamServices;
