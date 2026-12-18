import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { AppError } from "../../utils/error.class.js";
import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";
import hashIdUtil from "../../utils/hashId.util.js";
import { generateDownloadUrl, stableDisplayImageUrl } from "../../configs/s3Configs.js";
import {
  validateAttachments,
  uploadAttachments,
  serializeAttachments,
} from "../../utils/attachment.util.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";
import safetyEmissionService from "../safety/safetyEmission.service.js";
import { SERVICES_STATUS } from "../../configs/constants.js";
import socketNotificationServices from "../../sockets/services/notificationService.js";
import chatRealtimeService from "../../sockets/services/chatRealtimeService.js";
import { isProviderNotificationEnabled } from "../../utils/providerPreferences.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { orderAmountCents } from "../../utils/money.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const EMPLOYER_ROLES = ["employer_root", "employer_rep"];

/*
 * Chat gating rules (enforced server-side, never trusted from the client):
 *
 * 1. `general` + `serviceId` -> pre-sale enquiry about one specific service.
 *    Only clients can open one, only for an approved, non-paused service, and
 *    the thread is scoped to that service and that provider's root account.
 *    No purchase is required. The provider cannot start this thread.
 * 2. `general` without `serviceId` -> legacy provider DM opened from the
 *    provider profile. Still client -> provider root only.
 * 3. `order` -> purchase-gated. Only the buyer and representatives of the
 *    selling provider may open/read/send.
 * 4. `timeline` -> purchase/enrolment-gated. Only enrolled members and the
 *    provider's representatives may open/read/send.
 *
 * When a buyer already owns an order for the service, a service enquiry is
 * redirected to that order thread (see startServiceConversation) so order
 * context is never silently dropped from a pre-sale conversation.
 */
const SERVICE_ENQUIRY_STATUSES = [SERVICES_STATUS.approved];

function isParticipant(chat, userId) {
  return Boolean(chat.participants && chat.participants[String(userId)]);
}

function chatParticipantIds(chat) {
  return Object.keys(chat?.participants || {})
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
}

export async function publicAssetUrl(asset) {
  if (!asset) return null;
  const plain = asset.toJSON ? asset.toJSON() : asset;
  if (!plain.url) return null;
  if (!plain.isLocal) return plain.url;
  // Avatars and service thumbnails are display pictures under the public
  // image prefixes: serve the stable /media URL instead of a presigned S3 URL
  // that expires ~10 minutes after the thread was fetched.
  const stable = stableDisplayImageUrl(plain.url);
  if (stable) return stable;
  try {
    return await generateDownloadUrl(plain.url);
  } catch {
    // A missing S3 configuration should not make the whole thread unreadable.
    return null;
  }
}

