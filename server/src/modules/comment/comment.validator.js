import { body, param } from "express-validator";
import hashIdUtil from "../../utils/hashId.util.js";

const validHashedId = (i) => {
  const unHashed = hashIdUtil.hashIdDecode(i);
  if (!unHashed) throw new Error("invalid id");
  return true;
};

export const commentValidator = [
  body("commentBody")
    .trim()
    .isString()
    .withMessage("Body must be a string")
    .notEmpty()
    .withMessage("comment body should only be text")
    .isLength({ max: 500, min: 2 })
    .withMessage("Comment body cannot exceed 500 characters or be less that 2"),
  body("postId")
    .notEmpty()
    .withMessage("ID must be a valid id")
    .custom(validHashedId),
  body("commentId").optional().custom(validHashedId),
];

export const pinCommentValidator = [
  param("commentId").notEmpty().custom(validHashedId),
  body("isPinned")
    .exists()
    .withMessage("isPinned is required")
    .isBoolean()
    .withMessage("isPinned must be a boolean")
    .toBoolean(),
];

export const commentIdValidator = [param("commentId").notEmpty().custom(validHashedId)];
