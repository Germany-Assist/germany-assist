import authUtil from "../../utils/authorize.util.js";

/**
 * Analytics is a Super Admin surface only. Admins get a 403 even if they hold
 * the `analytics:view` permission, because the data spans the whole platform
 * including provider and client PII-adjacent aggregates.
 */
export async function requireAnalyticsAccess(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(
      req.auth,
      ["super_admin"],
      true,
      "analytics",
      "view",
    );
    next();
  } catch (error) {
    next(error);
  }
}

export default { requireAnalyticsAccess };
