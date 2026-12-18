import serviceProviderRouter from "../modules/serviceProvider/serviceProvider.routes.js";
import categoryRouter from "../modules/category/category.routes.js";
import reviewRouter from "../modules/review/review.routes.js";
import serviceRouter from "../modules/service/service.routes.js";
import userRouter from "../modules/user/user.routes.js";
import permissionRouter from "../modules/permission/permissions.routes.js";
import ordersRouter from "../modules/order/orders.routes.js";
import postRouter from "../modules/post/post.routes.js";
import authRouter from "../modules/auth/auth.routes.js";
import metaRouter from "../modules/meta/meta.routes.js";
import { Router } from "express";
import dashboardRouter from "../modules/dashboard/dashboard.routes.js";
import disputeRouter from "../modules/disputes/dispute.routes.js";
import verificationRequestRouter from "../modules/verificationRequests/verificationRequest.routes.js";
import notificationRouter from "../modules/notification/notification.routes.js";
import eventRouter from "../modules/events/event.routes.js";
import teamRouter from "../modules/providerTeam/team.routes.js";
import payoutRouter from "../modules/payouts/payout.routes.js";
import settingsRouter from "../modules/providerSettings/providerSetting.routes.js";
import chatRouter from "../modules/chat/chat.routes.js";
import supportRouter from "../modules/support/support.routes.js";
import analyticsRouter from "../modules/analytics/analytics.routes.js";
import mediaRouter from "../modules/media/media.routes.js";
import docsRouter from "../modules/docs/docs.routes.js";
import changelogRouter from "../modules/changelog/changelog.routes.js";
import {
  userAccountDeletionRouter,
  adminAccountDeletionRouter,
} from "../modules/accountDeletion/accountDeletion.routes.js";
import providerTypeRequestRouter from "../modules/providerTypeRequests/providerTypeRequest.routes.js";
import affiliatesRouter from "../modules/affiliates/affiliates.routes.js";
import {
  adminEmployerInvitesRouter,
  adminHiringRouter,
  publicEmployerInvitesRouter,
  employerPortalRouter,
  clientEmployerRouter,
} from "../modules/employer/employer.routes.js";
import safetyRouter from "../modules/safety/safety.routes.js";

const apiRouter = Router();
apiRouter
  .use("/user", userRouter)
  .use("/category", categoryRouter)
  .use("/serviceProvider", serviceProviderRouter)
  .use("/review", reviewRouter)
  .use("/service", serviceRouter)
  .use("/permission", permissionRouter)
  .use("/order", ordersRouter)
  .use("/post", postRouter)
  .use("/auth", authRouter)
  .use("/meta", metaRouter)
  .use("/dashboard", dashboardRouter)
  .use("/dispute", disputeRouter)
  .use("/requests", verificationRequestRouter)
  .use("/verification-requests", verificationRequestRouter)
  .use("/notification", notificationRouter)
  .use("/events", eventRouter)
  .use("/team", teamRouter)
  .use("/payouts", payoutRouter)
  .use("/settings", settingsRouter)
  .use("/chat", chatRouter)
  .use("/analytics", analyticsRouter)
  .use("/reports", supportRouter)
  .use("/media", mediaRouter)
  .use("/docs", docsRouter)
  .use("/changelog", changelogRouter)
  .use("/user/account-deletion", userAccountDeletionRouter)
  .use("/admin/account-deletions", adminAccountDeletionRouter)
  .use("/provider-type-requests", providerTypeRequestRouter)
  .use("/affiliates", affiliatesRouter)
  // Employer portal (ADR 0015): admin invites, public token-gated signup,
  // the employer portal and the candidate-side endpoints.
  .use("/admin/employer-invites", adminEmployerInvitesRouter)
  // Admin hiring marketplace oversight (ADR 0017).
  .use("/admin/hiring", adminHiringRouter)
  // Trust & Safety admin panel API (ADR 0013).
  .use("/admin/safety", safetyRouter)
  .use("/employer-invites", publicEmployerInvitesRouter)
  .use("/employer", employerPortalRouter)
  .use("/client", clientEmployerRouter);

export default apiRouter;
