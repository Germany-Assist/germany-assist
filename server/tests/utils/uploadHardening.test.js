import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { errorMiddleware } from "../../src/middlewares/error.middleware.js";
import { uploadRateLimit } from "../../src/middlewares/uploadRateLimit.js";
import { resetRateLimitMemoryStore } from "../../src/middlewares/rateLimit.js";

function fakeResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("upload hardening", () => {
  const envBackup = {};
  const touchedEnv = [
    "UPLOAD_RATE_LIMIT_ENABLED",
    "UPLOAD_RL_IP_LIMIT",
    "UPLOAD_RL_ACCOUNT_LIMIT",
    "UPLOAD_RL_IP_WINDOW_SECONDS",
    "UPLOAD_RL_ACCOUNT_WINDOW_SECONDS",
  ];

  beforeEach(() => {
    resetRateLimitMemoryStore();
    for (const key of touchedEnv) envBackup[key] = process.env[key];
  });

  afterEach(() => {
    for (const key of touchedEnv) {
      if (envBackup[key] === undefined) delete process.env[key];
      else process.env[key] = envBackup[key];
    }
  });

  it("maps Multer LIMIT_* errors to 413/422 JSON responses", () => {
    const cases = [
      ["LIMIT_FILE_SIZE", 413, "Uploaded file is too large"],
      ["LIMIT_FILE_COUNT", 422, "Too many files uploaded"],
      ["LIMIT_UNEXPECTED_FILE", 422, "Unexpected file field"],
    ];
    for (const [code, status, message] of cases) {
      const res = fakeResponse();
      errorMiddleware(
        { name: "MulterError", code, message: code },
        { requestId: "test-request" },
        res,
        () => {},
      );
      assert.equal(res.statusCode, status);
      assert.deepEqual(res.body, { success: false, message });
    }
  });

  it("rate limits uploads per account and returns Retry-After", async () => {
    process.env.UPLOAD_RL_ACCOUNT_LIMIT = "2";
    process.env.UPLOAD_RL_IP_LIMIT = "100";

    const app = express();
    app.set("trust proxy", 1);
    app.use((req, res, next) => {
      req.auth = { id: Number(req.headers["x-user-id"] || 1) };
      next();
    });
    app.post("/upload", uploadRateLimit, (req, res) =>
      res.status(200).json({ success: true }),
    );

    const attempt = (userId) =>
      request(app)
        .post("/upload")
        .set("X-Forwarded-For", "198.51.100.60")
        .set("x-user-id", String(userId));

    assert.equal((await attempt(1)).status, 200);
    assert.equal((await attempt(1)).status, 200);
    const blocked = await attempt(1);
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.success, false);
    assert.equal(typeof blocked.body.message, "string");
    const retryAfter = Number(blocked.headers["retry-after"]);
    assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1);

    // A different account from the same IP still has its own budget.
    assert.equal((await attempt(2)).status, 200);
  });
});
