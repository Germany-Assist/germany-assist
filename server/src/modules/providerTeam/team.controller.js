import teamServices from "./team.services.js";

export async function getTeam(req, res, next) {
  try {
    res.status(200).json(await teamServices.getTeamOverview(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

export async function createInvite(req, res, next) {
  try {
    const invite = await teamServices.createTeamInvite(req.auth, req.body);
    res.status(201).json({ data: invite, link: invite.link });
  } catch (error) {
    next(error);
  }
}

export async function resendInvite(req, res, next) {
  try {
    const invite = await teamServices.resendTeamInvite(
      req.auth,
      req.params.id,
    );
    res.status(200).json({ data: invite, link: invite.link });
  } catch (error) {
    next(error);
  }
}

export async function revokeInvite(req, res, next) {
  try {
    const invite = await teamServices.revokeTeamInvite(
      req.auth,
      req.params.id,
    );
    res.status(200).json({ data: invite });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberAccess(req, res, next) {
  try {
    const member = await teamServices.updateTeamMemberAccess(
      req.auth,
      req.params.id,
      req.body,
    );
    res.status(200).json({ data: member });
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req, res, next) {
  try {
    res
      .status(200)
      .json(await teamServices.removeTeamMember(req.auth, req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function resolveJoinInvite(req, res, next) {
  try {
    res
      .status(200)
      .json(await teamServices.getJoinInvite(req.params.token));
  } catch (error) {
    next(error);
  }
}

export async function registerJoinInvite(req, res, next) {
  try {
    res
      .status(201)
      .json(await teamServices.registerViaTeamInvite(req.params.token, req.body));
  } catch (error) {
    next(error);
  }
}

export async function acceptInvite(req, res, next) {
  try {
    res
      .status(200)
      .json(await teamServices.acceptTeamInviteWithSession(req.auth, req.body));
  } catch (error) {
    next(error);
  }
}

export async function getAccess(req, res, next) {
  try {
    res.status(200).json(await teamServices.getProviderAccessForAuth(req.auth));
  } catch (error) {
    next(error);
  }
}

const teamController = {
  getTeam,
  createInvite,
  resendInvite,
  revokeInvite,
  updateMemberAccess,
  removeMember,
  resolveJoinInvite,
  registerJoinInvite,
  acceptInvite,
  getAccess,
};

export default teamController;
