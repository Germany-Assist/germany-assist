import adminHiringServices from "./adminHiring.services.js";
import authUtil from "../../utils/authorize.util.js";
import { AppError } from "../../utils/error.class.js";

/**
 * Admin hiring marketplace controllers (ADR 0017). Every handler is gated to
 * admin/super_admin; the hire-note endpoint is super_admin-only (§3.2.6).
 * The router applies authenticateJwt before these run.
 */

const ADMIN_ROLES = ["admin", "super_admin"];
const SUPER_ADMIN_ONLY = ["super_admin"];

export async function getOverview(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminGetOverview());
  } catch (error) {
    next(error);
  }
}

export async function listJobPosts(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminListJobPosts(req.query || {}));
  } catch (error) {
    next(error);
  }
}

export async function getJobPost(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminGetJobPost(req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function moderateJobPost(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(await adminHiringServices.adminModerateJobPost(req.params.id, req.body || {}, actor));
  } catch (error) {
    next(error);
  }
}

export async function searchCandidates(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminSearchCandidates(req.query || {}, actor));
  } catch (error) {
    next(error);
  }
}

export async function getCandidate(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid candidate id", true, "Invalid candidate id");
    }
    res.status(200).json(await adminHiringServices.adminGetCandidate(id, actor));
  } catch (error) {
    next(error);
  }
}

export async function listIntroductions(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminListIntroductions(req.query || {}));
  } catch (error) {
    next(error);
  }
}

export async function getIntroduction(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminHiringServices.adminGetIntroduction(req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function addIntroductionNote(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, SUPER_ADMIN_ONLY);
    res
      .status(201)
      .json(await adminHiringServices.adminAddIntroductionNote(req.params.id, req.body || {}, actor));
  } catch (error) {
    next(error);
  }
}

export async function getEmployerValueReport(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid employer id", true, "Invalid employer id");
    }
    res.status(200).json(await adminHiringServices.adminGetEmployerValueReport(id));
  } catch (error) {
    next(error);
  }
}
