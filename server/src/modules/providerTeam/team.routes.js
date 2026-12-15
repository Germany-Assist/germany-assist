import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import teamController from "./team.controller.js";
import {
  acceptTeamInviteValidators,
  createTeamInviteValidators,
  registerTeamMemberValidators,
  updateTeamMemberAccessValidators,
} from "./team.validators.js";

const teamRouter = Router();

// Public invitation join flow.
teamRouter.get("/join/:token", teamController.resolveJoinInvite);
teamRouter.post(
  "/join/:token/register",
  registerTeamMemberValidators,
  validateExpress,
  teamController.registerJoinInvite,
);

// Authenticated access summary and invite acceptance.
teamRouter.get("/access", jwtUtils.authenticateJwt, teamController.getAccess);
teamRouter.post(
  "/accept",
  jwtUtils.authenticateJwt,
  acceptTeamInviteValidators,
  validateExpress,
  teamController.acceptInvite,
);

// Owner team management. Server-side checks enforce root + organisation.
teamRouter.get("/", jwtUtils.authenticateJwt, teamController.getTeam);
teamRouter.post(
  "/invites",
  jwtUtils.authenticateJwt,
  createTeamInviteValidators,
  validateExpress,
  teamController.createInvite,
);
teamRouter.post(
  "/invites/:id/resend",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  teamController.resendInvite,
);
teamRouter.post(
  "/invites/:id/regenerate",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  teamController.resendInvite,
);
teamRouter.delete(
  "/invites/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  teamController.revokeInvite,
);
teamRouter.patch(
  "/members/:id/access",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  updateTeamMemberAccessValidators,
  validateExpress,
  teamController.updateMemberAccess,
);
teamRouter.delete(
  "/members/:id",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  teamController.removeMember,
);

export default teamRouter;
