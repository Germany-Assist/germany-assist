import { validationResult } from "express-validator";
import { AppError } from "../utils/error.class.js";

export const validateExpress = (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const safeErrors = errors.array().map(({ type, msg, path, location }) => ({
        type,
        msg,
        path,
        location,
      }));
      const err = new AppError(422, "Validation failed", true, {
        errors: safeErrors,
      });
      err.appendTrace(req.requestId);
      throw err;
    }
    next();
  } catch (error) {
    next(error);
  }
};
