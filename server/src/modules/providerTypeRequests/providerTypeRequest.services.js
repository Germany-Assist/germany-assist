import db from "../../database/index.js";
import { UniqueConstraintError } from "sequelize";
import { AppError, codedAppError } from "../../utils/error.class.js";
import AssetService from "../../services/assts.services.js";
import { getObjectFromS3 } from "../../configs/s3Configs.js";
import { PROVIDER_TYPES } from "../../configs/constants.js";

const REQUESTABLE_TYPES = ["company", "school"];
const REVIEW_STATUSES = ["pending", "approved", "rejected"];

// Stable coded error for "a pending request already exists". Used by both the
// check-then-act path and the unique-index race loser so clients always see
// the same 409 + code (review fix: the race loser previously surfaced as a
// raw 422 UniqueConstraintError).
const typeRequestPendingError = () =>
  codedAppError(
    409,
    "TYPE_REQUEST_PENDING",
    "Type request already pending",
    "A type change request is already pending review. You will see the decision here once an admin has reviewed it.",
  );

/**
 * Freelancer → company/school changes go through this request flow instead of
 * the plain profile update. The provider root submits legal details plus at
 * least one supporting document; an admin approves (which updates
 * service_providers.type and the legal fields) or rejects the request.
 */

export async function submitRequest({ auth, body, files }, t) {
  const provider = await db.ServiceProvider.findByPk(auth.relatedId, {
    transaction: t,
  });
  if (!provider) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  if (provider.type !== PROVIDER_TYPES.freelancer) {
    throw new AppError(
      409,
      "TYPE_CHANGE_NOT_NEEDED",
      true,
      "Only freelancer accounts can request a company or school account. Your account type can be changed directly in the profile editor.",
    );
  }

  const requestedType = String(body.requestedType || "").trim();
  if (!REQUESTABLE_TYPES.includes(requestedType)) {
    throw new AppError(
      422,
      "INVALID_REQUESTED_TYPE",
      true,
      "Requested type must be company or school.",
    );
  }

  const pending = await db.ProviderTypeRequest.findOne({
    where: { providerId: provider.id, status: "pending" },
    transaction: t,
  });
  if (pending) {
    throw typeRequestPendingError();
  }

  const registrationNumber = String(body.registrationNumber || "").trim();
  const vatId = String(body.vatId || "").trim();
  // A company account needs the registry and tax identifiers; a school
  // request can note them when they exist.
  if (requestedType === "company" && !registrationNumber) {
    throw new AppError(
      422,
      "REGISTRATION_NUMBER_REQUIRED",
      true,
      "The registration number (Handelsregisternummer) is required for a company account.",
    );
  }
  if (requestedType === "company" && !vatId) {
    throw new AppError(
      422,
      "VAT_ID_REQUIRED",
      true,
      "The VAT ID is required for a company account.",
    );
  }

  const uploadedFiles = Array.isArray(files) ? files.filter(Boolean) : [];
  if (uploadedFiles.length === 0) {
    throw new AppError(
      422,
      "DOCUMENTS_REQUIRED",
      true,
      "Attach at least one supporting document (for example the registration certificate).",
    );
  }

  let request;
  try {
    request = await db.ProviderTypeRequest.create(
      {
        providerId: provider.id,
        requestedType,
        status: "pending",
        legalName: String(body.legalName || "").trim(),
        registrationNumber: registrationNumber || null,
        vatId: vatId || null,
        legalAddress: String(body.legalAddress || "").trim(),
        notes: String(body.notes || "").trim() || null,
        documents: [],
      },
      { transaction: t },
    );
  } catch (error) {
    // A concurrent double-submit loses the race on the partial unique index
    // (one pending request per provider). Map it to the same coded 409 the
    // check-then-act path returns instead of a raw 422 UniqueConstraintError.
    if (error instanceof UniqueConstraintError) {
      throw typeRequestPendingError();
    }
    throw error;
  }

  const uploaded = await AssetService.uploadAsset({
    files: uploadedFiles,
    ownerId: auth.id,
    typeKey: "providerTypeRequestDocument",
    userId: auth.id,
    label: "providerTypeRequest",
    transaction: t,
  });
  const documents = (uploaded.assets || []).map((asset, index) => ({
    assetId: asset.id,
    fileName: uploadedFiles[index]?.originalname || "document",
    contentType: uploadedFiles[index]?.mimetype || null,
  }));
  await request.update({ documents }, { transaction: t });

  return request;
}

