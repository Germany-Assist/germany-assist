import { generateDownloadUrl } from "../../configs/s3Configs.js";
import AssetService from "../../services/assts.services.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import serviceProviderRepository from "../serviceProvider/serviceProvider.repository .js";
import verificationRequestMappers from "./verificationRequest.mapper.js";
import verificationRequestRepository from "./verificationRequest.repository.js";

// Create a new verification request
async function createProvider({ auth, files, providerId, t, relatedId, type }) {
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
async function getAllProvider(providerId) {
  const requests =
    await verificationRequestRepository.getAllProvider(providerId);
  if (requests)
    return await verificationRequestMappers.multiRequestMapper(requests);
  return null;
}
async function updateProvider({ auth, files, providerId, relatedId, type, t }) {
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
    { status: "pending" },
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

  // Approving an identity request is what makes a company a verified provider.
  // Freelancers are allowed to publish before verification, but companies are
  // gated in the service service until this flag flips.
  if (status === "approved" && update.type === "identity") {
    await verificationRequestRepository.setProviderVerified(
      update.serviceProviderId,
      true,
      t,
    );
  }
}
const verificationRequestService = {
  createProvider,
  getAllProvider,
  getAllAdmin,
  updateAdmin,
  updateProvider,
};

export default verificationRequestService;
