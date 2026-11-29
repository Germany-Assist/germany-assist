import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import clientController from "./client.controller.js";

const clientRouter = Router();

/* Provider */
clientRouter.get(
  "/provider/link",
  jwtUtils.authenticateJwt,
  clientController.getLink,
);
clientRouter.post(
  "/provider/link/regenerate",
  jwtUtils.authenticateJwt,
  clientController.regenerateLink,
);
clientRouter.get(
  "/provider/invites",
  jwtUtils.authenticateJwt,
  clientController.listInvites,
);
clientRouter.post(
  "/provider/invites",
  jwtUtils.authenticateJwt,
  clientController.createInvites,
);
clientRouter.post(
  "/provider/invites/:id/regenerate",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  clientController.regenerate,
);
clientRouter.delete(
  "/provider/invites/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  clientController.revoke,
);

/* Client */
clientRouter.post(
  "/accept",
  jwtUtils.authenticateJwt,
  clientController.accept,
);

/* Public */
clientRouter.get("/join/:code", clientController.resolve);

export default clientRouter;
