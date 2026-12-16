import express from "express";
import disputeController from "./dispute.controllers.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import multerUpload from "../../configs/multer.config.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import { AppError } from "../../utils/error.class.js";
import {
  openDisputeValidator,
  providerResponseValidator,
  clientResponseValidator,
  resolveDisputeValidator,
} from "./dispute.validation.js";

const router = express.Router();

const uploadDisputeFiles = (req, res, next) => {
  multerUpload.array("files", 5)(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError(
          413,
          "Each attachment must be 10 MB or smaller",
          true,
          "Each attachment must be 10 MB or smaller",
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
          "A submission can include at most 5 files",
          true,
          "A submission can include at most 5 files",
        ),
      );
    }
    return next(error);
  });
};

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
