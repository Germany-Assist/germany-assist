import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

/**
 * Events are comments-only: no live chat, no DMs. A threaded comment stream is
 * available only while an event is publicly visible: active sessions and
 * completed sessions with a published recording. Cancelled, archived and
 * unrecorded completed sessions are closed to new comments and hidden from the
 * public comment listing.
 */

const authorInclude = {
  model: db.User,
  as: "user",
  attributes: ["id", "firstName", "lastName"],
  required: false,
  include: [
    {
      model: db.Asset,
      as: "profilePicture",
      required: false,
      attributes: ["url", "thumb", "isLocal"],
    },
  ],
};

function serialize(row) {
  const plain = row.toJSON ? row.toJSON() : row;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    body: plain.body,
    createdAt: plain.createdAt,
    parentId: plain.parentId ? hashIdUtil.hashIdEncode(plain.parentId) : null,
    author: plain.user
      ? {
          id: hashIdUtil.hashIdEncode(plain.user.id),
          name: [plain.user.firstName, plain.user.lastName]
            .filter(Boolean)
            .join(" "),
        }
      : null,
  };
}

function isPubliclyCommentable(event) {
  if (!event) return false;
  if (event.status === "active") return true;
  return Boolean(
    event.status === "completed" &&
      event.recordingPublishedAt &&
      event.recordingUrl,
  );
}

async function loadCommentableEvent(eventId, { forCreate = false } = {}) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    attributes: [
      "id",
      "status",
      "recordingPublishedAt",
      "recordingUrl",
    ],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  if (!isPubliclyCommentable(event)) {
    if (forCreate) {
      throw new AppError(
        409,
        "Comments are closed for this event",
        true,
        "Comments are closed for this event",
      );
    }
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return event;
}

export async function listEventComments(
  eventId,
  { page = 1, limit = 20, sort = "oldest" } = {},
) {
  await loadCommentableEvent(eventId);
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const order =
    sort === "newest"
      ? [
          ["createdAt", "DESC"],
          ["id", "DESC"],
        ]
      : [
          ["createdAt", "ASC"],
          ["id", "ASC"],
        ];
  const { rows, count } = await db.Comment.findAndCountAll({
    where: { eventId },
    include: [authorInclude],
    order,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  });
  return {
    data: rows.map(serialize),
    meta: {
      page: safePage,
      limit: safeLimit,
      total: count,
      totalPages: Math.ceil(count / safeLimit) || 1,
    },
  };
}

export async function createEventComment(eventId, auth, body) {
  await loadCommentableEvent(eventId, { forCreate: true });
  const text = String(body?.commentBody || body?.body || "").trim();
  if (text.length < 2) {
    throw new AppError(422, "Comment is too short", true, "Comment too short");
  }
  if (text.length > 500) {
    throw new AppError(422, "Comments are limited to 500 characters", true);
  }
  const parentId = body?.commentId
    ? hashIdUtil.hashIdDecode(body.commentId)
    : null;
  if (parentId) {
    const parent = await db.Comment.findOne({
      where: { id: parentId, eventId },
      attributes: ["id"],
    });
    if (!parent) {
      throw new AppError(
        422,
        "The comment being replied to does not belong to this event",
        true,
      );
    }
  }
  const created = await db.Comment.create({
    userId: auth.id,
    eventId,
    postId: null,
    parentId,
    body: maskContactInfo(text).text,
  });
  const withAuthor = await db.Comment.findByPk(created.id, {
    include: [authorInclude],
  });
  return serialize(withAuthor);
}

export async function deleteEventComment(eventId, commentId, auth) {
  const comment = await db.Comment.findOne({
    where: { id: commentId, eventId },
  });
  if (!comment) {
    throw new AppError(404, "Comment not found", true, "Comment not found");
  }
  const isAuthor = Number(comment.userId) === Number(auth.id);
  const isAdmin = ["admin", "super_admin"].includes(auth.role);
  const isProviderRole = [
    "service_provider_root",
    "service_provider_rep",
  ].includes(auth.role);
  let isEventOwner = false;
  if (isProviderRole) {
    const event = await db.ProviderEvent.findByPk(eventId, {
      attributes: ["id", "serviceProviderId"],
    });
    isEventOwner =
      Boolean(event) &&
      event.serviceProviderId !== null &&
      event.serviceProviderId !== undefined &&
      auth.relatedId !== null &&
      auth.relatedId !== undefined &&
      Number(auth.relatedId) === Number(event.serviceProviderId);
  }
  if (!isAuthor && !isAdmin && !isEventOwner) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  await comment.destroy();
  return { success: true };
}

export const eventCommentService = {
  listEventComments,
  createEventComment,
  deleteEventComment,
};
export default eventCommentService;
