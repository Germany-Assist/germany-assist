import crypto from "node:crypto";
import { v4 as uuidv4 } from "uuid";
import { Op, QueryTypes } from "sequelize";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { AppError } from "../../utils/error.class.js";
import s3Utils, {
  generateDownloadUrl,
  objectKeyFromUrl,
  s3,
  S3_BUCKET_NAME,
} from "../../configs/s3Configs.js";
import {
  CALL_RING_TIMEOUT_MS,
  CALL_STUN_URLS,
  CALL_TURN_SHARED_SECRET,
  CALL_TURN_TTL_SECONDS,
  CALL_TURN_URLS,
} from "../../configs/serverConfig.js";
import {
  fetchOrderContexts,
  publicAssetUrl,
  getLiveChatMemberIds,
  syncTimelineParticipants,
} from "./chat.services.js";
import {
  CALL_RECORDING_CONSENT_VERSION,
  CALL_RECORDING_ENABLED,
} from "../../configs/constants.js";

export { CALL_RECORDING_CONSENT_VERSION };

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];
const OPEN_STATUSES = ["ringing", "active"];
const TERMINAL_STATUSES = ["ended", "declined", "missed", "cancelled", "failed"];
const MAX_RECORDING_BYTES = 200 * 1024 * 1024;

export const CALL_STATUSES = [
  "ringing",
  "active",
  ...TERMINAL_STATUSES,
];

function toId(value) {
  const id = Number(value);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function participantIds(call) {
  return (Array.isArray(call?.participants) ? call.participants : [])
    .map(toId)
    .filter(Boolean);
}

export function isCallParticipant(call, userId) {
  return participantIds(call).includes(toId(userId));
}

function consentMap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return { ...raw };
}

function isVersionedConsentEntry(entry) {
  return Boolean(
    entry &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof entry.recording === "boolean" &&
      typeof entry.version === "string",
  );
}

export function buildRecordingConsentEntry(recording, at = new Date()) {
  const date = at instanceof Date ? at : new Date(at);
  return {
    recording: recording === true,
    version: CALL_RECORDING_CONSENT_VERSION,
    at: (Number.isNaN(date.getTime()) ? new Date() : date).toISOString(),
  };
}

/**
 * Effective recording consent for one participant. Legacy timestamp strings
 * and booleans are deliberately ignored: only an explicit `recording: true`
 * entry under the current consent version counts.
 */
function effectiveConsentState(raw) {
  if (!isVersionedConsentEntry(raw)) {
    return { recording: false, version: null, at: null };
  }
  return {
    recording:
      raw.recording === true &&
      raw.version === CALL_RECORDING_CONSENT_VERSION,
    version: raw.version,
    at: typeof raw.at === "string" ? raw.at : null,
  };
}

/**
 * Recording is allowed only when every call participant has an explicit
 * current-version opt-in and the recording feature is enabled.
 */
export function getRecordingConsentState(call) {
  const ids = participantIds(call);
  const rawMap = consentMap(call?.consent);
  const participants = {};
  for (const id of ids) {
    participants[id] = effectiveConsentState(rawMap[id]);
  }
  return {
    version: CALL_RECORDING_CONSENT_VERSION,
    required: true,
    enabled: CALL_RECORDING_ENABLED,
    allowed:
      CALL_RECORDING_ENABLED &&
      ids.length > 0 &&
      ids.every((id) => participants[id].recording === true),
    participants,
  };
}

