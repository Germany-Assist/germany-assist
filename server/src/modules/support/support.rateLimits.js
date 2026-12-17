import {
  createRateLimit,
  envInt,
  resolveClientIp,
} from "../../middlewares/rateLimit.js";

const HOUR_MS = 60 * 60 * 1000;
const RATE_LIMITED_MESSAGE =
  "Too many support reports. Please try again later.";

const limiter = createRateLimit([
  {
    name: "support-report-user",
    key: (req) => (req.auth?.id ? `user:${req.auth.id}` : null),
    limit: () => envInt("SUPPORT_REPORT_RATE_LIMIT_USER", 5),
    windowMs: HOUR_MS,
    message: RATE_LIMITED_MESSAGE,
  },
  {
    name: "support-report-ip",
    key: (req) => resolveClientIp(req),
    limit: () => envInt("SUPPORT_REPORT_RATE_LIMIT_IP", 20),
    windowMs: HOUR_MS,
    message: RATE_LIMITED_MESSAGE,
  },
]);

/**
 * Per-user (5/hour) and per-IP (20/hour) intake limiter built on the shared
 * fixed-window core. The shared helper returns `{ success: false, message }`;
 * support clients also receive a stable `code` to map to localized copy.
 */
export async function supportReportRateLimit(req, res, next) {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 429 && body && body.success === false) {
      return originalJson({
        ...body,
        code: "SUPPORT_RATE_LIMITED",
        message: RATE_LIMITED_MESSAGE,
      });
    }
    return originalJson(body);
  };
  return limiter(req, res, (error) => {
    res.json = originalJson;
    next(error);
  });
}

export default supportReportRateLimit;
