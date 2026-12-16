import { Router } from "express";
import commentController from "./comment.controller.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import multerUpload from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import {
  commentValidator,
  pinCommentValidator,
  commentIdValidator,
} from "./comment.validator.js";

const commentRouter = Router();

commentRouter.post(
  "/",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  multerUpload.fields([{ name: "attachments", maxCount: 8 }]),
  commentValidator,
  validateExpress,
  commentController.createNewComment,
);
commentRouter.get(
  "/getPostComments/:postId",
  jwtUtils.authenticateJwt,
  commentController.getPostComments,
);
commentRouter.delete(
  "/:commentId",
  jwtUtils.authenticateJwt,
  commentIdValidator,
  validateExpress,
  commentController.deleteComment,
);
commentRouter.put(
  "/:commentId/pin",
  jwtUtils.authenticateJwt,
  pinCommentValidator,
  validateExpress,
  commentController.setCommentPinned,
);

export default commentRouter;
