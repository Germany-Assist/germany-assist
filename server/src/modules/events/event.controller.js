import eventService from "./event.services.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export async function createEvent(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const event = await eventService.createEvent(req.auth.relatedId, req.body);
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
}

export async function listMyEvents(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const result = await eventService.listProviderEvents(
      req.auth.relatedId,
      req.query,
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMyEvent(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const event = await eventService.getProviderEvent(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(event);
  } catch (error) {
    next(error);
  }
}

export async function updateEvent(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const event = await eventService.updateEvent(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
      req.body,
    );
    res.status(200).json(event);
  } catch (error) {
    next(error);
  }
}

export async function changeStatus(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const event = await eventService.changeEventStatus(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.id),
      req.body.action,
    );
    res.status(200).json(event);
  } catch (error) {
    next(error);
  }
}

export async function listPublic(req, res, next) {
  try {
    const events = await eventService.listPublicEvents(req.query);
    res.status(200).json({ data: events });
  } catch (error) {
    next(error);
  }
}

export async function getPublic(req, res, next) {
  try {
    const event = await eventService.getPublicEvent(
      hashIdUtil.hashIdDecode(req.params.id),
    );
    res.status(200).json(event);
  } catch (error) {
    next(error);
  }
}

const eventController = {
  createEvent,
  listMyEvents,
  getMyEvent,
  updateEvent,
  changeStatus,
  listPublic,
  getPublic,
};

export default eventController;
