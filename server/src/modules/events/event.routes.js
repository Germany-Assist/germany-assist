import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import eventController from "./event.controller.js";
import {
  createEventValidator,
  updateEventValidator,
  eventStatusValidator,
} from "./event.validator.js";

const eventRouter = Router();

/* Public */
eventRouter.get("/", eventController.listPublic);
eventRouter.post(
  "/:id/register",
  jwtUtils.optionalAuthenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.register,
);

/* Admin — the only role allowed to create and manage events */
eventRouter.get(
  "/admin",
  jwtUtils.authenticateJwt,
  eventController.adminList,
);
eventRouter.post(
  "/admin",
  jwtUtils.authenticateJwt,
  createEventValidator,
  validateExpress,
  eventController.adminCreate,
);
eventRouter.get(
  "/admin/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.adminGet,
);
eventRouter.put(
  "/admin/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  updateEventValidator,
  validateExpress,
  eventController.adminUpdate,
);
eventRouter.patch(
  "/admin/:id/status",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  eventStatusValidator,
  validateExpress,
  eventController.adminChangeStatus,
);

/* Providers — publish and manage their own events, plus read platform events */
eventRouter.get(
  "/provider/mine",
  jwtUtils.authenticateJwt,
  eventController.listForProvider,
);
eventRouter.post(
  "/provider",
  jwtUtils.authenticateJwt,
  createEventValidator,
  validateExpress,
  eventController.createForProvider,
);
eventRouter.put(
  "/provider/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  updateEventValidator,
  validateExpress,
  eventController.updateForProvider,
);
eventRouter.patch(
  "/provider/:id/status",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  eventStatusValidator,
  validateExpress,
  eventController.changeProviderEventStatus,
);
eventRouter.get(
  "/provider/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.getForProvider,
);

/* Comments-only interaction for events */
eventRouter.get(
  "/:id/comments",
  idHashedParamValidator,
  validateExpress,
  eventController.listComments,
);
eventRouter.post(
  "/:id/comments",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.createComment,
);
eventRouter.delete(
  "/:id/comments/:commentId",
  jwtUtils.authenticateJwt,
  eventController.deleteComment,
);

/* Public single event (keep last so /admin/* and /provider/* are not swallowed) */
eventRouter.get(
  "/:id",
  idHashedParamValidator,
  validateExpress,
  eventController.getPublic,
);

export default eventRouter;
