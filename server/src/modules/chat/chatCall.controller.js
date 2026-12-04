import callService from "./chatCall.services.js";
import authUtil from "../../utils/authorize.util.js";
import { AppError } from "../../utils/error.class.js";

const ADMIN_ROLES = ["admin", "super_admin"];

export async function ice(req, res, next) {
  try {
    res.status(200).json(await callService.getIceServers());
  } catch (error) {
    next(error);
  }
}

export async function listForConversation(req, res, next) {
  try {
    res
      .status(200)
      .json(
        await callService.listConversationCalls(
          req.params.conversationId,
          req.auth.id,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function get(req, res, next) {
  try {
    res
      .status(200)
      .json(await callService.getCallForUser(req.params.callId, req.auth));
  } catch (error) {
    next(error);
  }
}

export async function uploadRecording(req, res, next) {
  try {
    const file = req.file;
    if (!file) {
      throw new AppError(
        422,
        "A recording file is required",
        true,
        "A recording file is required",
      );
    }
    const recording = await callService.saveRecording(
      req.params.callId,
      req.auth.id,
      file,
      req.body?.durationMs,
    );
    res.status(201).json(recording);
  } catch (error) {
    next(error);
  }
}

export async function listRecordings(req, res, next) {
  try {
    res
      .status(200)
      .json(
        await callService.getCallRecordings(
          req.params.callId,
          req.auth,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function recordingUrl(req, res, next) {
  try {
    res
      .status(200)
      .json(
        await callService.getRecordingDownloadUrl(
          req.params.recordingId,
          req.auth,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function adminList(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await callService.listAdminCalls(req.query));
  } catch (error) {
    next(error);
  }
}

const chatCallController = {
  ice,
  listForConversation,
  get,
  uploadRecording,
  listRecordings,
  recordingUrl,
  adminList,
};

export default chatCallController;
