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

/* Providers — read-only view of published platform events */
eventRouter.get(
  "/provider/mine",
  jwtUtils.authenticateJwt,
  eventController.listForProvider,
);
eventRouter.get(
  "/provider/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.getForProvider,
);

/* Public single event (keep last so /admin/* and /provider/* are not swallowed) */
eventRouter.get(
  "/:id",
  idHashedParamValidator,
  validateExpress,
  eventController.getPublic,
);

export default eventRouter;
