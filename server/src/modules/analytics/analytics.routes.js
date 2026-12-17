import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { requireAnalyticsAccess } from "./analytics.middleware.js";
import analyticsRateLimit from "../../middlewares/analyticsRateLimit.js";
import * as ingestion from "./ingestion/ingestion.controller.js";
import * as aggregation from "./aggregation/aggregation.controller.js";
import * as paths from "./paths/paths.controller.js";

const analyticsRouter = Router();

/* ----------------------------- public capture ---------------------------- */

analyticsRouter.get("/config", ingestion.configController);
// Rate-limit before optional auth so unauthenticated floods cannot force
// token verification or user lookups. Optional auth attaches `req.auth.id`
// so signed-in consent rows are linked to the user.
analyticsRouter.post(
  "/consent",
  analyticsRateLimit,
  jwtUtils.optionalAuthenticateJwt,
  ingestion.consentController,
);
analyticsRouter.post(
  "/collect",
  jwtUtils.optionalAuthenticateJwt,
  analyticsRateLimit,
  ingestion.collectController,
);

/* --------------------------- super admin reads --------------------------- */

const admin = [jwtUtils.authenticateJwt, requireAnalyticsAccess];

analyticsRouter.get("/overview", admin, aggregation.overviewController);
analyticsRouter.get("/traffic", admin, aggregation.trafficController);
analyticsRouter.get("/geography", admin, aggregation.geographyController);
analyticsRouter.get("/registrations", admin, aggregation.registrationsController);
analyticsRouter.get("/marketplace", admin, aggregation.marketplaceController);
analyticsRouter.get("/revenue", admin, aggregation.revenueController);
analyticsRouter.get("/retention", admin, aggregation.retentionController);
analyticsRouter.get("/operations", admin, aggregation.operationsController);
analyticsRouter.get("/paths", admin, aggregation.pathsController);
analyticsRouter.get("/alerts", admin, aggregation.alertsController);
analyticsRouter.get("/export", admin, aggregation.exportController);

/* ------------------------- authenticated path sync ----------------------- */

analyticsRouter.get(
  "/paths/progress",
  jwtUtils.authenticateJwt,
  paths.listProgressController,
);
analyticsRouter.put(
  "/paths/progress/:pathId",
  jwtUtils.authenticateJwt,
  paths.saveProgressController,
);
analyticsRouter.delete(
  "/paths/progress/:pathId",
  jwtUtils.authenticateJwt,
  paths.resetProgressController,
);

export default analyticsRouter;
