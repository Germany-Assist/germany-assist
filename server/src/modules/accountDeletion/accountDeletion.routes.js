import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import accountDeletionController from "./accountDeletion.controller.js";
import {
  submitAccountDeletionValidator,
  cancelAccountDeletionValidator,
  reauthCodeValidator,
  adminCancelDeletionValidator,
  adminDeletionNoteValidator,
} from "./accountDeletion.validators.js";
import {
  accountDeletionSubmitRateLimit,
  accountDeletionCancelRateLimit,
  accountDeletionReauthCodeRateLimit,
} from "./accountDeletion.rateLimits.js";

export const userAccountDeletionRouter = Router();

userAccountDeletionRouter.get(
  "/",
  jwtUtils.authenticateJwt,
  accountDeletionController.getCurrent,
);
userAccountDeletionRouter.get(
  "/precheck",
  jwtUtils.authenticateJwt,
  accountDeletionController.precheck,
);
userAccountDeletionRouter.post(
  "/reauth-code",
  jwtUtils.authenticateJwt,
  accountDeletionReauthCodeRateLimit,
  reauthCodeValidator,
  validateExpress,
  accountDeletionController.requestReauthCode,
);
userAccountDeletionRouter.post(
  "/",
  jwtUtils.authenticateJwt,
  accountDeletionSubmitRateLimit,
  submitAccountDeletionValidator,
  validateExpress,
  accountDeletionController.submit,
);
userAccountDeletionRouter.post(
  "/cancel",
  jwtUtils.optionalAuthenticateJwt,
  accountDeletionCancelRateLimit,
  cancelAccountDeletionValidator,
  validateExpress,
  accountDeletionController.cancel,
);

export const adminAccountDeletionRouter = Router();

adminAccountDeletionRouter.get(
  "/",
  jwtUtils.authenticateJwt,
  accountDeletionController.adminList,
);
adminAccountDeletionRouter.get(
  "/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  accountDeletionController.adminGet,
);
adminAccountDeletionRouter.post(
  "/:id/cancel",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  adminCancelDeletionValidator,
  validateExpress,
  accountDeletionController.adminCancel,
);
adminAccountDeletionRouter.post(
  "/:id/note",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  adminDeletionNoteValidator,
  validateExpress,
  accountDeletionController.adminNote,
);

export default {
  userAccountDeletionRouter,
  adminAccountDeletionRouter,
};
