import { sequelize } from "../../configs/database.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { AppError } from "../../utils/error.class.js";
import providerTypeRequestService from "./providerTypeRequest.services.js";

function mapRequest(row) {
  if (!row) return null;
  const plain = row.toJSON ? row.toJSON() : row;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    requestedType: plain.requestedType,
    status: plain.status,
    legalName: plain.legalName,
    registrationNumber: plain.registrationNumber,
    vatId: plain.vatId,
    legalAddress: plain.legalAddress,
    notes: plain.notes,
    documents: plain.documents || [],
    rejectionReason: plain.rejectionReason,
    reviewedAt: plain.reviewedAt,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    provider: plain.ServiceProvider
      ? {
          id: plain.ServiceProvider.id,
          name: plain.ServiceProvider.name,
          email: plain.ServiceProvider.email,
          type: plain.ServiceProvider.type,
        }
      : undefined,
  };
}

async function submit(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["service_provider_root"]);
    const request = await providerTypeRequestService.submitRequest(
      { auth: req.auth, body: req.body, files: req.files },
      t,
    );
    await t.commit();
    res.status(201).json({ success: true, data: mapRequest(request) });
  } catch (error) {
    if (!t.finished) await t.rollback();
    next(error);
  }
}

async function getMyRequest(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    const request = await providerTypeRequestService.getMyLatestRequest(
      req.auth.relatedId,
    );
    res.status(200).json({ success: true, data: mapRequest(request) });
  } catch (error) {
    next(error);
  }
}

async function adminList(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["admin", "super_admin"]);
    const rows = await providerTypeRequestService.getAdminList({
      status: req.query.status,
    });
    res.status(200).json({
      success: true,
      data: rows.map((row) => mapRequest(row)),
    });
  } catch (error) {
    next(error);
  }
}

async function approve(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const admin = await authUtil.checkRoleAndPermission(req.auth, [
      "admin",
      "super_admin",
    ]);
    const requestId = hashIdUtil.hashIdDecode(req.params.id);
    if (!requestId) {
      throw new AppError(404, "Type request not found", true, "Type request not found");
    }
    const request = await providerTypeRequestService.approveRequest(
      requestId,
      admin.id,
      t,
    );
    await t.commit();
    res.status(200).json({ success: true, data: mapRequest(request) });
  } catch (error) {
    if (!t.finished) await t.rollback();
    next(error);
  }
}

async function reject(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const admin = await authUtil.checkRoleAndPermission(req.auth, [
      "admin",
      "super_admin",
    ]);
    const requestId = hashIdUtil.hashIdDecode(req.params.id);
    if (!requestId) {
      throw new AppError(404, "Type request not found", true, "Type request not found");
    }
    const request = await providerTypeRequestService.rejectRequest(
      requestId,
      admin.id,
      req.body?.rejectionReason,
      t,
    );
    await t.commit();
    res.status(200).json({ success: true, data: mapRequest(request) });
  } catch (error) {
    if (!t.finished) await t.rollback();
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

async function downloadDocument(req, res, next) {
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
      "admin",
      "super_admin",
    ]);
    const requestId = hashIdUtil.hashIdDecode(req.params.id);
    const assetId = Number(req.params.assetId);
    const { body, contentType, contentLength, filename } =
      await providerTypeRequestService.getDocumentForDownload({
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

const providerTypeRequestController = {
  submit,
  getMyRequest,
  adminList,
  approve,
  reject,
  downloadDocument,
};

export default providerTypeRequestController;
