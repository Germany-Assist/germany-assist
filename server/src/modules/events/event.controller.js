import eventService from "./event.services.js";
import eventCommentService from "./eventComment.service.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];

/* ------------------------------ Admin ------------------------------ */

export async function adminList(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(await eventService.listEvents(req.query, { includeLink: true }));
  } catch (error) {
    next(error);
  }
}

export async function adminCreate(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const event = await eventService.createEvent(req.auth.id, req.body);
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
}

export async function adminGet(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(
        await eventService.getEvent(hashIdUtil.hashIdDecode(req.params.id), {
          includeLink: true,
        }),
      );
  } catch (error) {
    next(error);
  }
}

export async function adminUpdate(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(
        await eventService.updateEvent(
          hashIdUtil.hashIdDecode(req.params.id),
          req.body,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function adminChangeStatus(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(
        await eventService.changeEventStatus(
          hashIdUtil.hashIdDecode(req.params.id),
          req.body.action,
        ),
      );
  } catch (error) {
    next(error);
  }
}

/* ---------------------------- Provider ---------------------------- */

export async function listForProvider(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await eventService.listProviderEvents(req.query, req.auth.relatedId),
      );
  } catch (error) {
    next(error);
  }
}

export async function createForProvider(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const event = await eventService.createEvent(
      req.auth.id,
      req.body,
      req.auth.relatedId,
    );
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
}

export async function updateForProvider(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await eventService.updateEvent(
          hashIdUtil.hashIdDecode(req.params.id),
          req.body,
          { serviceProviderId: req.auth.relatedId },
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function changeProviderEventStatus(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res
      .status(200)
      .json(
        await eventService.changeEventStatus(
          hashIdUtil.hashIdDecode(req.params.id),
          req.body.action,
          { serviceProviderId: req.auth.relatedId },
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function getForProvider(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    const event = await eventService.getEvent(eventId);
    const ownsEvent =
      event.host?.id &&
      String(event.host.id) ===
        String(hashIdUtil.hashIdEncode(req.auth.relatedId));
    res
      .status(200)
      .json(
        ownsEvent
          ? await eventService.getEvent(eventId, { includeLink: true })
          : event,
      );
  } catch (error) {
    next(error);
  }
}

/* ----------------------------- Public ----------------------------- */

export async function register(req, res, next) {
  try {
    const result = await eventService.registerForEvent(
      hashIdUtil.hashIdDecode(req.params.id),
      req.body,
      req.auth,
    );
    res.status(result.alreadyRegistered ? 200 : 201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listPublic(req, res, next) {
  try {
    res
      .status(200)
      .json({ data: await eventService.listPublicEvents(req.query) });
  } catch (error) {
    next(error);
  }
}

export async function getPublic(req, res, next) {
  try {
    res
      .status(200)
      .json(
        await eventService.getPublicEvent(
          hashIdUtil.hashIdDecode(req.params.id),
        ),
      );
  } catch (error) {
    next(error);
  }
}

/* ------------------------------ Comments ------------------------------ */

export async function listComments(req, res, next) {
  try {
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    res
      .status(200)
      .json({ data: await eventCommentService.listEventComments(eventId) });
  } catch (error) {
    next(error);
  }
}

export async function createComment(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "client",
      "service_provider_root",
      "service_provider_rep",
      "admin",
      "super_admin",
    ]);
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    res
      .status(201)
      .json({
        message: "Comment added",
        data: await eventCommentService.createEventComment(
          eventId,
          req.auth,
          req.body,
        ),
      });
  } catch (error) {
    next(error);
  }
}

export async function deleteComment(req, res, next) {
  try {
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    const commentId = hashIdUtil.hashIdDecode(req.params.commentId);
    if (!commentId) {
      throw new AppError(404, "Comment not found", true, "Comment not found");
    }
    res
      .status(200)
      .json(
        await eventCommentService.deleteEventComment(
          eventId,
          commentId,
          req.auth,
        ),
      );
  } catch (error) {
    next(error);
  }
}

const eventController = {
  adminList,
  adminCreate,
  adminGet,
  adminUpdate,
  adminChangeStatus,
  listForProvider,
  createForProvider,
  updateForProvider,
  changeProviderEventStatus,
  getForProvider,
  register,
  listPublic,
  getPublic,
  listComments,
  createComment,
  deleteComment,
};

export default eventController;
