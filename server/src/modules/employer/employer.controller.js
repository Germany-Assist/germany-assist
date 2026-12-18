import employerServices from "./employer.services.js";
import authUtil from "../../utils/authorize.util.js";
import authDomain from "../auth/auth.domain.js";
import { AppError } from "../../utils/error.class.js";

const EMPLOYER_ROLES = ["employer_root", "employer_rep"];
const EMPLOYER_ROOT_ONLY = ["employer_root"];
const ADMIN_ROLES = ["admin", "super_admin"];
const CLIENT_ROLES = ["client"];

// ---------------------------------------------------------------------------
// Admin invite management (roles: admin, super_admin)
// ---------------------------------------------------------------------------

export async function adminCreateInvite(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    // ADR 0017 D3 invite centre: the same endpoint accepts a bulk payload
    // ({ emails: [...] }) alongside the original single-invite payload.
    if (Array.isArray(req.body?.emails)) {
      res.status(201).json(await employerServices.adminBulkCreateInvites(req.body || {}, actor));
      return;
    }
    res.status(201).json(await employerServices.createInvite(req.body || {}, actor));
  } catch (error) {
    next(error);
  }
}

export async function adminListInvites(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json({ data: await employerServices.adminListInvites() });
  } catch (error) {
    next(error);
  }
}

export async function adminRevokeInvite(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid invite id", true, "Invalid invite id");
    }
    res.status(200).json(await employerServices.revokeInvite(id, actor));
  } catch (error) {
    next(error);
  }
}

export async function adminResendInvite(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid invite id", true, "Invalid invite id");
    }
    res.status(200).json(await employerServices.resendInvite(id, actor));
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Public invite validation + accept (token-gated, no session required)
// ---------------------------------------------------------------------------

export async function validateInvite(req, res, next) {
  try {
    res.status(200).json(await employerServices.validateInviteToken(req.params.token));
  } catch (error) {
    next(error);
  }
}

export async function acceptInvite(req, res, next) {
  try {
    const result = await employerServices.acceptInvite({
      ...(req.body || {}),
      token: req.params.token,
    });
    res
      .cookie("refreshToken", result.refreshToken, authDomain.cookieOptions)
      .status(201)
      .json({ accessToken: result.accessToken, user: result.user });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Employer portal (roles: employer_root, employer_rep)
// ---------------------------------------------------------------------------

export async function getOverview(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.getOverview(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function getProfile(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.getProfile(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROOT_ONLY);
    res.status(200).json(await employerServices.updateProfile(req.auth.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

export async function listJobPosts(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json({ data: await employerServices.listJobPosts(req.auth.id) });
  } catch (error) {
    next(error);
  }
}

export async function createJobPost(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(201).json(await employerServices.createJobPost(req.auth.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

export async function getJobPost(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.getJobPost(req.auth.id, req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function updateJobPost(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.updateJobPost(req.auth.id, req.params.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

export async function deleteJobPost(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROOT_ONLY);
    res.status(200).json(await employerServices.deleteJobPost(req.auth.id, req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function searchCandidates(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.searchCandidates(req.auth.id, req.query || {}));
  } catch (error) {
    next(error);
  }
}

export async function getCandidate(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid candidate id", true, "Invalid candidate id");
    }
    res.status(200).json(await employerServices.getCandidate(req.auth.id, id));
  } catch (error) {
    next(error);
  }
}

export async function listIntroductions(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.listIntroductions(req.auth.id, req.query || {}));
  } catch (error) {
    next(error);
  }
}

export async function createIntroduction(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(201).json(await employerServices.createIntroduction(req.auth.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

export async function updateIntroduction(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROLES);
    res.status(200).json(await employerServices.updateIntroduction(req.auth.id, req.params.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Employer team (employer_root only)
// ---------------------------------------------------------------------------

export async function listTeam(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROOT_ONLY);
    res.status(200).json({ data: await employerServices.listTeam(req.auth.id) });
  } catch (error) {
    next(error);
  }
}

export async function inviteTeamMember(req, res, next) {
  try {
    const actor = await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROOT_ONLY);
    res.status(201).json(await employerServices.createInvite(req.body || {}, actor));
  } catch (error) {
    next(error);
  }
}

export async function revokeTeamMember(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, EMPLOYER_ROOT_ONLY);
    res.status(200).json(await employerServices.revokeTeamMember(req.auth.id, req.params.userId));
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// Candidate side (roles: client)
// ---------------------------------------------------------------------------

export async function setOpenToWork(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, CLIENT_ROLES);
    res.status(200).json(
      await employerServices.setOpenToWork(req.auth.id, req.body?.openToWork),
    );
  } catch (error) {
    next(error);
  }
}

export async function listOpportunityRequests(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, CLIENT_ROLES);
    res.status(200).json({ data: await employerServices.listOpportunityRequests(req.auth.id) });
  } catch (error) {
    next(error);
  }
}

export async function acceptOpportunityRequest(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, CLIENT_ROLES);
    res.status(200).json(await employerServices.acceptOpportunityRequest(req.auth.id, req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function declineOpportunityRequest(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, CLIENT_ROLES);
    res.status(200).json(await employerServices.declineOpportunityRequest(req.auth.id, req.params.id));
  } catch (error) {
    next(error);
  }
}
