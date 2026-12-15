import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import timelineMappers from "./timeline.mappers.js";
import timelineRepository from "./timeline.repository.js";
import db from "../../database/index.js";
import { Op } from "sequelize";

const LIVE_ORDER_STATUSES = [
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
];
const EDITABLE_SERVICE_STATUSES = ["draft", "rejected", "approved"];

async function viewTimelineProvider(relatedId, timelineId, page) {
  const postsData = await timelineRepository.getTimelineForProvider({
    relatedId,
    timelineId,
    page,
  });
  const sanitizedPosts = await timelineMappers.sanitizeTimeline(postsData);
  if (page > 0) {
    return {
      sanitizedPosts,
      sanitizedPinnedPosts: null,
    };
  }
  const pinnedData = await timelineRepository.getTimelineForProvider({
    relatedId,
    timelineId,
    pinned: true,
  });
  const sanitizedPinnedPosts =
    await timelineMappers.sanitizeTimeline(pinnedData);
  return { sanitizedPosts, sanitizedPinnedPosts };
}
async function getTimelineForClient(userId, timelineId, page) {
  const postsData = await timelineRepository.getTimelineForClient({
    userId,
    timelineId,
    page,
  });
  const sanitizedPosts = await timelineMappers.sanitizeTimeline(postsData);
  if (page > 0) {
    return {
      sanitizedPosts,
      sanitizedPinnedPosts: null,
    };
  }
  const pinnedData = await timelineRepository.getTimelineForClient({
    userId,
    timelineId,
    pinned: true,
  });
  const sanitizedPinnedPosts =
    await timelineMappers.sanitizeTimeline(pinnedData);
  return { sanitizedPosts, sanitizedPinnedPosts };
}
async function archiveTimeline(providerId, timelineId) {
  const result = await timelineRepository.archiveTimeline(
    providerId,
    timelineId,
    true,
  );
  if (!result)
    throw new AppError(
      404,
      "failed to archive timeline",
      false,
      "failed to archive timeline",
    );
  return result;
}
async function createNewTimeline(providerId, body) {
  const {
    startDate,
    endDate,
    deadlineDate,
    maxParticipants,
    label,
    price,
    sessions,
  } = body;
  const serviceId = hashIdUtil.hashIdDecode(body.serviceId);
  const data = {
    startDate,
    endDate,
    deadlineDate,
    maxParticipants,
    label,
    price,
    serviceId,
    sessions: Array.isArray(sessions) ? sessions : [],
  };
  const authorize = await timelineRepository.authorizeTimelineCreation(
    providerId,
    serviceId,
  );

  if (!authorize)
    throw new AppError(
      403,
      "unauthorized attempt",
      false,
      "unauthorized attempt",
    );
  if (authorize.type !== "timeline") {
    throw new AppError(
      409,
      "Only course services can have timelines",
      true,
      "Only course services can have timelines",
    );
  }
  if (!EDITABLE_SERVICE_STATUSES.includes(authorize.status)) {
    throw new AppError(
      409,
      "This listing cannot be changed while it is not editable",
      true,
      "This listing cannot be changed while it is not editable",
    );
  }
  const provider = await db.ServiceProvider.findByPk(providerId, {
    attributes: ["type", "isVerified"],
  });
  if (provider?.type === "company" && !provider.isVerified) {
    throw new AppError(
      403,
      "Complete company verification before changing services",
      true,
      "Complete company verification before changing services",
    );
  }
  const existingOrders = await db.Order.count({
    where: {
      serviceId,
      status: { [Op.in]: LIVE_ORDER_STATUSES },
    },
  });
  if (existingOrders > 0) {
    throw new AppError(
      409,
      "Cohorts cannot be added after a purchase",
      true,
      "Cohorts cannot be added after a purchase",
    );
  }

  const result = await timelineRepository.createNewTimeline(data);

  if (!result)
    throw new AppError(
      404,
      "failed to create timeline",
      false,
      "failed to create timeline",
    );
  return result;
}
const timelineServices = {
  getTimelineForClient,
  viewTimelineProvider,
  createNewTimeline,
  archiveTimeline,
};
export default timelineServices;
