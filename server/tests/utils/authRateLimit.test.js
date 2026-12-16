import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {
  buildRateLimitKey,
  createRateLimitMiddleware,
  resetRateLimitMemoryStore,
} from "../../src/middlewares/rateLimit.js";

function makeApp(middleware, handler) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.post("/test", middleware, handler);
  return app;
}

const okHandler = (req, res) => res.status(200).json({ success: true });

describe("rate limit core", () => {
  beforeEach(() => {
    resetRateLimitMemoryStore();
  });

  it("hashes IP and account identifiers into opaque keys", () => {
    const accountKey = buildRateLimitKey(
      "login",
      "account",
      "Alice@Example.com",
    );
    const ipKey = buildRateLimitKey("login", "ip", "203.0.113.99");

    assert.match(accountKey, /^rl:login:account:[a-f0-9]{32}$/);
    assert.match(ipKey, /^rl:login:ip:[a-f0-9]{32}$/);
    assert.ok(!accountKey.includes("alice"));
    assert.ok(!accountKey.includes("example.com"));
    assert.ok(!ipKey.includes("203.0.113.99"));
  });

  it("allows requests under the limit and returns 429 with Retry-After at the limit", async () => {
    const middleware = createRateLimitMiddleware({
      action: "unit_ip",
      forceMemory: true,
      message: "Too many requests",
      rules: [{ scope: "ip", limit: 2, windowMs: 60_000 }],
    });
    const app = makeApp(middleware, okHandler);

    const first = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.10")
      .send({});
    const second = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.10")
      .send({});
    const blocked = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.10")
      .send({});

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(blocked.status, 429);
    assert.deepEqual(blocked.body, {
      success: false,
      message: "Too many requests",
    });
    const retryAfter = Number(blocked.headers["retry-after"]);
    assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1);
    assert.ok(retryAfter <= 60);

    // Another IP still has its own window.
    const otherIp = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.11")
      .send({});
    assert.equal(otherIp.status, 200);
  });

  it("applies per-account limits independently of the IP budget", async () => {
    const middleware = createRateLimitMiddleware({
      action: "unit_account",
      forceMemory: true,
      rules: [
        { scope: "ip", limit: 100, windowMs: 60_000 },
        { scope: "account", limit: 1, windowMs: 60_000 },
      ],
      resolveAccount: (req) =>
        String(req.body?.email || "")
          .trim()
          .toLowerCase(),
    });
    const app = makeApp(middleware, okHandler);

    const first = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.20")
      .send({ email: "same@example.com" });
    const sameAccountOtherIp = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.21")
      .send({ email: "SAME@example.com" });
    const otherAccount = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.21")
      .send({ email: "other@example.com" });

    assert.equal(first.status, 200);
    assert.equal(sameAccountOtherIp.status, 429);
    assert.equal(otherAccount.status, 200);
    assert.ok(sameAccountOtherIp.headers["retry-after"]);
  });

  it("uses Redis eval when the shared client is ready", async () => {
    const calls = [];
    const fakeClient = {
      fake: false,
      status: "ready",
      async eval(script, numKeys, key, windowMs) {
        calls.push({ script, numKeys, key, windowMs });
        return [calls.length, 60_000];
      },
    };
    const middleware = createRateLimitMiddleware({
      action: "unit_redis",
      redisClient: fakeClient,
      rules: [{ scope: "ip", limit: 1, windowMs: 60_000 }],
    });
    const app = makeApp(middleware, okHandler);

    const first = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.30")
      .send({});
    const second = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.30")
      .send({});

    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
    assert.equal(second.headers["retry-after"], "60");
    assert.equal(calls.length, 2);
    assert.equal(calls[0].numKeys, 1);
    assert.match(calls[0].script, /INCR/);
    assert.match(calls[0].script, /PEXPIRE/);
    assert.match(calls[0].key, /^rl:unit_redis:ip:[a-f0-9]{32}$/);
    assert.ok(!calls[0].key.includes("198.51.100.30"));
  });

  it("falls back to bounded memory when Redis errors and never throws", async () => {
    const failingClient = {
      fake: false,
      status: "ready",
      async eval() {
        throw new Error("redis unavailable");
      },
    };
    const middleware = createRateLimitMiddleware({
      action: "unit_fallback",
      redisClient: failingClient,
      rules: [{ scope: "ip", limit: 1, windowMs: 60_000 }],
    });
    const app = makeApp(middleware, okHandler);

    const first = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.40")
      .send({});
    const second = await request(app)
      .post("/test")
      .set("X-Forwarded-For", "198.51.100.40")
      .send({});

    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
    assert.ok(second.headers["retry-after"]);
  });
});
