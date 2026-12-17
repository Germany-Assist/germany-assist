import { body } from "express-validator";
export const validateUpdateRead = [
  //cant be empty array or less than one length
  body("notificationIds")
    .isArray({ min: 1, max: 500 })
    .withMessage(
      "notificationIds must be an array with between 1 and 500 ids",
    ),
  body("markAs")
    .optional()
    .isIn(["read", "unread"])
    .withMessage('markAs must be either "read" or "unread"'),
];
