import crypto from "crypto";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { FRONTEND_URL } from "../../configs/serverConfig.js";
import { Op } from "sequelize";

function newCode() {
  return crypto.randomBytes(4).toString("hex");
}

function buildLink(code) {
  const base = (FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  return `${base}/join/${code}`;
}

function serialize(invite) {
  const plain = invite.toJSON ? invite.toJSON() : invite;
  const user = plain.invitedUser;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    code: plain.code,
    link: buildLink(plain.code),
    email: plain.email,
    status: plain.status,
    acceptedAt: plain.acceptedAt,
    createdAt: plain.createdAt,
    invitedUser: user
      ? {
          id: hashIdUtil.hashIdEncode(user.id),
          name: [user.firstName, user.lastName].filter(Boolean).join(" "),
          email: user.email,
        }
      : null,
  };
}

async function getOrCreatePersonalLink(serviceProviderId) {
  let invite = await db.ClientInvite.findOne({
    where: {
      serviceProviderId,
      email: null,
      status: { [Op.ne]: "revoked" },
    },
    order: [["createdAt", "ASC"]],
  });
  if (!invite) {
    invite = await db.ClientInvite.create({
      serviceProviderId,
      code: newCode(),
      email: null,
      status: "pending",
    });
  }
  return invite;
}

export async function getPersonalLink(serviceProviderId) {
  const invite = await getOrCreatePersonalLink(serviceProviderId);
  return {
    id: hashIdUtil.hashIdEncode(invite.id),
    code: invite.code,
    link: buildLink(invite.code),
  };
}

export async function regeneratePersonalLink(serviceProviderId) {
  const invite = await getOrCreatePersonalLink(serviceProviderId);
  await invite.update({ code: newCode(), status: "pending" });
  return {
    id: hashIdUtil.hashIdEncode(invite.id),
    code: invite.code,
    link: buildLink(invite.code),
  };
}

