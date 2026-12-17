import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import {
  multerChatAttachmentUpload,
  multerRecordingUpload,
} from "../../configs/multer.config.js";
import {
  recordingUploadRateLimit,
  uploadRateLimit,
} from "../../middlewares/uploadRateLimit.js";
import callIceRateLimit from "../../middlewares/callIceRateLimit.js";
import chatController from "./chat.controller.js";
import chatCallController from "./chatCall.controller.js";
import callService from "./chatCall.services.js";

const chatRouter = Router();

const uploadChatFiles = multerChatAttachmentUpload.array("files", 5);

// Refuse to buffer a recording before checking that the call exists, has
// ended, the caller participated and every participant explicitly consented
// under the current consent version.
const authorizeRecordingUpload = async (req, res, next) => {
  try {
    await callService.assertRecordingUploadAllowed(
      req.params.callId,
      req.auth.id,
    );
    next();
  } catch (error) {
    next(error);
  }
};

const uploadRecordingFile = multerRecordingUpload.single("recording");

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
  callIceRateLimit,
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
chatRouter.post(
  "/calls/:callId/recording-consent",
  jwtUtils.authenticateJwt,
  chatCallController.setRecordingConsent,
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
  authorizeRecordingUpload,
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
