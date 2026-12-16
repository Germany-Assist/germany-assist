import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import multerUpload, {
  multerRecordingUpload,
} from "../../configs/multer.config.js";
import { AppError } from "../../utils/error.class.js";
import {
  recordingUploadRateLimit,
  uploadRateLimit,
} from "../../middlewares/uploadRateLimit.js";
import chatController from "./chat.controller.js";
import chatCallController from "./chatCall.controller.js";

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

const uploadRecordingFile = (req, res, next) => {
  multerRecordingUpload.single("recording")(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError(
          413,
          "The recording is too large",
          true,
          "The recording is too large",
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
  "/conversations/service/:serviceId",
  jwtUtils.authenticateJwt,
  chatController.startForService,
);
chatRouter.post(
  "/conversations/order/:orderId",
  jwtUtils.authenticateJwt,
  chatController.startForOrder,
);
chatRouter.get(
  "/conversations/timeline/:timelineId",
  jwtUtils.authenticateJwt,
  chatController.getForTimeline,
);
chatRouter.post(
  "/conversations/timeline/:timelineId",
  jwtUtils.authenticateJwt,
  chatController.startForTimeline,
);
chatRouter.get(
  "/conversations/:conversationId",
  jwtUtils.authenticateJwt,
  chatController.get,
);
chatRouter.post(
  "/conversations/:conversationId/messages",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadChatFiles,
  chatController.send,
);
chatRouter.post(
  "/conversations/:conversationId/seen",
  jwtUtils.authenticateJwt,
  chatController.seen,
);

/* ----------------------------- Voice calls ----------------------------- */
chatRouter.get(
  "/calls/ice",
  jwtUtils.authenticateJwt,
  chatCallController.ice,
);
chatRouter.get(
  "/admin/calls",
  jwtUtils.authenticateJwt,
  chatCallController.adminList,
);
chatRouter.get(
  "/conversations/:conversationId/calls",
  jwtUtils.authenticateJwt,
  chatCallController.listForConversation,
);
chatRouter.get(
  "/calls/:callId",
  jwtUtils.authenticateJwt,
  chatCallController.get,
);
chatRouter.get(
  "/calls/:callId/recordings",
  jwtUtils.authenticateJwt,
  chatCallController.listRecordings,
);
chatRouter.post(
  "/calls/:callId/recordings",
  jwtUtils.authenticateJwt,
  recordingUploadRateLimit,
  uploadRecordingFile,
  chatCallController.uploadRecording,
);
chatRouter.get(
  "/recordings/:recordingId/url",
  jwtUtils.authenticateJwt,
  chatCallController.recordingUrl,
);
chatRouter.get(
  "/recordings/:recordingId/audio",
  jwtUtils.authenticateJwt,
  chatCallController.recordingAudio,
);

export default chatRouter;
