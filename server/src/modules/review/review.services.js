import { Op } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import safetyEmissionService from "../safety/safetyEmission.service.js";

// A client may review a service once an order for it has reached a terminal
// outcome: completed, cancelled, or disputed (any dispute record on the order).
const REVIEW_ELIGIBLE_ORDER_STATUSES = ["completed", "cancelled"];

export async function canReviewService(userId, serviceId) {
  if (!userId || !serviceId) return false;
  const order = await db.Order.findOne({
    where: {
      userId,
      serviceId,
      [Op.or]: [
        { status: { [Op.in]: REVIEW_ELIGIBLE_ORDER_STATUSES } },
        { "$Dispute.id$": { [Op.ne]: null } },
      ],
    },
    include: [{ model: db.Dispute, required: false }],
    subQuery: false,
  });
  return Boolean(order);
}

export async function canReview(userId, serviceId) {
  const allowed = await canReviewService(userId, serviceId);
  if (!allowed)
    throw new AppError(
      403,
      "cant review without an eligible order",
      true,
      "You can only review a service after an order for it is completed, cancelled, or disputed"
    );
}
export const getReviews = async (serviceId) => {
  return await db.Review.findAll({
    where: { serviceId },
    attributes: ["body", "rating"],
    raw: true,
    nest: true,
    include: {
      model: db.User,
      attributes: ["firstName", "lastName", "id"],
      as: "user",
      // Deleted accounts are anonymized and paranoid soft-deleted; keep the
      // removed author attached so retained reviews still render as
      // "Deleted user" instead of disappearing or crashing.
      paranoid: false,
      required: false,
    },
  });
};
export const getReviewForUser = async (serviceId, userId) => {
  return await db.Review.findOne({
    where: { serviceId, userId },
    attributes: ["body", "rating"],
    raw: true,
  });
};
export const createReview = async (data, t) => {
  const { body, rating, serviceId, userId } = data;
  const existing = await db.Review.findOne({
    where: { userId, serviceId },
    transaction: t,
  });
  if (existing) {
    throw new AppError(
      409,
      "You have already reviewed this service",
      true,
      "You can only review a service once. Edit your existing review instead."
    );
  }
  const review = await db.Review.create(
    {
      body,
      rating,
      userId,
      serviceId,
    },
    { transaction: t }
  );
  // ADR 0013 Layer 1: signup-to-review velocity + review burst signals
  // (same transaction, so a rolled-back review leaves no signal behind).
  await safetyEmissionService.recordReviewCreatedSignal({ review, transaction: t });
  return review;
};

export const updateReview = async (data, t) => {
  const { body, rating, serviceId, userId } = data;
  const review = await db.Review.findOne({
    where: { serviceId, userId },
    transaction: t,
  });
  if (!review)
    throw new AppError(404, "no review found", true, "no review found");
  const oldRating = review.rating;
  if (body) review.body = body;
  if (rating) review.rating = rating;
  await review.save({ transaction: t });
  return oldRating;
};

export const deleteReview = async (id) => {
  const review = await db.Review.findByPk(id);
  if (!review)
    throw new AppError(404, "no reviews found", true, "no reviews found");
  return await review.destroy();
};
export const restoreReview = async (id) => {
  const review = await db.Review.findOne({ where: { id }, paranoid: false });
  if (!review)
    throw new AppError(404, "review not found", true, "review not found");
  if (!review.deletedAt)
    throw new AppError(
      400,
      "review is not deleted",
      true,
      "review is not deleted"
    );
  await review.restore();
  return review;
};
const reviewServices = {
  getReviews,
  restoreReview,
  deleteReview,
  updateReview,
  createReview,
  canReview,
  canReviewService,
  getReviewForUser,
};
export default reviewServices;