export async function getMyLatestRequest(providerId) {
  const rows = await db.ProviderTypeRequest.findAll({
    where: { providerId },
    order: [["createdAt", "DESC"]],
    limit: 1,
  });
  return rows[0] || null;
}

export async function getAdminList({ status } = {}) {
  const where = {};
  if (status && REVIEW_STATUSES.includes(status)) where.status = status;
  return db.ProviderTypeRequest.findAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: 200,
    include: [
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "email", "type"],
      },
    ],
  });
}

export async function approveRequest(requestId, adminId, t) {
  const request = await db.ProviderTypeRequest.findByPk(requestId, {
    transaction: t,
  });
  if (!request) {
    throw new AppError(404, "Type request not found", true, "Type request not found");
  }
  if (request.status !== "pending") {
    throw new AppError(
      409,
      "TYPE_REQUEST_ALREADY_REVIEWED",
      true,
      "This request has already been reviewed.",
    );
  }
  const provider = await db.ServiceProvider.findByPk(request.providerId, {
    transaction: t,
  });
  if (!provider) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  if (provider.type !== PROVIDER_TYPES.freelancer) {
    throw new AppError(
      409,
      "TYPE_REQUEST_STALE",
      true,
      "The provider account type changed after this request was submitted. Reject it and ask the provider to submit a new request if needed.",
    );
  }

  // Copy the reviewed legal details onto the profile. Empty optional values
  // in the request must not wipe existing profile data.
  const legalUpdates = {
    type: request.requestedType,
    legalName: request.legalName,
    legalAddress: request.legalAddress,
  };
  if (request.registrationNumber) {
    legalUpdates.registrationNumber = request.registrationNumber;
  }
  if (request.vatId) {
    legalUpdates.vatId = request.vatId;
  }
  await provider.update(legalUpdates, { transaction: t });

  await request.update(
    {
      status: "approved",
      reviewedBy: adminId,
      reviewedAt: new Date(),
      rejectionReason: null,
    },
    { transaction: t },
  );
  return request;
}

export async function rejectRequest(requestId, adminId, reason, t) {
  const request = await db.ProviderTypeRequest.findByPk(requestId, {
    transaction: t,
  });
  if (!request) {
    throw new AppError(404, "Type request not found", true, "Type request not found");
  }
  if (request.status !== "pending") {
    throw new AppError(
      409,
      "TYPE_REQUEST_ALREADY_REVIEWED",
      true,
      "This request has already been reviewed.",
    );
  }
  await request.update(
    {
      status: "rejected",
      reviewedBy: adminId,
      reviewedAt: new Date(),
      rejectionReason: String(reason || "").trim() || null,
    },
    { transaction: t },
  );
  return request;
}

export async function getDocumentForDownload({ auth, requestId, assetId }) {
  if (!requestId || !assetId) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }
  const request = await db.ProviderTypeRequest.findByPk(requestId);
  if (!request) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }

  const isAdmin = ["admin", "super_admin"].includes(auth?.role);
  const ownsRequest =
    auth?.relatedId != null &&
    Number(auth.relatedId) === Number(request.providerId);
  if (!isAdmin && !ownsRequest) {
    throw new AppError(
      403,
      "You cannot access this document",
      true,
      "You cannot access this document",
    );
  }

  const document = (request.documents || []).find(
    (entry) => String(entry.assetId) === String(assetId),
  );
  if (!document) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }
  const asset = await db.Asset.findByPk(document.assetId);
  if (!asset) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }

  const object = await getObjectFromS3(asset.url);
  return {
    body: object.Body,
    contentType: object.ContentType,
    contentLength: object.ContentLength,
    filename:
      document.fileName ||
      asset.label ||
      String(asset.url || "").split("/").pop() ||
      "document",
  };
}

const providerTypeRequestService = {
  submitRequest,
  getMyLatestRequest,
  getAdminList,
  approveRequest,
  rejectRequest,
  getDocumentForDownload,
};

export default providerTypeRequestService;
