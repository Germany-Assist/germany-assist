import { Router } from "express";
import postController from "./post.controller.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import commentRouter from "../comment/comment.routes.js";
import {
  createPostValidator,
  pinPostValidator,
} from "./post.validator.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import multerUpload from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
const postRouter = Router();

postRouter.use("/comment", commentRouter);

postRouter.post(
  "/createNewPost",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  multerUpload.fields([{ name: "attachments", maxCount: 12 }]),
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
