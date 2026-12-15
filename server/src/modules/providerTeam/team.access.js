import db from "../../database/index.js";

export const PROVIDER_ROLES = [
  "service_provider_root",
  "service_provider_rep",
];

export function isOrganizationProvider(providerOrType) {
  const type =
    typeof providerOrType === "string" ? providerOrType : providerOrType?.type;
  return type === "company" || type === "school";
}

export async function getProviderAccess(userId) {
  const user = await db.User.findByPk(userId, {
    attributes: ["id"],
    include: [
      { model: db.UserRole },
      {
        model: db.Permission,
        as: "userToPermission",
        attributes: ["action", "resource"],
        through: { attributes: [] },
      },
    ],
  });

  const role = user?.UserRole?.role;
  if (!user || !PROVIDER_ROLES.includes(role)) return null;

  const provider = await db.ServiceProvider.findByPk(
    user.UserRole.relatedId,
    {
      attributes: ["id", "name", "type", "isVerified"],
    },
  );
  if (!provider) return null;

  const permissions = (user.userToPermission || []).map((permission) => ({
    action: permission.action,
    resource: permission.resource,
  }));
  const hasFinancialAccess = permissions.some(
    (permission) =>
      permission.action === "access" && permission.resource === "financial",
  );
  const roleIsActive = user.UserRole.isActive !== false;
  const isOwner = role === "service_provider_root";
  const isOrganization = isOrganizationProvider(provider);

  return {
    provider: {
      id: provider.id,
      name: provider.name,
      type: provider.type,
      isVerified: Boolean(provider.isVerified),
    },
    role,
    permissions,
    flags: {
      isActive: roleIsActive,
      isOwner: roleIsActive && isOwner,
      isOrganization,
      canInviteTeam: roleIsActive && isOwner && isOrganization,
      canAccessFinance: roleIsActive && hasFinancialAccess,
    },
  };
}
