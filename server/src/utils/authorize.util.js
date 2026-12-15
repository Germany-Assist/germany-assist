import db from "../database/index.js";
import { validate as uuidValidate, version as uuidVersion } from "uuid";
import { AppError } from "./error.class.js";
import permissionServices from "../modules/permission/permission.services.js";
import hashIdUtil from "./hashId.util.js";
function capitalizeFirstLetter(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}
async function checkRoleAndPermission(
  auth,
  targetRoles,
  requirePermission = false,
  resource = null,
  action = null,
) {
  const userId = auth.id;
  const relatedId = auth.relatedId;
  if (!userId) throw new AppError(500, "invalid parameters", false);
  if (!targetRoles || targetRoles.length < 1)
    throw new AppError(500, "invalid parameters", false);
  if (requirePermission && !(resource && action))
    throw new AppError(500, "invalid parameters", false);
  try {
    let hasPermission = true;
    const user = await permissionServices.userAndPermission(
      userId,
      requirePermission ? resource : null,
      requirePermission ? action : null,
    );
    if (!user) throw new AppError(404, "Invalid User", false, "Unauthorized");
    if (user.UserRole?.isActive === false) {
      throw new AppError(
        403,
        "Team membership is inactive",
        true,
        "Your access to this team has been removed",
      );
    }
    if (requirePermission) {
      hasPermission = Boolean(user.userToPermission?.length);
    }

    //checking phase
    if (
      user.UserRole.role !== "super_admin" &&
      !targetRoles.includes("*") &&
      !targetRoles.includes(user.UserRole.role)
    )
      throw new AppError(403, "Improper Role", true, "Improper Role");
    if (!user.isVerified)
      throw new AppError(
        403,
        "Unverified User",
        true,
        `Please verify your account (${user.email}) or contact the site admin`,
      );
    if (user.UserRole.relatedId !== relatedId)
      throw new AppError(403, "Manipulated token", true, "forbidden");
    if (
      user.UserRole.role !== "super_admin" &&
      requirePermission &&
      !hasPermission
    )
      throw new AppError(403, "Permission Denied", true, "Permission Denied");
    return user;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(500, error, false, error.message);
  }
}

export async function checkOwnership(targetId, ownerId, resourceName) {
  if (!targetId) throw new AppError(422, "Missing Target Id", false);
  if (!ownerId) throw new AppError(422, "Missing Owner ID", false);
  if (!resourceName) throw new AppError(500, "Resource model required", false);
  if (ownerId === "super_admin") return;
  const resource = capitalizeFirstLetter(resourceName);
  let subject, actualOwner;
  try {
    let decodedTargetId = targetId;
    if (uuidValidate(targetId) && uuidVersion(targetId) === 4) {
      decodedTargetId = targetId;
    } else {
      decodedTargetId = hashIdUtil.hashIdDecode(targetId);
    }
    if (resource === "User") {
      subject = await db[resource].findByPk(decodedTargetId, {
        paranoid: false,
        include: { model: db.UserRole },
      });
      if (subject) {
        const role = subject.UserRole;
        // Provider permission management may only target provider accounts;
        // another role with a coincidentally equal numeric relatedId must not
        // be treated as part of the same business.
        if (
          role &&
          role.relatedType === "ServiceProvider" &&
          ["service_provider_root", "service_provider_rep"].includes(
            role.role,
          )
        ) {
          actualOwner = role.relatedId;
        }
      }
    } else {
      subject = await db[resource].findByPk(decodedTargetId, {
        paranoid: false,
      });
      if (!subject) {
        throw new AppError(404, "Resource not found", true, "Invalid resource");
      }
      actualOwner = subject.owner;
    }
    const isOwner = Boolean(actualOwner === ownerId);
    if (!isOwner) {
      throw new AppError(
        403,
        "Unauthorized ownership",
        true,
        "Unauthorized ownership",
      );
    }
    return subject;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(500, error.message, false, "Ownership check failed");
  }
}
const authUtil = { checkRoleAndPermission, checkOwnership };
export default authUtil;
