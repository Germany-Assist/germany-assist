import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";
import hashIdUtil from "../../utils/hashId.util.js";
import { generateDownloadUrl } from "../../configs/s3Configs.js";
import {
  validateAttachments,
  uploadAttachments,
  serializeAttachments,
} from "../../utils/attachment.util.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

function isParticipant(chat, userId) {
  return Boolean(chat.participants && chat.participants[String(userId)]);
}

export async function publicAssetUrl(asset) {
  if (!asset) return null;
  const plain = asset.toJSON ? asset.toJSON() : asset;
  if (!plain.url) return null;
  if (!plain.isLocal) return plain.url;
  try {
    return await generateDownloadUrl(plain.url);
  } catch {
    // A missing S3 configuration should not make the whole thread unreadable.
    return null;
  }
}

async function participantsWithProfiles(chat, userId) {
  const ids = Object.keys(chat.participants || {}).filter(
    (id) => Number(id) !== Number(userId),
  );
  if (ids.length === 0) return [];
  const users = await db.User.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ["id", "firstName", "lastName", "email"],
    include: [
      {
        model: db.Asset,
        as: "profilePicture",
        required: false,
        attributes: ["id", "url", "name", "isLocal", "thumb"],
      },
      {
        model: db.UserRole,
        required: false,
        attributes: ["role"],
      },
    ],
  });
  return Promise.all(
    users.map(async (user) => {
      const pictures = user.profilePicture || [];
      const picture = pictures.find((item) => !item.thumb) || pictures[0] || null;
      return {
        id: user.id,
        name: [user.firstName, user.lastName].filter(Boolean).join(" "),
        email: user.email,
        role: user.UserRole?.role || null,
        isProvider: PROVIDER_ROLES.includes(user.UserRole?.role),
        image: await publicAssetUrl(picture),
      };
    }),
  );
}

/* ---------------------------------------------------------------------------
 * Order context
 *
 * A conversation and every message can be linked to an order. Both sides of
 * the order need the same information: the order id, the service that was
 * bought, the option/variant, the amount and who the other party is.
 * ------------------------------------------------------------------------- */
function serializeOrderContext(order) {
  if (!order) return null;
  const plain = order.toJSON ? order.toJSON() : order;
  const service = plain.Service || null;
  const provider = plain.ServiceProvider || null;
  const client = plain.User || null;
  const option = plain.variant || plain.timeline || null;

  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    orderId: hashIdUtil.hashIdEncode(plain.id),
    serviceId: hashIdUtil.hashIdEncode(plain.serviceId),
    serviceTitle: service?.title || null,
    serviceType: plain.relatedType,
    optionLabel: option?.label || null,
    optionPrice:
      option && option.price !== undefined ? Number(option.price) : null,
    amount: Number(plain.amount || 0),
    currency: String(plain.currency || "eur").toLowerCase(),
    status: plain.status,
    createdAt: plain.createdAt,
    provider: provider
      ? {
          id: provider.id,
          name: provider.name,
        }
      : null,
    client: client
      ? {
          id: hashIdUtil.hashIdEncode(client.id),
          name: [client.firstName, client.lastName].filter(Boolean).join(" "),
          email: client.email,
        }
      : null,
  };
}

