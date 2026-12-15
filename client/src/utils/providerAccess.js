export const EMPTY_PROVIDER_FLAGS = {
  isActive: false,
  isOwner: false,
  isOrganization: false,
  canInviteTeam: false,
  canAccessFinance: false,
};

/**
 * Normalise the additive `providerAccess` block returned by /auth/profile.
 * Server endpoints remain the enforcement boundary; these flags only keep the
 * provider UI honest about what the signed-in account can do.
 */
export function providerFlags(profile) {
  const flags = profile?.providerAccess?.flags;
  return { ...EMPTY_PROVIDER_FLAGS, ...(flags || {}) };
}

export function providerAccess(profile) {
  return profile?.providerAccess || null;
}
