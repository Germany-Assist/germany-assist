import { sequelize } from "../../configs/database.js";
import { NOTIFICATION_EVENTS } from "../../configs/constants.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import authUtil from "../../utils/authorize.util.js";
import { AppError } from "../../utils/error.class.js";
import { errorLogger } from "../../utils/loggers.js";
import hashIdUtil from "../../utils/hashId.util.js";
import verificationRequestService from "./verificationRequest.services.js";

const NOTIFIABLE_VERIFICATION_STATUSES = new Set([
  "approved",
  "rejected",
  "adminRequest",
]);

async function createProvider(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const hasPermission = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    if (!req.files || Object.values(req.files).length < 1)
      throw new AppError(
        422,
        "missing verification files",
        false,
        "missing verification files",
      );
    const results = await verificationRequestService.createProvider({
      auth: req.auth,
      files: req.files,
      type: req.body.type,
      providerId: req.auth.relatedId,
      relatedId: req.body?.relatedId,
      credentialKey: req.body?.credentialKey,
      t,
    });

    await t.commit();
    res
      .status(201)
      .json({ success: true, message: "Created request successfully" });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function updateProvider(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const hasPermission = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    if (!req.files || Object.values(req.files).length < 1)
      throw new AppError(
        422,
        "missing verification files",
        false,
        "missing verification files",
      );
    const results = await verificationRequestService.updateProvider({
      auth: req.auth,
      files: req.files,
      providerId: req.auth.relatedId,
      type: req.body.type,
      relatedId: req.body?.relatedId,
      credentialKey: req.body?.credentialKey,
      t,
    });
    await t.commit();
    res.status(200).json({ success: true });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function getAllProvider(req, res, next) {
  try {
    const hasPermission = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    const results = await verificationRequestService.getAllProvider(
      req.auth.relatedId,
    );
    res.status(200).json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
}

async function getProviderMeta(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    const meta = verificationRequestService.getProviderVerificationMeta();
    res.status(200).json({ success: true, data: meta });
  } catch (error) {
    next(error);
  }
}

// ================== Client ==================

async function createClient(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    if (!req.files || Object.values(req.files).flat().filter(Boolean).length < 1) {
      throw new AppError(
        422,
        "Upload a passport/national ID and a selfie",
        true,
        "missing verification files",
      );
    }
    await verificationRequestService.createClient({
      auth: req.auth,
      files: req.files,
      t,
    });
    await t.commit();
    res
      .status(201)
      .json({ success: true, message: "Verification submitted for review" });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function getAllClient(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const results = await verificationRequestService.getAllClient(req.auth.id);
    res.status(200).json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
}

// ================== Admin ==================

async function getAllAdmin(req, res, next) {
  try {
    const hasPermission = await authUtil.checkRoleAndPermission(req.auth, [
      "admin",
      "super_admin",
    ]);
    const { data, meta } = await verificationRequestService.getAllAdmin(
      req.query,
    );
    res.status(200).json({ success: true, data, meta });
  } catch (error) {
    next(error);
  }
}

function contentDisposition(filename) {
  const name = String(filename || "document")
    .replace(/[\r\n"]/g, "_")
    .slice(0, 180);
  const ascii = name.replace(/[^\x20-\x7E]/g, "_") || "document";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

async function downloadAsset(req, res, next) {
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "client",
      "service_provider_root",
      "service_provider_rep",
      "admin",
      "super_admin",
    ]);
    const requestId = hashIdUtil.hashIdDecode(req.params.id);
    const assetId = Number(req.params.assetId);
    const { body, contentType, contentLength, filename } =
      await verificationRequestService.getAssetForDownload({
        auth: {
          id: user.id,
          role: user.UserRole.role,
          relatedId: user.UserRole.relatedId,
        },
        requestId,
        assetId,
      });

    res.setHeader("Content-Type", contentType || "application/octet-stream");
    res.setHeader("Content-Disposition", contentDisposition(filename));
    if (contentLength) res.setHeader("Content-Length", String(contentLength));
    body.pipe(res);
  } catch (error) {
    next(error);
  }
}

async function updateAdmin(req, res, next) {
  const t = await sequelize.transaction();
  let result;

  try {
    const hasPermission = await authUtil.checkRoleAndPermission(req.auth, [
      "admin",
      "super_admin",
    ]);
    const requestId = hashIdUtil.hashIdDecode(req.params.id);
    result = await verificationRequestService.updateAdmin(requestId, req.body, t);
    await t.commit();
  } catch (error) {
    if (!t.finished) await t.rollback();
    return next(error);
  }

  // Notify the submitter when the decision changes. Asking for more input
  // again with a new note is also a decision change for the submitter.
  const { request, previousStatus, previousNote } = result;
  const statusChanged = request.status !== previousStatus;
  const noteChanged =
    (request.adminNote || null) !== (previousNote || null);
  const shouldNotify =
    NOTIFIABLE_VERIFICATION_STATUSES.has(request.status) &&
    (statusChanged || (request.status === "adminRequest" && noteChanged));

  if (shouldNotify) {
    try {
      await notificationQueue.add(
        NOTIFICATION_EVENTS.VERIFICATION.STATUS_UPDATED,
        { requestId: request.id },
      );
    } catch (error) {
      errorLogger("Failed queueing verification status notification", error);
    }
  }

  return res
    .status(200)
    .json({ success: true, message: "Successfully updated the request" });
}

const verificationRequestController = {
  getAllAdmin,
  downloadAsset,
  updateAdmin,
  createProvider,
  getAllProvider,
  getProviderMeta,
  updateProvider,
  createClient,
  getAllClient,
};

export default verificationRequestController;
