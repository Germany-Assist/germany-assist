import eventService from "./event.services.js";
import eventCommentService from "./eventComment.service.js";
import eventRegistrationService from "./eventRegistration.service.js";
import eventRecordingReminderService from "./eventRecordingReminder.service.js";
import calendarService from "./calendar.service.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];

function adminAccess() {
  return { isAdmin: true };
}

function providerAccess(req) {
  return { isAdmin: false, serviceProviderId: req.auth.relatedId };
}

export async function uploadThumbnail(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      ...ADMIN_ROLES,
      ...PROVIDER_ROLES,
    ]);
    if (!req.file) {
      throw new AppError(422, "Choose an image to upload", true, "Choose an image to upload");
    }
    const uploaded = await eventService.uploadEventThumbnail(req.file);
    res.status(201).json(uploaded);
  } catch (error) {
    next(error);
  }
}

function requireRegistrationId(req) {
  const id = hashIdUtil.hashIdDecode(req.params.registrationId);
  if (!id) {
    throw new AppError(
      404,
      "Registration not found",
      true,
      "Registration not found",
    );
  }
  return id;
}

/* ------------------------------ Admin ------------------------------ */

/* Admin list filters: `status`, `when=upcoming|past` (by event date against
 * UTC today), `needsAttention=true` (active with a past date, or completed
 * without a recording), `host=platform|provider`, `recorded=true|false`, and
 * `search` across title, description and host provider name. Active and
 * upcoming lists order soonest first; all other lists order newest first. */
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

/* Manual "Send reminder" action for a missing recording (ADR-ENG-EVENTS-RECORDING-01 D4.2). */
export async function adminSendRecordingReminder(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    if (!eventId) {
      throw new AppError(404, "Event not found", true, "Event not found");
    }
    const result =
      await eventRecordingReminderService.sendManualRecordingReminder(eventId);
    if (!result.sent) {
      const status = result.reason === "not_found" ? 404 : 422;
      throw new AppError(
        status,
        "Recording reminder could not be sent",
        true,
        "Recording reminder could not be sent",
      );
    }
    res.status(200).json({ sent: true });
  } catch (error) {
    next(error);
  }
}

/* Sidebar badge count: recordings pending admin escalation (D2). */
export async function adminRecordingsPendingCount(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json({
      count:
        await eventRecordingReminderService.countRecordingsPendingEscalation(),
    });
  } catch (error) {
    next(error);
  }
}

export async function adminListRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(
      await eventRegistrationService.listEventRegistrations(
        hashIdUtil.hashIdDecode(req.params.id),
        req.query,
        adminAccess(),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function adminUpdateRegistration(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(
      await eventRegistrationService.updateEventRegistration(
        hashIdUtil.hashIdDecode(req.params.id),
        requireRegistrationId(req),
        req.body?.action,
        adminAccess(),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function adminExportRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const csv = await eventRegistrationService.exportEventRegistrationsCsv(
      hashIdUtil.hashIdDecode(req.params.id),
      req.query,
      adminAccess(),
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="event-${req.params.id}-registrations.csv"`,
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}

/* Bulk export of every registration across all events as a single CSV
 * (ADR-DESIGN-EVENTS-02 D7.3). */
export async function adminExportAllRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    const csv =
      await eventRegistrationService.exportAllRegistrationsCsv(adminAccess());
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="event-registrations-all.csv"',
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}

/* ---------------------------- Provider ---------------------------- */

/* Provider list shares `status`, `when`, `needsAttention`, `recorded`, `search`
 * and ordering with the admin list, but always keeps the provider's own +
 * platform scope: the admin-only `host` filter is ignored here. */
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
    res.status(200).json(
      await eventService.getEvent(eventId, {
        viewerProviderId: req.auth.relatedId,
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function providerListRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res.status(200).json(
      await eventRegistrationService.listEventRegistrations(
        hashIdUtil.hashIdDecode(req.params.id),
        req.query,
        providerAccess(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function providerUpdateRegistration(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    res.status(200).json(
      await eventRegistrationService.updateEventRegistration(
        hashIdUtil.hashIdDecode(req.params.id),
        requireRegistrationId(req),
        req.body?.action,
        providerAccess(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function providerExportRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, PROVIDER_ROLES);
    const csv = await eventRegistrationService.exportEventRegistrationsCsv(
      hashIdUtil.hashIdDecode(req.params.id),
      req.query,
      providerAccess(req),
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="event-${req.params.id}-registrations.csv"`,
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}

/* ----------------------------- Client ----------------------------- */

export async function listClientRegistrations(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    res
      .status(200)
      .json({ data: await eventRegistrationService.listClientRegistrations(req.auth) });
  } catch (error) {
    next(error);
  }
}

export async function cancelClientRegistration(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    res.status(200).json(
      await eventRegistrationService.cancelClientRegistration(
        requireRegistrationId(req),
        req.auth,
      ),
    );
  } catch (error) {
    next(error);
  }
}

/* Authenticated join link: any signed-in role with a confirmed registration
 * may join while the event is active and inside the join window. The event
 * link is never part of public responses (ADR-DESIGN-EVENTS-02 D1). */
export async function joinEvent(req, res, next) {
  try {
    res.status(200).json(
      await eventRegistrationService.getEventJoinLink(
        hashIdUtil.hashIdDecode(req.params.id),
        req.auth,
      ),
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
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listPublic(req, res, next) {
  try {
    // Returns { data, meta } with page/limit/total/totalPages so the public
    // Events page and the client dashboard can paginate without duplicating
    // the existing data array shape.
    res.status(200).json(await eventService.listPublicEvents(req.query));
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

export async function getCalendar(req, res, next) {
  try {
    const event = await eventService.getPublicEvent(
      hashIdUtil.hashIdDecode(req.params.id),
    );
    const ics = calendarService.buildEventIcs(event);
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="event-${req.params.id}.ics"`,
    );
    res.status(200).send(ics);
  } catch (error) {
    next(error);
  }
}

/* ------------------------------ Comments ------------------------------ */

export async function listComments(req, res, next) {
  try {
    const eventId = hashIdUtil.hashIdDecode(req.params.id);
    const result = await eventCommentService.listEventComments(
      eventId,
      req.query,
    );
    res.status(200).json({ data: result.data, meta: result.meta });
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
  uploadThumbnail,
  adminList,
  adminCreate,
  adminGet,
  adminUpdate,
  adminChangeStatus,
  adminSendRecordingReminder,
  adminRecordingsPendingCount,
  adminListRegistrations,
  adminUpdateRegistration,
  adminExportRegistrations,
  adminExportAllRegistrations,
  listForProvider,
  createForProvider,
  updateForProvider,
  changeProviderEventStatus,
  getForProvider,
  providerListRegistrations,
  providerUpdateRegistration,
  providerExportRegistrations,
  listClientRegistrations,
  cancelClientRegistration,
  joinEvent,
  register,
  listPublic,
  getPublic,
  getCalendar,
  listComments,
  createComment,
  deleteComment,
};

export default eventController;
