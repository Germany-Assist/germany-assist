import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import multerUpload from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import { AppError } from "../../utils/error.class.js";
import eventController from "./event.controller.js";
import {
  createEventValidator,
  updateEventValidator,
  eventStatusValidator,
} from "./event.validator.js";

const eventRouter = Router();

const uploadThumbnailImage = (req, res, next) => {
  multerUpload.single("image")(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError(
          413,
          "Event image must be 5 MB or smaller",
          true,
          "Event image must be 5 MB or smaller",
        ),
      );
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return next(
        new AppError(
          422,
          "Upload a single image in the image field",
          true,
          "Upload a single image in the image field",
        ),
      );
    }
    return next(error);
  });
};

/* Public */
eventRouter.get("/", eventController.listPublic);
eventRouter.post(
  "/:id/register",
  jwtUtils.optionalAuthenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.register,
);
eventRouter.get(
  "/:id/calendar.ics",
  idHashedParamValidator,
  validateExpress,
  eventController.getCalendar,
);

/* Admin and provider event cover upload */
eventRouter.post(
  "/thumbnail",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadThumbnailImage,
  eventController.uploadThumbnail,
);

/* Client registrations */
eventRouter.get(
  "/client/registrations",
  jwtUtils.authenticateJwt,
  eventController.listClientRegistrations,
);
eventRouter.patch(
  "/client/registrations/:registrationId",
  jwtUtils.authenticateJwt,
  eventController.cancelClientRegistration,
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
eventRouter.get(
  "/admin/:id/registrations",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.adminListRegistrations,
);
eventRouter.get(
  "/admin/:id/registrations/export",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.adminExportRegistrations,
);
eventRouter.patch(
  "/admin/:id/registrations/:registrationId",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.adminUpdateRegistration,
);

/* Providers — publish and manage their own events, plus read platform events */
eventRouter.get(
  "/provider/mine",
  jwtUtils.authenticateJwt,
  eventController.listForProvider,
);
eventRouter.get(
  "/provider/:id/registrations",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.providerListRegistrations,
);
eventRouter.get(
  "/provider/:id/registrations/export",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.providerExportRegistrations,
);
eventRouter.patch(
  "/provider/:id/registrations/:registrationId",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.providerUpdateRegistration,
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
