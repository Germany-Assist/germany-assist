import authUtil from "../../utils/authorize.util.js";
import accountDeletionService from "./accountDeletion.service.js";
import { ADMIN_ROLES } from "./accountDeletion.constants.js";

const SELF_ROLES = [
  "client",
  "service_provider_root",
  "service_provider_rep",
  "admin",
  "super_admin",
];

function respondWithSelfError(res, next, error) {
  if (Array.isArray(error?.blockers)) {
    return res.status(error.httpCode || 409).json({
      success: false,
      message: error.publicMessage || error.message,
      blockers: error.blockers,
    });
  }
  if (error?.code) {
    return res.status(error.httpCode || 403).json({
      success: false,
      code: error.code,
      message: error.publicMessage || error.message,
    });
  }
  return next(error);
}

export async function getCurrent(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SELF_ROLES);
    const data = await accountDeletionService.getCurrentAccountDeletion(
      req.auth,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    respondWithSelfError(res, next, error);
  }
}

export async function precheck(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SELF_ROLES);
    const data = await accountDeletionService.precheckAccountDeletion(req.auth);
    res.status(200).json({ success: true, data });
  } catch (error) {
    respondWithSelfError(res, next, error);
  }
}

export async function requestReauthCode(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SELF_ROLES);
    const result = await accountDeletionService.requestAccountDeletionReauthCode(
      req.auth,
      req.body || {},
    );
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    respondWithSelfError(res, next, error);
  }
}

export async function submit(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SELF_ROLES);
    const result = await accountDeletionService.submitAccountDeletion(
      req.auth,
      req.body || {},
    );
    const status = result.duplicate ? 200 : 201;
    res.status(status).json({
      success: true,
      data: { request: result.request },
      ...(result.duplicate ? { duplicate: true } : {}),
    });
  } catch (error) {
    respondWithSelfError(res, next, error);
  }
}

export async function cancel(req, res, next) {
  try {
    if (req.auth?.id) {
      await authUtil.checkRoleAndPermission(req.auth, SELF_ROLES);
    }
    const data = await accountDeletionService.cancelAccountDeletion(
      req.auth?.id ? req.auth : null,
      req.body || {},
    );
    res.status(200).json({ success: true, data: { request: data } });
  } catch (error) {
    respondWithSelfError(res, next, error);
  }
}

export async function adminList(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const result = await accountDeletionService.listAdminDeletions(req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

export async function adminGet(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const data = await accountDeletionService.getAdminDeletionDetail(
      req.params.id,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function adminCancel(req, res, next) {
  try {
    const adminUser = await authUtil.checkRoleAndPermission(
      req.auth,
      ADMIN_ROLES,
    );
    const data = await accountDeletionService.adminCancelAccountDeletion(
      req.params.id,
      adminUser,
      req.body || {},
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function adminNote(req, res, next) {
  try {
    const adminUser = await authUtil.checkRoleAndPermission(
      req.auth,
      ADMIN_ROLES,
    );
    const data = await accountDeletionService.addAdminDeletionNote(
      req.params.id,
      adminUser,
      req.body || {},
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

const accountDeletionController = {
  getCurrent,
  precheck,
  requestReauthCode,
  submit,
  cancel,
  adminList,
  adminGet,
  adminCancel,
  adminNote,
};

export default accountDeletionController;
