import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { createMorganMiddleware } from "../../src/middlewares/morgan.middleware.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));

test.describe("morgan middleware redaction", () => {
  test("logs query-free paths with tokenized URL segments redacted", async () => {
    const logs = [];
    const app = express();
    app.use((req, res, next) => {
      req.requestId = "req-test-1";
      next();
    });
    app.use(createMorganMiddleware((message) => logs.push(message)));
    app.use((req, res) => res.status(204).end());

    await request(app).get(
      "/api/media/attachment/media-token-abc?token=query-secret&code=123456",
    );
    await request(app).get(
      "/api/team/join/team-invite-token?token=query-secret",
    );
    await request(app).get("/api/auth/verifyAccount?token=verify-secret");
    await request(app).get("/api/service?page=2&search=test");
    await tick();

    assert.equal(logs.length, 4);
    const combined = logs.join("\n");

    for (const secret of [
      "media-token-abc",
      "team-invite-token",
      "query-secret",
      "123456",
      "verify-secret",
      "page=2",
      "search=test",
    ]) {
      assert.equal(combined.includes(secret), false, `leaked ${secret}`);
    }

    assert.match(logs[0], /GET \/api\/media\/attachment\/\[redacted\] 204/);
    assert.match(logs[1], /GET \/api\/team\/join\/\[redacted\] 204/);
    assert.match(logs[2], /GET \/api\/auth\/verifyAccount 204/);
    assert.match(logs[3], /GET \/api\/service 204/);
    for (const line of logs) {
      assert.match(line, /\[req-test-1\]/);
      assert.equal(line.includes("?"), false);
    }
  });
});
