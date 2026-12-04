import { body, param } from "express-validator";
import hashIdUtil from "../../utils/hashId.util.js";

const validHashedId = (i) => {
  const unHashed = hashIdUtil.hashIdDecode(i);
  if (!unHashed) throw new Error("invalid id");
  return true;
};

export const createPostValidator = [
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty")
    .isString()
    .withMessage("Description must be a string")
    .isLength({ min: 5, max: 1000 })
    .withMessage("Description must be between 5 and 1000 characters"),
  body("isPinned").optional().isBoolean().toBoolean(),
  body("timelineId")
    .notEmpty()
    .withMessage("service id cannot be empty")
    .custom(validHashedId),
];

export const pinPostValidator = [
  param("postId").notEmpty().custom(validHashedId),
  body("isPinned")
    .exists()
    .withMessage("isPinned is required")
    .isBoolean()
    .withMessage("isPinned must be a boolean")
    .toBoolean(),
];
