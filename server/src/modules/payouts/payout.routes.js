import { Router } from "express";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import { idHashedParamValidator } from "../../validators/general.validators.js";
import payoutController from "./payout.controller.js";

const payoutRouter = Router();

payoutRouter.get(
  "/provider/summary",
  jwtUtils.authenticateJwt,
  payoutController.summary,
);
payoutRouter.get(
  "/provider/transactions",
  jwtUtils.authenticateJwt,
  payoutController.transactions,
);
payoutRouter.get(
  "/provider/withdrawals",
  jwtUtils.authenticateJwt,
  payoutController.withdrawals,
);
payoutRouter.post(
  "/provider/withdrawals",
  jwtUtils.authenticateJwt,
  payoutController.requestWithdrawal,
);
payoutRouter.post(
  "/provider/withdrawals/:id/cancel",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  payoutController.cancelWithdrawal,
);

payoutRouter.get(
  "/admin/withdrawals",
  jwtUtils.authenticateJwt,
  payoutController.adminWithdrawals,
);
payoutRouter.patch(
  "/admin/withdrawals/:id/approve",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  payoutController.approveWithdrawal,
);
payoutRouter.patch(
  "/admin/withdrawals/:id/pay",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  payoutController.markWithdrawalPaid,
);
payoutRouter.patch(
  "/admin/withdrawals/:id/reject",
  jwtUtils.authenticateJwt,
  idHashedParamValidator,
  validateExpress,
  payoutController.rejectWithdrawal,
);

export default payoutRouter;
