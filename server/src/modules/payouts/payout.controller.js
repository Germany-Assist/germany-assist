import payoutService from "./payout.services.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export async function summary(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res.status(200).json(await payoutService.getSummary(req.auth.relatedId));
  } catch (error) {
    next(error);
  }
}

export async function transactions(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await payoutService.getTransactions(req.auth.relatedId, req.query),
      );
  } catch (error) {
    next(error);
  }
}

export async function withdrawals(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json({ data: await payoutService.listWithdrawals(req.auth.relatedId) });
  } catch (error) {
    next(error);
  }
}

export async function requestWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const withdrawal = await payoutService.requestWithdrawal(
      req.auth.relatedId,
      req.body,
    );
    res.status(201).json(withdrawal);
  } catch (error) {
    next(error);
  }
}

export async function cancelWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const withdrawal = await payoutService.cancelWithdrawal(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(withdrawal);
  } catch (error) {
    next(error);
  }
}

const payoutController = {
  summary,
  transactions,
  withdrawals,
  requestWithdrawal,
  cancelWithdrawal,
};

export default payoutController;
