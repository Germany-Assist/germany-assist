import express from "express";
import serviceController from "./service.controller.js";
import jwt from "../../middlewares/jwt.middleware.js";
import {
  idHashedBodyValidator,
  idHashedParamValidator,
} from "../../validators/general.validators.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import {
  createServiceValidator,
  pauseResumeServiceValidator,
  updateServiceValidator,
} from "./services.validators.js";
import timelineRouter from "../timeline/timeline.routes.js";
import variantRouter from "../variant/variant.routes.js";
import { multerServiceUpload } from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import authUtils from "../../utils/authorize.util.js";
import db from "../../database/index.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";
import { SERVICES_STATUS } from "../../configs/constants.js";

const serviceRouter = express.Router();

const SERVICE_PROVIDER_ROLES = [
  "service_provider_root",
  "service_provider_rep",
];
const EDITABLE_SERVICE_STATUSES = [
  SERVICES_STATUS.draft,
  SERVICES_STATUS.rejected,
  SERVICES_STATUS.approved,
];

async function assertCanCreateService(req, res, next) {
  try {
    await authUtils.checkRoleAndPermission(
      req.auth,
      SERVICE_PROVIDER_ROLES,
      true,
      "service",
      "create",
    );
    next();
  } catch (error) {
    next(error);
  }
}

// Runs before multer so an authenticated provider cannot make the server
// buffer uploads for a service owned by another provider (or a locked one).
async function assertCanUpdateService(req, res, next) {
  try {
    await authUtils.checkRoleAndPermission(
      req.auth,
      SERVICE_PROVIDER_ROLES,
      true,
      "service",
      "update",
    );
    const serviceId = hashIdUtil.hashIdDecode(req.params.id);
    if (!serviceId) {
      throw new AppError(422, "Service ID is invalid", true, "invalid id");
    }
    const service = await db.Service.findOne({
      where: { id: serviceId, serviceProviderId: req.auth.relatedId },
      attributes: ["id", "status"],
    });
    if (!service) {
      throw new AppError(400, "Service not found", false, "Service not found");
    }
    if (!EDITABLE_SERVICE_STATUSES.includes(service.status)) {
      throw new AppError(
        400,
        "service is not editable",
        false,
        "service is not editable",
      );
    }
    next();
  } catch (error) {
    next(error);
  }
}

serviceRouter.use("/timeline", timelineRouter);
serviceRouter.use("/variant", variantRouter);

/* ---------------- Public Routes ---------------- */
// Get all services that are approved & published
serviceRouter.get("/", serviceController.getAllServices);
/* ---------------- Provider Routes ---------------- */
// Create a new service
serviceRouter.post(
  "/provider",
  jwt.authenticateJwt,
  assertCanCreateService,
  uploadRateLimit,
  multerServiceUpload.array("images", 7),
  createServiceValidator,
  validateExpress,
  serviceController.createService,
);
// get the provider his services no matter what the state
serviceRouter.get(
  "/provider/services",
  jwt.authenticateJwt,
  serviceController.getAllServicesSP,
);
// Get a specific service no matter the state
serviceRouter.get(
  "/provider/services/:id",
  jwt.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  serviceController.getServiceProfileForAdminAndSP,
);
//Mark as to do after finalization of onetimes and timelines
// Update a service (allowed fields only)
serviceRouter.put(
  "/provider/services/patch/:id",
  jwt.authenticateJwt,
  idHashedBodyValidator,
  updateServiceValidator,
  validateExpress,
  serviceController.updateService,
);
// update the full service as long as its a draft
serviceRouter.put(
  "/provider/services/update/:id",
  jwt.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  assertCanUpdateService,
  uploadRateLimit,
  multerServiceUpload.array("images", 7),
  createServiceValidator,
  validateExpress,
  serviceController.updateService,
);

// Pause or resume a service
serviceRouter.put(
  "/provider/services/:id/status",
  pauseResumeServiceValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.pauseResumeService,
);
// request approval on a service
serviceRouter.put(
  "/provider/services/:id/requestApproval",
  idHashedParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.requestApproval,
);
/* ---------------- Admin Routes ---------------- */
// Get all services (any status, any provider)
serviceRouter.get(
  "/admin/services",
  jwt.authenticateJwt,
  serviceController.getAllServicesAdmin,
);
serviceRouter.get(
  "/admin/services/:id",
  idHashedParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.getServiceProfileForAdminAndSP,
);
// Restore a deleted service
serviceRouter.post(
  "/admin/services/:id/restore",
  jwt.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  serviceController.restoreService,
);
//approve and reject
serviceRouter.put(
  "/admin/services/status/:id",
  idHashedParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.alterServiceStatus,
);

/*------------------- Client Routes ----------------*/
// add to favorite
serviceRouter.put(
  "/client/favorite/:id",
  idHashedParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.addToFavorite,
);
//remove from favorite
serviceRouter.delete(
  "/client/favorite/:id",
  idHashedParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceController.removeFromFavorite,
);
serviceRouter.get(
  "/client/services",
  jwt.authenticateJwt,
  serviceController.getClientServices,
);
/* ---------------- Dynamic Routes ----------------
 * Keep the catch-all ":id" route last: otherwise "/provider/...",
 * "/admin/..." and "/client/..." are swallowed by it and fail the
 * hash-id validator.
 */
serviceRouter.get(
  "/:id",
  idHashedParamValidator,
  validateExpress,
  serviceController.getServiceProfile,
);
export default serviceRouter;
