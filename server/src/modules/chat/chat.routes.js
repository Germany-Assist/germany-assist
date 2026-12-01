import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import multerUpload from "../../configs/multer.config.js";
import { AppError } from "../../utils/error.class.js";
import chatController from "./chat.controller.js";

const chatRouter = Router();

const uploadChatFiles = (req, res, next) => {
  multerUpload.array("files", 5)(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError(
          413,
          "Each attachment must be 10 MB or smaller",
          true,
          "Each attachment must be 10 MB or smaller",
        ),
      );
    }
    if (
      error.code === "LIMIT_FILE_COUNT" ||
      error.code === "LIMIT_UNEXPECTED_FILE"
    ) {
      return next(
        new AppError(
          422,
          "A message can include at most 5 files",
          true,
          "A message can include at most 5 files",
        ),
      );
    }
    return next(error);
  });
};

chatRouter.get("/conversations", jwtUtils.authenticateJwt, chatController.list);
chatRouter.post("/conversations", jwtUtils.authenticateJwt, chatController.start);
chatRouter.post(
  "/conversations/provider/:providerId",
  jwtUtils.authenticateJwt,
  chatController.startWithProvider,
);
chatRouter.post(
  "/conversations/order/:orderId",
  jwtUtils.authenticateJwt,
  chatController.startForOrder,
);
chatRouter.get(
  "/conversations/:conversationId",
  jwtUtils.authenticateJwt,
  chatController.get,
);
chatRouter.post(
  "/conversations/:conversationId/messages",
  jwtUtils.authenticateJwt,
  uploadChatFiles,
  chatController.send,
);
chatRouter.post(
  "/conversations/:conversationId/seen",
  jwtUtils.authenticateJwt,
  chatController.seen,
);

export default chatRouter;
