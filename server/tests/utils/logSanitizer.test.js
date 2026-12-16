import test from "node:test";
import assert from "node:assert/strict";
import {
  REDACTED,
  redactRequestUrl,
  sanitizeErrorMessage,
  sanitizeText,
  scrubSensitiveData,
  scrubSentryEvent,
} from "../../src/utils/logSanitizer.js";

test.describe("logSanitizer", () => {
  test("redactRequestUrl strips query strings and redacts path tokens", () => {
    assert.equal(
      redactRequestUrl(
        "/api/media/attachment/media-token-123?token=query-secret&code=123456",
      ),
      `/api/media/attachment/${REDACTED}`,
    );
    assert.equal(
      redactRequestUrl("/api/team/join/invite-token-456/register?token=abc"),
      `/api/team/join/${REDACTED}/register`,
    );
    assert.equal(
      redactRequestUrl("/api/auth/verifyAccount?token=verify-secret"),
      "/api/auth/verifyAccount",
    );
    assert.equal(
      redactRequestUrl("/api/service?page=2&search=hello#fragment"),
      "/api/service",
    );
    assert.equal(redactRequestUrl(""), "/");
  });

  test("sanitizeText removes auth headers, JWTs, passwords and token URLs", () => {
    const jwt =
      "eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.signaturePart1234567890";
    const input = [
      "Authorization: Bearer super-secret-token",
      `jwt=${jwt}`,
      "password=TopSecret#1",
      '{"newPassword":"AnotherSecret#2"}',
      "GET /api/media/attachment/path-secret?token=query-secret",
    ].join(" ");
    const output = sanitizeText(input);

    for (const secret of [
      "super-secret-token",
      jwt,
      "TopSecret#1",
      "AnotherSecret#2",
      "path-secret",
      "query-secret",
    ]) {
      assert.equal(output.includes(secret), false, `leaked ${secret}`);
    }
    assert.match(output, /Bearer \[redacted\]/);
    assert.match(output, /\[redacted\]/);
  });

  test("sanitizeErrorMessage strips raw validation values", () => {
    const message = JSON.stringify([
      {
        type: "field",
        value: "SubmittedSecret#9",
        msg: "Password must be at least 8 characters long",
        path: "password",
        location: "body",
      },
    ]);
    const output = sanitizeErrorMessage(message);
    assert.equal(output.includes("SubmittedSecret#9"), false);
    assert.equal(output.includes("value"), false);
    assert.match(output, /Password must be at least 8 characters long/);
    assert.match(output, /password/);
  });

  test("scrubSensitiveData recursively redacts sensitive keys and strings", () => {
    const input = {
      requestId: "req-1",
      password: "Secret#1",
      nested: {
        authorization: "Bearer abc.def",
        refreshToken: "refresh-jwt",
        safe: "GET /api/team/join/token123?token=query123",
      },
      list: [{ secret: "s3cr3t" }],
    };
    const output = scrubSensitiveData(input);
    const serialized = JSON.stringify(output);

    for (const secret of [
      "Secret#1",
      "abc.def",
      "refresh-jwt",
      "token123",
      "query123",
      "s3cr3t",
    ]) {
      assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
    }
    assert.equal(output.requestId, "req-1");
    assert.equal(output.password, REDACTED);
    assert.equal(output.nested.authorization, REDACTED);
    assert.equal(output.nested.refreshToken, REDACTED);
  });

  test("scrubSentryEvent removes request, IP and sensitive payloads", () => {
    const event = {
      message: "failed login for password=Secret#1",
      request: {
        url: "https://example.test/api/media/attachment/token?token=secret",
        headers: {
          authorization: "Bearer header-secret",
          cookie: "refreshToken=cookie-secret",
        },
        cookies: { refreshToken: "cookie-secret" },
        data: { password: "body-secret" },
        query_string: "token=query-secret",
      },
      user: {
        id: 42,
        email: "user@example.test",
        ip_address: "203.0.113.10",
      },
      extra: {
        requestId: "req-1",
        statusCode: 401,
        authorization: "Bearer extra-secret",
        password: "extra-password",
        nested: { token: "nested-token", cookie: "nested-cookie" },
        text: "Authorization: Bearer string-secret",
      },
      contexts: {
        request: { headers: { cookie: "context-cookie" } },
        custom: { credential: "context-credential" },
      },
      breadcrumbs: [
        {
          message: "GET /api/media/attachment/path-secret?token=crumb-secret",
          data: {
            url: "/api/team/join/team-secret?token=crumb-query",
            authorization: "Bearer crumb-bearer",
          },
        },
      ],
      exception: {
        values: [
          {
            type: "Error",
            value: "boom password=exception-secret",
            stacktrace: { frames: [{ vars: { password: "frame-secret" } }] },
          },
        ],
      },
    };

    const output = scrubSentryEvent(event);
    const serialized = JSON.stringify(output);

    for (const secret of [
      "header-secret",
      "cookie-secret",
      "body-secret",
      "query-secret",
      "203.0.113.10",
      "extra-secret",
      "extra-password",
      "nested-token",
      "nested-cookie",
      "string-secret",
      "context-cookie",
      "context-credential",
      "path-secret",
      "crumb-secret",
      "team-secret",
      "crumb-query",
      "crumb-bearer",
      "exception-secret",
      "frame-secret",
    ]) {
      assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
    }
    assert.equal("request" in output, false);
    assert.equal("ip_address" in output.user, false);
    assert.equal(output.extra.requestId, "req-1");
    assert.equal(output.extra.statusCode, 401);
    assert.equal(
      output.exception.values[0].stacktrace.frames[0].vars,
      undefined,
    );
  });

  test("scrubSensitiveData handles circular structures", () => {
    const input = { name: "loop", password: "secret" };
    input.self = input;
    const output = scrubSensitiveData(input);
    assert.equal(output.self, "[circular]");
    assert.equal(output.password, REDACTED);
  });
});
