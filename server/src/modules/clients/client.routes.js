import { Router } from "express";

const clientRouter = Router();

/**
 * The provider client-referral links and client invite funnel were retired.
 * Existing URLs return a truthful 410 instead of reading or writing the
 * legacy client_invites table. That table is kept read-only for a later data
 * cleanup after confirming no historical links are needed.
 */
clientRouter.use((req, res) => {
  res.status(410).json({
    success: false,
    message:
      "Client referral links are no longer available. Provider team invitations are managed from Team.",
  });
});

export default clientRouter;
