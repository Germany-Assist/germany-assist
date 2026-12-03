import { Op } from "sequelize";
import db from "../../database/index.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";
import commentMappers from "./comment.mapper.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const LIVE_ORDER_STATUSES = ["active", "pending_completion", "completed"];

const isProvider = (auth) => PROVIDER_ROLES.includes(auth?.role);

/**
 * A post is readable by:
 *  - any representative of the provider that owns the timeline service, and
 *  - a client with a live order on that timeline.
 *
 * Providers need this path to reply to member comments from the portal.
 */
async function canAccessPost(auth, postId) {
  if (!auth?.id || !postId) return null;

  const timelineInclude = {
    model: db.Timeline,
    attributes: [],
    required: true,
    where: { isArchived: { [Op.ne]: true } },
    include: [],
  };

  if (isProvider(auth)) {
    timelineInclude.include.push({
      model: db.Service,
      attributes: [],
      required: true,
      where: { serviceProviderId: auth.relatedId },
    });
  } else {
    timelineInclude.include.push({
      model: db.Order,
      as: "orders",
      attributes: [],
      required: true,
      where: {
        userId: auth.id,
        status: { [Op.or]: LIVE_ORDER_STATUSES },
      },
    });
  }

  return db.Post.findOne({
    where: { id: postId },
    attributes: ["id"],
    include: [timelineInclude],
  });
}

async function createNewComment(body, auth, t) {
  const postId = hashIdUtil.hashIdDecode(body.postId);
  if (!postId) throw new AppError(422, "invalid post id", true, "invalid post id");

  const parentId = body.commentId
    ? hashIdUtil.hashIdDecode(body.commentId)
    : null;

  const able = await canAccessPost(auth, postId);
  if (!able)
    throw new AppError(403, "permission denied", true, "permission denied");

  if (parentId) {
    const parent = await db.Comment.findOne({
      where: { id: parentId, postId },
      attributes: ["id"],
      transaction: t,
    });
    if (!parent)
      throw new AppError(
        422,
        "the comment being replied to does not belong to this post",
        true,
        "the comment being replied to does not belong to this post",
      );
  }

  const data = {
    userId: auth.id,
    parentId: parentId || null,
    postId,
    body: body.commentBody,
  };

  const created = await db.Comment.create(data, { transaction: t });
  const withUser = await db.Comment.findByPk(created.id, {
    include: [
      {
        model: db.User,
        as: "user",
        attributes: ["id", "firstName", "lastName", "email"],
      },
    ],
    transaction: t,
  });

  return commentMappers.sanitizeComments([withUser])[0];
}

async function getPostComments(postId, auth) {
  const unHashedPostId = hashIdUtil.hashIdDecode(postId);
  if (!unHashedPostId)
    throw new AppError(422, "invalid post id", true, "invalid post id");

  const able = await canAccessPost(auth, unHashedPostId);
  if (!able)
    throw new AppError(403, "permission denied", true, "permission denied");

  const comments = await db.Comment.findAll({
    where: { postId: unHashedPostId },
    include: [
      {
        model: db.User,
        as: "user",
        attributes: ["id", "firstName", "lastName", "email"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  return commentMappers.sanitizeComments(comments);
}

const commentServices = {
  createNewComment,
  getPostComments,
  canAccessPost,
};
export default commentServices;