export async function inviteClients(serviceProviderId, emails = []) {
  const cleaned = [
    ...new Set(
      emails
        .map((email) => String(email || "").trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  if (cleaned.length === 0) {
    throw new AppError(
      422,
      "Provide at least one recipient email",
      true,
      "Provide at least one recipient email",
    );
  }
  if (cleaned.length > 20) {
    throw new AppError(
      422,
      "You can invite up to 20 people at once",
      true,
      "You can invite up to 20 people at once",
    );
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const invalid = cleaned.find((email) => !emailRegex.test(email));
  if (invalid) {
    throw new AppError(
      422,
      `Invalid email address: ${invalid}`,
      true,
      `Invalid email address: ${invalid}`,
    );
  }

  const invites = [];
  for (const email of cleaned) {
    const existing = await db.ClientInvite.findOne({
      where: { serviceProviderId, email },
    });
    if (existing && existing.status === "revoked") {
      await existing.update({ code: newCode(), status: "pending" });
      invites.push({ invite: existing, isNew: true });
      continue;
    }
    if (existing) {
      invites.push({ invite: existing, isNew: false });
      continue;
    }
    const created = await db.ClientInvite.create({
      serviceProviderId,
      email,
      code: newCode(),
      status: "pending",
    });
    invites.push({ invite: created, isNew: true });
  }
  return invites.map(({ invite, isNew }) => ({
    ...serialize(invite),
    isNew,
  }));
}

export async function listInvites(serviceProviderId, filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 50, 100);
  const where = { serviceProviderId, email: { [Op.ne]: null } };

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }

  const { rows, count } = await db.ClientInvite.findAndCountAll({
    where,
    include: [
      {
        model: db.User,
        as: "invitedUser",
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
      },
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [accepted, pending, thisMonth, revoked, all] = await Promise.all([
    db.ClientInvite.count({
      where: {
        serviceProviderId,
        status: "accepted",
        email: { [Op.ne]: null },
      },
    }),
    db.ClientInvite.count({
      where: { serviceProviderId, status: "pending", email: { [Op.ne]: null } },
    }),
    db.ClientInvite.count({
      where: {
        serviceProviderId,
        email: { [Op.ne]: null },
        createdAt: { [Op.gte]: monthStart },
      },
    }),
    db.ClientInvite.count({
      where: { serviceProviderId, status: "revoked", email: { [Op.ne]: null } },
    }),
    db.ClientInvite.count({
      where: { serviceProviderId, email: { [Op.ne]: null } },
    }),
  ]);

  return {
    data: rows.map(serialize),
    stats: {
      total: all,
      accepted,
      pending,
      thisMonth,
      revoked,
      all,
    },
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
}

export async function revokeInvite(serviceProviderId, inviteId) {
  const invite = await db.ClientInvite.findOne({
    where: { id: inviteId, serviceProviderId, email: { [Op.ne]: null } },
  });
  if (!invite) {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  await invite.update({ status: "revoked" });
  return serialize(invite);
}

export async function regenerateInvite(serviceProviderId, inviteId) {
  const invite = await db.ClientInvite.findOne({
    where: { id: inviteId, serviceProviderId, email: { [Op.ne]: null } },
  });
  if (!invite) {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  if (invite.status === "accepted") {
    throw new AppError(
      409,
      "This invite has already been accepted",
      true,
      "This invite has already been accepted",
    );
  }
  await invite.update({ code: newCode(), status: "pending" });
  return serialize(invite);
}

export async function resolveInvite(code) {
  const invite = await db.ClientInvite.findOne({
    where: { code },
    include: [
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "image", "isVerified", "type"],
      },
    ],
  });
  if (!invite || invite.status === "revoked") {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  return {
    code: invite.code,
    serviceProviderId: hashIdUtil.hashIdEncode(invite.serviceProviderId),
    provider: invite.ServiceProvider
      ? {
          name: invite.ServiceProvider.name,
          image: invite.ServiceProvider.image,
          isVerified: invite.ServiceProvider.isVerified,
          type: invite.ServiceProvider.type,
        }
      : null,
  };
}

export async function acceptInvite(code, userId) {
  if (typeof code !== "string" || !code.trim()) {
    throw new AppError(422, "Invite code is required", true, "Invite code is required");
  }
  const invite = await db.ClientInvite.findOne({ where: { code: code.trim() } });
  if (!invite || invite.status === "revoked") {
    throw new AppError(404, "Invite not found", true, "Invite not found");
  }
  if (invite.email) {
    const user = await db.User.findByPk(userId, {
      attributes: ["id", "email"],
    });
    if (
      !user?.email ||
      String(user.email).toLowerCase() !== String(invite.email).toLowerCase()
    ) {
      throw new AppError(
        403,
        "This invite belongs to a different email address",
        true,
        "This invite belongs to a different email address",
      );
    }
    if (invite.status === "accepted" && invite.invitedUserId !== userId) {
      throw new AppError(
        409,
        "This invite has already been accepted",
        true,
        "This invite has already been accepted",
      );
    }
  }
  if (invite.status === "accepted" && invite.invitedUserId === userId) {
    return serialize(invite);
  }
  await invite.update({
    status: "accepted",
    invitedUserId: userId,
    acceptedAt: new Date(),
  });
  return serialize(invite);
}

export async function acceptInviteByEmail(serviceProviderId, email) {
  if (!email) return null;
  const invite = await db.ClientInvite.findOne({
    where: {
      serviceProviderId,
      email: String(email).toLowerCase(),
      status: "pending",
    },
  });
  if (!invite) return null;
  const user = await db.User.findOne({
    where: { email: { [Op.iLike]: String(email) } },
  });
  await invite.update({
    status: "accepted",
    invitedUserId: user?.id ?? null,
    acceptedAt: new Date(),
  });
  return invite;
}

const clientService = {
  getPersonalLink,
  regeneratePersonalLink,
  inviteClients,
  listInvites,
  revokeInvite,
  regenerateInvite,
  resolveInvite,
  acceptInvite,
  acceptInviteByEmail,
};

export default clientService;
