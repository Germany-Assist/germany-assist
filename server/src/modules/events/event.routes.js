import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import { multerEventThumbnailUpload } from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import eventController from "./event.controller.js";
import {
  createEventValidator,
  updateEventValidator,
  eventStatusValidator,
  listEventsQueryValidator,
} from "./event.validator.js";
import { eventRegistrationRateLimit } from "./event.rateLimits.js";

const eventRouter = Router();

const uploadThumbnailImage = multerEventThumbnailUpload.single("image");

/* Public */
eventRouter.get("/", eventController.listPublic);
eventRouter.post(
  "/:id/register",
  jwtUtils.optionalAuthenticateJwt,
  eventRegistrationRateLimit,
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
/* Authenticated join link for confirmed registrants (never public) */
eventRouter.get(
  "/:id/join",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.joinEvent,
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
  listEventsQueryValidator,
  validateExpress,
  eventController.adminList,
);
/* Bulk registration export across all events (admin only) */
eventRouter.get(
  "/admin/registrations/export",
  jwtUtils.authenticateJwt,
  eventController.adminExportAllRegistrations,
);
/* Sidebar badge count: recordings pending admin escalation (admin only).
 * Registered before /admin/:id so the literal segment is not parsed as an id. */
eventRouter.get(
  "/admin/recordings-pending-count",
  jwtUtils.authenticateJwt,
  eventController.adminRecordingsPendingCount,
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
/* Manual "Send reminder" for a missing recording (admin only) */
eventRouter.post(
  "/admin/:id/recording-reminder",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  eventController.adminSendRecordingReminder,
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
  listEventsQueryValidator,
  validateExpress,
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
