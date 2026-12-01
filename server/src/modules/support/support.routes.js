import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import supportController from "./support.controller.js";
import { createReportValidator } from "./support.validator.js";

const supportRouter = Router();

supportRouter.post(
  "/",
  jwtUtils.authenticateJwt,
  createReportValidator,
  validateExpress,
  supportController.createReport,
);

export default supportRouter;
