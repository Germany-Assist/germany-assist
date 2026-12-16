import test from "node:test";
import assert from "node:assert/strict";
import * as Sentry from "@sentry/node";
import {
  buildSentryOptions,
  captureError,
} from "../../src/utils/sentry.util.js";

test.describe("Sentry scrubbing", () => {
  test("options disable PII and request data capture", () => {
    const options = buildSentryOptions();
    assert.equal(options.sendDefaultPii, false);
    assert.equal(options.includeLocalVariables, false);
    assert.equal(typeof options.beforeSend, "function");
    assert.equal(options.integrations.length, 1);
    assert.equal(options.integrations[0].name, "RequestData");
  });

  test("beforeSend strips request/body/auth/cookie/token/IP fields", () => {
    const options = buildSentryOptions();
    const event = options.beforeSend({
      request: {
        url: "https://germany-assist.test/api/auth/refresh?token=url-secret",
        headers: {
          authorization: "Bearer auth-secret",
          cookie: "refreshToken=cookie-secret",
        },
        data: { password: "body-secret" },
      },
      user: { id: 1, ip_address: "198.51.100.7" },
      extra: {
        requestId: "req-1",
        token: "extra-token",
        nested: { newPassword: "extra-password" },
      },
      contexts: {
        custom: { credential: "context-credential" },
      },
      breadcrumbs: [
        {
          message: "/api/media/attachment/path-secret?token=crumb-secret",
          data: { cookie: "crumb-cookie" },
        },
      ],
    });
    const serialized = JSON.stringify(event);
    for (const secret of [
      "url-secret",
      "auth-secret",
      "cookie-secret",
      "body-secret",
      "198.51.100.7",
      "extra-token",
      "extra-password",
      "context-credential",
      "path-secret",
      "crumb-secret",
      "crumb-cookie",
    ]) {
      assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
    }
    assert.equal("request" in event, false);
    assert.equal("ip_address" in event.user, false);
  });

  test("captured error payload over mocked transport contains no secrets", async () => {
    const requests = [];
    const transport = () => ({
      send: async (request) => {
        requests.push(request);
        return {};
      },
      flush: async () => true,
    });

    Sentry.init(
      buildSentryOptions({
        dsn: "https://public@example.invalid/1",
        environment: "test",
        tracesSampleRate: 0,
        transport,
      }),
    );

    const previousDsn = process.env.SENTRY_DSN;
    process.env.SENTRY_DSN = "https://public@example.invalid/1";
    try {
      captureError(
        new Error("login failed for password=Secret#1 Bearer header-secret"),
        {
          metadata: {
            requestId: "req-sentry-1",
            statusCode: 401,
            password: "metadata-secret",
          },
          extraArgs: [
            {
              authorization: "Bearer arg-secret",
              cookie: "refreshToken=arg-cookie",
            },
          ],
        },
      );
      await Sentry.flush(2000);
      await new Promise((resolve) => setTimeout(resolve, 50));
    } finally {
      if (previousDsn === undefined) delete process.env.SENTRY_DSN;
      else process.env.SENTRY_DSN = previousDsn;
    }

    assert.ok(requests.length > 0, "expected a captured Sentry event");
    const serialized = JSON.stringify(requests);
    for (const secret of [
      "Secret#1",
      "header-secret",
      "metadata-secret",
      "arg-secret",
      "arg-cookie",
    ]) {
      assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
    }
    assert.equal(serialized.includes('"request"'), false);
    assert.equal(serialized.includes("ip_address"), false);
    assert.match(serialized, /req-sentry-1/);
  });
});
