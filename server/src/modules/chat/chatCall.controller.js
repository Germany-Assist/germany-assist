import callService from "./chatCall.services.js";
import authUtil from "../../utils/authorize.util.js";
import { AppError } from "../../utils/error.class.js";
import { cleanupTempUploads } from "../../configs/multer.config.js";

const ADMIN_ROLES = ["admin", "super_admin"];
const CALL_ROLES = ["client", "service_provider_root", "service_provider_rep"];

export async function ice(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, CALL_ROLES);
    res.status(200).json(await callService.getIceServers(req.auth.id));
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
    await cleanupTempUploads(req);
    res.status(201).json(recording);
  } catch (error) {
    await cleanupTempUploads(req);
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

export async function recordingAudio(req, res, next) {
  try {
    const { recording, object } = await callService.getRecordingStream(
      req.params.recordingId,
      req.auth,
    );
    res.setHeader(
      "Content-Type",
      object.ContentType || recording.mimeType || "audio/webm",
    );
    if (object.ContentLength !== undefined) {
      res.setHeader("Content-Length", object.ContentLength);
    }
    res.setHeader("Accept-Ranges", object.AcceptRanges || "bytes");
    res.setHeader("Cache-Control", "private, max-age=300");
    if (object.Body?.pipe) {
      object.Body.pipe(res);
    } else {
      const bytes = await object.Body.transformToByteArray();
      res.send(Buffer.from(bytes));
    }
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
  recordingAudio,
  adminList,
};

export default chatCallController;
