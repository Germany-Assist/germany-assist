import { sequelize } from "../../configs/database.js";
import postServices from "./post.service.js";
import authUtil from "../../utils/authorize.util.js";

async function createNewPost(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    await postServices.createNewPost({
      body: req.body,
      auth: req.auth,
      transaction: t,
      files: req.files?.attachments || [],
    });
    await t.commit();
    res.status(201).send({
      success: true,
      message: "Created Post Successfully",
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function setPostPinned(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    const post = await postServices.setPostPinned(
      req.params.postId,
      req.auth.relatedId,
      req.body.isPinned,
    );
    res.send({ success: true, isPinned: Boolean(post.isPinned) });
  } catch (error) {
    next(error);
  }
}

const postController = {
  createNewPost,
  setPostPinned,
};
export default postController;
