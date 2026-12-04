import db from "../../database/index.js";

async function createRequest(data, t) {
  return db.VerificationRequest.create(data, { transaction: t });
}

async function getAllProvider(serviceProviderId, filters = {}) {
  return db.VerificationRequest.findAll({
    where: { ...filters, serviceProviderId },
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
}

async function countRequests(filters = {}) {
  return await db.VerificationRequest.count({
    where: filters,
    distinct: true,
    col: "id",
  });
}
async function getAllAdmin({ limit, offset, filters }) {
  return db.VerificationRequest.findAll({
    where: filters,
    include: [
      {
        model: db.Asset,
        as: "assets",
        through: {
          attributes: [],
        },
        attributes: ["url", "label"],
      },
    ],
    order: [["updatedAt", "DESC"]],
    limit,
    offset,
  });
}

async function updateAdmin(requestId, updates, t) {
  const request = await db.VerificationRequest.findByPk(requestId, {
    transaction: t,
  });
  if (!request) return null;
  return request.update(updates, { transaction: t });
}

async function setProviderVerified(serviceProviderId, isVerified, t) {
  if (!serviceProviderId) return null;
  return db.ServiceProvider.update(
    { isVerified },
    { where: { id: serviceProviderId }, transaction: t },
  );
}

async function getApprovedCategoryIds(serviceProviderId, t) {
  if (!serviceProviderId) return [];
  const rows = await db.VerificationRequest.findAll({
    where: {
      serviceProviderId,
      type: "category",
      status: "approved",
    },
    attributes: ["relatedId"],
    transaction: t,
  });
  return rows.map((row) => row.relatedId).filter((id) => id != null);
}

const verificationRequestRepository = {
  countRequests,
  createRequest,
  getAllProvider,
  getAllAdmin,
  updateAdmin,
  setProviderVerified,
  getApprovedCategoryIds,
};

export default verificationRequestRepository;