function requireParticipant(call, userId) {
  if (!call) {
    throw new AppError(404, "Call not found", true, "Call not found");
  }
  if (!isCallParticipant(call, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  return call;
}

function resolveUserId(userOrId) {
  if (userOrId && typeof userOrId === "object") {
    return toId(userOrId.id ?? userOrId.userId);
  }
  return toId(userOrId);
}

async function loadChat(chatId) {
  const chat = await db.Chat.findOne({ where: { id: chatId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  return chat;
}

async function loadChatForCall(call) {
  if (!call?.chatId) return null;
  return db.Chat.findOne({ where: { id: call.chatId } });
}

/**
 * A call is accessible only to someone who was on the call AND is still a live
 * member of the conversation: enrolled timeline member / active provider team
 * for timeline threads, buyer / current provider team for order threads, or a
 * stored participant on general threads.
 */
async function requireCallAccess(call, userOrId) {
  if (!call) {
    throw new AppError(404, "Call not found", true, "Call not found");
  }
  const userId = resolveUserId(userOrId);
  if (!userId || !isCallParticipant(call, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const chat = await loadChatForCall(call);
  if (!chat) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const memberIds = await getLiveChatMemberIds(chat);
  if (!memberIds.includes(userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  return call;
}

export async function getLiveCallParticipantIds(call) {
  if (!call) return [];
  const chat = await loadChatForCall(call);
  if (!chat) return [];
  const liveIds = new Set(
    (await getLiveChatMemberIds(chat)).map((id) => String(id)),
  );
  return participantIds(call).filter((id) => liveIds.has(String(id)));
}

async function loadProfiles(ids = []) {
  const unique = [...new Set(ids.map(toId).filter(Boolean))];
  const map = new Map();
  if (unique.length === 0) return map;
  const users = await db.User.findAll({
    where: { id: { [Op.in]: unique } },
    attributes: ["id", "firstName", "lastName", "email"],
    include: [
      {
        model: db.Asset,
        as: "profilePicture",
        required: false,
        attributes: ["id", "url", "name", "isLocal", "thumb"],
      },
      { model: db.UserRole, required: false, attributes: ["role"] },
    ],
  });
  await Promise.all(
    users.map(async (user) => {
      const pictures = user.profilePicture || [];
      const picture = pictures.find((item) => !item.thumb) || pictures[0] || null;
      map.set(Number(user.id), {
        id: Number(user.id),
        name: [user.firstName, user.lastName].filter(Boolean).join(" "),
        email: user.email,
        role: user.UserRole?.role || null,
        isProvider: PROVIDER_ROLES.includes(user.UserRole?.role),
        image: await publicAssetUrl(picture),
      });
    }),
  );
  return map;
}

function recordingSummary(recording) {
  return {
    id: recording.id,
    callId: recording.callId,
    chatId: recording.chatId,
    userId: Number(recording.userId),
    mimeType: recording.mimeType,
    size: Number(recording.size || 0),
    durationMs: Number(recording.durationMs || 0),
    status: recording.status,
    createdAt: recording.createdAt,
  };
}

export async function serializeCall(call, options = {}) {
  if (!call) return null;
  const plain = call.toJSON ? call.toJSON() : call;
  const profiles = options.profiles || (await loadProfiles(participantIds(plain)));
  const recordings = (plain.recordings || []).map(recordingSummary);
  const orderMap = options.orderMap;
  const order =
    orderMap && plain.orderId
      ? orderMap.get(Number(plain.orderId)) || null
      : null;
  const participants = participantIds(plain).map((id) => {
    const profile = profiles.get(id);
    return (
      profile || {
        id,
        name: "",
        email: null,
        role: null,
        isProvider: false,
        image: null,
      }
    );
  });
  const recordingConsent = getRecordingConsentState(plain);
  return {
    id: plain.id,
    chatId: plain.chatId,
    orderId: order ? order.orderId : null,
    order,
    initiatedBy: Number(plain.initiatedBy),
    answeredBy: plain.answeredBy ? Number(plain.answeredBy) : null,
    participants,
    status: plain.status,
    startedAt: plain.startedAt,
    answeredAt: plain.answeredAt,
    endedAt: plain.endedAt,
    durationSeconds: Number(plain.durationSeconds || 0),
    endedBy: plain.endedBy ? Number(plain.endedBy) : null,
    endReason: plain.endReason || null,
    consent: recordingConsent.participants,
    recordingAllowed: recordingConsent.allowed,
    recordingConsent,
    recordings,
    recordingCount: recordings.length,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

const DEFAULT_TURN_TTL_SECONDS = 3600;

function normalizeTurnTtlSeconds(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TURN_TTL_SECONDS;
  }
  return Math.max(60, Math.floor(parsed));
}

/**
 * Generate short-lived TURN REST API credentials compatible with coturn's
 * `use-auth-secret` / `static-auth-secret` mode: the username begins with the
 * unix expiry timestamp and the credential is base64(HMAC-SHA1(secret, user)).
 */
export function buildTurnRestCredentials({
  userId,
  secret = CALL_TURN_SHARED_SECRET,
  ttlSeconds = CALL_TURN_TTL_SECONDS,
  now = Date.now(),
} = {}) {
  const id = toId(userId);
  if (!id || typeof secret !== "string" || !secret) return null;
  const ttl = normalizeTurnTtlSeconds(ttlSeconds);
  const nowMs = Number(now);
  if (!Number.isFinite(nowMs)) return null;
  const expiresAt = Math.floor(nowMs / 1000) + ttl;
  const nonce = crypto.randomBytes(6).toString("hex");
  const username = `${expiresAt}:u${id}-${nonce}`;
  const credential = crypto
    .createHmac("sha1", secret)
    .update(username)
    .digest("base64");
  return { username, credential, expiresAt, ttlSeconds: ttl };
}

export function buildIceServers({
  userId,
  stunUrls = CALL_STUN_URLS,
  turnUrls = CALL_TURN_URLS,
  turnSecret = CALL_TURN_SHARED_SECRET,
  ttlSeconds = CALL_TURN_TTL_SECONDS,
  now = Date.now(),
} = {}) {
  const iceServers = [];
  if (Array.isArray(stunUrls) && stunUrls.length) {
    iceServers.push({ urls: stunUrls });
  }
  if (Array.isArray(turnUrls) && turnUrls.length) {
    const credentials = buildTurnRestCredentials({
      userId,
      secret: turnSecret,
      ttlSeconds,
      now,
    });
    if (credentials) {
      iceServers.push({
        urls: turnUrls,
        username: credentials.username,
        credential: credentials.credential,
      });
    }
  }
  return { iceServers, ringTimeoutMs: CALL_RING_TIMEOUT_MS };
}

export async function getIceServers(userId, options = {}) {
  return buildIceServers({ userId, ...options });
}

/**
 * Create the ringing call row. Recording is off by default: the caller only
 * gets a recording consent record if they explicitly pass recordingConsent.
 * The callee records their own explicit choice on accept (or via the consent
 * endpoint while ringing/active).
 */
export async function createCall(userId, chatId, metadata = {}, options = {}) {
  const callerId = toId(userId);
  if (!callerId) throw new AppError(401, "Unauthorized", true, "Unauthorized");
  const chat = await loadChat(chatId);
  if (chat.context === "timeline") {
    await syncTimelineParticipants(chat);
  }
  const ids = await getLiveChatMemberIds(chat);
  if (!ids.includes(callerId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const inviteeIds = ids.filter((id) => id !== callerId);
  if (inviteeIds.length === 0) {
    throw new AppError(
      422,
      "There is nobody to call in this conversation",
      true,
      "There is nobody to call in this conversation",
    );
  }

  const openCall = await db.Call.findOne({
    where: {
      participants: { [Op.contains]: [callerId] },
      status: { [Op.in]: OPEN_STATUSES },
    },
    order: [["startedAt", "DESC"]],
  });
  if (openCall) {
    throw new AppError(
      409,
      "A call is already in progress",
      true,
      "A call is already in progress",
    );
  }

  const busyInvitee = await db.Call.findOne({
    where: {
      status: { [Op.in]: OPEN_STATUSES },
      [Op.or]: inviteeIds.map((id) => ({
        participants: { [Op.contains]: [id] },
      })),
    },
    order: [["startedAt", "DESC"]],
  });
  if (busyInvitee) {
    throw new AppError(
      409,
      "The other person is on another call",
      true,
      "The other person is on another call",
    );
  }

  const now = new Date();
  const requestedConsent =
    typeof options.recordingConsent === "boolean"
      ? options.recordingConsent
      : typeof metadata?.recordingConsent === "boolean"
        ? metadata.recordingConsent
        : false;
  const storedMetadata = metadata ? { ...metadata } : null;
  if (storedMetadata) delete storedMetadata.recordingConsent;
  const call = await db.Call.create({
    chatId: chat.id,
    orderId: chat.orderId || null,
    initiatedBy: callerId,
    participants: [callerId, ...inviteeIds],
    status: "ringing",
    startedAt: now,
    consent: {
      [callerId]: buildRecordingConsentEntry(
        requestedConsent && CALL_RECORDING_ENABLED,
        now,
      ),
    },
    metadata:
      storedMetadata && Object.keys(storedMetadata).length
        ? storedMetadata
        : null,
  });
  return { call, inviteeIds };
}

export async function getCall(callId, userId, { allowAdmin = false } = {}) {
  const call = await db.Call.findByPk(callId);
  if (!call) throw new AppError(404, "Call not found", true, "Call not found");
  if (!allowAdmin) await requireCallAccess(call, userId);
  return call;
}

export async function acceptCall(callId, userId, options = {}) {
  const calleeId = toId(userId);
  const call = await db.Call.findByPk(callId);
  await requireCallAccess(call, calleeId);
  if (Number(call.initiatedBy) === calleeId) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  if (call.status !== "ringing") {
    throw new AppError(
      409,
      "This call is no longer ringing",
      true,
      "This call is no longer ringing",
    );
  }
  const now = new Date();
  const consent = consentMap(call.consent);
  const existingCalleeConsent = consent[calleeId];
  if (typeof options?.recordingConsent === "boolean") {
    consent[calleeId] = buildRecordingConsentEntry(
      options.recordingConsent && CALL_RECORDING_ENABLED,
      now,
    );
  } else if (!isVersionedConsentEntry(existingCalleeConsent)) {
    // No explicit choice yet (or a legacy implicit timestamp): record an
    // explicit versioned non-consent instead of treating accept as consent.
    consent[calleeId] = buildRecordingConsentEntry(false, now);
  }
  const [changed] = await db.Call.update(
    {
      status: "active",
      answeredAt: now,
      answeredBy: calleeId,
      consent,
    },
    { where: { id: call.id, status: "ringing" } },
  );
  if (!changed) {
    throw new AppError(
      409,
      "This call is no longer ringing",
      true,
      "This call is no longer ringing",
    );
  }
  return db.Call.findByPk(call.id);
}

/**
 * Set or withdraw one participant's explicit recording consent while the call
 * is ringing or active. Every change is recorded with the current consent
 * version and timestamp.
 */
export async function setRecordingConsent(callId, userId, recording) {
  const participantId = toId(userId);
  if (typeof recording !== "boolean") {
    throw new AppError(
      422,
      "A boolean recording consent is required",
      true,
      "Invalid recording consent",
    );
  }
  const call = await db.Call.findByPk(callId);
  await requireCallAccess(call, participantId);
  if (!CALL_RECORDING_ENABLED) {
    throw new AppError(
      403,
      "Recording is disabled",
      true,
      "Recording is disabled",
    );
  }
  if (!OPEN_STATUSES.includes(call.status)) {
    throw new AppError(
      409,
      "This call is no longer open",
      true,
      "Call is no longer open",
    );
  }
  const transaction = await sequelize.transaction();
  try {
    const locked = await db.Call.findByPk(call.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!locked || !OPEN_STATUSES.includes(locked.status)) {
      throw new AppError(
        409,
        "This call is no longer open",
        true,
        "Call is no longer open",
      );
    }
    const consent = consentMap(locked.consent);
    consent[participantId] = buildRecordingConsentEntry(recording);
    await locked.update({ consent }, { transaction });
    await transaction.commit();
    return locked;
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

async function transitionTo(
  callId,
  userId,
  status,
  reason,
  extra = {},
  allowedStatuses = OPEN_STATUSES,
  { enforceLive = true } = {},
) {
  const call = await db.Call.findByPk(callId);
  if (enforceLive) {
    await requireCallAccess(call, userId);
  } else {
    requireParticipant(call, userId);
  }
  if (TERMINAL_STATUSES.includes(call.status)) return { call, changed: false };
  const endedAt = new Date();
  const answeredAt = call.answeredAt ? new Date(call.answeredAt) : null;
  const durationSeconds =
    status === "declined" || status === "missed" || status === "cancelled"
      ? 0
      : answeredAt
        ? Math.max(0, Math.round((endedAt.getTime() - answeredAt.getTime()) / 1000))
        : 0;
  const [changed] = await db.Call.update(
    {
      status,
      endedAt,
      endedBy: toId(userId),
      endReason: reason || null,
      durationSeconds,
      ...extra,
    },
    {
      where: {
        id: callId,
        status: { [Op.in]: allowedStatuses },
      },
    },
  );
  const updated = await db.Call.findByPk(callId);
  if (changed) await appendCallMessage(updated);
  return { call: updated, changed: Boolean(changed) };
}

export async function declineCall(callId, userId) {
  return transitionTo(callId, userId, "declined", "declined", {}, ["ringing"]);
}

export async function cancelCall(callId, userId) {
  return transitionTo(callId, userId, "cancelled", "cancelled", {}, ["ringing"]);
}

export async function markMissed(callId, userId) {
  return transitionTo(callId, userId, "missed", "timeout", {}, ["ringing"], {
    enforceLive: false,
  });
}

export async function failCall(callId, userId, reason = "failed") {
  return transitionTo(callId, userId, "failed", reason);
}

export async function endCall(callId, userId, reason = "hangup") {
  return transitionTo(callId, userId, "ended", reason);
}

/** Append one system message per call to the conversation history. */
async function appendCallMessage(call) {
  if (!call) return null;
  const message = {
    id: uuidv4(),
    body: "",
    type: "call",
    callId: call.id,
    callStatus: call.status,
    durationSeconds: Number(call.durationSeconds || 0),
    initiatedBy: Number(call.initiatedBy),
    answeredBy: call.answeredBy ? Number(call.answeredBy) : null,
    recorded:
      call.status === "ended" && getRecordingConsentState(call).allowed,
    timestamp: Date.now().toString(),
    senderId: Number(call.initiatedBy),
    conId: call.chatId,
    orderId: call.orderId || null,
    stored: true,
    seen: true,
    delivered: true,
  };
  const t = await sequelize.transaction();
  try {
    const chat = await db.Chat.findByPk(call.chatId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!chat) {
      await t.rollback();
      return null;
    }
    const conversation = Array.isArray(chat.conversation) ? chat.conversation : [];
    if (conversation.some((item) => item.callId === call.id)) {
      await t.rollback();
      return null;
    }
    await chat.update(
      { conversation: [...conversation, message] },
      { transaction: t },
    );
    await t.commit();
    return message;
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

export async function listConversationCalls(chatId, userId) {
  const chat = await loadChat(chatId);
  if (chat.context === "timeline") {
    await syncTimelineParticipants(chat);
  }
  const memberIds = await getLiveChatMemberIds(chat);
  if (!memberIds.includes(toId(userId))) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const calls = await db.Call.findAll({
    where: { chatId: chat.id },
    include: [
      {
        model: db.CallRecording,
        as: "recordings",
        required: false,
        attributes: [
          "id",
          "callId",
          "chatId",
          "userId",
          "mimeType",
          "size",
          "durationMs",
          "status",
          "createdAt",
        ],
      },
    ],
    order: [["startedAt", "DESC"]],
    limit: 100,
  });
  const orderMap = await fetchOrderContexts(calls.map((call) => call.orderId));
  const profiles = await loadProfiles(
    calls.flatMap((call) => participantIds(call)),
  );
  return Promise.all(
    calls.map((call) =>
      serializeCall(call, { profiles, orderMap }),
    ),
  );
}

async function adminStats() {
  const [recordedRows] = await db.CallRecording.sequelize.query(
    "SELECT COUNT(DISTINCT call_id) AS count FROM call_recordings",
    { type: QueryTypes.SELECT },
  );
  const [total, duration, missed] = await Promise.all([
    db.Call.count(),
    db.Call.sum("durationSeconds"),
    db.Call.count({ where: { status: { [Op.in]: ["missed", "declined"] } } }),
  ]);
  return {
    total: Number(total || 0),
    recorded: Number(recordedRows?.count || 0),
    totalDurationSeconds: Number(duration || 0),
    missed: Number(missed || 0),
  };
}

export async function listAdminCalls(params = {}) {
  const limit = Math.min(Math.max(Number(params.limit) || 50, 1), 200);
  const offset = Math.max(Number(params.offset) || 0, 0);
  const where = {};
  if (params.status && CALL_STATUSES.includes(String(params.status))) {
    where.status = String(params.status);
  }
  if (params.chatId) where.chatId = String(params.chatId);
  if (params.from || params.to) {
    where.startedAt = {};
    if (params.from) where.startedAt[Op.gte] = new Date(params.from);
    if (params.to) where.startedAt[Op.lte] = new Date(params.to);
  }

  const search = String(params.search || "").trim();
  if (search) {
    const users = await db.User.findAll({
      where: {
        [Op.or]: [
          { firstName: { [Op.iLike]: `%${search}%` } },
          { lastName: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
        ],
      },
      attributes: ["id"],
      limit: 200,
    });
    const ids = users.map((user) => Number(user.id));
    if (ids.length === 0) {
      return { data: [], stats: await adminStats(), total: 0 };
    }
    where[Op.or] = ids.map((id) => ({
      participants: { [Op.contains]: [id] },
    }));
  }

  const calls = await db.Call.findAll({
    where,
    include: [
      {
        model: db.CallRecording,
        as: "recordings",
        required: params.hasRecording === true || params.hasRecording === "true",
        attributes: [
          "id",
          "callId",
          "chatId",
          "userId",
          "mimeType",
          "size",
          "durationMs",
          "status",
          "createdAt",
        ],
      },
    ],
    order: [["startedAt", "DESC"]],
    limit: 1000,
  });

  const orderMap = await fetchOrderContexts(calls.map((call) => call.orderId));
  const profiles = await loadProfiles(
    calls.flatMap((call) => [
      ...participantIds(call),
      ...(call.recordings || []).map((recording) => recording.userId),
    ]),
  );

  const serialized = await Promise.all(
    calls.map(async (call) => {
      const data = await serializeCall(call, { profiles, orderMap });
      data.participants = data.participants.map((participant) => ({
        ...participant,
        isClient: !participant.isProvider,
      }));
      data.recordings = data.recordings.map((recording) => ({
        ...recording,
        author: profiles.get(Number(recording.userId)) || null,
      }));
      return data;
    }),
  );

  return {
    data: serialized.slice(offset, offset + limit),
    total: serialized.length,
    stats: await adminStats(),
  };
}

function recordingExtension(mimeType) {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("mp4") || mime.includes("aac")) return ".m4a";
  if (mime.includes("ogg")) return ".ogg";
  if (mime.includes("wav")) return ".wav";
  if (mime.includes("mpeg")) return ".mp3";
  return ".webm";
}

export async function assertRecordingUploadAllowed(callId, userId) {
  const uploaderId = toId(userId);
  const call = await db.Call.findByPk(callId);
  await requireCallAccess(call, uploaderId);
  if (!CALL_RECORDING_ENABLED) {
    throw new AppError(
      403,
      "Recording is disabled",
      true,
      "Recording is disabled",
    );
  }
  if (call.status !== "ended") {
    throw new AppError(
      409,
      "Recordings can only be uploaded after the call has ended",
      true,
      "Call has not ended",
    );
  }
  if (!getRecordingConsentState(call).allowed) {
    throw new AppError(
      403,
      "Recording requires explicit consent from all participants",
      true,
      "Recording consent missing",
    );
  }
  return call;
}

export async function saveRecording(callId, userId, file, durationMs = 0) {
  const uploaderId = toId(userId);
  const call = await assertRecordingUploadAllowed(callId, uploaderId);
  const hasBuffer = Buffer.isBuffer(file?.buffer) && file.buffer.length > 0;
  const hasPath = typeof file?.path === "string" && file.path.length > 0;
  const fileSize = Number(file?.size) || (hasBuffer ? file.buffer.length : 0);
  if ((!hasBuffer && !hasPath) || !fileSize) {
    throw new AppError(
      422,
      "A recording file is required",
      true,
      "A recording file is required",
    );
  }
  if (fileSize > MAX_RECORDING_BYTES) {
    throw new AppError(
      413,
      "The recording is too large",
      true,
      "The recording is too large",
    );
  }
  const mimeType = String(file.mimetype || "audio/webm");
  const allowed =
    mimeType.startsWith("audio/") ||
    mimeType === "video/webm" ||
    mimeType === "application/octet-stream";
  if (!allowed) {
    throw new AppError(
      422,
      "Only audio recordings can be uploaded",
      true,
      "Only audio recordings can be uploaded",
    );
  }

  const extension = recordingExtension(mimeType);
  const key = `chat-calls/${call.chatId}/${call.id}/${uploaderId}-${uuidv4()}${extension}`;
  await s3Utils.uploadFilesToS3([
    {
      key,
      ...(hasBuffer ? { buffer: file.buffer } : { path: file.path }),
      mimetype: mimeType,
      size: fileSize,
    },
  ]);

  const existing = await db.CallRecording.findOne({
    where: { callId: call.id, userId: uploaderId },
  });
  if (existing) {
    const previousKey = existing.key;
    await existing.update({
      key,
      mimeType,
      size: fileSize,
      durationMs: Math.max(0, Number(durationMs) || 0),
      status: "stored",
    });
    if (previousKey && previousKey !== key) {
      s3Utils.deleteFromS3(previousKey).catch(() => {});
    }
    return recordingSummary(existing);
  }

  const recording = await db.CallRecording.create({
    callId: call.id,
    chatId: call.chatId,
    userId: uploaderId,
    key,
    mimeType,
    size: fileSize,
    durationMs: Math.max(0, Number(durationMs) || 0),
    status: "stored",
  });
  return recordingSummary(recording);
}

export async function getCallRecordings(callId, user) {
  const call = await db.Call.findByPk(callId);
  await requireCallAccess(call, user?.id ?? user);
  const recordings = await db.CallRecording.findAll({
    where: { callId: call.id },
    order: [["createdAt", "ASC"]],
  });
  const profiles = await loadProfiles(
    recordings.map((recording) => recording.userId),
  );
  return recordings.map((recording) => ({
    ...recordingSummary(recording),
    author: profiles.get(Number(recording.userId)) || null,
  }));
}

async function assertRecordingAccess(recording, user) {
  if (!recording) {
    throw new AppError(404, "Recording not found", true, "Recording not found");
  }
  const role =
    user?.role ||
    (await db.UserRole.findOne({ where: { userId: user.id } }))?.role;
  if (!ADMIN_ROLES.includes(role)) {
    const call = await db.Call.findByPk(recording.callId);
    await requireCallAccess(call, user?.id ?? user);
  }
  return recording;
}

function recordingObjectKey(recording) {
  return objectKeyFromUrl(recording.key);
}

export async function getRecordingDownloadUrl(recordingId, user) {
  const recording = await assertRecordingAccess(
    await db.CallRecording.findByPk(recordingId),
    user,
  );
  let url = null;
  try {
    url = await generateDownloadUrl(recording.key, 900);
  } catch {
    throw new AppError(
      502,
      "The recording is temporarily unavailable",
      true,
      "The recording is temporarily unavailable",
    );
  }
  return {
    id: recording.id,
    callId: recording.callId,
    chatId: recording.chatId,
    mimeType: recording.mimeType,
    size: Number(recording.size || 0),
    durationMs: Number(recording.durationMs || 0),
    createdAt: recording.createdAt,
    url,
  };
}

/**
 * Stream the audio through the API. This keeps playback working in every
 * deployment (including LocalStack staging, where the internal S3 host is not
 * reachable from the browser) and avoids exposing object-store URLs.
 */
export async function getRecordingStream(recordingId, user) {
  const recording = await assertRecordingAccess(
    await db.CallRecording.findByPk(recordingId),
    user,
  );
  try {
    const object = await s3.send(
      new GetObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: recordingObjectKey(recording),
      }),
    );
    return { recording, object };
  } catch {
    throw new AppError(
      502,
      "The recording is temporarily unavailable",
      true,
      "The recording is temporarily unavailable",
    );
  }
}

export async function getCallForUser(callId, user) {
  const call = await db.Call.findByPk(callId, {
    include: [
      {
        model: db.CallRecording,
        as: "recordings",
        required: false,
        attributes: [
          "id",
          "callId",
          "chatId",
          "userId",
          "mimeType",
          "size",
          "durationMs",
          "status",
          "createdAt",
        ],
      },
    ],
  });
  const role = user?.role || (await db.UserRole.findOne({ where: { userId: user.id } }))?.role;
  if (!ADMIN_ROLES.includes(role)) await requireCallAccess(call, user?.id ?? user);
  const orderMap = await fetchOrderContexts([call.orderId]);
  return serializeCall(call, { orderMap });
}

export default {
  CALL_RECORDING_CONSENT_VERSION,
  createCall,
  getCall,
  acceptCall,
  setRecordingConsent,
  declineCall,
  cancelCall,
  markMissed,
  failCall,
  endCall,
  listConversationCalls,
  listAdminCalls,
  serializeCall,
  assertRecordingUploadAllowed,
  saveRecording,
  getCallRecordings,
  getRecordingDownloadUrl,
  getRecordingStream,
  getCallForUser,
  getIceServers,
  buildIceServers,
  buildTurnRestCredentials,
  buildRecordingConsentEntry,
  getRecordingConsentState,
  participantIds,
  isCallParticipant,
  getLiveCallParticipantIds,
};
