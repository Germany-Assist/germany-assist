import { generateDownloadUrl } from "../../configs/s3Configs.js";
import AssetService from "../../services/assts.services.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import serviceProviderRepository from "../serviceProvider/serviceProvider.repository .js";
import verificationRequestMappers from "./verificationRequest.mapper.js";
import verificationRequestRepository from "./verificationRequest.repository.js";
import db from "../../database/index.js";
import { gateForCategoryId, credentialFor } from "../../configs/qualityGates.js";
import badgeService from "../../services/badge.service.js";

// Create a new verification request
async function createProvider({
  auth,
  files,
  providerId,
  t,
  relatedId,
  type,
  credentialKey = null,
  isPrimary = true,
}) {
  const exist = await verificationRequestRepository.getAllProvider(providerId);
  const unhashedRelatedId = hashIdUtil.hashIdDecode(relatedId);
  if (
    exist &&
    exist.length > 0 &&
    exist.some((i) => i.relatedId === unhashedRelatedId)
  )
    throw new AppError(
      409,
      "You already have a request for verification",
      false,
      "You already have a request for verification",
    );
  const identityStatus = exist.some(
    (i) => i.type === "identity" && i.status == "approved",
  );
  if (identityStatus == "pending") {
    throw new AppError(
      409,
      "You already have a request for verification",
      false,
      "You already have a request for verification",
    );
  }
  if (!identityStatus && type == "category")
    throw new AppError(
      404,
      "You Need to verify you identity first",
      true,
      "You Need to verify you identity first",
    );

  const verificationRequest = {
    serviceProviderId: providerId,
    type: type,
    relatedId: unhashedRelatedId,
    status: "pending",
    credentialKey: normalizeCredentialKey(type, unhashedRelatedId, credentialKey),
    isPrimary: isPrimary !== false && isPrimary !== "false",
  };
  const request = await verificationRequestRepository.createProvider(
    verificationRequest,
    t,
  );

  // Upload every document in the request, not just the first one.
  await Promise.all(
    Object.values(files)
      .flat()
      .filter(Boolean)
      .map((file) =>
        AssetService.uploadAsset({
          files: [file],
          ownerId: request.id,
          typeKey: file.fieldname,
          userId: auth.id,
          label: file.originalname?.slice(0, 120) || null,
          transaction: t,
        }),
      ),
  );

  return { message: "Create request service " };
}
function normalizeCredentialKey(type, categoryId, credentialKey) {
  if (!credentialKey) return null;
  if (type === "badge") {
    const key = String(credentialKey).slice(0, 64);
    if (!credentialFor(key)) {
      throw new AppError(422, "Unknown credential", true, "Unknown credential");
    }
    return key;
  }
  if (type !== "category") return null;
  const gate = gateForCategoryId(categoryId);
  if (!gate) return String(credentialKey).slice(0, 64);
  if (!gate.credentials.includes(String(credentialKey))) {
    throw new AppError(
      422,
      "This credential does not belong to the selected category",
      true,
      "Invalid credential for category",
    );
  }
  if (!credentialFor(credentialKey)) {
    throw new AppError(422, "Unknown credential", true, "Unknown credential");
  }
  return String(credentialKey).slice(0, 64);
}

async function getAllClient(userId) {
  const rows = await db.VerificationRequest.findAll({
    where: { userId },
    include: [
      {
        model: db.Asset,
        as: "assets",
        through: { attributes: [] },
        attributes: ["mediaType", "url", "label"],
      },
    ],
    order: [["updatedAt", "DESC"]],
  });
  return verificationRequestMappers.multiRequestMapper(rows);
}

async function createClient({ auth, files = {}, t }) {
  const existing = await db.VerificationRequest.findOne({
    where: { userId: auth.id, type: "identity" },
    order: [["updatedAt", "DESC"]],
    transaction: t,
  });
  if (existing && ["pending", "approved"].includes(existing.status)) {
    throw new AppError(
      409,
      existing.status === "approved"
        ? "Your identity is already verified"
        : "Your identity verification is already under review",
      true,
      "Verification already exists",
    );
  }

  const request = existing
    ? await existing.update({ status: "pending", adminNote: null }, { transaction: t })
    : await db.VerificationRequest.create(
        {
          userId: auth.id,
          serviceProviderId: null,
          type: "identity",
          status: "pending",
        },
        { transaction: t },
      );

  await Promise.all(
    Object.values(files)
      .flat()
      .filter(Boolean)
      .map((file) =>
        AssetService.uploadAsset({
          files: [file],
          ownerId: request.id,
          typeKey: file.fieldname,
          userId: auth.id,
          label: file.originalname?.slice(0, 120) || null,
          transaction: t,
        }),
      ),
  );

  return request;
}

