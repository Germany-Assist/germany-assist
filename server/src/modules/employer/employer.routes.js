import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { affiliatePublicRateLimit, signupRateLimit } from "../../middlewares/authRateLimit.js";
import * as controller from "./employer.controller.js";
import * as adminHiringController from "./adminHiring.controller.js";

// Admin invite management — mounted at /admin/employer-invites (ADR 0015 §5.1).
export const adminEmployerInvitesRouter = Router();
adminEmployerInvitesRouter.use(jwtUtils.authenticateJwt);
adminEmployerInvitesRouter.post("/", controller.adminCreateInvite);
adminEmployerInvitesRouter.get("/", controller.adminListInvites);
adminEmployerInvitesRouter.delete("/:id", controller.adminRevokeInvite);
adminEmployerInvitesRouter.post("/:id/resend", controller.adminResendInvite);

// Admin hiring marketplace oversight — mounted at /admin/hiring (ADR 0017 §5).
// Role gates (admin/super_admin; super_admin-only hire notes) live in the
// controllers, mirroring the adminEmployerInvitesRouter pattern.
export const adminHiringRouter = Router();
adminHiringRouter.use(jwtUtils.authenticateJwt);
adminHiringRouter.get("/overview", adminHiringController.getOverview);
adminHiringRouter.get("/job-posts", adminHiringController.listJobPosts);
adminHiringRouter.get("/job-posts/:id", adminHiringController.getJobPost);
adminHiringRouter.put("/job-posts/:id/moderate", adminHiringController.moderateJobPost);
adminHiringRouter.get("/candidates", adminHiringController.searchCandidates);
adminHiringRouter.get("/candidates/:id", adminHiringController.getCandidate);
adminHiringRouter.get("/introductions", adminHiringController.listIntroductions);
adminHiringRouter.get("/introductions/:id", adminHiringController.getIntroduction);
adminHiringRouter.post("/introductions/:id/notes", adminHiringController.addIntroductionNote);
adminHiringRouter.get("/employers/:id/value-report", adminHiringController.getEmployerValueReport);

// Public, token-gated invite validation + accept — mounted at
// /employer-invites (ADR 0015 §5.2). IP rate-limited; no session required.
export const publicEmployerInvitesRouter = Router();
publicEmployerInvitesRouter.get("/:token", affiliatePublicRateLimit, controller.validateInvite);
publicEmployerInvitesRouter.post("/:token/accept", signupRateLimit, controller.acceptInvite);

// Employer portal — mounted at /employer (ADR 0015 §5.3).
export const employerPortalRouter = Router();
employerPortalRouter.use(jwtUtils.authenticateJwt);
employerPortalRouter.get("/overview", controller.getOverview);
employerPortalRouter.get("/profile", controller.getProfile);
employerPortalRouter.put("/profile", controller.updateProfile);
employerPortalRouter.get("/job-posts", controller.listJobPosts);
employerPortalRouter.post("/job-posts", controller.createJobPost);
employerPortalRouter.get("/job-posts/:id", controller.getJobPost);
employerPortalRouter.put("/job-posts/:id", controller.updateJobPost);
employerPortalRouter.delete("/job-posts/:id", controller.deleteJobPost);
employerPortalRouter.get("/candidates", controller.searchCandidates);
employerPortalRouter.get("/candidates/:id", controller.getCandidate);
employerPortalRouter.get("/introductions", controller.listIntroductions);
employerPortalRouter.post("/introductions", controller.createIntroduction);
employerPortalRouter.put("/introductions/:id", controller.updateIntroduction);
employerPortalRouter.get("/team", controller.listTeam);
employerPortalRouter.post("/team/invite", controller.inviteTeamMember);
employerPortalRouter.delete("/team/:userId", controller.revokeTeamMember);

// Candidate side — mounted at /client (ADR 0015 §5.4).
export const clientEmployerRouter = Router();
clientEmployerRouter.use(jwtUtils.authenticateJwt);
clientEmployerRouter.put("/profile/open-to-work", controller.setOpenToWork);
clientEmployerRouter.get("/opportunity-requests", controller.listOpportunityRequests);
clientEmployerRouter.post("/opportunity-requests/:id/accept", controller.acceptOpportunityRequest);
clientEmployerRouter.post("/opportunity-requests/:id/decline", controller.declineOpportunityRequest);