async function fetchUserProfilesByIds(ids = []) {
  const uniqueIds = [
    ...new Set(ids.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
  ];
  if (uniqueIds.length === 0) return [];
  const users = await db.User.findAll({
    where: { id: { [Op.in]: uniqueIds } },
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

async function participantsWithProfiles(chat, userId) {
  const ids = Object.keys(chat.participants || {}).filter(
    (id) => Number(id) !== Number(userId),
  );
  return fetchUserProfilesByIds(ids);
}

async function fetchUserSummary(userId) {
  if (!userId) return null;
  const rows = await fetchUserProfilesByIds([userId]);
  return rows[0] || null;
}

/*
 * ADR 0015 §1/§3.3.5 (binding): a thread that involves an employer must never
 * serialize contact data for any party. Employers must not see a candidate's
 * email/phone and candidates must not see an employer's — in the participants
 * list, on every message sender, and on the realtime push. Client<->provider
 * threads are unaffected because they have no employer participant, so their
 * payloads stay byte-identical.
 */
const CONTACT_PROFILE_FIELDS = ["email", "phone"];

function stripContactFields(profile) {
  if (!profile || typeof profile !== "object") return profile;
  const stripped = { ...profile };
  CONTACT_PROFILE_FIELDS.forEach((field) => {
    delete stripped[field];
  });
  return stripped;
}

async function fetchEmployerParticipantIds(userIds = []) {
  const ids = [
    ...new Set(
      userIds.map(Number).filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (ids.length === 0) return new Set();
  const rows = await db.UserRole.findAll({
    where: { userId: { [Op.in]: ids }, role: { [Op.in]: EMPLOYER_ROLES } },
    attributes: ["userId"],
  });
  return new Set(rows.map((row) => Number(row.userId)));
}

function chatInvolvesEmployer(chat, employerIds) {
  return Object.keys(chat?.participants || {}).some((id) =>
    employerIds.has(Number(id)),
  );
}

function stripThreadContactFields(profiles, employerThread) {
  if (!employerThread) return profiles;
  return Array.isArray(profiles)
    ? profiles.map(stripContactFields)
    : stripContactFields(profiles);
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

  const amountEuros = Number((orderAmountCents(plain) / 100).toFixed(2));
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    orderId: hashIdUtil.hashIdEncode(plain.id),
    serviceId: hashIdUtil.hashIdEncode(plain.serviceId),
    serviceTitle: service?.title || null,
    serviceType: plain.relatedType,
    optionLabel: option?.label || null,
    // Variant/timeline prices are stored in major units (euros); order
    // amounts are stored in cents. Both must leave the API in euros.
    optionPrice:
      option && option.price !== undefined
        ? Number(Number(option.price).toFixed(2))
        : null,
    amount: amountEuros,
    currency: String(plain.currency || "eur").toLowerCase(),
    status: plain.status,
    createdAt: plain.createdAt,
    acceptanceDeadline: plain.acceptanceDeadline || null,
    dueAt: plain.dueAt || null,
    deliveredAt: plain.deliveredAt || null,
    reviewEndsAt: plain.reviewEndsAt || null,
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

const ORDER_CONTEXT_INCLUDE = [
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
];

export async function fetchOrderContexts(orderIds = []) {
  const ids = [...new Set(orderIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const orders = await db.Order.findAll({
    where: { id: { [Op.in]: ids } },
    include: ORDER_CONTEXT_INCLUDE,
  });
  const map = new Map();
  orders.forEach((order) => map.set(Number(order.id), serializeOrderContext(order)));
  return map;
}

/**
 * Orders that belong to a service-linked pre-sale thread. A general enquiry
 * keeps its own thread, but both sides must see the purchase context as soon
 * as the buyer orders the service. Keyed by `${serviceId}:${buyerId}` because
 * one provider may have several clients enquiring about the same service.
 */
async function fetchServiceOrderContexts(serviceIds = []) {
  const ids = [...new Set(serviceIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const orders = await db.Order.findAll({
    where: { serviceId: { [Op.in]: ids } },
    include: ORDER_CONTEXT_INCLUDE,
    order: [["createdAt", "DESC"]],
  });
  const map = new Map();
  orders.forEach((order) => {
    const key = `${Number(order.serviceId)}:${Number(order.userId)}`;
    if (!map.has(key)) map.set(key, serializeOrderContext(order));
  });
  return map;
}

/* ---------------------------------------------------------------------------
 * Service context
 *
 * Pre-sale enquiries point at the service the client asked about. Both sides
 * get the hashed id (for links), the title, the owning provider and an
 * optional thumbnail so the thread never becomes an anonymous DM.
 * ------------------------------------------------------------------------- */
async function serializeServiceContext(service) {
  if (!service) return null;
  const plain = service.toJSON ? service.toJSON() : service;
  const provider = plain.ServiceProvider || null;
  const assets = Array.isArray(plain.assets) ? plain.assets : [];
  const thumbnail =
    assets.find((asset) => !asset.thumb && asset.mediaType !== "document") ||
    assets.find((asset) => !asset.thumb) ||
    assets[0] ||
    null;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    serviceId: hashIdUtil.hashIdEncode(plain.id),
    title: plain.title,
    type: plain.type,
    provider: provider
      ? { id: provider.id, name: provider.name }
      : null,
    thumbnail: await publicAssetUrl(thumbnail),
  };
}

export async function fetchServiceContexts(serviceIds = []) {
  const ids = [...new Set(serviceIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const services = await db.Service.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ["id", "title", "type"],
    include: [
      {
        model: db.ServiceProvider,
        attributes: ["id", "name"],
        required: false,
      },
      {
        model: db.Asset,
        as: "assets",
        attributes: ["id", "url", "isLocal", "thumb", "mediaType"],
        required: false,
      },
    ],
  });
  const map = new Map();
  for (const service of services) {
    map.set(Number(service.id), await serializeServiceContext(service));
  }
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

function withSender(message, senderById) {
  if (!message) return message;
  const sender =
    message.sender || senderById?.get(String(message.senderId)) || null;
  return sender ? { ...message, sender } : { ...message };
}

async function summarize(
  chat,
  others,
  order = null,
  service = null,
  senderById = new Map(),
) {
  const messages = Array.isArray(chat.conversation) ? chat.conversation : [];
  const rawLast = messages[messages.length - 1] || null;
  const last = await serializeMessage(withSender(rawLast, senderById));
  return {
    id: chat.id,
    context: chat.context || "general",
    orderId: order?.orderId || null,
    order,
    service,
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
  const [orderMap, serviceMap, serviceOrderMap] = await Promise.all([
    fetchOrderContexts(chats.map((chat) => chat.orderId)),
    fetchServiceContexts(chats.map((chat) => chat.serviceId)),
    fetchServiceOrderContexts(chats.map((chat) => chat.serviceId)),
  ]);
  const selfSummary = await fetchUserSummary(userId);
  // Batch-detect employer participation once so contact fields can be stripped
  // from every serialized profile in employer threads (ADR 0015 §1/§3.3.5).
  const employerIds = await fetchEmployerParticipantIds(
    chats.flatMap((chat) => Object.keys(chat.participants || {})),
  );
  const result = [];
  for (const chat of chats) {
    const plain = chat.toJSON();
    plain._currentUserId = userId;
    const employerThread = chatInvolvesEmployer(plain, employerIds);
    const others = stripThreadContactFields(
      await participantsWithProfiles(plain, userId),
      employerThread,
    );
    const self = stripThreadContactFields(selfSummary, employerThread);
    const senderById = new Map(
      [...others, ...(self ? [self] : [])].map((profile) => [
        String(profile.id),
        profile,
      ]),
    );
    const order =
      orderMap.get(Number(plain.orderId)) ||
      (plain.serviceId
        ? serviceOrderMap.get(`${Number(plain.serviceId)}:${Number(userId)}`) ||
          findServiceOrderForParticipants(plain, serviceOrderMap)
        : null) ||
      null;
    result.push(
      await summarize(
        plain,
        others,
        order,
        serviceMap.get(Number(plain.serviceId)) || null,
        senderById,
      ),
    );
  }
  return result;
}

/**
 * On the provider side the signed-in user is not the buyer, so the key above
 * misses. Resolve the order through the client participant instead.
 */
function findServiceOrderForParticipants(chat, serviceOrderMap) {
  if (!chat.serviceId) return null;
  const participantIds = Object.keys(chat.participants || {});
  for (const id of participantIds) {
    const order = serviceOrderMap.get(`${Number(chat.serviceId)}:${Number(id)}`);
    if (order) return order;
  }
  return null;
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
    if (!isParticipant(chat, userId)) {
      throw new AppError(403, "Forbidden", true, "Forbidden");
    }
  }
  const plain = chat.toJSON();
  const employerIds = await fetchEmployerParticipantIds(
    Object.keys(plain.participants || {}),
  );
  const employerThread = chatInvolvesEmployer(plain, employerIds);
  const others = stripThreadContactFields(
    await participantsWithProfiles(plain, userId),
    employerThread,
  );
  const selfSummary = stripThreadContactFields(
    await fetchUserSummary(userId),
    employerThread,
  );
  const senderById = new Map(
    [...others, ...(selfSummary ? [selfSummary] : [])].map((profile) => [
      String(profile.id),
      profile,
    ]),
  );
  const [orderMap, serviceMap, serviceOrderMap] = await Promise.all([
    fetchOrderContexts([plain.orderId]),
    fetchServiceContexts([plain.serviceId]),
    fetchServiceOrderContexts([plain.serviceId]),
  ]);
  // A pre-sale service enquiry keeps its own thread, but once the buyer has
  // ordered that service both sides see the order context here. The UI links
  // to the order thread instead of pretending the enquiry is order-scoped.
  const order =
    orderMap.get(Number(plain.orderId)) ||
    (plain.serviceId
      ? serviceOrderMap.get(`${Number(plain.serviceId)}:${Number(userId)}`) ||
        findServiceOrderForParticipants(plain, serviceOrderMap)
      : null) ||
    null;
  return {
    id: plain.id,
    orderId: order?.orderId || null,
    order,
    service: serviceMap.get(Number(plain.serviceId)) || null,
    context: plain.context || "general",
    timelineId: plain.timelineId || null,
    participants: others,
    conversation: await Promise.all(
      (Array.isArray(plain.conversation) ? plain.conversation : []).map(
        async (message) =>
          serializeMessage(withSender(message, senderById)),
      ),
    ),
    updatedAt: plain.updatedAt,
  };
}

async function resolveProviderUserIds(serviceProviderId) {
  if (!serviceProviderId) return [];
  const rows = await db.UserRole.findAll({
    where: {
      relatedId: serviceProviderId,
      role: { [Op.in]: PROVIDER_ROLES },
      isActive: true,
    },
    attributes: ["userId", "role"],
    order: [["role", "ASC"]],
  });
  return [
    ...new Set(
      rows
        .map((row) => Number(row.userId))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
}

// Mirror of resolveProviderUserIds for employer teams (ADR 0015 review M2):
// every active member of the employer's team participates in the company's
// candidate threads, so a thread opened on candidate-accept is visible to the
// rep who sent the request and reopening it never spawns a duplicate thread.
async function resolveEmployerUserIds(employerProfileId) {
  if (!employerProfileId) return [];
  const rows = await db.UserRole.findAll({
    where: {
      relatedId: employerProfileId,
      relatedType: "EmployerProfile",
      role: { [Op.in]: EMPLOYER_ROLES },
      isActive: true,
    },
    attributes: ["userId", "role"],
    order: [["role", "ASC"]],
  });
  return [
    ...new Set(
      rows
        .map((row) => Number(row.userId))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
}

function participantMap(ids) {
  const now = Date.now().toString();
  return Object.fromEntries(
    [...new Set(ids.map(Number).filter(Boolean))].map((id) => [
      id,
      { lastFetch: now, lastUpdated: now },
    ]),
  );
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
    where: {
      userId: otherUserId,
      role: { [Op.in]: PROVIDER_ROLES },
      isActive: true,
    },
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
  const providerUserIds = await resolveProviderUserIds(targetRole.relatedId);
  const expectedParticipants = participantMap([userId, ...providerUserIds]);
  // Keep the bare provider DM separate from service-linked enquiries: a
  // service thread carries serviceId and must never be reused as a generic DM.
  let chat = await db.Chat.findOne({
    where: {
      context: "general",
      orderId: null,
      serviceId: null,
      [Op.and]: [
        { [`participants.${userId}`]: { [Op.ne]: null } },
        { [`participants.${otherUserId}`]: { [Op.ne]: null } },
      ],
    },
  });
  if (!chat) {
    chat = await db.Chat.create({
      conversation: [],
      participants: expectedParticipants,
    });
  } else {
    const participants = { ...(chat.participants || {}) };
    const now = Date.now().toString();
    let changed = false;
    Object.keys(expectedParticipants).forEach((id) => {
      if (!participants[id]) {
        participants[id] = { lastFetch: now, lastUpdated: now };
        changed = true;
      }
    });
    if (changed) await chat.update({ participants });
  }
  return getConversation(chat.id, userId);
}

/**
 * Find or create the direct employer <-> candidate thread (ADR 0015). Reuses
 * the existing Chat model and message pipeline — contact masking runs in
 * sendMessage, so employer-candidate messages are masked like every other
 * chat. Gating mirrors candidate search: the employer side must hold an active
 * employer role and the candidate must be a client who has explicitly opted in
 * (openToWork). A revoked opt-in closes the door here too, server-side.
 */
export async function startEmployerCandidateConversation(employerUserId, candidateUserId) {
  if (!candidateUserId || Number(candidateUserId) === Number(employerUserId)) {
    throw new AppError(422, "Invalid participant", true, "Invalid participant");
  }
  const employerRole = await db.UserRole.findOne({
    where: {
      userId: employerUserId,
      role: { [Op.in]: EMPLOYER_ROLES },
      isActive: true,
    },
    attributes: ["role", "relatedId"],
  });
  if (!employerRole) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const candidate = await db.User.findByPk(candidateUserId, {
    include: [
      {
        model: db.UserRole,
        required: true,
        where: { role: "client", isActive: true },
      },
      {
        model: db.UserProfile,
        required: true,
        where: { openToWork: true },
      },
    ],
  });
  if (!candidate) {
    throw new AppError(
      403,
      "Candidate is not available for contact",
      true,
      "Candidate is not available for contact",
    );
  }
  // ADR 0015 review M2: scope the thread to the employer's whole active team
  // (mirroring resolveProviderUserIds) so a thread opened on candidate-accept
  // is visible to the rep who sent the request and reopening it never spawns a
  // duplicate root<->candidate thread.
  const teamUserIds = await resolveEmployerUserIds(employerRole.relatedId);
  const expectedParticipants = participantMap([
    ...teamUserIds,
    employerUserId,
    candidateUserId,
  ]);
  let chat = await db.Chat.findOne({
    where: {
      context: "general",
      orderId: null,
      serviceId: null,
      timelineId: null,
      [Op.and]: [
        { [`participants.${employerUserId}`]: { [Op.ne]: null } },
        { [`participants.${candidateUserId}`]: { [Op.ne]: null } },
      ],
    },
  });
  if (!chat) {
    chat = await db.Chat.create({
      conversation: [],
      participants: expectedParticipants,
    });
  } else {
    const participants = { ...(chat.participants || {}) };
    const now = Date.now().toString();
    let changed = false;
    Object.keys(expectedParticipants).forEach((id) => {
      if (!participants[id]) {
        participants[id] = { lastFetch: now, lastUpdated: now };
        changed = true;
      }
    });
    if (changed) await chat.update({ participants });
  }
  return getConversation(chat.id, employerUserId);
}

/**
 * Find or create the pre-sale enquiry thread for one service.
 *
 * Gating: clients only (enforced in the controller), approved and non-paused
 * service, and the thread is scoped to exactly this service + its provider's
 * root account. The provider is derived from the service, so a client cannot
 * attach a thread to another provider's service.
 *
 * If the client already bought this service, the order thread is returned
 * instead: purchased conversations must carry the order context, and the
 * pre-sale thread is never silently promoted.
 */
export async function startServiceConversation(userId, serviceId) {
  const service = await db.Service.findByPk(serviceId, {
    attributes: [
      "id",
      "title",
      "type",
      "status",
      "isPaused",
      "serviceProviderId",
    ],
  });
  if (!service) {
    throw new AppError(404, "Service not found", true, "Service not found");
  }
  if (
    !SERVICE_ENQUIRY_STATUSES.includes(service.status) ||
    service.isPaused
  ) {
    throw new AppError(
      403,
      "This service is not accepting enquiries right now",
      true,
      "Service not open for enquiries",
    );
  }

  const providerUserIds = await resolveProviderUserIds(
    service.serviceProviderId,
  );
  if (providerUserIds.length === 0) {
    throw new AppError(
      404,
      "The provider is not available for this service",
      true,
      "Provider account not found",
    );
  }
  // A provider can never be a client of its own service enquiry.
  if (providerUserIds.includes(Number(userId))) {
    throw new AppError(
      403,
      "Providers cannot start an enquiry about their own service",
      true,
      "Forbidden",
    );
  }

  // Existing purchase takes precedence over the pre-sale thread.
  const existingOrder = await db.Order.findOne({
    where: { serviceId: service.id, userId },
    order: [["createdAt", "DESC"]],
    attributes: ["id"],
  });
  if (existingOrder) {
    return startOrderConversation(userId, existingOrder.id);
  }

  let chat = await db.Chat.findOne({
    where: {
      context: "general",
      orderId: null,
      serviceId: service.id,
      [`participants.${userId}`]: { [Op.ne]: null },
    },
    order: [["createdAt", "ASC"]],
  });
  if (!chat) {
    chat = await db.Chat.create({
      context: "general",
      serviceId: service.id,
      orderId: null,
      conversation: [],
      participants: participantMap([userId, ...providerUserIds]),
    });
  } else {
    // The provider's team can change over time. Keep the client's existing
    // thread but make sure the whole provider team can answer it.
    const participants = { ...(chat.participants || {}) };
    const now = Date.now().toString();
    let changed = false;
    providerUserIds.forEach((id) => {
      if (!participants[String(id)]) {
        participants[String(id)] = { lastFetch: now, lastUpdated: now };
        changed = true;
      }
    });
    if (changed) await chat.update({ participants });
  }
  return getConversation(chat.id, userId);
}

async function userBelongsToProvider(userId, serviceProviderId) {
  const role = await db.UserRole.findOne({
    where: {
      userId,
      relatedId: serviceProviderId,
      role: { [Op.in]: PROVIDER_ROLES },
      isActive: true,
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

  const providerUserIds = await resolveProviderUserIds(
    order.serviceProviderId,
  );
  if (providerUserIds.length === 0) {
    throw new AppError(
      404,
      "The other party is not available for this order",
      true,
      "The other party is not available for this order",
    );
  }
  const expectedIds = [order.userId, ...providerUserIds];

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
      participants: participantMap(expectedIds),
    });
  } else {
    // Keep the buyer and the current provider team in sync; any departed team
    // member should lose access to the order thread.
    const participants = participantMap(expectedIds);
    const currentKeys = Object.keys(chat.participants || {});
    const expectedKeys = Object.keys(participants);
    const changed =
      currentKeys.length !== expectedKeys.length ||
      expectedKeys.some((key) => !isParticipant(chat, key));
    if (changed) await chat.update({ participants, context: "order" });
  }
  return getConversation(chat.id, userId);
}

async function timelineMemberIds(timelineId, serviceProviderId) {
  const [providerUsers, orders] = await Promise.all([
    db.UserRole.findAll({
      where: {
        relatedId: serviceProviderId,
        role: { [Op.in]: PROVIDER_ROLES },
        isActive: true,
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

export async function syncTimelineParticipants(chat) {
  if (chat.context !== "timeline" || !chat.timelineId) return chat;
  const timeline = await db.Timeline.findByPk(chat.timelineId, {
    include: [{ model: db.Service, attributes: ["serviceProviderId"] }],
  });
  if (!timeline?.Service) return chat;
  const ids = await timelineMemberIds(
    chat.timelineId,
    timeline.Service.serviceProviderId,
  );
  const allowed = new Set(ids.map(String));
  const participants = {};
  const now = Date.now().toString();
  let changed = false;
  for (const [key, value] of Object.entries(chat.participants || {})) {
    if (allowed.has(String(key))) {
      participants[key] = value;
    } else {
      // Members who left the cohort (cancelled/refunded) lose chat access.
      changed = true;
    }
  }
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
 * Resolve who may access a conversation right now. Timeline membership is
 * derived from live orders and active provider team roles; order threads from
 * the buyer and current provider team; general threads from stored members.
 */
export async function getLiveChatMemberIds(chat) {
  if (!chat) return [];
  if (chat.context === "timeline") {
    if (!chat.timelineId) return [];
    const timeline = await db.Timeline.findByPk(chat.timelineId, {
      include: [{ model: db.Service, attributes: ["serviceProviderId"] }],
    });
    if (!timeline?.Service) return [];
    return timelineMemberIds(chat.timelineId, timeline.Service.serviceProviderId);
  }
  if (chat.context === "order" && chat.orderId) {
    const order = await db.Order.findByPk(chat.orderId, {
      attributes: ["id", "userId", "serviceProviderId"],
    });
    if (order) {
      const providerIds = await resolveProviderUserIds(order.serviceProviderId);
      return [
        ...new Set(
          [Number(order.userId), ...providerIds].filter(
            (id) => Number.isInteger(id) && id > 0,
          ),
        ),
      ];
    }
  }
  return chatParticipantIds(chat);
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

/**
 * Read the existing cohort thread for a timeline without creating one. Marks
 * the caller as enrolled/provider-member exactly like the create path.
 */
export async function getTimelineConversation(userId, timelineId) {
  const timeline = await db.Timeline.findByPk(timelineId, {
    include: [{ model: db.Service, attributes: ["serviceProviderId"] }],
  });
  if (!timeline?.Service) {
    throw new AppError(404, "Timeline not found", true, "Timeline not found");
  }
  const memberIds = await timelineMemberIds(
    timelineId,
    timeline.Service.serviceProviderId,
  );
  if (!memberIds.includes(Number(userId))) {
    throw new AppError(
      403,
      "Only enrolled members can join this timeline chat",
      true,
      "Not a timeline member",
    );
  }
  const chat = await db.Chat.findOne({
    where: { context: "timeline", timelineId },
  });
  if (!chat) return null;
  await syncTimelineParticipants(chat);
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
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
  if (chat.context === "timeline") {
    await syncTimelineParticipants(chat);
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
  // Append under a row lock so concurrent sends and read receipts cannot
  // overwrite each other's JSONB conversation array.
  const t = await sequelize.transaction();
  try {
    const locked = await db.Chat.findByPk(chat.id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    const conversation = Array.isArray(locked.conversation)
      ? locked.conversation
      : [];
    await locked.update(
      { conversation: [...conversation, message] },
      { transaction: t },
    );
    await t.commit();
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }

  // ADR 0013 Layer 1: record contact_share / payment_steering signals for the
  // sent message. Failure-isolated — a detection error never fails the send.
  await safetyEmissionService.recordChatMessageSignals({
    chat,
    userId,
    originalText: text,
    masked,
  });

  // ADR 0015 §1/§3.3.5: the serialized message is returned to the sender AND
  // broadcast to every participant over realtime, so in employer threads the
  // sender's contact fields must be stripped before it leaves the server.
  const sender = await fetchUserSummary(userId);
  const employerIds = await fetchEmployerParticipantIds(
    Object.keys(chat.participants || {}),
  );
  const safeSender = stripThreadContactFields(
    sender,
    chatInvolvesEmployer(chat, employerIds),
  );
  const messageWithSender = safeSender
    ? { ...message, sender: safeSender }
    : message;
  const serialized = await serializeMessage(messageWithSender);

  await notifyProvidersAboutClientMessage({
    chat,
    senderId: userId,
    body: masked.text,
    attachments,
  });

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

  chatRealtimeService.emitChatMessage(chat, serialized);

  return serialized;
}

/**
 * When a client writes in a thread, providers with clientMessages enabled get
 * an inbox item and a live socket push. Failures are logged and never block
 * the message itself.
 */
async function notifyProvidersAboutClientMessage({
  chat,
  senderId,
  body,
  attachments = [],
}) {
  try {
    const senderRole = await db.UserRole.findOne({
      where: { userId: senderId },
      attributes: ["role"],
    });
    if (senderRole?.role !== "client") return;

    const otherIds = Object.keys(chat.participants || {})
      .map(Number)
      .filter((id) => id && id !== Number(senderId));
    if (otherIds.length === 0) return;

    const providerRoles = await db.UserRole.findAll({
      where: {
        userId: { [Op.in]: otherIds },
        role: { [Op.in]: PROVIDER_ROLES },
        isActive: true,
      },
      attributes: ["userId", "relatedId"],
    });
    const providerIds = [
      ...new Set(
        providerRoles
          .map((row) => Number(row.relatedId))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    ];

    const preview = body
      ? body.slice(0, 140)
      : attachments.length === 1
        ? `Attachment: ${attachments[0].name || "file"}`
        : `${attachments.length} attachments`;
    const conversationTitle = chat.context === "order" ? "Order message" : "New message";

    for (const serviceProviderId of providerIds) {
      const enabled = await isProviderNotificationEnabled(
        serviceProviderId,
        "clientMessages",
      );
      if (!enabled) continue;
      const notification = await db.Notification.create({
        serviceProviderId,
        title: conversationTitle,
        message: preview,
        url: `/dashboard/messages?conversation=${chat.id}`,
        type: "info",
        category: "system",
        tag: "message",
        metadata: {
          conversationId: chat.id,
          chatId: chat.id,
          templateKey: "message.new",
          templateParams: {},
        },
      });
      socketNotificationServices.sendSocketNotificationToProvider(
        serviceProviderId,
        {
          id: hashIdUtil.hashIdEncode(notification.id),
          title: conversationTitle,
          message: preview,
        },
      );
    }
  } catch (error) {
    errorLogger("Failed to notify provider about a client message:", error);
  }
}

export async function markSeen(conversationId, userId) {
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  if (chat.context === "timeline") {
    await syncTimelineParticipants(chat);
  }
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const t = await sequelize.transaction();
  try {
    const locked = await db.Chat.findByPk(chat.id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    const conversation = (locked.conversation || []).map((message) =>
      Number(message.senderId) !== Number(userId)
        ? { ...message, seen: true }
        : message,
    );
    await locked.update({ conversation }, { transaction: t });
    await t.commit();
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
  chatRealtimeService.emitChatSeen(chat, { userId, seenAt: Date.now() });
  return { success: true };
}

export function encodeConversation(chat) {
  return { ...chat, id: chat.id };
}

const chatService = {
  listConversations,
  getConversation,
  startConversation,
  startEmployerCandidateConversation,
  startServiceConversation,
  startOrderConversation,
  startTimelineConversation,
  getTimelineConversation,
  sendMessage,
  markSeen,
};

export default chatService;