export async function fetchOrderContexts(orderIds = []) {
  const ids = [...new Set(orderIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const orders = await db.Order.findAll({
    where: { id: { [Op.in]: ids } },
    include: [
      { model: db.Service, attributes: ["id", "title", "type"], required: false },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name"],
        required: false,
      },
      {
        model: db.User,
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
      },
      { model: db.Variant, as: "variant", required: false },
      { model: db.Timeline, as: "timeline", required: false },
    ],
  });
  const map = new Map();
  orders.forEach((order) => map.set(Number(order.id), serializeOrderContext(order)));
  return map;
}

/* ---------------------------------------------------------------------------
 * Attachments
 *
 * Files are uploaded to S3 under the conversation prefix. Only the object key
 * and safe metadata are stored on the message; a short-lived signed URL is
 * generated whenever the thread is read.
 * ------------------------------------------------------------------------- */
async function serializeMessage(message) {
  if (!message) return null;
  const attachments = Array.isArray(message.attachments)
    ? message.attachments
    : [];
  if (attachments.length === 0) return message;
  return {
    ...message,
    attachments: await serializeAttachments(attachments),
  };
}

async function summarize(chat, others, order = null) {
  const messages = Array.isArray(chat.conversation) ? chat.conversation : [];
  const last = await serializeMessage(messages[messages.length - 1] || null);
  return {
    id: chat.id,
    orderId: order?.orderId || null,
    order,
    participants: others,
    messageCount: messages.length,
    lastMessage: last,
    unread: messages.filter(
      (m) =>
        Number(m.senderId) !== Number(chat._currentUserId) && m.seen === false,
    ).length,
    updatedAt: chat.updatedAt,
  };
}

export async function listConversations(userId) {
  const chats = await db.Chat.findAll({
    where: { [`participants.${userId}`]: { [Op.ne]: null } },
    order: [["updatedAt", "DESC"]],
  });
  const orderMap = await fetchOrderContexts(
    chats.map((chat) => chat.orderId),
  );
  const result = [];
  for (const chat of chats) {
    const plain = chat.toJSON();
    plain._currentUserId = userId;
    const others = await participantsWithProfiles(plain, userId);
    result.push(
      await summarize(plain, others, orderMap.get(Number(plain.orderId)) || null),
    );
  }
  return result;
}

export async function getConversation(conversationId, userId) {
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  if (chat.context === "timeline") {
    await syncTimelineParticipants(chat);
  }
  const plain = chat.toJSON();
  const others = await participantsWithProfiles(plain, userId);
  const orderMap = await fetchOrderContexts([plain.orderId]);
  const order = orderMap.get(Number(plain.orderId)) || null;
  return {
    id: plain.id,
    orderId: order?.orderId || null,
    order,
    context: plain.context || "general",
    timelineId: plain.timelineId || null,
    participants: others,
    conversation: await Promise.all(
      (Array.isArray(plain.conversation) ? plain.conversation : []).map(
        serializeMessage,
      ),
    ),
    updatedAt: plain.updatedAt,
  };
}

export async function startConversation(userId, otherUserId) {
  if (!otherUserId || Number(otherUserId) === Number(userId)) {
    throw new AppError(422, "Invalid participant", true, "Invalid participant");
  }
  const other = await db.User.findByPk(otherUserId);
  if (!other) throw new AppError(404, "User not found", true, "User not found");
  // General enquiries are client -> provider only. Without this check any
  // authenticated user could open a thread with any other user by id.
  const targetRole = await db.UserRole.findOne({
    where: { userId: otherUserId, role: { [Op.in]: PROVIDER_ROLES } },
    attributes: ["role", "relatedId"],
  });
  if (!targetRole) {
    throw new AppError(
      403,
      "General conversations are only available between clients and providers",
      true,
      "Invalid conversation target",
    );
  }
  let chat = await db.Chat.findOne({
    where: {
      context: "general",
      orderId: null,
      [Op.and]: [
        { [`participants.${userId}`]: { [Op.ne]: null } },
        { [`participants.${otherUserId}`]: { [Op.ne]: null } },
      ],
    },
  });
  if (!chat) {
    chat = await db.Chat.create({
      conversation: [],
      participants: {
        [userId]: {
          lastFetch: Date.now().toString(),
          lastUpdated: Date.now().toString(),
        },
        [otherUserId]: {
          lastFetch: Date.now().toString(),
          lastUpdated: Date.now().toString(),
        },
      },
    });
  }
  return getConversation(chat.id, userId);
}

async function resolveProviderContact(order) {
  const root = await db.UserRole.findOne({
    where: {
      relatedId: order.serviceProviderId,
      role: { [Op.in]: PROVIDER_ROLES },
    },
    order: [["role", "ASC"]],
    attributes: ["userId"],
  });
  return root?.userId || null;
}

async function userBelongsToProvider(userId, serviceProviderId) {
  const role = await db.UserRole.findOne({
    where: {
      userId,
      relatedId: serviceProviderId,
      role: { [Op.in]: PROVIDER_ROLES },
    },
    attributes: ["id"],
  });
  return Boolean(role);
}

/**
 * Find or create the conversation that belongs to an order.
 * Accessible by the buyer and by any representative of the provider.
 */
export async function startOrderConversation(userId, orderId) {
  const order = await db.Order.findByPk(orderId);
  if (!order) throw new AppError(404, "Order not found", true, "Order not found");

  const isClient = Number(order.userId) === Number(userId);
  const isProvider = await userBelongsToProvider(userId, order.serviceProviderId);
  if (!isClient && !isProvider) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }

  const otherUserId = isClient
    ? await resolveProviderContact(order)
    : order.userId;
  if (!otherUserId) {
    throw new AppError(
      404,
      "The other party is not available for this order",
      true,
      "The other party is not available for this order",
    );
  }

  let chat = await db.Chat.findOne({
    where: { orderId: order.id },
    order: [["createdAt", "ASC"]],
  });
  if (!chat) {
    // Order threads are intentionally separate from pre-sale general enquiries.
    // Promoting a general DM would leak order context into that thread.
    chat = await db.Chat.create({
      orderId: order.id,
      context: "order",
      conversation: [],
      participants: {
        [userId]: {
          lastFetch: Date.now().toString(),
          lastUpdated: Date.now().toString(),
        },
        [otherUserId]: {
          lastFetch: Date.now().toString(),
          lastUpdated: Date.now().toString(),
        },
      },
    });
  } else if (!isParticipant(chat, userId) || !isParticipant(chat, otherUserId)) {
    const participants = {
      ...(chat.participants || {}),
      [userId]: {
        lastFetch: Date.now().toString(),
        lastUpdated: Date.now().toString(),
      },
      [otherUserId]: {
        lastFetch: Date.now().toString(),
        lastUpdated: Date.now().toString(),
      },
    };
    await chat.update({ participants, context: "order" });
  }
  return getConversation(chat.id, userId);
}

