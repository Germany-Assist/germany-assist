import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { LOG_LEVEL, NODE_ENV } from "../configs/serverConfig.js";
import { captureError } from "./sentry.util.js";
import {
  isSafeScalar,
  pickSafeMetadata,
  sanitizeErrorMessage,
  sanitizeText,
} from "./logSanitizer.js";

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const SAFE_FORMAT_METADATA_KEYS = [
  "requestId",
  "statusCode",
  "socketId",
  "event",
  "errorName",
];

winston.loggers.add("errorLogger", {
  level: LOG_LEVEL,
  format: winston.format.combine(
    winston.format.metadata(),
    winston.format.errors({ stack: true }),
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss:ms" }),
    winston.format.printf(({ timestamp, level, message, metadata, stack }) => {
      let logString = `${timestamp} ${level}: ${message}`;
      const meta = metadata?.error || metadata;
      if (meta && typeof meta === "object" && Object.keys(meta).length > 0) {
        const safeResponse = {};
        for (const key of SAFE_FORMAT_METADATA_KEYS) {
          const value = meta[key];
          if (!isSafeScalar(value)) continue;
          safeResponse[key] =
            typeof value === "string" ? sanitizeText(value) : value;
        }
        if (Object.keys(safeResponse).length > 0) {
          logString += ` | response: ${JSON.stringify(safeResponse)}`;
        }
      }

      if (stack) logString += `\n${stack}`;
      return logString;
    }),
  ),
  transports: [
    NODE_ENV === "dev"
      ? new winston.transports.Console()
      : new winston.transports.Console({
          level: "error",
          stderrLevels: ["error"],
          format: winston.format.printf(
            ({ timestamp }) =>
              `${timestamp} error occurred please check the logs`,
          ),
        }),
    new DailyRotateFile({
      filename: "./logs/errors-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "14d",
    }),
  ],
});
winston.loggers.add("httpLogger", {
  levels: levels,
  level: LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss:ms" }),
    winston.format.printf(({ timestamp, level, message, LogMetaData }) => {
      return `${timestamp} ${level}: ${LogMetaData || ""} ${message}`;
    }),
  ),
  transports: [
    new winston.transports.Console(),
    new DailyRotateFile({
      filename: "./logs/http-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "14d",
    }),
  ],
});
winston.loggers.add("debugLogger", {
  levels: levels,
  level: LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss:ms" }),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} ${level}: ${message}`;
    }),
  ),
  transports: [
    new winston.transports.Console(),
    new DailyRotateFile({
      level: "info",
      filename: "./logs/info-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "14d",
    }),
  ],
});

export const debugLogger = winston.loggers.get("debugLogger").debug;
export const infoLogger = winston.loggers.get("debugLogger").info;
export const httpLogger = winston.loggers.get("httpLogger").http;
export const rawErrorLogger = winston.loggers.get("errorLogger").error;

const buildSyntheticError = (name, message, originalStack) => {
  const safeName =
    typeof name === "string" && name.trim() ? name.trim() : "Error";
  const safeMessage = sanitizeErrorMessage(message || safeName);
  const sanitized = new Error(safeMessage);
  sanitized.name = safeName;
  let frames = "";
  if (typeof originalStack === "string" && originalStack.includes("\n")) {
    frames = originalStack.slice(originalStack.indexOf("\n"));
  }
  sanitized.stack = `${safeName}: ${safeMessage}${frames}`;
  return sanitized;
};

/**
 * Convert any error/args combination into a sanitized log payload. Only
 * allowlisted scalar metadata is retained; raw objects, request bodies,
 * headers and arg arrays are never forwarded to winston or Sentry.
 */
export function buildSafeErrorLog(error, args = []) {
  const primaryError =
    error instanceof Error
      ? error
      : args.find((arg) => arg instanceof Error) || null;
  const prefix =
    typeof error === "string" ? sanitizeErrorMessage(error) : undefined;

  let message;
  let errorName = "Error";
  let logTarget;

  if (primaryError) {
    errorName =
      typeof primaryError.name === "string" && primaryError.name.trim()
        ? primaryError.name.trim()
        : "Error";
    const safeMessage = sanitizeErrorMessage(
      primaryError.message || primaryError.name || "Error",
    );
    message = prefix ? `${prefix}: ${safeMessage}` : safeMessage;
    logTarget = buildSyntheticError(errorName, message, primaryError.stack);
  } else if (prefix !== undefined) {
    message = prefix;
    logTarget = message;
  } else if (error && typeof error === "object") {
    errorName =
      typeof error.name === "string" && error.name.trim()
        ? error.name.trim()
        : "Error";
    message = sanitizeErrorMessage(error.message || "Non-error object logged");
    logTarget = message;
  } else {
    message = sanitizeErrorMessage(String(error ?? ""));
    logTarget = message;
  }

  const baseErrorMeta = {};
  const sourceError =
    error && typeof error === "object" ? error : primaryError;
  if (sourceError) {
    const requestId = sourceError.requestId || sourceError.trace;
    const statusCode = sourceError.statusCode || sourceError.httpCode;
    if (isSafeScalar(requestId)) baseErrorMeta.requestId = requestId;
    if (isSafeScalar(statusCode)) baseErrorMeta.statusCode = statusCode;
  }
  if (primaryError) baseErrorMeta.errorName = errorName;

  const metadata = pickSafeMetadata(
    baseErrorMeta,
    ...args.filter(
      (arg) => arg && typeof arg === "object" && !(arg instanceof Error),
    ),
  );

  return {
    logTarget,
    message,
    metadata,
    sentryError: logTarget instanceof Error ? logTarget : new Error(message),
  };
}

export const errorLogger = (error, ...args) => {
  const payload = buildSafeErrorLog(error, args);
  rawErrorLogger(payload.logTarget, payload.metadata);
  captureError(payload.sentryError, { metadata: payload.metadata });
};
