import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import safetyController from "./safety.controller.js";

/**
 * Trust & Safety admin API (ADR 0013). All endpoints require a valid JWT and
 * an admin/super_admin role (enforced in the controller via
 * authUtil.checkRoleAndPermission).
 */
const safetyRouter = Router();

safetyRouter.use(jwtUtils.authenticateJwt);

safetyRouter.get("/signals", safetyController.listSignals);
safetyRouter.get("/signals/unread-count", safetyController.unreadCount);
safetyRouter.patch("/signals/:id/status", safetyController.updateSignalStatus);

safetyRouter.get("/risk/overview", safetyController.riskOverview);
safetyRouter.get("/risk/providers/:id", safetyController.providerRisk);

safetyRouter.get("/rules", safetyController.listRules);
safetyRouter.patch("/rules/:key", safetyController.updateRule);

export default safetyRouter;