async function timelineMemberIds(timelineId, serviceProviderId) {
  const [providerUsers, orders] = await Promise.all([
    db.UserRole.findAll({
      where: {
        relatedId: serviceProviderId,
        role: { [Op.in]: PROVIDER_ROLES },
      },
      attributes: ["userId"],
    }),
    db.Order.findAll({
      where: {
        relatedType: "timeline",
        relatedId: timelineId,
        status: { [Op.in]: ["active", "pending_completion", "completed"] },
      },
      attributes: ["userId"],
    }),
  ]);
  return [
    ...new Set([
      ...providerUsers.map((row) => Number(row.userId)),
      ...orders.map((row) => Number(row.userId)),
    ]),
  ].filter(Boolean);
}

async function syncTimelineParticipants(chat) {
  if (chat.context !== "timeline" || !chat.timelineId) return chat;
  const timeline = await db.Timeline.findByPk(chat.timelineId, {
    include: [{ model: db.Service, attributes: ["serviceProviderId"] }],
  });
  if (!timeline?.Service) return chat;
  const ids = await timelineMemberIds(
    chat.timelineId,
    timeline.Service.serviceProviderId,
  );
  const participants = { ...(chat.participants || {}) };
  const now = Date.now().toString();
  let changed = false;
  for (const id of ids) {
    if (!participants[String(id)]) {
      participants[String(id)] = { lastFetch: now, lastUpdated: now };
      changed = true;
    }
  }
  if (changed) await chat.update({ participants });
  return chat;
}

/**
 * One shared cohort thread per timeline. Members are derived from live orders,
 * so enrolling adds the client and cancelling removes them on next sync.
 */
export async function startTimelineConversation(userId, timelineId) {
  const timeline = await db.Timeline.findByPk(timelineId, {
    include: [{ model: db.Service, attributes: ["serviceProviderId"] }],
  });
  if (!timeline?.Service) {
    throw new AppError(404, "Timeline not found", true, "Timeline not found");
  }
  const serviceProviderId = timeline.Service.serviceProviderId;
  const memberIds = await timelineMemberIds(timelineId, serviceProviderId);
  const isMember = memberIds.includes(Number(userId));
  if (!isMember) {
    throw new AppError(
      403,
      "Only enrolled members can join this timeline chat",
      true,
      "Not a timeline member",
    );
  }

  let chat = await db.Chat.findOne({
    where: { context: "timeline", timelineId },
  });
  if (!chat) {
    const now = Date.now().toString();
    chat = await db.Chat.create({
      context: "timeline",
      timelineId,
      orderId: null,
      conversation: [],
      participants: Object.fromEntries(
        memberIds.map((id) => [id, { lastFetch: now, lastUpdated: now }]),
      ),
    });
  } else {
    await syncTimelineParticipants(chat);
  }
  return getConversation(chat.id, userId);
}

export async function sendMessage(conversationId, userId, body, files = []) {
  const text = String(body || "").trim();
  const uploads = Array.isArray(files) ? files : [];
  if (!text && uploads.length === 0) {
    throw new AppError(
      422,
      "Message body or a file is required",
      true,
      "Message body or a file is required",
    );
  }
  if (text.length > 1000) {
    throw new AppError(
      422,
      "Messages are limited to 1000 characters",
      true,
      "Messages are limited to 1000 characters",
    );
  }
  validateAttachments(uploads, { noun: "message" });

  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }

  const attachments = uploads.length
    ? await uploadAttachments(`chat/${chat.id}`, uploads)
    : [];
  const masked = maskContactInfo(text);
  const message = {
    id: uuidv4(),
    body: masked.text,
    type: attachments.length
      ? attachments.every((item) => item.mediaType === "image")
        ? "image"
        : "file"
      : "text",
    timestamp: Date.now().toString(),
    senderId: userId,
    conId: chat.id,
    orderId: chat.orderId || null,
    stored: true,
    seen: false,
    delivered: true,
    ...(masked.masked ? { masked: true } : {}),
    ...(attachments.length ? { attachments } : {}),
  };
  const conversation = Array.isArray(chat.conversation) ? chat.conversation : [];
  await chat.update({ conversation: [...conversation, message] });

  // Track the first provider reply per order for response-time badges.
  if (chat.orderId) {
    const order = await db.Order.findByPk(chat.orderId);
    if (
      order &&
      !order.firstResponseAt &&
      (await userBelongsToProvider(userId, order.serviceProviderId))
    ) {
      await order.update({ firstResponseAt: new Date() });
    }
  }

  return serializeMessage(message);
}

export async function markSeen(conversationId, userId) {
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const conversation = (chat.conversation || []).map((message) =>
    Number(message.senderId) !== Number(userId) ? { ...message, seen: true } : message,
  );
  await chat.update({ conversation });
  return { success: true };
}

export function encodeConversation(chat) {
  return { ...chat, id: chat.id };
}

const chatService = {
  listConversations,
  getConversation,
  startConversation,
  startOrderConversation,
  startTimelineConversation,
  sendMessage,
  markSeen,
};

export default chatService;
