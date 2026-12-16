import { sequelize } from "../../configs/database.js";
import commentServices from "./comment.services.js";
import authUtil from "../../utils/authorize.util.js";

const COMMENT_ROLES = [
  "client",
  "service_provider_root",
  "service_provider_rep",
];
const PROVIDER_ROLES = ["service_provider_rep", "service_provider_root"];

async function authorizeCommentActor(auth, roles = COMMENT_ROLES) {
  const user = await authUtil.checkRoleAndPermission(auth, roles, false);
  return {
    ...auth,
    id: user.id,
    role: user.UserRole.role,
    relatedId: user.UserRole.relatedId,
    relatedType: user.UserRole.relatedType ?? auth.relatedType,
  };
}

async function createNewComment(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const auth = await authorizeCommentActor(req.auth);
    const comment = await commentServices.createNewComment(
      req.body,
      auth,
      t,
      req.files?.attachments || [],
    );
    await t.commit();
    res.status(201).send(comment);
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function getPostComments(req, res, next) {
  try {
    const auth = await authorizeCommentActor(req.auth);
    const comments = await commentServices.getPostComments(
      req.params.postId,
      auth,
    );
    res.send(comments);
  } catch (error) {
    next(error);
  }
}

async function deleteComment(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const auth = await authorizeCommentActor(req.auth, PROVIDER_ROLES);
    await commentServices.deleteComment(req.params.commentId, auth, t);
    await t.commit();
    res.send({ success: true });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function setCommentPinned(req, res, next) {
  try {
    const auth = await authorizeCommentActor(req.auth, PROVIDER_ROLES);
    const comment = await commentServices.setCommentPinned(
      req.params.commentId,
      auth,
      req.body.isPinned,
    );
    res.send({ success: true, isPinned: Boolean(comment.isPinned) });
  } catch (error) {
    next(error);
  }
}

const commentController = {
  createNewComment,
  getPostComments,
  deleteComment,
  setCommentPinned,
};
export default commentController;