async function getAllProvider(providerId) {
  const requests =
    await verificationRequestRepository.getAllProvider(providerId);
  if (requests)
    return await verificationRequestMappers.multiRequestMapper(requests);
  return null;
}
async function updateProvider({
  auth,
  files,
  providerId,
  relatedId,
  type,
  t,
  credentialKey = null,
  isPrimary = true,
}) {
  const unhashedRelatedId = hashIdUtil.hashIdDecode(relatedId);
  const filters = { type };
  if (type !== "identity") filters.relatedId = unhashedRelatedId;

  const exist = await verificationRequestRepository.getAllProvider(
    providerId,
    filters,
  );

  if (!exist || !exist[0] || exist[0].status != "adminRequest")
    throw new AppError(
      409,
      "You already have a request for verification",
      false,
      "You already have a request for verification",
    );
  const request = await verificationRequestRepository.updateAdmin(
    exist[0].id,
    {
      status: "pending",
      credentialKey: normalizeCredentialKey(
        type,
        unhashedRelatedId,
        credentialKey,
      ),
      isPrimary: isPrimary !== false && isPrimary !== "false",
    },
    t,
  );

  // Upload every replacement document supplied in this request.
  await Promise.all(
    Object.values(files)
      .flat()
      .filter(Boolean)
      .map((file) =>
        AssetService.uploadAsset({
          files: [file],
          ownerId: request.id,
          typeKey: file.fieldname,
          userId: auth.id,
          label: file.originalname?.slice(0, 120) || null,
          transaction: t,
        }),
      ),
  );

  return { message: "Create request service - not implemented" };
}

// ================== Admin ==================

// Admin: get all requests with optional filters
async function getAllAdmin(query) {
  const filters = {};
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 10;
  const offset = (page - 1) * limit;
  if (query.type) filters.type = query.type;
  if (query.status) filters.status = query.status;

  const total = await verificationRequestRepository.countRequests(filters);
  const rows = await verificationRequestRepository.getAllAdmin({
    limit,
    offset,
    filters,
  });
  const data = await verificationRequestMappers.multiRequestMapper(rows);
  const response = {
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    data,
  };
  return response;
}

async function updateAdmin(requestId, updates, t) {
  const { adminNote, status } = updates;
  const before = await db.VerificationRequest.findByPk(requestId, {
    transaction: t,
  });
  if (!before) {
    throw new AppError(
      404,
      "failed to update request",
      true,
      "failed to update request",
    );
  }
  const update = await verificationRequestRepository.updateAdmin(
    requestId,
    {
      adminNote,
      status,
    },
    t,
  );
  if (!update)
    throw new AppError(
      404,
      "failed to update request",
      true,
      "failed to update request",
    );

  if (status === "approved" && update.type === "identity") {
    if (update.serviceProviderId) {
      // Approving an identity request is what makes a company a verified
      // provider. Freelancers may publish earlier; companies are gated.
      await verificationRequestRepository.setProviderVerified(
        update.serviceProviderId,
        true,
        t,
      );
    }
    if (update.userId && !update.serviceProviderId) {
      await db.User.update(
        { identityVerified: true, identityVerifiedAt: new Date() },
        { where: { id: update.userId }, transaction: t },
      );
    }
  }

  if (status === "approved" && update.serviceProviderId) {
    if (update.type === "category" && update.credentialKey) {
      await badgeService.awardQualificationBadge({
        serviceProviderId: update.serviceProviderId,
        credentialKey: update.credentialKey,
        categoryId: update.relatedId,
        transaction: t,
      });
    }
    if (update.type === "badge") {
      // Badge requests carry the credential key that justifies the badge; the
      // badge itself is resolved through the quality-gate mapping.
      await badgeService.awardQualificationBadge({
        serviceProviderId: update.serviceProviderId,
        credentialKey: update.credentialKey,
        categoryId: update.relatedId,
        transaction: t,
      });
    }
  }

  if (
    status === "rejected" &&
    before.status === "approved" &&
    update.serviceProviderId &&
    update.credentialKey
  ) {
    await badgeService.revokeQualificationBadge({
      serviceProviderId: update.serviceProviderId,
      credentialKey: update.credentialKey,
      transaction: t,
    });
  }

  return update;
}
const verificationRequestService = {
  createProvider,
  createClient,
  getAllProvider,
  getAllClient,
  getAllAdmin,
  updateAdmin,
  updateProvider,
};

export default verificationRequestService;
