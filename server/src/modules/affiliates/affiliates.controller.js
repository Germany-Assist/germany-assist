import affiliatesServices from "./affiliates.services.js";
import authUtil from "../../utils/authorize.util.js";
import authDomain from "../auth/auth.domain.js";
import authServices from "../auth/auth.service.js";
import { AppError } from "../../utils/error.class.js";

const AFFILIATE_ROLES = ["affiliate"];
const ADMIN_ROLES = ["admin", "super_admin"];
const SUPER_ADMIN_ROLES = ["super_admin"];

// ---------------------------------------------------------------------------
// Public: referral landing + invite validation + signup
// ---------------------------------------------------------------------------

/**
 * GET /api/affiliates/referral/:code — validate a referral code and set the
 * first-touch ga_ref cookie. First touch wins: an existing cookie is never
 * overwritten. Always answers 200 with { valid } so the landing page can
 * render an honest invalid-link state without error handling.
 */
export async function referralLanding(req, res, next) {
  try {
    const profile = await affiliatesServices.getActiveProfileByReferralCode(
      req.params.code,
    );
    if (!profile) {
      return res.status(200).json({ valid: false });
    }
    // First touch wins: do not overwrite an existing attribution cookie.
    if (!req.cookies?.[affiliatesServices.REFERRAL_COOKIE]) {
      res.cookie(
        affiliatesServices.REFERRAL_COOKIE,
        String(profile.id),
        affiliatesServices.referralCookieOptions,
      );
    }
    return res.status(200).json({ valid: true });
  } catch (error) {
    return next(error);
  }
}

/** GET /api/affiliates/invite/:code — validate an affiliate invite code. */
export async function inviteValidation(req, res, next) {
  try {
    const invite = await affiliatesServices.getPendingInviteByCode(req.params.code);
    if (!invite) {
      return res.status(200).json({ valid: false });
    }
    return res.status(200).json({
      valid: true,
      email: invite.email,
      commissionRate:
        invite.commissionRate === null ? null : Number(invite.commissionRate),
    });
  } catch (error) {
    return next(error);
  }
}

/** POST /api/auth/affiliate-signup — exchange a pending invite for an account. */
export async function affiliateSignup(req, res, next) {
  try {
    // Google signup (ADR 0014 D7): the invite code travels with the Google
    // signup ticket so the invite attribution survives the OAuth round-trip.
    const googleIdentity = authServices.resolveGoogleSignupIdentity(req.body);
    const result = await affiliatesServices.registerAffiliate({
      ...(req.body || {}),
      googleIdentity,
    });
    // ADR 0016: password signups return no session until the email is
    // verified; only Google signups (verified at creation) set the cookie.
    if (result.refreshToken) {
      res.cookie("refreshToken", result.refreshToken, authDomain.cookieOptions);
    }
    res.status(201).json({
      ...(result.accessToken ? { accessToken: result.accessToken } : {}),
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Affiliate portal (role: affiliate)
// ---------------------------------------------------------------------------

export async function portalOverview(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, AFFILIATE_ROLES);
    res.status(200).json(await affiliatesServices.getPortalOverview(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function portalCommissions(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, AFFILIATE_ROLES);
    res
      .status(200)
      .json(await affiliatesServices.listPortalCommissions(req.auth.id, req.query));
  } catch (error) {
    next(error);
  }
}

export async function portalReferrals(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, AFFILIATE_ROLES);
    res
      .status(200)
      .json(await affiliatesServices.listPortalReferrals(req.auth.id, req.query));
  } catch (error) {
    next(error);
  }
}

export async function portalPayouts(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, AFFILIATE_ROLES);
    res.status(200).json(await affiliatesServices.getPortalPayouts(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function portalUpdatePayoutMethod(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, AFFILIATE_ROLES);
    res
      .status(200)
      .json(await affiliatesServices.updatePayoutMethod(req.auth.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Admin (roles: admin, super_admin; super_admin-only actions noted)
// ---------------------------------------------------------------------------

export async function adminAffiliates(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await affiliatesServices.adminListAffiliates(req.query));
  } catch (error) {
    next(error);
  }
}

export async function adminAffiliateDetail(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid affiliate id", true, "Invalid affiliate id");
    }
    res.status(200).json(await affiliatesServices.adminGetAffiliate(id));
  } catch (error) {
    next(error);
  }
}

export async function adminAffiliateStatus(req, res, next) {
  try {
    // Suspend / reactivate / terminate is a super-admin-only action (D6).
    await authUtil.checkRoleAndPermission(req.auth, SUPER_ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid affiliate id", true, "Invalid affiliate id");
    }
    res
      .status(200)
      .json(
        await affiliatesServices.adminSetAffiliateStatus(
          id,
          req.body?.status,
          req.auth.id,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function adminPayoutBatches(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(await affiliatesServices.adminListPayoutBatches(req.query));
  } catch (error) {
    next(error);
  }
}

export async function adminBatchMarkPaid(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid batch id", true, "Invalid batch id");
    }
    res
      .status(200)
      .json(await affiliatesServices.adminMarkBatchPaid(id, req.body || {}, req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function adminBatchMarkFailed(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid batch id", true, "Invalid batch id");
    }
    res
      .status(200)
      .json(await affiliatesServices.adminMarkBatchFailed(id, req.body || {}, req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function adminInvites(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SUPER_ADMIN_ROLES);
    res.status(200).json({ data: await affiliatesServices.adminListInvites() });
  } catch (error) {
    next(error);
  }
}

export async function adminCreateInvite(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SUPER_ADMIN_ROLES);
    res
      .status(201)
      .json(await affiliatesServices.adminCreateInvite(req.body || {}, req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function adminRevokeInvite(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, SUPER_ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid invite id", true, "Invalid invite id");
    }
    res
      .status(200)
      .json(await affiliatesServices.adminRevokeInvite(id, req.auth.id));
  } catch (error) {
    next(error);
  }
}
