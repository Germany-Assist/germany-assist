import payoutService from "./payout.services.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export async function summary(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(
      req.auth,
      PROVIDER_ROLES,
      true,
      "financial",
      "access",
    );
    res.status(200).json(await payoutService.getSummary(req.auth.relatedId));
  } catch (error) {
    next(error);
  }
}

export async function transactions(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(
      req.auth,
      PROVIDER_ROLES,
      true,
      "financial",
      "access",
    );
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
    await authUtil.checkRoleAndPermission(
      req.auth,
      PROVIDER_ROLES,
      true,
      "financial",
      "access",
    );
    res
      .status(200)
      .json(
        await payoutService.listWithdrawals(req.auth.relatedId, req.query),
      );
  } catch (error) {
    next(error);
  }
}

export async function requestWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
    ]);
    const withdrawal = await payoutService.requestWithdrawal(
      req.auth.relatedId,
      req.body,
      { userId: req.auth.id },
    );
    res.status(201).json(withdrawal);
  } catch (error) {
    next(error);
  }
}

export async function cancelWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
    ]);
    const withdrawal = await payoutService.cancelWithdrawal(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(withdrawal);
  } catch (error) {
    next(error);
  }
}

const ADMIN_ROLES = ["admin", "super_admin"];

export async function adminWithdrawals(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await payoutService.adminListWithdrawals(req.query));
  } catch (error) {
    next(error);
  }
}

export async function approveWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(
      await payoutService.approveWithdrawal(
        hashIdUtil.hashIdDecode(req.params.id),
        req.body || {},
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function markWithdrawalPaid(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(
      await payoutService.markWithdrawalPaid(
        hashIdUtil.hashIdDecode(req.params.id),
        req.body || {},
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function rejectWithdrawal(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(
      await payoutService.rejectWithdrawal(
        hashIdUtil.hashIdDecode(req.params.id),
        req.body || {},
      ),
    );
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
  adminWithdrawals,
  approveWithdrawal,
  markWithdrawalPaid,
  rejectWithdrawal,
};

export default payoutController;
