import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import variantRepository from "./variant.repository.js";
import db from "../../database/index.js";
import { Op } from "sequelize";

const LIVE_ORDER_STATUSES = [
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
];
const EDITABLE_SERVICE_STATUSES = ["draft", "rejected", "approved"];

async function archiveVariant(providerId, variantId) {
  const result = await variantRepository.archiveVariant(
    providerId,
    variantId,
    true,
  );
  if (!result)
    throw new AppError(
      404,
      "failed to archive Variant",
      false,
      "failed to archive Variant",
    );
  return result;
}
async function createNewVariant(providerId, body) {
  const { deliveryTime, price } = body;
  const label = String(body.label ?? "").trim();
  if (!label) {
    throw new AppError(
      422,
      "Package name is required",
      true,
      "Package name is required",
    );
  }
  const serviceId = hashIdUtil.hashIdDecode(body.serviceId);
  const data = {
    deliveryTime,
    label,
    price,
    serviceId,
  };
  const authorize = await variantRepository.authorizeVariantCreation(
    providerId,
    serviceId,
  );

  if (!authorize)
    throw new AppError(
      403,
      "unauthorized attempt",
      false,
      "unauthorized attempt",
    );
  if (authorize.type !== "oneTime") {
    throw new AppError(
      409,
      "Only one-time services can have packages",
      true,
      "Only one-time services can have packages",
    );
  }
  if (!EDITABLE_SERVICE_STATUSES.includes(authorize.status)) {
    throw new AppError(
      409,
      "This listing cannot be changed while it is not editable",
      true,
      "This listing cannot be changed while it is not editable",
    );
  }
  const provider = await db.ServiceProvider.findByPk(providerId, {
    attributes: ["type", "isVerified"],
  });
  if (provider?.type === "company" && !provider.isVerified) {
    throw new AppError(
      403,
      "Complete company verification before changing services",
      true,
      "Complete company verification before changing services",
    );
  }
  const existingOrders = await db.Order.count({
    where: {
      serviceId,
      status: { [Op.in]: LIVE_ORDER_STATUSES },
    },
  });
  if (existingOrders > 0) {
    throw new AppError(
      409,
      "Packages cannot be added after a purchase",
      true,
      "Packages cannot be added after a purchase",
    );
  }
  const existingLabels =
    await variantRepository.findActiveVariantLabels(serviceId);
  const normalizedLabel = label.toLowerCase();
  if (
    existingLabels.some(
      (existingLabel) =>
        String(existingLabel ?? "")
          .trim()
          .toLowerCase() === normalizedLabel,
    )
  ) {
    throw new AppError(
      422,
      "Package names must be unique",
      true,
      "Package names must be unique",
    );
  }
  const result = await variantRepository.createNewVariant(data);

  if (!result)
    throw new AppError(
      404,
      "failed to create Variant",
      false,
      "failed to create Variant",
    );
  return result;
}
const VariantServices = {
  createNewVariant,
  archiveVariant,
};
export default VariantServices;
