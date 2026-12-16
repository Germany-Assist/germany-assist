import express from "express";
import disputeController from "./dispute.controllers.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { multerDisputeAttachmentUpload } from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import {
  openDisputeValidator,
  providerResponseValidator,
  clientResponseValidator,
  resolveDisputeValidator,
} from "./dispute.validation.js";

const router = express.Router();

const uploadDisputeFiles = multerDisputeAttachmentUpload.array("files", 5);

// Kept for backwards compatibility with older clients.
router.post(
  "/",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadDisputeFiles,
  openDisputeValidator,
  validateExpress,
  disputeController.openDispute,
);
router.post(
  "/create",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadDisputeFiles,
  openDisputeValidator,
  validateExpress,
  disputeController.openDispute,
);

router.post(
  "/provider/response/:id",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadDisputeFiles,
  providerResponseValidator,
  validateExpress,
  disputeController.providerResponse,
);

router.post(
  "/:id/client-response",
  jwtUtils.authenticateJwt,
  uploadRateLimit,
  uploadDisputeFiles,
  clientResponseValidator,
  validateExpress,
  disputeController.clientResponse,
);

router.get("/", jwtUtils.authenticateJwt, disputeController.listDisputes);

router.patch(
  "/:id/in-review",
  jwtUtils.authenticateJwt,
  disputeController.markInReview,
);

router.patch(
  "/:id/resolve",
  resolveDisputeValidator,
  validateExpress,
  jwtUtils.authenticateJwt,
  disputeController.resolveDispute,
);
router.patch(
  "/:id/cancel",
  jwtUtils.authenticateJwt,
  disputeController.cancelDispute,
);
export default router;
