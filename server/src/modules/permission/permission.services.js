import { Op } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";

const userAndPermission = async (id, resource, action) => {
  const user = await db.User.findByPk(id, {
    attributes: { exclude: ["password"] },
    include: [
      {
        model: db.Permission,
        as: "userToPermission",
        where: {
          resource,
          action,
        },
        required: false,
        attributes: ["id"],
      },
      {
        model: db.UserRole,
      },
    ],
  });
  if (user) return user;
  return false;
};

const adjustPermission = async (userId, action, resource, effect, t) => {
  const options = t ? { transaction: t } : {};
  const permission = await db.Permission.findOne({
    where: { action, resource },
    ...options,
  });
  if (!permission)
    throw new AppError(404, "no permission found", true, "not found");
  if (effect === "revoke") {
    await db.UserPermission.destroy({
      where: {
        userId: userId,
        permissionId: permission.id,
      },
      ...options,
    });
  } else if (effect === "assign") {
    await db.UserPermission.findOrCreate({
      where: {
        userId: userId,
        permissionId: permission.id,
      },
      ...options,
    });
  }
  return permission;
};

const resolvePermissionRows = async (template, t) => {
  const extra = template || [];
  if (extra.length < 1) {
    throw new AppError(
      500,
      "failed to find permissions",
      false,
      "failed to find permissions",
    );
  }
  const permissionsIds = await db.Permission.findAll({
    where: {
      [Op.or]: extra,
    },
    attributes: ["id"],
    transaction: t,
  });
  if (!permissionsIds || permissionsIds.length < 1)
    throw new AppError(
      500,
      "failed to find permissions",
      false,
      "failed to find permissions",
    );
  return permissionsIds;
};

const initPermissions = async (userId, template, t) => {
  const permissionsIds = await resolvePermissionRows(template, t);
  const permissions = permissionsIds.map((i) => {
    return { userId: userId, permissionId: i.id };
  });
  const rules = await db.UserPermission.bulkCreate(permissions, {
    transaction: t,
  });
  if (!rules || rules.length < 1)
    throw new AppError(
      500,
      "failed to create permissions",
      false,
      "failed to create permissions",
    );
  return true;
};

/**
 * Replace a user's permissions with a role template plus optional extras.
 * Used when a team member is created, reactivated or re-invited so old grants
 * (for example finance access from a previous invitation) never linger.
 */
const replacePermissions = async (userId, template, t, { extras = [] } = {}) => {
  await db.UserPermission.destroy({
    where: { userId },
    transaction: t,
  });
  const combined = [...(template || []), ...(extras || [])];
  const permissionRows = await resolvePermissionRows(combined, t);
  const uniqueIds = [...new Set(permissionRows.map((row) => row.id))];
  await db.UserPermission.bulkCreate(
    uniqueIds.map((permissionId) => ({ userId, permissionId })),
    { transaction: t },
  );
  return true;
};
async function getUserPermissions(id) {
  const permissions = await db.User.findOne({
    attributes: ["firstName"],
    where: { id },
    include: {
      model: db.Permission,
      as: "userToPermission",
      attributes: ["action", "resource"],
      through: {
        attributes: [],
      },
    },
  });
  return permissions.userToPermission;
}
const permissionServices = {
  initPermissions,
  replacePermissions,
  adjustPermission,
  userAndPermission,
  getUserPermissions,
};

export default permissionServices;
