import { v4 as uuidv4 } from "uuid";
import { Op, QueryTypes } from "sequelize";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { AppError } from "../../utils/error.class.js";
import s3Utils, {
  generateDownloadUrl,
  s3,
  S3_BUCKET_NAME,
  S3_ENDPOINT,
} from "../../configs/s3Configs.js";
import {
  CALL_RING_TIMEOUT_MS,
  CALL_STUN_URLS,
  CALL_TURN_CREDENTIAL,
  CALL_TURN_URLS,
  CALL_TURN_USERNAME,
} from "../../configs/serverConfig.js";
import {
  fetchOrderContexts,
  publicAssetUrl,
} from "./chat.services.js";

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

function requireParticipant(call, userId) {
  if (!call) {
    throw new AppError(404, "Call not found", true, "Call not found");
  }
  if (!isCallParticipant(call, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  return call;
}

function chatParticipantIds(chat) {
  return Object.keys(chat?.participants || {})
    .map(toId)
    .filter(Boolean);
}

async function loadChat(chatId) {
  const chat = await db.Chat.findOne({ where: { id: chatId } });
  if (!chat) {
    throw new AppError(404, "Conversation not found", true, "Conversation not found");
  }
  return chat;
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
    consent: plain.consent || {},
    recordings,
    recordingCount: recordings.length,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

export async function getIceServers() {
  const iceServers = [];
  if (CALL_STUN_URLS.length) iceServers.push({ urls: CALL_STUN_URLS });
  if (CALL_TURN_URLS.length) {
    iceServers.push({
      urls: CALL_TURN_URLS,
      ...(CALL_TURN_USERNAME ? { username: CALL_TURN_USERNAME } : {}),
      ...(CALL_TURN_CREDENTIAL ? { credential: CALL_TURN_CREDENTIAL } : {}),
    });
  }
  return { iceServers, ringTimeoutMs: CALL_RING_TIMEOUT_MS };
}

/**
 * Create the ringing call row. The caller is the only participant who has
 * consented so far; the callee consents when accepting the call.
 */
export async function createCall(userId, chatId, metadata = {}) {
  const callerId = toId(userId);
  if (!callerId) throw new AppError(401, "Unauthorized", true, "Unauthorized");
  const chat = await loadChat(chatId);
  const ids = chatParticipantIds(chat);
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
  const call = await db.Call.create({
    chatId: chat.id,
    orderId: chat.orderId || null,
    initiatedBy: callerId,
    participants: [callerId, ...inviteeIds],
    status: "ringing",
    startedAt: now,
    consent: { [callerId]: now.toISOString() },
    metadata: metadata || null,
  });
  return { call, inviteeIds };
}

export async function getCall(callId, userId, { allowAdmin = false } = {}) {
  const call = await db.Call.findByPk(callId);
  if (!call) throw new AppError(404, "Call not found", true, "Call not found");
  if (!allowAdmin) requireParticipant(call, userId);
  return call;
}

export async function acceptCall(callId, userId) {
  const calleeId = toId(userId);
  const call = await db.Call.findByPk(callId);
  requireParticipant(call, calleeId);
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
  const consent = { ...(call.consent || {}) };
  consent[calleeId] = new Date().toISOString();
  const [changed] = await db.Call.update(
    {
      status: "active",
      answeredAt: new Date(),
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

async function transitionTo(
  callId,
  userId,
  status,
  reason,
  extra = {},
  allowedStatuses = OPEN_STATUSES,
) {
  const call = await db.Call.findByPk(callId);
  requireParticipant(call, userId);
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
  return transitionTo(callId, userId, "missed", "timeout", {}, ["ringing"]);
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
    recorded: call.status === "ended",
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
  if (!chatParticipantIds(chat).includes(toId(userId))) {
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

export async function saveRecording(callId, userId, file, durationMs = 0) {
  const uploaderId = toId(userId);
  const call = await db.Call.findByPk(callId);
  requireParticipant(call, uploaderId);
  if (call.status !== "ended") {
    throw new AppError(
      409,
      "Recordings can only be uploaded after the call has ended",
      true,
      "Call has not ended",
    );
  }
  const missingConsent = participantIds(call).some(
    (id) => !call.consent?.[id],
  );
  if (missingConsent) {
    throw new AppError(
      403,
      "All participants must consent before a recording can be stored",
      true,
      "Recording consent missing",
    );
  }
  if (!file?.buffer || !file.size) {
    throw new AppError(
      422,
      "A recording file is required",
      true,
      "A recording file is required",
    );
  }
  if (Number(file.size) > MAX_RECORDING_BYTES) {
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
      buffer: file.buffer,
      mimetype: mimeType,
      size: Number(file.size),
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
      size: Number(file.size),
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
    size: Number(file.size),
    durationMs: Math.max(0, Number(durationMs) || 0),
    status: "stored",
  });
  return recordingSummary(recording);
}

export async function getCallRecordings(callId, user) {
  const call = await db.Call.findByPk(callId);
  requireParticipant(call, user.id);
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
    requireParticipant(call, user.id);
  }
  return recording;
}

function recordingObjectKey(recording) {
  return String(recording.key).replace(
    `${S3_ENDPOINT}/${S3_BUCKET_NAME}/`,
    "",
  );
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
  if (!ADMIN_ROLES.includes(role)) requireParticipant(call, user.id);
  const orderMap = await fetchOrderContexts([call.orderId]);
  return serializeCall(call, { orderMap });
}

export default {
  createCall,
  getCall,
  acceptCall,
  declineCall,
  cancelCall,
  markMissed,
  failCall,
  endCall,
  listConversationCalls,
  listAdminCalls,
  serializeCall,
  saveRecording,
  getCallRecordings,
  getRecordingDownloadUrl,
  getRecordingStream,
  getCallForUser,
  getIceServers,
  participantIds,
  isCallParticipant,
};
