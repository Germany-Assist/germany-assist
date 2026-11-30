import settingsService from "./providerSetting.services.js";
import authUtil from "../../utils/authorize.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export async function get(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(await settingsService.getSettings(req.auth.relatedId));
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(await settingsService.updateSettings(req.auth.relatedId, req.body));
  } catch (error) {
    next(error);
  }
}

export async function updateSecurity(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(await settingsService.updateSecurity(req.auth.relatedId, req.body));
  } catch (error) {
    next(error);
  }
}

export async function setupTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(await settingsService.setupTwoFactor(req.auth.relatedId));
  } catch (error) {
    next(error);
  }
}

export async function enableTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await settingsService.enableTwoFactor(
          req.auth.relatedId,
          req.body.code,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function disableTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await settingsService.disableTwoFactor(
          req.auth.relatedId,
          req.body.code,
        ),
      );
  } catch (error) {
    next(error);
  }
}

const settingsController = {
  get,
  update,
  updateSecurity,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
};
export default settingsController;
