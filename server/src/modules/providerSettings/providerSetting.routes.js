import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import settingsController from "./providerSetting.controller.js";

const settingsRouter = Router();

settingsRouter.get("/provider", jwtUtils.authenticateJwt, settingsController.get);
settingsRouter.put(
  "/provider",
  jwtUtils.authenticateJwt,
  settingsController.update,
);
settingsRouter.put(
  "/provider/security",
  jwtUtils.authenticateJwt,
  settingsController.updateSecurity,
);

export default settingsRouter;
