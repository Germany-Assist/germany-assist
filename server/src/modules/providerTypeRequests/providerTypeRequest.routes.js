import express from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import { multerProviderTypeRequestUpload } from "../../configs/multer.config.js";
import authUtil from "../../utils/authorize.util.js";
import providerTypeRequestController from "./providerTypeRequest.controller.js";
import {
  submitTypeRequestValidator,
  rejectTypeRequestValidator,
} from "./providerTypeRequest.validators.js";

const router = express.Router();

const requireRoles = (roles) => async (req, res, next) => {
  try {
    await authUtil.checkRoleAndPermission(req.auth, roles);
    next();
  } catch (error) {
    next(error);
  }
};

// -------------------- Service provider --------------------
// Only the organisation root submits; representatives can read the status.
router.post(
  "/request",
  jwtUtils.authenticateJwt,
  requireRoles(["service_provider_root"]),
  uploadRateLimit,
  multerProviderTypeRequestUpload.array("documents", 5),
  submitTypeRequestValidator,
  validateExpress,
  providerTypeRequestController.submit,
);
router.get(
  "/my-request",
  jwtUtils.authenticateJwt,
  requireRoles(["service_provider_root", "service_provider_rep"]),
  providerTypeRequestController.getMyRequest,
);

// Streams one supporting document to an admin or the owning provider.
router.get(
  "/request/:id/documents/:assetId/download",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  providerTypeRequestController.downloadDocument,
);

// -------------------- Admin --------------------
router.get(
  "/admin/list",
  jwtUtils.authenticateJwt,
  requireRoles(["admin", "super_admin"]),
  providerTypeRequestController.adminList,
);
router.post(
  "/admin/:id/approve",
  jwtUtils.authenticateJwt,
  requireRoles(["admin", "super_admin"]),
  idHashedParamValidator,
  validateExpress,
  providerTypeRequestController.approve,
);
router.post(
  "/admin/:id/reject",
  jwtUtils.authenticateJwt,
  requireRoles(["admin", "super_admin"]),
  idHashedParamValidator,
  rejectTypeRequestValidator,
  validateExpress,
  providerTypeRequestController.reject,
);

export default router;
