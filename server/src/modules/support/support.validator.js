import { body } from "express-validator";
import { SUPPORT_REPORT_CATEGORIES } from "../../configs/support.config.js";

export const createReportValidator = [
  body("category")
    .isIn(Object.keys(SUPPORT_REPORT_CATEGORIES))
    .withMessage("Invalid report category"),
  body("subject")
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage("Subject must be between 3 and 150 characters"),
  body("message")
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage("Details must be between 10 and 5000 characters"),
  body("pageUrl")
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 300 })
    .withMessage("Page URL is too long"),
];
