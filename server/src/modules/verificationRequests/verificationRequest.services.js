import { generateDownloadUrl, getObjectFromS3 } from "../../configs/s3Configs.js";
import AssetService from "../../services/assts.services.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import serviceProviderRepository from "../serviceProvider/serviceProvider.repository .js";
import verificationRequestMappers from "./verificationRequest.mapper.js";
import verificationRequestRepository from "./verificationRequest.repository.js";
import db from "../../database/index.js";
import {
  gateForCategoryId,
  credentialFor,
  CREDENTIALS,
  QUALITY_GATES,
} from "../../configs/qualityGates.js";
import badgeService from "../../services/badge.service.js";

const VERIFICATION_TYPES = ["identity", "category", "badge"];
const ACTIVE_SERVICE_REQUEST_STATUSES = ["pending", "approved", "adminRequest"];

function assertVerificationType(type) {
  if (!VERIFICATION_TYPES.includes(type)) {
    throw new AppError(
      422,
      "Verification type must be identity or category",
      true,
      "Invalid verification type",
    );
  }
}

function sameRelatedId(left, right) {
  if (left === null || left === undefined) return right === null || right === undefined;
  if (right === null || right === undefined) return false;
  return Number(left) === Number(right);
}

// Create a new verification request
async function createProvider({
  auth,
  files,
  providerId,
  t,
  relatedId,
  type,
  credentialKey = null,
}) {
  assertVerificationType(type);
  const exist = await verificationRequestRepository.getAllProvider(providerId);
  const unhashedRelatedId = hashIdUtil.hashIdDecode(relatedId);
  if (type !== "identity" && !unhashedRelatedId) {
    throw new AppError(
      422,
      "Select a valid category for this request",
      true,
      "Invalid category",
    );
  }
  // Normalise before the duplicate check so the comparison uses the same
  // credential key that will be stored.
  const normalizedCredential = normalizeCredentialKey(
    type,
    unhashedRelatedId,
    credentialKey,
  );

  // A provider can hold several credentials for the same category (one badge
  // per credential), so only an exact repeat of the same credential is a
  // duplicate. Identity requests are one per provider regardless of the
  // legacy relatedId stored on signup. Requests that were rejected may be
  // submitted again.
  const duplicate = (exist || []).some((request) => {
    if (request.type !== type) return false;
    if (type !== "identity" && !sameRelatedId(request.relatedId, unhashedRelatedId)) {
      return false;
    }
    const sameCredential = normalizedCredential
      ? request.credentialKey === normalizedCredential
      : !request.credentialKey;
    return (
      sameCredential &&
      ACTIVE_SERVICE_REQUEST_STATUSES.includes(request.status)
    );
  });
  if (duplicate)
    throw new AppError(
      409,
      "You already have a request for verification",
      false,
      "You already have a request for verification",
    );

  // Identity and category requests can be submitted together. The ordering is
  // enforced when an admin approves the category (see updateAdmin), not when
  // the provider submits it.
  const verificationRequest = {
    userId: auth.id,
    serviceProviderId: providerId,
    type: type,
    relatedId: unhashedRelatedId,
    status: "pending",
    credentialKey: normalizedCredential,
    // Every category request is a main category; there is no secondary.
    isPrimary: true,
  };
  const request = await verificationRequestRepository.createRequest(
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
  if (!gate) {
    const key = String(credentialKey).slice(0, 64);
    if (!credentialFor(key)) {
      throw new AppError(422, "Unknown credential", true, "Unknown credential");
    }
    return key;
  }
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

// The provider portal reads the credential catalogue and category gates from
// the server so the client never keeps a stale parallel copy. Categories are
// exposed by both their public title and hashed id (the id the API accepts).
function getProviderVerificationMeta() {
  return {
    credentials: Object.entries(CREDENTIALS).map(([key, credential]) => ({
      key,
      label: credential.label,
      badgeKey: credential.badge || null,
    })),
    categories: Object.entries(QUALITY_GATES).map(([title, gate]) => ({
      title,
      label: gate.label,
      categoryId: hashIdUtil.hashIdEncode(gate.categoryId),
      credentials: [...gate.credentials],
    })),
  };
}

async function getAllClient(userId) {
  const rows = await db.VerificationRequest.findAll({
    where: { userId },
    include: [
      {
        model: db.Asset,
        as: "assets",
        through: { attributes: [] },
        attributes: ["id", "mediaType", "url", "label"],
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
  if (!requests) return null;
  const mapped = await verificationRequestMappers.multiRequestMapper(requests);
  const categoryIds = [
    ...new Set(
      requests
        .filter(
          (request) =>
            request.type === "category" && request.relatedId != null,
        )
        .map((request) => request.relatedId),
    ),
  ];
  if (categoryIds.length === 0) return mapped;
  const categories = await db.Category.findAll({
    where: { id: categoryIds },
    attributes: ["id", "label", "title"],
    paranoid: false,
  });
  const labels = new Map(
    categories.map((category) => [
      Number(category.id),
      category.label || category.title || null,
    ]),
  );
  return mapped.map((row, index) => {
    const source = requests[index];
    if (!source || source.type !== "category") return row;
    return {
      ...row,
      categoryLabel:
        source.relatedId != null
          ? labels.get(Number(source.relatedId)) || null
          : null,
    };
  });
}
async function updateProvider({
  auth,
  files,
  providerId,
  relatedId,
  type,
  t,
  credentialKey = null,
}) {
  assertVerificationType(type);
  const unhashedRelatedId = hashIdUtil.hashIdDecode(relatedId);
  if (type !== "identity" && !unhashedRelatedId) {
    throw new AppError(
      422,
      "Select a valid category for this request",
      true,
      "Invalid category",
    );
  }
  const filters = { type };
  if (type !== "identity") filters.relatedId = unhashedRelatedId;

  const exist = await verificationRequestRepository.getAllProvider(
    providerId,
    filters,
  );
  const normalizedCredential = normalizeCredentialKey(
    type,
    unhashedRelatedId,
    credentialKey,
  );

  const adminRequests = (exist || []).filter(
    (item) => item.status === "adminRequest",
  );
  // Target the exact credential being resubmitted. A legacy adminRequest
  // without a credential key may be upgraded once, but an unrelated
  // credential request must never be repurposed silently.
  const target =
    adminRequests.find(
      (item) => (item.credentialKey || null) === normalizedCredential,
    ) ||
    adminRequests.find((item) => !item.credentialKey);
  if (!target)
    throw new AppError(
      409,
      "You already have a request for verification",
      false,
      "You already have a request for verification",
    );
  const request = await verificationRequestRepository.updateAdmin(
    target.id,
    {
      status: "pending",
      credentialKey: normalizedCredential,
      adminNote: null,
      isPrimary: true,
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

  return { message: "Verification request updated" };
}

// ================== Admin ==================

// Admin: get all requests with optional filters
async function getAllAdmin(query) {
  const filters = {};
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || 10, 1),
    100,
  );
  const offset = (page - 1) * limit;
  if (query.type) filters.type = query.type;
  if (query.status) filters.status = query.status;

  const total = await verificationRequestRepository.countRequests(filters);
  const statusCounts = await verificationRequestRepository.countByStatus({
    type: query.type,
  });
  const rows = await verificationRequestRepository.getAllAdmin({
    limit,
    offset,
    filters,
  });
  const approvedIdentityProviderIds =
    await verificationRequestRepository.getProviderIdsWithApprovedIdentity(
      rows.map((row) => row.serviceProviderId),
    );
  const data = await verificationRequestMappers.multiRequestMapper(rows, {
    approvedIdentityProviderIds,
  });
  const response = {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      counts: {
        pending: statusCounts.pending || 0,
        approved: statusCounts.approved || 0,
        adminRequest: statusCounts.adminRequest || 0,
        rejected: statusCounts.rejected || 0,
      },
    },
    data,
  };
  return response;
}

// Stream one verification document to an admin or to the account that owns
// the request. Presigned S3 URLs are not usable by the browser in this
// deployment (the signing endpoint is the compose-internal `localstack` host),
// so the API proxies the object and forces a download.
async function getAssetForDownload({ auth, requestId, assetId }) {
  if (!requestId || !assetId) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }

  const request = await db.VerificationRequest.findByPk(requestId, {
    include: [
      {
        model: db.Asset,
        as: "assets",
        through: { attributes: [] },
        attributes: ["id", "url", "label", "mediaType"],
      },
    ],
  });
  if (!request) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }

  const isAdmin = ["admin", "super_admin"].includes(auth?.role);
  const ownsProviderRequest =
    request.serviceProviderId != null &&
    auth?.relatedId != null &&
    Number(auth.relatedId) === Number(request.serviceProviderId);
  const ownsClientRequest =
    request.userId != null &&
    auth?.id != null &&
    Number(auth.id) === Number(request.userId);

  if (!isAdmin && !ownsProviderRequest && !ownsClientRequest) {
    throw new AppError(
      403,
      "You cannot access this document",
      true,
      "You cannot access this document",
    );
  }

  const asset = (request.assets || []).find(
    (row) => String(row.id) === String(assetId),
  );
  if (!asset) {
    throw new AppError(404, "Document not found", true, "Document not found");
  }

  const object = await getObjectFromS3(asset.url);
  return {
    body: object.Body,
    contentType: object.ContentType,
    contentLength: object.ContentLength,
    filename:
      asset.label || String(asset.url || "").split("/").pop() || "document",
  };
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

  // Category verifications depend on the provider's identity. Providers may
  // submit both at once, but an admin cannot approve a category until the
  // identity request for the same provider is approved.
  if (
    status === "approved" &&
    before.type === "category" &&
    before.serviceProviderId &&
    !(await verificationRequestRepository.hasApprovedIdentity(
      before.serviceProviderId,
      t,
    ))
  ) {
    throw new AppError(
      409,
      "Identity verification must be approved before the category request can be approved",
      true,
      "Approve the provider's identity verification before approving this category request.",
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

  if (
    status === "approved" &&
    update.serviceProviderId &&
    (update.type === "category" || update.type === "badge")
  ) {
    // Credentials are the evidence; badges are derived from them. Syncing all
    // approved credentials means approving a category request awards its badge
    // without a separate badge submission, and older approvals still backfill.
    await badgeService.syncQualificationBadges(update.serviceProviderId, {
      transaction: t,
    });
  }

  if (
    status === "rejected" &&
    before.status === "approved" &&
    update.type === "identity"
  ) {
    if (update.serviceProviderId) {
      await verificationRequestRepository.setProviderVerified(
        update.serviceProviderId,
        false,
        t,
      );
    } else if (update.userId) {
      await db.User.update(
        { identityVerified: false, identityVerifiedAt: null },
        { where: { id: update.userId }, transaction: t },
      );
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

  return {
    request: update,
    previousStatus: before.status,
    previousNote: before.adminNote,
  };
}
const verificationRequestService = {
  createProvider,
  createClient,
  getProviderVerificationMeta,
  getAllProvider,
  getAllClient,
  getAllAdmin,
  getAssetForDownload,
  updateAdmin,
  updateProvider,
};

export default verificationRequestService;
