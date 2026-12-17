import { sequelize } from "../../configs/database.js";
import reviewServices from "./review.services.js";
import serviceServices from "../service/service.services.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";

export async function createReview(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"], false);
    const { body, rating } = req.body;
    const serviceId = hashIdUtil.hashIdDecode(req.body.id);
    await reviewServices.canReview(req.auth.id, serviceId);
    await reviewServices.createReview(
      {
        body,
        rating,
        serviceId,
        userId: req.auth.id,
      },
      t
    );
    await serviceServices.recomputeServiceReviewAggregates(serviceId, {
      transaction: t,
    });
    await t.commit();
    res.sendStatus(201);
  } catch (error) {
    if (!t.finished) await t.rollback();
    next(error);
  }
}

export async function updateReview(req, res, next) {
  const t = await sequelize.transaction();
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"], false);
    const { body, rating } = req.body;
    const serviceId = hashIdUtil.hashIdDecode(req.body.id);
    await reviewServices.updateReview(
      {
        body,
        rating,
        serviceId,
        userId: req.auth.id,
      },
      t
    );
    await serviceServices.recomputeServiceReviewAggregates(serviceId, {
      transaction: t,
    });
    await t.commit();
    res.sendStatus(200);
  } catch (error) {
    if (!t.finished) await t.rollback();
    next(error);
  }
}
const reviewAuthorName = (user) => {
  const name = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || "Deleted user";
};

//TODO this needs to be updated
export const getReviewByServiceId = async (req, res, next) => {
  try {
    const serviceId = hashIdUtil.hashIdDecode(req.params.serviceId);
    if (!serviceId) {
      return res.status(404).send({ message: "Service not found" });
    }
    const reviewMapper = (review) => {
      const author = review.user || null;
      return {
        ...review,
        user: {
          name: reviewAuthorName(author),
          id: author?.id ? hashIdUtil.hashIdEncode(author.id) : null,
        },
      };
    };
    const reviews = await reviewServices.getReviews(serviceId);
    res.status(200).send(reviews.map((r) => reviewMapper(r)));
  } catch (error) {
    next(error);
  }
};
export const getReviewByServiceIdForUser = async (req, res, next) => {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"], false);
    const serviceId = hashIdUtil.hashIdDecode(req.params.serviceId);
    const review = await reviewServices.getReviewForUser(
      serviceId,
      req.auth.id
    );
    res.status(200).send(review);
  } catch (error) {
    next(error);
  }
};
export const getReviewEligibility = async (req, res, next) => {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"], false);
    const serviceId = hashIdUtil.hashIdDecode(req.params.serviceId);
    if (!serviceId) {
      return res.status(404).send({ message: "Service not found" });
    }
    const canReview = await reviewServices.canReviewService(
      req.auth.id,
      serviceId
    );
    res.status(200).send({ canReview });
  } catch (error) {
    next(error);
  }
};
const reviewController = {
  updateReview,
  createReview,
  getReviewByServiceId,
  getReviewByServiceIdForUser,
  getReviewEligibility,
};
export default reviewController;
