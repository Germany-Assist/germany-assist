import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";

function isParticipant(chat, userId) {
  return Boolean(chat.participants && chat.participants[String(userId)]);
}

async function participantsWithProfiles(chat, userId) {
  const ids = Object.keys(chat.participants || {}).filter(
    (id) => Number(id) !== Number(userId),
  );
  if (ids.length === 0) return [];
  const users = await db.User.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ["id", "firstName", "lastName", "email"],
  });
  return users.map((user) => ({
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(" "),
    email: user.email,
  }));
}

function summarize(chat, others) {
  const messages = Array.isArray(chat.conversation) ? chat.conversation : [];
  const last = messages[messages.length - 1] || null;
  return {
    id: chat.id,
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
  const result = [];
  for (const chat of chats) {
    const plain = chat.toJSON();
    plain._currentUserId = userId;
    const others = await participantsWithProfiles(plain, userId);
    result.push(summarize(plain, others));
  }
  return result;
}

export async function getConversation(conversationId, userId) {
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) throw new AppError(404, "Conversation not found", true, "Conversation not found");
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const plain = chat.toJSON();
  const others = await participantsWithProfiles(plain, userId);
  return {
    id: plain.id,
    participants: others,
    conversation: Array.isArray(plain.conversation) ? plain.conversation : [],
    updatedAt: plain.updatedAt,
  };
}

export async function startConversation(userId, otherUserId) {
  if (!otherUserId || Number(otherUserId) === Number(userId)) {
    throw new AppError(422, "Invalid participant", true, "Invalid participant");
  }
  const other = await db.User.findByPk(otherUserId);
  if (!other) throw new AppError(404, "User not found", true, "User not found");
  let chat = await db.Chat.findOne({
    where: {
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

export async function sendMessage(conversationId, userId, body) {
  const text = String(body || "").trim();
  if (!text) {
    throw new AppError(422, "Message body is required", true, "Message body is required");
  }
  if (text.length > 1000) {
    throw new AppError(
      422,
      "Messages are limited to 1000 characters",
      true,
      "Messages are limited to 1000 characters",
    );
  }
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) throw new AppError(404, "Conversation not found", true, "Conversation not found");
  if (!isParticipant(chat, userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }

  const message = {
    id: uuidv4(),
    body: text,
    type: "text",
    timestamp: Date.now().toString(),
    senderId: userId,
    conId: chat.id,
    stored: true,
    seen: false,
    delivered: true,
  };
  const conversation = Array.isArray(chat.conversation) ? chat.conversation : [];
  await chat.update({ conversation: [...conversation, message] });
  return message;
}

export async function markSeen(conversationId, userId) {
  const chat = await db.Chat.findOne({ where: { id: conversationId } });
  if (!chat) throw new AppError(404, "Conversation not found", true, "Conversation not found");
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
  sendMessage,
  markSeen,
};

export default chatService;
