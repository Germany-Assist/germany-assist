import { sequelize } from "../../configs/database.js";
import commentServices from "./comment.services.js";
import authUtil from "../../utils/authorize.util.js";

async function createNewComment(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const comment = await commentServices.createNewComment(
      req.body,
      req.auth,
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
    const comments = await commentServices.getPostComments(
      req.params.postId,
      req.auth,
    );
    res.send(comments);
  } catch (error) {
    next(error);
  }
}

async function deleteComment(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    await commentServices.deleteComment(req.params.commentId, req.auth, t);
    await t.commit();
    res.send({ success: true });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function setCommentPinned(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    const comment = await commentServices.setCommentPinned(
      req.params.commentId,
      req.auth,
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
