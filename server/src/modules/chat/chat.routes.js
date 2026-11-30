import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import chatController from "./chat.controller.js";

const chatRouter = Router();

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
  chatController.send,
);
chatRouter.post(
  "/conversations/:conversationId/seen",
  jwtUtils.authenticateJwt,
  chatController.seen,
);

export default chatRouter;
