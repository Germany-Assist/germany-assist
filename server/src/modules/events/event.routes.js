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

/* Provider */
eventRouter.get(
  "/provider/mine",
  jwtUtils.authenticateJwt,
  eventController.listMyEvents,
);
eventRouter.post(
  "/provider",
  jwtUtils.authenticateJwt,
  createEventValidator,
  validateExpress,
  eventController.createEvent,
);
eventRouter.get(
  "/provider/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.getMyEvent,
);
eventRouter.put(
  "/provider/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  updateEventValidator,
  validateExpress,
  eventController.updateEvent,
);
eventRouter.patch(
  "/provider/:id/status",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  eventStatusValidator,
  validateExpress,
  eventController.changeStatus,
);

/* Public single event (keep last so /provider/* is not swallowed) */
eventRouter.get(
  "/:id",
  idHashedParamValidator,
  validateExpress,
  eventController.getPublic,
);

export default eventRouter;
