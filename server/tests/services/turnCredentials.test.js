import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  buildIceServers,
  buildTurnRestCredentials,
  getIceServers,
} from "../../src/modules/chat/chatCall.services.js";
import { createFixedWindowRateLimiter } from "../../src/middlewares/callIceRateLimit.js";

test("buildTurnRestCredentials returns null without a user id or secret", () => {
  assert.equal(
    buildTurnRestCredentials({ userId: null, secret: "shared", now: 1_700_000_000_000 }),
    null,
  );
  assert.equal(
    buildTurnRestCredentials({ userId: 12, secret: "", now: 1_700_000_000_000 }),
    null,
  );
  assert.equal(
    buildTurnRestCredentials({ userId: 12, secret: "shared", now: "not-a-date" }),
    null,
  );
});

test("buildTurnRestCredentials generates time-limited HMAC-SHA1 credentials", () => {
  const secret = "turn-shared-secret";
  const now = 1_700_000_000_000;
  const ttlSeconds = 600;
  const credentials = buildTurnRestCredentials({
    userId: 42,
    secret,
    ttlSeconds,
    now,
  });
  assert.ok(credentials);
  const expectedExpiry = Math.floor(now / 1000) + ttlSeconds;
  assert.equal(credentials.expiresAt, expectedExpiry);
  assert.equal(credentials.ttlSeconds, ttlSeconds);
  assert.match(credentials.username, new RegExp(`^${expectedExpiry}:u42-[0-9a-f]{12}$`));
  const expected = crypto
    .createHmac("sha1", secret)
    .update(credentials.username)
    .digest("base64");
  assert.equal(credentials.credential, expected);
  assert.ok(!credentials.username.includes(secret));
  assert.ok(!credentials.credential.includes(secret));

  const another = buildTurnRestCredentials({
    userId: 42,
    secret,
    ttlSeconds,
    now,
  });
  assert.notEqual(another.username, credentials.username);
  assert.notEqual(another.credential, credentials.credential);
});

test("buildTurnRestCredentials clamps tiny TTLs to a minimum lifetime", () => {
  const now = 1_700_000_000_000;
  const credentials = buildTurnRestCredentials({
    userId: 7,
    secret: "shared",
    ttlSeconds: 1,
    now,
  });
  assert.equal(credentials.ttlSeconds, 60);
  assert.equal(credentials.expiresAt, Math.floor(now / 1000) + 60);
});

test("buildIceServers keeps STUN public and omits TURN without a shared secret", () => {
  const config = buildIceServers({
    userId: 5,
    stunUrls: ["stun:stun.example.org:3478"],
    turnUrls: ["turn:turn.example.org:3478"],
    turnSecret: "",
  });
  assert.ok(Array.isArray(config.iceServers));
  assert.equal(typeof config.ringTimeoutMs, "number");
  assert.deepEqual(config.iceServers, [
    { urls: ["stun:stun.example.org:3478"] },
  ]);
});

test("buildIceServers emits ephemeral TURN REST credentials per user", () => {
  const now = 1_700_000_000_000;
  const secret = "coturn-static-auth-secret";
  const config = buildIceServers({
    userId: 99,
    stunUrls: ["stun:stun.example.org:3478"],
    turnUrls: ["turn:turn.example.org:3478?transport=udp"],
    turnSecret: secret,
    ttlSeconds: 900,
    now,
  });
  assert.equal(config.iceServers.length, 2);
  assert.deepEqual(config.iceServers[0], {
    urls: ["stun:stun.example.org:3478"],
  });
  const turn = config.iceServers[1];
  assert.deepEqual(turn.urls, ["turn:turn.example.org:3478?transport=udp"]);
  const expiresAt = Math.floor(now / 1000) + 900;
  assert.match(turn.username, new RegExp(`^${expiresAt}:u99-`));
  const expected = crypto
    .createHmac("sha1", secret)
    .update(turn.username)
    .digest("base64");
  assert.equal(turn.credential, expected);
  assert.ok(!JSON.stringify(config).includes(secret));
});

test("getIceServers forwards options for testable configuration", async () => {
  const now = 1_700_000_000_000;
  const config = await getIceServers(3, {
    stunUrls: ["stun:stun.example.org:3478"],
    turnUrls: ["turn:turn.example.org:3478"],
    turnSecret: "secret",
    ttlSeconds: 300,
    now,
  });
  assert.equal(config.iceServers.length, 2);
  assert.match(config.iceServers[1].username, new RegExp(`^${Math.floor(now / 1000) + 300}:u3-`));
});

test("fixed-window limiter keys by user, returns 429 and resets after window", () => {
  let current = 1_700_000_000_000;
  const limiter = createFixedWindowRateLimiter({
    windowMs: 60_000,
    max: 2,
    message: "Slow down",
    now: () => current,
  });

  const makeReq = (id) => ({ auth: { id }, ip: "127.0.0.1" });
  const makeRes = () => {
    const headers = {};
    const res = {
      statusCode: 200,
      body: null,
      headers,
      setHeader(name, value) {
        headers[name] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };
    return res;
  };

  const run = (req) => {
    let nextCalled = false;
    const res = makeRes();
    limiter(req, res, () => {
      nextCalled = true;
    });
    return { nextCalled, res };
  };

  const userReq = makeReq(10);
  assert.equal(run(userReq).nextCalled, true);
  assert.equal(run(userReq).nextCalled, true);
  const limited = run(userReq);
  assert.equal(limited.nextCalled, false);
  assert.equal(limited.res.statusCode, 429);
  assert.equal(limited.res.body.success, false);
  assert.equal(limited.res.body.message, "Slow down");
  assert.equal(limited.res.headers["Retry-After"], "60");

  assert.equal(run(makeReq(11)).nextCalled, true);
  current += 60_001;
  assert.equal(run(userReq).nextCalled, true);
});
