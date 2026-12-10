import express from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import verificationRequestController from "./verificationRequest.controller.js";
import multerUpload from "../../configs/multer.config.js";
const router = express.Router();
//TODO validation
// -------------------- Service Provider --------------------
router.post(
  "/provider",
  multerUpload.fields([
    { name: "verificationImage", maxCount: 10 },
    { name: "verificationDocument", maxCount: 10 },
  ]),
  jwtUtils.authenticateJwt,
  verificationRequestController.createProvider,
);
router.put(
  "/provider",
  multerUpload.fields([
    { name: "verificationImage", maxCount: 10 },
    { name: "verificationDocument", maxCount: 10 },
  ]),
  jwtUtils.authenticateJwt,
  verificationRequestController.updateProvider,
);
router.get(
  "/provider/profile",
  jwtUtils.authenticateJwt,
  verificationRequestController.getAllProvider,
); // List profiles status requests

// -------------------- Client --------------------
router.post(
  "/client",
  multerUpload.fields([
    { name: "verificationImage", maxCount: 4 },
    { name: "verificationDocument", maxCount: 4 },
  ]),
  jwtUtils.authenticateJwt,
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
