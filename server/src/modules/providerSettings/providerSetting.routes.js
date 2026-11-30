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
settingsRouter.post(
  "/provider/2fa/setup",
  jwtUtils.authenticateJwt,
  settingsController.setupTwoFactor,
);
settingsRouter.post(
  "/provider/2fa/enable",
  jwtUtils.authenticateJwt,
  settingsController.enableTwoFactor,
);
settingsRouter.post(
  "/provider/2fa/disable",
  jwtUtils.authenticateJwt,
  settingsController.disableTwoFactor,
);

export default settingsRouter;
