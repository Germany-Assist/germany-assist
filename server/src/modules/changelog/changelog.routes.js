import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import changelogController from "./changelog.controller.js";

const changelogRouter = Router();

// The product changelog is shared by admins and super admins. The controller
// enforces the role check; the client route is filtered for the same roles.
changelogRouter.get(
  "/",
  jwtUtils.authenticateJwt,
  changelogController.getChangelog,
);

export default changelogRouter;
