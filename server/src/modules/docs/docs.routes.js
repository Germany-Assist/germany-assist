import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import docsController from "./docs.controller.js";

const docsRouter = Router();

// Platform documentation is restricted to super admins. The client route is
// filtered too, but the API is the actual access boundary.
docsRouter.get("/readme", jwtUtils.authenticateJwt, docsController.getReadme);

export default docsRouter;
