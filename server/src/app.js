import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { v4 as uuidv4 } from "uuid";
import apiRouter from "./routes/index.routes.js";
import paymentsRouter from "./modules/payment/payments.routes.js";
import morganMiddleware from "./middlewares/morgan.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { AppError } from "./utils/error.class.js";
import { FRONTEND_URL, NODE_ENV } from "./configs/serverConfig.js";
import { buildHelmetOptions } from "./configs/securityHeaders.js";
import setupSwagger from "./docs/swagger.js";
import path from "node:path";
import fs from "node:fs/promises";
import db from "./database/index.js";
import hashIdUtil from "./utils/hashId.util.js";
import {
  generateDownloadUrl,
  getObjectFromS3,
  objectKeyFromUrl,
  PUBLIC_MEDIA_PREFIXES,
  stableDisplayImageUrl,
} from "./configs/s3Configs.js";
import { sequelize } from "./configs/database.js";
import redis from "./configs/redis.js";

const isProd = NODE_ENV === "production";
export const app = express();

app.use((req, res, next) => {
  req.requestId = uuidv4();
  next();
});

// Stripe signs the raw request body. This route must be mounted before
// express.json(), otherwise the signature check always fails.
app.use("/payments", paymentsRouter);

app.use(express.json());
app.use(cookieParser());

// HSTS stays off here because nginx owns it; upgrade-insecure-requests is
// enabled only for HTTPS deployments (production/staging), not local HTTP.
app.use(helmet(buildHelmetOptions(NODE_ENV)));

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
);

app.set("trust proxy", 1);
app.use(morganMiddleware);

app.use("/api", apiRouter);

