import {
  ValidationError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
} from "sequelize";
import { AppError } from "../utils/error.class.js";
import { errorLogger } from "../utils/loggers.js";

export function errorMiddleware(err, req, res, next) {
  err.trace = req.requestId;

  // App (business) errors
  if (err instanceof AppError && err.httpCode) {
    res.status(err.httpCode).json({
      success: false,
      message: err.publicMessage,
      // Preserve the optional stable error code alongside the public message.
      ...(err.code ? { code: err.code } : {}),
    });
    errorLogger(err, {
      requestId: req.requestId,
      statusCode: err.httpCode,
    });
    return;
  }

  // Unique constraint
  if (err instanceof UniqueConstraintError) {
    res.status(422).json({
      success: false,
      message: err.message ? err.message : "Resource already exists",
    });
    errorLogger(err);
    return;
  }

  // Validation errors
  if (err instanceof ValidationError) {
    const messages = err.errors.map((e) => e.message);
    res.status(422).json({
      success: false,
      message: messages.join(", "),
      errors: messages,
    });
    errorLogger(err);
    return;
  }

  // Foreign key errors
  if (err instanceof ForeignKeyConstraintError) {
    res.status(422).json({
      success: false,
      message: "Invalid reference to related resource",
    });
    errorLogger(err);
    return;
  }

  // Multer upload limits (routes without a dedicated wrapper rely on this)
  if (
    err.name === "MulterError" ||
    String(err.code || "").startsWith("LIMIT_")
  ) {
    const uploadMessages = {
      LIMIT_FILE_SIZE: [413, "Uploaded file is too large"],
      LIMIT_FILE_COUNT: [422, "Too many files uploaded"],
      LIMIT_UNEXPECTED_FILE: [422, "Unexpected file field"],
      LIMIT_FIELD_COUNT: [422, "Too many form fields"],
      LIMIT_FIELD_KEY: [422, "Form field name is too long"],
      LIMIT_FIELD_VALUE: [422, "Form field value is too long"],
      LIMIT_PART_COUNT: [422, "Upload form has too many parts"],
    };
    const [status, message] =
      uploadMessages[err.code] || [422, "Invalid upload"];
    res.status(status).json({ success: false, message });
    errorLogger(err);
    return;
  }

  // Auth errors
  if (err.name === "UnauthorizedError") {
    res.status(401).json({
      success: false,
      message: err.message,
    });
    errorLogger(err);
    return;
  }

  // Unknown errors

  res.status(500).json({
    success: false,
    message: "Oops, something went wrong",
  });
  errorLogger(err);
  return;
}
