import { Router } from "express";
import postController from "./post.controller.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import commentRouter from "../comment/comment.routes.js";
import {
  createPostValidator,
  pinPostValidator,
} from "./post.validator.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { multerPostAttachmentUpload } from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import authUtil from "../../utils/authorize.util.js";
const postRouter = Router();

const requirePostCreatorRole = async (req, res, next) => {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    next();
  } catch (error) {
    next(error);
  }
};

postRouter.use("/comment", commentRouter);

postRouter.post(
  "/createNewPost",
  jwtUtils.authenticateJwt,
  requirePostCreatorRole,
  uploadRateLimit,
  multerPostAttachmentUpload.fields([
    { name: "attachments", maxCount: 11 },
  ]),
  createPostValidator,
  validateExpress,
  postController.createNewPost,
);

postRouter.put(
  "/:postId/pin",
  jwtUtils.authenticateJwt,
  pinPostValidator,
  validateExpress,
  postController.setPostPinned,
);

export default postRouter;
