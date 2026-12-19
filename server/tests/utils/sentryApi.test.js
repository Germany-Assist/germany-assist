import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import {
  SentryApiClient,
  SentryApiError,
  checkSentryConnection,
} from "../../src/utils/sentryApi.util.js";

const FAKE_TOKEN = "test-token-not-a-real-credential";
const TEST_ORG = "test-org";

function response(body, { status = 200, requestId = "req-test" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return name.toLowerCase() === "x-request-id" ? requestId : null;
      },
    },
    async json() {
      return body;
    },
  };
}

test("client keeps the token out of serialized and inspected output", () => {
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async () => response([]),
  });

  assert.equal(JSON.stringify(client).includes(FAKE_TOKEN), false);
  assert.equal(inspect(client).includes(FAKE_TOKEN), false);
  assert.deepEqual(client.toJSON(), {
    baseUrl: "https://sentry.io/api/0",
    orgSlug: TEST_ORG,
  });
});

test("client sends bearer auth to the configured Sentry origin", async () => {
  const requests = [];
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), options });
      return response([{ slug: TEST_ORG }]);
    },
  });

  const organizations = await client.listOrganizations();
  assert.equal(organizations.length, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "https://sentry.io/api/0/organizations/");
  assert.equal(requests[0].options.method, "GET");
  assert.equal(
    requests[0].options.headers.Authorization,
    `Bearer ${FAKE_TOKEN}`,
  );
});

test("issue-event queries are encoded and restricted to allowlisted keys", async () => {
  const requests = [];
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async (url) => {
      requests.push(String(url));
      return response([]);
    },
  });

  await client.listIssueEvents("123", {
    environment: "staging",
    query: "release:abc123",
    statsPeriod: "1h",
    full: false,
  });
  const url = new URL(requests[0]);
  assert.equal(
    url.pathname,
    "/api/0/organizations/test-org/issues/123/events/",
  );
  assert.equal(url.searchParams.get("environment"), "staging");
  assert.equal(url.searchParams.get("query"), "release:abc123");
  assert.equal(url.searchParams.get("statsPeriod"), "1h");
  assert.equal(url.searchParams.get("full"), "false");

  await assert.rejects(
    client.listIssueEvents("123", { authorization: "not-allowed" }),
    /query parameter is not allowlisted/,
  );
});

test("missing credentials and unsafe identifiers fail with safe errors", async () => {
  assert.throws(
    () => new SentryApiClient({ token: "", fetchImpl: async () => response([]) }),
    (error) => {
      assert.equal(error instanceof SentryApiError, true);
      assert.equal(error.message.includes(FAKE_TOKEN), false);
      return true;
    },
  );

  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async () => response({}),
  });
  await assert.rejects(client.getIssue("../admin"), /issue id is invalid/);
  await assert.rejects(client.getOrganization("other-org/path"), /slug is invalid/);
  assert.throws(
    () =>
      new SentryApiClient({
        token: FAKE_TOKEN,
        baseUrl: "https://user:password@example.invalid/api/0",
        fetchImpl: async () => response([]),
      }),
    /must not contain credentials/,
  );
});

test("HTTP and JSON failures never expose the token or response body", async () => {
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      headers: { get: () => "req-safe" },
      async json() {
        throw new Error("response-secret-that-must-not-leak");
      },
    }),
  });

  await assert.rejects(client.listOrganizations(), (error) => {
    assert.equal(error instanceof SentryApiError, true);
    assert.equal(error.status, 401);
    assert.equal(error.requestId, "req-safe");
    assert.equal(error.message.includes(FAKE_TOKEN), false);
    assert.equal(error.message.includes("response-secret"), false);
    assert.equal(JSON.stringify(error).includes(FAKE_TOKEN), false);
    assert.equal(inspect(error).includes(FAKE_TOKEN), false);
    return true;
  });

  const invalidJsonClient = new SentryApiClient({
    token: FAKE_TOKEN,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      async json() {
        throw new Error("response-secret-that-must-not-leak");
      },
    }),
  });
  await assert.rejects(invalidJsonClient.listOrganizations(), (error) => {
    assert.equal(error.message, "Sentry API returned invalid JSON");
    assert.equal(error.message.includes("response-secret"), false);
    return true;
  });
});

