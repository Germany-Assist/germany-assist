import db from "../database/index.js";
import { AppError } from "../utils/error.class.js";
import { gateForCategoryId } from "../configs/qualityGates.js";

/**
 * Enforces typed categories: a category counts as verified when an approved
 * request exists and either (a) no typed requests exist yet (legacy data) or
 * (b) at least one approved typed credential matches the category gate.
 */
export async function getGateState(serviceProviderId, categoryId, transaction) {
  const gate = gateForCategoryId(categoryId);
  const requests = await db.VerificationRequest.findAll({
    where: {
      serviceProviderId,
      type: "category",
      relatedId: categoryId,
      status: "approved",
    },
    attributes: ["id", "credentialKey"],
    transaction,
  });
  if (!requests.length) {
    return { approved: false, gate, requests, typed: false, satisfied: false };
  }
  const typedRequests = requests.filter((row) => row.credentialKey);
  const typed = typedRequests.length > 0;
  // Legacy approved requests (created before typed credentials) keep working
  // until the provider edits the listing, which re-runs this check.
  const satisfied =
    !gate || !typed
      ? true
      : typedRequests.some((row) => gate.credentials.includes(row.credentialKey));
  return { approved: true, gate, requests, typed, satisfied };
}

export async function assertCategoryGate(
  serviceProviderId,
  categoryId,
  transaction,
) {
  const state = await getGateState(serviceProviderId, categoryId, transaction);
  if (!state.approved) {
    throw new AppError(
      403,
      "Verify this service category before creating services",
      true,
      "Verify this service category before creating services",
    );
  }
  if (!state.satisfied) {
    throw new AppError(
      403,
      `Upload the required credential: ${state.gate?.label || "category credential"}`,
      true,
      "Category credential missing",
    );
  }
  return state;
}

export const qualityGateService = { getGateState, assertCategoryGate };
export default qualityGateService;
