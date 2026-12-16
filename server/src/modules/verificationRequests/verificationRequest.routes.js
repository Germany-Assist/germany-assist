import express from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import verificationRequestController from "./verificationRequest.controller.js";
import {
  multerVerificationClientUpload,
  multerVerificationProviderUpload,
} from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import authUtil from "../../utils/authorize.util.js";

const router = express.Router();

const requireRoles = (roles) => async (req, res, next) => {
  try {
    await authUtil.checkRoleAndPermission(req.auth, roles);
    next();
  } catch (error) {
    next(error);
  }
};

const providerUploadFields = multerVerificationProviderUpload.fields([
  { name: "verificationImage", maxCount: 10 },
  { name: "verificationDocument", maxCount: 10 },
]);

const clientUploadFields = multerVerificationClientUpload.fields([
  { name: "verificationImage", maxCount: 4 },
  { name: "verificationDocument", maxCount: 4 },
]);

// -------------------- Service Provider --------------------
router.post(
  "/provider",
  jwtUtils.authenticateJwt,
  requireRoles(["service_provider_root", "service_provider_rep"]),
  uploadRateLimit,
  providerUploadFields,
  verificationRequestController.createProvider,
);
router.put(
  "/provider",
  jwtUtils.authenticateJwt,
  requireRoles(["service_provider_root", "service_provider_rep"]),
  uploadRateLimit,
  providerUploadFields,
  verificationRequestController.updateProvider,
);
router.get(
  "/provider/profile",
  jwtUtils.authenticateJwt,
  verificationRequestController.getAllProvider,
); // List profiles status requests
router.get(
  "/provider/meta",
  jwtUtils.authenticateJwt,
  verificationRequestController.getProviderMeta,
); // Credential catalogue and category gates for the upload form

// -------------------- Client --------------------
router.post(
  "/client",
  jwtUtils.authenticateJwt,
  requireRoles(["client"]),
  uploadRateLimit,
  clientUploadFields,
  verificationRequestController.createClient,
);
router.get(
  "/client/profile",
  jwtUtils.authenticateJwt,
  verificationRequestController.getAllClient,
);

// -------------------- Admin --------------------
router.get(
  "/admin",
  jwtUtils.authenticateJwt,
  verificationRequestController.getAllAdmin,
); // List all requests
router.get(
  "/:id/assets/:assetId/download",
  jwtUtils.authenticateJwt,
  verificationRequestController.downloadAsset,
); // Stream one document to an admin or the owning account
router.put(
  "/admin/:id",
  jwtUtils.authenticateJwt,
  verificationRequestController.updateAdmin,
); // Approve/reject

export default router;
