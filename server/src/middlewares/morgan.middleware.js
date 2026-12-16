import morgan from "morgan";
import { httpLogger } from "../utils/loggers.js";
import { redactRequestUrl } from "../utils/logSanitizer.js";

// Combine morgan with winston, logging only a query-free path with known
// tokenized path segments redacted.

morgan.token("requestId", (req) => req.requestId);
morgan.token("safeUrl", (req) =>
  redactRequestUrl(req.originalUrl || req.url || ""),
);

export function createMorganMiddleware(logger = httpLogger) {
  const stream = {
    write: (message) => logger(message),
  };
  return morgan(
    ":method :safeUrl :status :res[content-length] - :response-time ms  [:requestId]",
    { stream },
  );
}

const morganMiddleware = createMorganMiddleware();
export default morganMiddleware;
