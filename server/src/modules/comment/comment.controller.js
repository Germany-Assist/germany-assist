import { sequelize } from "../../configs/database.js";
import commentServices from "./comment.services.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";

async function createNewComment(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const comment = await commentServices.createNewComment(
      req.body,
      req.auth,
      t,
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
const commentController = {
  createNewComment,
  getPostComments,
};
export default commentController;
