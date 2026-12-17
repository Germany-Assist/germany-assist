import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { AppError } from "../../utils/error.class.js";
import supportController from "./support.controller.js";
import {
  createReportValidator,
  updateReportValidator,
} from "./support.validator.js";
import { supportReportRateLimit } from "./support.rateLimits.js";

const supportRouter = Router();

const ADMIN_ROLES = new Set(["admin", "super_admin"]);

const requireAdmin = (req, res, next) => {
  const role = req.auth?.role;
  if (!role) {
    return next(new AppError(401, "Unauthorized", true, "Unauthorized"));
  }
  if (!ADMIN_ROLES.has(role)) {
    return next(new AppError(403, "Improper Role", true, "Improper Role"));
  }
  return next();
};

supportRouter.post(
  "/",
  jwtUtils.authenticateJwt,
  supportReportRateLimit,
  createReportValidator,
  validateExpress,
  supportController.createReport,
);

supportRouter.get("/mine", jwtUtils.authenticateJwt, supportController.listMine);

supportRouter.get(
  "/admin",
  jwtUtils.authenticateJwt,
  requireAdmin,
  supportController.listAdmin,
);

supportRouter.get(
  "/admin/:id",
  jwtUtils.authenticateJwt,
  requireAdmin,
  supportController.getAdmin,
);

supportRouter.patch(
  "/admin/:id",
  jwtUtils.authenticateJwt,
  requireAdmin,
  updateReportValidator,
  validateExpress,
  supportController.updateAdmin,
);

export default supportRouter;
