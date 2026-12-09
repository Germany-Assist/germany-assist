import { Op } from "sequelize";
import db from "../../database/index.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";
import commentMappers from "./comment.mapper.js";
import { uploadTimelineMedia } from "../timeline/timeline.media.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const LIVE_ORDER_STATUSES = ["active", "pending_completion", "completed"];

const isProvider = (auth) => PROVIDER_ROLES.includes(auth?.role);

const authorInclude = {
  model: db.User,
  as: "user",
  attributes: ["id", "firstName", "lastName", "email"],
  include: [{ model: db.UserRole, attributes: ["role"] }],
};

const assetInclude = {
  model: db.Asset,
  as: "assets",
  attributes: ["id", "url", "thumb", "key", "mediaType", "name"],
};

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

async function loadComment(commentId, transaction) {
  return db.Comment.findByPk(commentId, {
    include: [authorInclude, assetInclude],
    transaction,
  });
}

async function createNewComment(body, auth, t, files = []) {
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
    body: maskContactInfo(body.commentBody).text,
  };

  const created = await db.Comment.create(data, { transaction: t });

  await uploadTimelineMedia({
    files,
    ownerType: "comment",
    ownerId: created.id,
    userId: auth.id,
    transaction: t,
  });

  const withRelations = await loadComment(created.id, t);
  return commentMappers.sanitizeComment(withRelations);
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
    include: [authorInclude, assetInclude],
    order: [
      ["isPinned", "DESC"],
      ["createdAt", "ASC"],
    ],
  });

  return commentMappers.sanitizeComments(comments);
}

async function findOwnedComment(commentId, serviceProviderId, transaction) {
  return db.Comment.findOne({
    where: { id: commentId },
    include: [
      authorInclude,
      {
        model: db.Post,
        attributes: ["id"],
        required: true,
        include: [
          {
            model: db.Timeline,
            attributes: ["id"],
            required: true,
            include: [
              {
                model: db.Service,
                attributes: ["id"],
                required: true,
                where: { serviceProviderId },
              },
            ],
          },
        ],
      },
    ],
    transaction,
  });
}

async function deleteComment(commentId, auth, t) {
  const decodedId = hashIdUtil.hashIdDecode(commentId);
  if (!decodedId)
    throw new AppError(422, "invalid comment id", true, "invalid comment id");

  const comment = await findOwnedComment(decodedId, auth.relatedId, t);
  if (!comment)
    throw new AppError(403, "permission denied", true, "permission denied");

  const authorRole = comment.user?.UserRole?.role;
  if (authorRole !== "client")
    throw new AppError(
      403,
      "only client comments can be deleted",
      true,
      "only client comments can be deleted",
    );

  const siblings = await db.Comment.findAll({
    where: { postId: comment.postId },
    attributes: ["id", "parentId"],
    transaction: t,
  });
  const doomed = new Set([decodedId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const item of siblings) {
      if (item.parentId && doomed.has(item.parentId) && !doomed.has(item.id)) {
        doomed.add(item.id);
        grew = true;
      }
    }
  }

  const linkedAssets = await db.CommentAsset.findAll({
    where: { commentId: [...doomed] },
    attributes: ["assetId"],
    transaction: t,
  });
  const assetIds = [...new Set(linkedAssets.map((item) => item.assetId))];

  await db.CommentAsset.destroy({
    where: { commentId: [...doomed] },
    transaction: t,
  });
  if (assetIds.length) {
    await db.Asset.destroy({
      where: { id: assetIds },
      transaction: t,
    });
  }

  await db.Comment.destroy({
    where: { id: [...doomed] },
    transaction: t,
  });

  return true;
}

async function setCommentPinned(commentId, auth, isPinned) {
  const decodedId = hashIdUtil.hashIdDecode(commentId);
  if (!decodedId)
    throw new AppError(422, "invalid comment id", true, "invalid comment id");

  const comment = await findOwnedComment(decodedId, auth.relatedId);
  if (!comment)
    throw new AppError(403, "permission denied", true, "permission denied");

  comment.isPinned = Boolean(isPinned);
  await comment.save();
  return comment;
}

const commentServices = {
  createNewComment,
  getPostComments,
  canAccessPost,
  deleteComment,
  setCommentPinned,
};
export default commentServices;
