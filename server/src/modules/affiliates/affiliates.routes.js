import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { affiliatePublicRateLimit } from "../../middlewares/authRateLimit.js";
import * as controller from "./affiliates.controller.js";

const affiliatesRouter = Router();

// Public — referral landing (sets the first-touch ga_ref cookie) and invite
// validation for the invite-only signup page. IP rate-limited.
affiliatesRouter.get(
  "/referral/:code",
  affiliatePublicRateLimit,
  controller.referralLanding,
);
affiliatesRouter.get(
  "/invite/:code",
  affiliatePublicRateLimit,
  controller.inviteValidation,
);

// Affiliate portal (role: affiliate).
affiliatesRouter.get(
  "/portal/overview",
  jwtUtils.authenticateJwt,
  controller.portalOverview,
);
affiliatesRouter.get(
  "/portal/commissions",
  jwtUtils.authenticateJwt,
  controller.portalCommissions,
);
affiliatesRouter.get(
  "/portal/referrals",
  jwtUtils.authenticateJwt,
  controller.portalReferrals,
);
affiliatesRouter.get(
  "/portal/payouts",
  jwtUtils.authenticateJwt,
  controller.portalPayouts,
);
affiliatesRouter.put(
  "/portal/payout-method",
  jwtUtils.authenticateJwt,
  controller.portalUpdatePayoutMethod,
);

// Admin oversight (roles: admin, super_admin; super_admin-only actions are
// enforced again in the controller).
affiliatesRouter.get(
  "/admin/affiliates",
  jwtUtils.authenticateJwt,
  controller.adminAffiliates,
);
affiliatesRouter.get(
  "/admin/affiliates/:id",
  jwtUtils.authenticateJwt,
  controller.adminAffiliateDetail,
);
affiliatesRouter.post(
  "/admin/affiliates/:id/status",
  jwtUtils.authenticateJwt,
  controller.adminAffiliateStatus,
);
affiliatesRouter.get(
  "/admin/payout-batches",
  jwtUtils.authenticateJwt,
  controller.adminPayoutBatches,
);
affiliatesRouter.post(
  "/admin/payout-batches/:id/mark-paid",
  jwtUtils.authenticateJwt,
  controller.adminBatchMarkPaid,
);
affiliatesRouter.post(
  "/admin/payout-batches/:id/mark-failed",
  jwtUtils.authenticateJwt,
  controller.adminBatchMarkFailed,
);
affiliatesRouter.get(
  "/admin/invites",
  jwtUtils.authenticateJwt,
  controller.adminInvites,
);
affiliatesRouter.post(
  "/admin/invites",
  jwtUtils.authenticateJwt,
  controller.adminCreateInvite,
);
affiliatesRouter.post(
  "/admin/invites/:id/revoke",
  jwtUtils.authenticateJwt,
  controller.adminRevokeInvite,
);

export default affiliatesRouter;
