import clientService from "./client.services.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export async function getLink(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res.status(200).json(
      await clientService.getPersonalLink(req.auth.relatedId),
    );
  } catch (error) {
    next(error);
  }
}

export async function regenerateLink(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res.status(200).json(
      await clientService.regeneratePersonalLink(req.auth.relatedId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listInvites(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(await clientService.listInvites(req.auth.relatedId, req.query));
  } catch (error) {
    next(error);
  }
}

export async function createInvites(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const emails = Array.isArray(req.body.emails)
      ? req.body.emails
      : [req.body.email].filter(Boolean);
    const invites = await clientService.inviteClients(
      req.auth.relatedId,
      emails,
    );
    const createdCount = invites.filter((invite) => invite.isNew).length;
    res.status(201).json({
      data: invites,
      meta: {
        createdCount,
        existingCount: invites.length - createdCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function revoke(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const invite = await clientService.revokeInvite(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(invite);
  } catch (error) {
    next(error);
  }
}

export async function regenerate(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const invite = await clientService.regenerateInvite(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(invite);
  } catch (error) {
    next(error);
  }
}

export async function resolve(req, res, next) {
  try {
    res.status(200).json(await clientService.resolveInvite(req.params.code));
  } catch (error) {
    next(error);
  }
}

export async function accept(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const invite = await clientService.acceptInvite(
      req.body.code,
      req.auth.id,
    );
    res.status(200).json(invite);
  } catch (error) {
    next(error);
  }
}

const clientController = {
  getLink,
  regenerateLink,
  listInvites,
  createInvites,
  revoke,
  regenerate,
  resolve,
  accept,
};

export default clientController;