test("timeouts cover response bodies and network errors remain sanitized", async () => {
  const bodyTimeoutClient = new SentryApiClient({
    token: FAKE_TOKEN,
    timeoutMs: 20,
    fetchImpl: async (url, { signal }) => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: () =>
        new Promise((_, reject) => {
          const rejectStall = () => reject(new Error(`body stall ${FAKE_TOKEN}`));
          if (signal.aborted) rejectStall();
          else signal.addEventListener("abort", rejectStall, { once: true });
        }),
    }),
  });

  await assert.rejects(bodyTimeoutClient.listOrganizations(), (error) => {
    assert.match(error.message, /timed out after 20ms/);
    assert.equal(error.message.includes(FAKE_TOKEN), false);
    return true;
  });

  const networkErrorClient = new SentryApiClient({
    token: FAKE_TOKEN,
    fetchImpl: async () => {
      const error = new Error(`connect failed ${FAKE_TOKEN}`);
      error.code = "ECONNREFUSED";
      throw error;
    },
  });
  await assert.rejects(networkErrorClient.listOrganizations(), (error) => {
    assert.match(error.message, /\(ECONNREFUSED\)/);
    assert.equal(error.message.includes(FAKE_TOKEN), false);
    assert.equal(JSON.stringify(error).includes(FAKE_TOKEN), false);
    assert.equal(inspect(error).includes(FAKE_TOKEN), false);
    return true;
  });
});

test("loopback URL validation supports IPv6 without allowing remote HTTP", () => {
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    baseUrl: "http://[::1]:8080/api/0",
    fetchImpl: async () => response([]),
  });
  assert.equal(client.toJSON().baseUrl, "http://[::1]:8080/api/0");

  assert.throws(
    () =>
      new SentryApiClient({
        token: FAKE_TOKEN,
        baseUrl: "http://192.0.2.1/api/0",
        fetchImpl: async () => response([]),
      }),
    /must use HTTPS/,
  );
});

test("connection check verifies the configured organization without returning its data", async () => {
  const client = new SentryApiClient({
    token: FAKE_TOKEN,
    orgSlug: TEST_ORG,
    fetchImpl: async (url) => {
      if (String(url).endsWith("/organizations/")) {
        return response([{ slug: TEST_ORG, name: "Sensitive organization name" }]);
      }
      return response({ slug: TEST_ORG, name: "Sensitive organization name" });
    },
  });

  const result = await checkSentryConnection(client);
  assert.deepEqual(result, { organizationCount: 1, organizationVerified: true });
  assert.equal(JSON.stringify(result).includes("Sensitive organization name"), false);
});

test("connection-check command works end to end against a local mock Sentry server", async (t) => {
  const requests = [];
  const server = http.createServer((req, res) => {
    requests.push({ url: req.url, authorization: req.headers.authorization });
    res.setHeader("content-type", "application/json");
    if (req.url === "/api/0/organizations/") {
      res.end(JSON.stringify([{ slug: TEST_ORG }]));
      return;
    }
    if (req.url === `/api/0/organizations/${TEST_ORG}/`) {
      res.end(JSON.stringify({ slug: TEST_ORG }));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ detail: "not found" }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const address = server.address();
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  const cliPath = path.join(repoRoot, "scripts/ops/sentry-api-check.mjs");
  const child = spawn(process.execPath, [cliPath], {
    cwd: repoRoot,
    env: {
      PATH: process.env.PATH || "",
      HOME: process.env.HOME || "",
      SENTRY_AUTH_TOKEN: FAKE_TOKEN,
      SENTRY_ORG_SLUG: TEST_ORG,
      SENTRY_API_BASE_URL: `http://127.0.0.1:${address.port}/api/0`,
    },
  });

  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  const exitCode = await new Promise((resolve) => child.on("close", resolve));

  assert.equal(exitCode, 0, stderr);
  assert.match(stdout, /Sentry API connection OK: 1 organization\(s\) visible/);
  assert.match(stdout, /organization access verified/);
  assert.equal(stdout.includes(FAKE_TOKEN), false);
  assert.equal(stderr.includes(FAKE_TOKEN), false);
  assert.deepEqual(
    requests.map((request) => request.url),
    ["/api/0/organizations/", `/api/0/organizations/${TEST_ORG}/`],
  );
  for (const request of requests) {
    assert.equal(request.authorization, `Bearer ${FAKE_TOKEN}`);
  }
});
