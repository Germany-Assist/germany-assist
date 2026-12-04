import express from "express";
import disputeController from "./dispute.controllers.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import multerUpload from "../../configs/multer.config.js";
import { AppError } from "../../utils/error.class.js";
import {
  openDisputeValidator,
  providerResponseValidator,
  resolveDisputeValidator,
} from "./dispute.validation.js";

const router = express.Router();

const uploadResponseFiles = (req, res, next) => {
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
          "A response can include at most 5 files",
          true,
          "A response can include at most 5 files",
        ),
      );
    }
    return next(error);
  });
};

// TODO Validation should be for creation as enum for the reason
const openDisputeHandlers = [
  openDisputeValidator,
  validateExpress,
  jwtUtils.authenticateJwt,
  disputeController.openDispute,
];
// Kept for backwards compatibility with older clients.
router.post("/", ...openDisputeHandlers);
router.post("/create", ...openDisputeHandlers);

router.post(
  "/provider/response/:id",
  jwtUtils.authenticateJwt,
  uploadResponseFiles,
  providerResponseValidator,
  validateExpress,
  disputeController.providerResponse,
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
