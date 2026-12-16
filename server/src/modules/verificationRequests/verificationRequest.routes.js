import express from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import verificationRequestController from "./verificationRequest.controller.js";
import multerUpload from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import { AppError } from "../../utils/error.class.js";
const router = express.Router();

const providerUploadFields = multerUpload.fields([
  { name: "verificationImage", maxCount: 10 },
  { name: "verificationDocument", maxCount: 10 },
]);

const uploadProviderFiles = (req, res, next) => {
  providerUploadFields(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError(
          413,
          "Each document must be 5 MB or smaller",
          true,
          "Each document must be 5 MB or smaller",
        ),
      );
    }
    if (
      error.code === "LIMIT_FILE_COUNT" ||
      error.code === "LIMIT_UNEXPECTED_FILE"
    ) {
      return next(
        new AppError(
          422,
          "You can upload at most 10 images and 10 documents",
          true,
          "You can upload at most 10 images and 10 documents",
        ),
      );
    }
    return next(error);
  });
};

// -------------------- Service Provider --------------------
router.post(
  "/provider",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadProviderFiles,
  verificationRequestController.createProvider,
);
router.put(
  "/provider",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadProviderFiles,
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
  uploadRateLimit,
  multerUpload.fields([
    { name: "verificationImage", maxCount: 4 },
    { name: "verificationDocument", maxCount: 4 },
  ]),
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
