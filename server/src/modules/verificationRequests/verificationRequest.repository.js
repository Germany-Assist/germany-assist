import { fn, col } from "sequelize";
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
        attributes: ["id", "mediaType", "url", "label"],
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

// Counts per status for the admin status tabs. The status filter is
// intentionally ignored so every tab shows its own total; the type filter is
// kept so the counts match the rows the table can return.
async function countByStatus(filters = {}) {
  const where = {};
  if (filters.type) where.type = filters.type;
  const rows = await db.VerificationRequest.findAll({
    where,
    attributes: ["status", [fn("COUNT", col("id")), "count"]],
    group: ["status"],
    raw: true,
  });
  return rows.reduce((counts, row) => {
    counts[row.status] = Number(row.count);
    return counts;
  }, {});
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
        attributes: ["id", "mediaType", "url", "label"],
      },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "email", "isVerified"],
        required: false,
      },
      {
        model: db.User,
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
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

// A provider's category requests can only be approved once its identity
// verification is approved. Both helpers answer that question: the first for
// one provider, the second for a page of admin rows so the UI can warn before
// the admin clicks approve.
async function hasApprovedIdentity(serviceProviderId, t) {
  if (!serviceProviderId) return false;
  const count = await db.VerificationRequest.count({
    where: { serviceProviderId, type: "identity", status: "approved" },
    transaction: t,
  });
  return count > 0;
}

async function getProviderIdsWithApprovedIdentity(serviceProviderIds, t) {
  const ids = [...new Set((serviceProviderIds || []).filter(Boolean))];
  if (ids.length === 0) return new Set();
  const rows = await db.VerificationRequest.findAll({
    where: { serviceProviderId: ids, type: "identity", status: "approved" },
    attributes: ["serviceProviderId"],
    transaction: t,
  });
  return new Set(rows.map((row) => row.serviceProviderId));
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
  countByStatus,
  createRequest,
  getAllProvider,
  getAllAdmin,
  updateAdmin,
  setProviderVerified,
  hasApprovedIdentity,
  getProviderIdsWithApprovedIdentity,
  getApprovedCategoryIds,
};

export default verificationRequestRepository;
