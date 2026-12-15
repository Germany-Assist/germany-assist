import chatService from "./chat.services.js";
import db from "../../database/index.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";

export async function list(req, res, next) {
  try {
    res.status(200).json({ data: await chatService.listConversations(req.auth.id) });
  } catch (error) {
    next(error);
  }
}

export async function get(req, res, next) {
  try {
    res
      .status(200)
      .json(await chatService.getConversation(req.params.conversationId, req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function start(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    res
      .status(201)
      .json(await chatService.startConversation(req.auth.id, req.body.userId));
  } catch (error) {
    next(error);
  }
}

export async function getForTimeline(req, res, next) {
  try {
    const timelineId = hashIdUtil.hashIdDecode(req.params.timelineId);
    if (!timelineId) {
      throw new AppError(404, "Timeline not found", true, "Timeline not found");
    }
    const conversation = await chatService.getTimelineConversation(
      req.auth.id,
      timelineId,
    );
    res.status(200).json({ conversation: conversation || null });
  } catch (error) {
    next(error);
  }
}

export async function startForTimeline(req, res, next) {
  try {
    const timelineId = hashIdUtil.hashIdDecode(req.params.timelineId);
    if (!timelineId) {
      throw new AppError(404, "Timeline not found", true, "Timeline not found");
    }
    res
      .status(201)
      .json(
        await chatService.startTimelineConversation(req.auth.id, timelineId),
      );
  } catch (error) {
    next(error);
  }
}

export async function startForOrder(req, res, next) {
  try {
    const orderId = hashIdUtil.hashIdDecode(req.params.orderId);
    if (!orderId) {
      throw new AppError(404, "Order not found", true, "Order not found");
    }
    res
      .status(201)
      .json(await chatService.startOrderConversation(req.auth.id, orderId));
  } catch (error) {
    next(error);
  }
}

export async function startWithProvider(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const rawProviderId = req.params.providerId;
    const providerId = /^\d+$/.test(rawProviderId)
      ? Number(rawProviderId)
      : hashIdUtil.hashIdDecode(rawProviderId);
    if (!providerId) {
      throw new AppError(
        404,
        "Service Provider not found",
        true,
        "Service Provider not found",
      );
    }
    const provider = await db.ServiceProvider.findByPk(providerId, {
      attributes: ["id"],
    });
    if (!provider) {
      throw new AppError(
        404,
        "Service Provider not found",
        true,
        "Service Provider not found",
      );
    }
    const rootRole = await db.UserRole.findOne({
      where: {
        relatedId: providerId,
        role: "service_provider_root",
      },
      attributes: ["userId"],
    });
    if (!rootRole) {
      throw new AppError(
        404,
        "Service Provider account not found",
        true,
        "Service Provider account not found",
      );
    }
    res
      .status(201)
      .json(
        await chatService.startConversation(req.auth.id, rootRole.userId),
      );
  } catch (error) {
    next(error);
  }
}

export async function startForService(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const rawServiceId = req.params.serviceId;
    const serviceId = /^\d+$/.test(rawServiceId)
      ? Number(rawServiceId)
      : hashIdUtil.hashIdDecode(rawServiceId);
    if (!serviceId) {
      throw new AppError(404, "Service not found", true, "Service not found");
    }
    res
      .status(201)
      .json(await chatService.startServiceConversation(req.auth.id, serviceId));
  } catch (error) {
    next(error);
  }
}

export async function send(req, res, next) {
  try {
    const message = await chatService.sendMessage(
      req.params.conversationId,
      req.auth.id,
      req.body.body,
      Array.isArray(req.files) ? req.files : [],
    );
    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
}

export async function seen(req, res, next) {
  try {
    res
      .status(200)
      .json(await chatService.markSeen(req.params.conversationId, req.auth.id));
  } catch (error) {
    next(error);
  }
}

const chatController = {
  list,
  get,
  start,
  startForOrder,
  startForService,
  getForTimeline,
  startForTimeline,
  startWithProvider,
  send,
  seen,
};
export default chatController;
