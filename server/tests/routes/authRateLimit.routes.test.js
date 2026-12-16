import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import { resetRateLimitMemoryStore } from "../../src/middlewares/rateLimit.js";

async function withEnv(vars, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(vars)) {
    previous[key] = process.env[key];
    process.env[key] = String(value);
  }
  try {
    return await fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe("auth route rate limiting", () => {
  before(async () => {
    await initDatabase(false);
  });

  beforeEach(() => {
    resetRateLimitMemoryStore();
  });

  after(async () => {
    await sequelize.close();
  });

  it("does not block a normal login under default limits", async () => {
    const email = "rl-normal-login@test.local";
    const password = "Login@2026";
    await db.User.create(
      {
        firstName: "Rita",
        lastName: "Limit",
        email,
        password: bcryptUtil.hashPassword(password),
        isVerified: true,
        UserRole: { role: "client", relatedType: "client", relatedId: null },
      },
      { include: [db.UserRole] },
    );

    const res = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", "203.0.113.10")
      .send({ email, password });

    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    assert.equal(res.body.user.email, email);
    assert.equal(res.body.requires2fa, undefined);
  });

  it("returns 429 with Retry-After after the per-account login limit", async () => {
    await withEnv(
      {
        AUTH_RL_LOGIN_ACCOUNT_LIMIT: "3",
        AUTH_RL_LOGIN_ACCOUNT_WINDOW_SECONDS: "900",
        AUTH_RL_LOGIN_IP_LIMIT: "100",
      },
      async () => {
        const email = "rl-account@test.local";
        const send = () =>
          request(app)
            .post("/api/auth/login")
            .set("X-Forwarded-For", "203.0.113.11")
            .send({ email, password: "Wrong@2026" });

        for (let attempt = 0; attempt < 3; attempt += 1) {
          const res = await send();
          assert.equal(res.status, 401);
        }

        const blocked = await send();
        assert.equal(blocked.status, 429);
        assert.equal(blocked.body.success, false);
        assert.equal(typeof blocked.body.message, "string");
        const retryAfter = Number(blocked.headers["retry-after"]);
        assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1);
      },
    );
  });

  it("returns 429 with Retry-After after the per-IP login limit", async () => {
    await withEnv(
      {
        AUTH_RL_LOGIN_ACCOUNT_LIMIT: "100",
        AUTH_RL_LOGIN_IP_LIMIT: "2",
        AUTH_RL_LOGIN_IP_WINDOW_SECONDS: "900",
      },
      async () => {
        const send = (suffix) =>
          request(app)
            .post("/api/auth/login")
            .set("X-Forwarded-For", "203.0.113.12")
            .send({
              email: `rl-ip-${suffix}@test.local`,
              password: "Wrong@2026",
            });

        assert.equal((await send(1)).status, 401);
        assert.equal((await send(2)).status, 401);
        const blocked = await send(3);
        assert.equal(blocked.status, 429);
        assert.equal(blocked.body.success, false);
        assert.ok(Number(blocked.headers["retry-after"]) >= 1);
      },
    );
  });

  it("limits client signup POST /api/user/ per IP", async () => {
    await withEnv(
      {
        AUTH_RL_SIGNUP_LIMIT: "2",
        AUTH_RL_SIGNUP_WINDOW_SECONDS: "3600",
      },
      async () => {
        const send = () =>
          request(app)
            .post("/api/user/")
            .set("X-Forwarded-For", "203.0.113.13")
            .send({ email: "not-an-email" });

        assert.equal((await send()).status, 422);
        assert.equal((await send()).status, 422);
        const blocked = await send();
        assert.equal(blocked.status, 429);
        assert.equal(blocked.body.success, false);
        const retryAfter = Number(blocked.headers["retry-after"]);
        assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1);
      },
    );
  });

  it("limits verify-reset-code attempts per IP/account", async () => {
    await withEnv(
      {
        AUTH_RL_VERIFY_RESET_CODE_LIMIT: "2",
        AUTH_RL_VERIFY_RESET_CODE_WINDOW_SECONDS: "900",
      },
      async () => {
        const send = () =>
          request(app)
            .post("/api/auth/verify-reset-code")
            .set("X-Forwarded-For", "203.0.113.14")
            .send({ code: "deadbeef" });

        assert.equal((await send()).status, 403);
        assert.equal((await send()).status, 403);
        const blocked = await send();
        assert.equal(blocked.status, 429);
        assert.equal(blocked.body.success, false);
        assert.ok(Number(blocked.headers["retry-after"]) >= 1);
      },
    );
  });
});
