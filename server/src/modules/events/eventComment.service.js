import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

/**
 * Events are comments-only: no live chat, no DMs. A single threaded comment
 * stream per event, available to everyone who can see the event.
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

export async function listEventComments(eventId) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    attributes: ["id"],
  });
  if (!event) throw new AppError(404, "Event not found", true, "Event not found");
  const rows = await db.Comment.findAll({
    where: { eventId },
    include: [authorInclude],
    order: [["createdAt", "ASC"]],
  });
  return rows.map(serialize);
}

export async function createEventComment(eventId, auth, body) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    attributes: ["id"],
  });
  if (!event) throw new AppError(404, "Event not found", true, "Event not found");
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
