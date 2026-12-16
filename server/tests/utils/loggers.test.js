import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { body } from "express-validator";
import { validateExpress } from "../../src/middlewares/expressValidator.js";
import { buildSafeErrorLog } from "../../src/utils/loggers.js";

test.describe("validation errors and error log payload", () => {
  test("invalid password submission never returns or logs the raw value", async () => {
    const submittedPassword = "weak-secret-value";
    let capturedError = null;

    const app = express();
    app.use(express.json());
    app.post(
      "/api/auth/password-reset/confirm",
      body("token").trim().notEmpty().withMessage("Token is required").hide(),
      body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 8 })
        .withMessage("Password must be at least 8 characters long")
        .matches(/[A-Z]/)
        .withMessage("Password must contain at least one uppercase letter")
        .hide(),
      validateExpress,
      (req, res) => res.status(200).json({ ok: true }),
    );
    app.use((err, req, res, next) => {
      capturedError = err;
      res.status(err.httpCode || 500).json({
        success: false,
        message: err.publicMessage,
      });
    });

    const response = await request(app)
      .post("/api/auth/password-reset/confirm")
      .send({ token: "valid-token-shaped-value", password: submittedPassword });

    assert.equal(response.status, 422);
    const responseText = JSON.stringify(response.body);
    assert.equal(responseText.includes(submittedPassword), false);
    assert.equal(responseText.includes("value"), false);
    assert.equal(response.body.message.errors.length, 1);
    assert.deepEqual(
      Object.keys(response.body.message.errors[0]).sort(),
      ["location", "msg", "path", "type"],
    );

    assert.ok(capturedError);
    assert.equal(capturedError.message, "Validation failed");
    assert.equal(capturedError.message.includes(submittedPassword), false);

    const logPayload = buildSafeErrorLog(capturedError, [
      {
        password: submittedPassword,
        headers: { authorization: "Bearer header-secret" },
        requestId: "req-validation-1",
        statusCode: 422,
        ignoredObject: { nestedSecret: "should-not-leak" },
      },
    ]);
    const serialized = JSON.stringify({
      message: logPayload.message,
      metadata: logPayload.metadata,
      logStack: logPayload.logTarget?.stack,
    });
    for (const secret of [
      submittedPassword,
      "header-secret",
      "should-not-leak",
      "valid-token-shaped-value",
    ]) {
      assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
    }
    assert.deepEqual(logPayload.metadata, {
      requestId: "req-validation-1",
      statusCode: 422,
      errorName: "Error",
    });
  });

  test("buildSafeErrorLog sanitizes legacy validation JSON and error strings", () => {
    const error = new Error(
      JSON.stringify([
        {
          type: "field",
          value: "LegacySecret#1",
          msg: "Invalid value",
          path: "password",
          location: "body",
        },
      ]),
    );
    error.trace = "req-legacy-1";
    error.httpCode = 422;

    const payload = buildSafeErrorLog(error, [
      { authorization: "Bearer secret-token", user: { email: "a@b.test" } },
    ]);
    const serialized = JSON.stringify({
      message: payload.message,
      metadata: payload.metadata,
      stack: payload.logTarget?.stack,
    });
    assert.equal(serialized.includes("LegacySecret#1"), false);
    assert.equal(serialized.includes("secret-token"), false);
    assert.equal(serialized.includes("a@b.test"), false);
    assert.equal(payload.metadata.requestId, "req-legacy-1");
    assert.equal(payload.metadata.statusCode, 422);
  });

  test("buildSafeErrorLog supports string message plus Error argument", () => {
    const payload = buildSafeErrorLog("Failed background job", [
      new Error("upstream rejected Bearer leaked-token"),
      { socketId: "sock-1", user: { id: 99 } },
    ]);
    const serialized = JSON.stringify({
      message: payload.message,
      metadata: payload.metadata,
      stack: payload.logTarget?.stack,
    });
    assert.equal(serialized.includes("leaked-token"), false);
    assert.match(payload.message, /Failed background job/);
    assert.equal(payload.metadata.socketId, "sock-1");
    assert.equal("user" in payload.metadata, false);
  });
});