app.get("/health", (_, res) => {
  res.status(200).json({
    status: "ok",
    service: "germany-assist",
    env: NODE_ENV || "unknown",
    commit: process.env.APP_COMMIT_SHA || null,
    buildTime: process.env.APP_BUILD_TIME || null,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get("/ready", async (_, res) => {
  if (!app.locals.startupComplete) {
    return res.status(503).json({
      status: "starting",
      env: NODE_ENV || "unknown",
      commit: process.env.APP_COMMIT_SHA || null,
      timestamp: new Date().toISOString(),
    });
  }

  const checks = { database: false, redis: false };

  try {
    await sequelize.authenticate();
    checks.database = true;
  } catch {
    checks.database = false;
  }

  try {
    if (redis?.fake) {
      checks.redis = true;
    } else if (redis?.status === "ready" && typeof redis.ping === "function") {
      await redis.ping();
      checks.redis = true;
    }
  } catch {
    checks.redis = false;
  }

  const ready = checks.database && checks.redis;
  res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "not_ready",
    env: NODE_ENV || "unknown",
    commit: process.env.APP_COMMIT_SHA || null,
    checks,
    timestamp: new Date().toISOString(),
  });
});

if (!isProd) {
  await setupSwagger(app);
}

// if (isProd) {
const clientPath = path.join(process.cwd(), "public");

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const resolveShareImage = async (asset) => {
  if (!asset?.url) return null;
  // Public-prefix pictures get the stable /media URL (crawlers cannot use
  // expiring presigned URLs); private media keeps the signed fallback.
  const stable = stableDisplayImageUrl(asset.url);
  if (stable) return stable;
  if (/^(https?:\/\/|\/)/i.test(asset.url)) return asset.url;
  try {
    return await generateDownloadUrl(asset.url);
  } catch {
    return null;
  }
};

/**
 * Social crawlers do not execute the SPA, so a service link needs its title,
 * description and thumbnail in the initial HTML to render a rich preview.
 * The React app takes over as usual after the page loads.
 */
async function serviceSharePreview(req, res, next) {
  try {
    const id = hashIdUtil.hashIdDecode(req.params.id);
    if (!id) return next();
    const service = await db.Service.findOne({
      where: { id, status: "approved" },
      include: [
        {
          model: db.Asset,
          as: "assets",
          attributes: ["url", "thumb", "mediaType", "name"],
          required: false,
        },
        {
          model: db.ServiceProvider,
          attributes: ["name"],
          required: false,
        },
      ],
    });
    if (!service) return next();

    const indexPath = path.join(clientPath, "index.html");
    let html = await fs.readFile(indexPath, "utf8");
    const plain = service.toJSON();
    const assets = plain.assets || [];
    const order = Array.isArray(plain.mediaOrder) ? plain.mediaOrder : [];
    const rank = new Map(order.map((name, index) => [String(name), index]));
    const ordered = [...assets].sort(
      (a, b) =>
        (rank.get(String(a.name)) ?? Infinity) -
        (rank.get(String(b.name)) ?? Infinity),
    );
    const image = await resolveShareImage(
      ordered.find((asset) => !asset.thumb && asset.mediaType === "image") ||
        ordered.find((asset) => !asset.thumb) ||
        ordered[0],
    );
    const description = String(plain.description || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
    const title = `${plain.title} | Germany Assist`;
    const canonical = `${FRONTEND_URL}/service/${req.params.id}`;

    const tags = [
      `<meta property="og:type" content="product" />`,
      `<meta property="og:site_name" content="Germany Assist" />`,
      `<meta property="og:title" content="${escapeHtml(title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
      image
        ? `<meta property="og:image" content="${escapeHtml(image)}" />`
        : "",
      `<meta name="twitter:card" content="${
        image ? "summary_large_image" : "summary"
      }" />`,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      image
        ? `<meta name="twitter:image" content="${escapeHtml(image)}" />`
        : "",
    ]
      .filter(Boolean)
      .join("\n    ");

    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      () => `<title>${escapeHtml(title)}</title>`,
    );
    html = html.replace("</head>", () => `    ${tags}\n  </head>`);
    res.status(200).type("html").send(html);
  } catch {
    next();
  }
}

app.get("/service/:id", serviceSharePreview);

/**
 * Social crawlers do not execute the SPA, so a referral link needs its
 * title, description and thumbnail in the initial HTML to render a rich
 * preview on WhatsApp, LinkedIn, Twitter/X, Slack, etc. (ADR 0018 D4).
 * Regular browsers fall through to the SPA, which sets the ga_ref cookie
 * and redirects to signup as usual.
 */
async function referralSharePreview(req, res, next) {
  try {
    const code = String(req.params.code || "").trim();
    if (!code) return next();
    const profile = await db.AffiliateProfile.findOne({
      where: { referralCode: code, status: "active" },
      attributes: ["id", "referralCode"],
    });
    if (!profile) return next();

    const indexPath = path.join(clientPath, "index.html");
    let html = await fs.readFile(indexPath, "utf8");
    const canonical = `${String(FRONTEND_URL || "").replace(/\/$/, "")}/r/${profile.referralCode}`;
    const ogImage = `${String(FRONTEND_URL || "").replace(/\/$/, "")}/og/referral-default.png`;
    const title = "Join Germany Assist — Relocation help in Germany";
    const description =
      "Verified specialists for visas, housing, jobs, and everyday life in Germany. Sign up through this link to get started.";

    const tags = [
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="Germany Assist" />`,
      `<meta property="og:title" content="${escapeHtml(title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
      `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ].join("\n    ");

    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      () => `<title>${escapeHtml(title)}</title>`,
    );
    html = html.replace("</head>", () => `    ${tags}\n  </head>`);
    res.status(200).type("html").send(html);
  } catch {
    next();
  }
}

app.get("/r/:code", referralSharePreview);

// Only public image prefixes may be served without authentication. Timeline
// cohort attachments (images/post/attachments, images/comments/attachments),
// videos, documents and verification files remain behind /api/media or the
// authenticated download endpoints. The prefix list is shared with the
// serializers that build display-image URLs (s3Configs.PUBLIC_MEDIA_PREFIXES).

const PUBLIC_IMAGE_CONTENT_TYPES = new Set([
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/gif",
]);

/**
 * Staging stores uploaded files in LocalStack, whose hostname is only
 * resolvable inside the compose network. Signed URLs are rewritten to
 * /media/<bucket>/<key> through S3_EXTERNAL_ENDPOINT so the browser can load
 * public images. Only explicit public image prefixes are exposed;
 * verification documents and cohort attachments stay behind authenticated
 * endpoints.
 */
async function servePublicMedia(req, res) {
  try {
    const requested = decodeURIComponent(req.params[0] || "");
    const key = objectKeyFromUrl(
      requested.startsWith("/") ? requested : `/${requested}`,
    );
    const allowed =
      !key.includes("..") &&
      !key.includes("\\") &&
      PUBLIC_MEDIA_PREFIXES.some((prefix) => key.startsWith(prefix));
    if (!allowed) {
      return res.status(404).end();
    }

    const object = await getObjectFromS3(key);
    const contentType = String(object.ContentType || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const safeImage = PUBLIC_IMAGE_CONTENT_TYPES.has(contentType);
    res.setHeader(
      "Content-Type",
      safeImage ? contentType : "application/octet-stream",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (!safeImage) {
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="media.bin"',
      );
    }
    if (object.ContentLength) {
      res.setHeader("Content-Length", object.ContentLength);
    }
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    object.Body.pipe(res);
  } catch {
    res.status(404).end();
  }
}

app.get(/^\/media\/(.+)$/, servePublicMedia);

app.use(express.static(clientPath));

// SPA fallback
app.get(/.*/, (req, res) => {
  if (req.path.startsWith("/api")) return res.status(404).end();
  res.sendFile(path.join(clientPath, "index.html"));
});
// }

app.use((req, res, next) => {
  next(new AppError(404, "bad route", true));
});

app.use(errorMiddleware);

export default app;
