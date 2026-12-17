import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  CONSENT_VERSION,
  readConsent,
  hasAnalyticsConsent,
  setConsent,
  track,
  trackPageView,
  sanitizeAnalyticsPath,
  clearAnalyticsIdentifiers,
} from "../src/utils/analytics.js";

const CONSENT_KEY = "ga:analytics:consent:v1";
const ANON_KEY = "ga:analytics:anon:v1";
const SESSION_KEY = "ga:analytics:session:v1";

function createStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
  };
}

let storage;
let beaconCalls;
let fetchCalls;

beforeEach(() => {
  storage = createStorage();
  beaconCalls = [];
  fetchCalls = [];

  globalThis.window = {
    localStorage: storage,
    location: {
      pathname: "/",
      search: "",
      hash: "",
    },
  };
  globalThis.document = { referrer: "" };
  Object.defineProperty(globalThis, "navigator", {
    value: {
      sendBeacon(url, body) {
        beaconCalls.push({ url, body });
        return true;
      },
    },
    configurable: true,
    writable: true,
  });
  globalThis.fetch = async (url, options = {}) => {
    fetchCalls.push({ url, options });
    return { ok: true, json: async () => ({ success: true }) };
  };
});

const lastBeaconPayload = async () => {
  const call = beaconCalls.at(-1);
  assert.ok(call, "expected a sendBeacon call");
  return JSON.parse(await call.body.text());
};

const storedKeys = () =>
  [...Array(storage.length).keys()]
    .map((index) => storage.key(index))
    .filter(Boolean);

test("no consent: track returns false and creates no identifiers", () => {
  assert.equal(readConsent(), null);
  assert.equal(hasAnalyticsConsent(), false);

  const tracked = track("page_viewed", { path: "/services?token=secret" });

  assert.equal(tracked, false);
  assert.equal(beaconCalls.length, 0);
  assert.equal(fetchCalls.length, 0);
  assert.deepEqual(storedKeys(), []);
  assert.equal(storage.getItem(ANON_KEY), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
});

test("accept creates identifiers and sends only the sanitized pathname", async () => {
  globalThis.window.location = {
    pathname: "/services",
    search: "?token=super-secret&email=user@example.test",
    hash: "#details",
  };

  const decision = setConsent({ analytics: true });
  assert.equal(decision.analytics, true);
  assert.equal(decision.version, CONSENT_VERSION);
  assert.match(decision.purposeHash, /^[a-f0-9]{8}$/);
  assert.equal(storage.getItem(CONSENT_KEY) !== null, true);
  assert.ok(storage.getItem(ANON_KEY));
  assert.equal(storage.getItem(SESSION_KEY), null);

  assert.equal(fetchCalls.length, 1);
  assert.match(fetchCalls[0].url, /\/api\/analytics\/consent$/);
  const consentBody = JSON.parse(fetchCalls[0].options.body);
  assert.equal(consentBody.analytics, true);
  assert.equal(consentBody.version, CONSENT_VERSION);
  assert.equal(consentBody.purposeHash, decision.purposeHash);
  assert.ok(consentBody.anonId);

  assert.equal(track("page_viewed"), true);
  assert.ok(storage.getItem(SESSION_KEY));

  const payload = await lastBeaconPayload();
  assert.equal(payload.events.length, 1);
  assert.equal(payload.events[0].name, "page_viewed");
  assert.equal(payload.events[0].path, "/services");
  const serialized = JSON.stringify(payload);
  assert.ok(!serialized.includes("super-secret"));
  assert.ok(!serialized.includes("user@example.test"));
  assert.ok(!serialized.includes("#details"));
});

test("trackPageView sanitizes props paths and never includes query tokens", async () => {
  setConsent({ analytics: true });
  const tracked = trackPageView("/forgot-password?token=reset-secret#frag");
  assert.equal(tracked, true);

  const payload = await lastBeaconPayload();
  assert.equal(payload.events[0].props.path, "/forgot-password");
  assert.ok(!JSON.stringify(payload).includes("reset-secret"));
});

test("withdrawal clears identifiers, records analytics false and stops tracking", async () => {
  setConsent({ analytics: true });
  track("page_viewed");
  assert.ok(storage.getItem(ANON_KEY));
  assert.ok(storage.getItem(SESSION_KEY));
  const previousAnonId = storage.getItem(ANON_KEY);
  beaconCalls = [];
  fetchCalls = [];

  const decision = setConsent({ analytics: false });

  assert.equal(decision.analytics, false);
  assert.equal(decision.inert, true);
  assert.ok(decision.revokedAt);
  assert.equal(readConsent().analytics, false);
  assert.equal(hasAnalyticsConsent(), false);
  assert.equal(storage.getItem(ANON_KEY), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
  assert.equal(
    storedKeys().some(
      (key) =>
        key.startsWith("ga:analytics:anon:") ||
        key.startsWith("ga:analytics:session:"),
    ),
    false,
  );

  assert.equal(fetchCalls.length, 1);
  const consentBody = JSON.parse(fetchCalls[0].options.body);
  assert.equal(consentBody.analytics, false);
  assert.equal(consentBody.version, CONSENT_VERSION);
  assert.equal(consentBody.purposeHash, decision.purposeHash);
  assert.equal(consentBody.anonId, previousAnonId);

  assert.equal(track("page_viewed"), false);
  assert.equal(beaconCalls.length, 0);
  assert.equal(storage.getItem(ANON_KEY), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
});

test("clearAnalyticsIdentifiers removes wildcard identifier variants", () => {
  storage.setItem(ANON_KEY, "a");
  storage.setItem(SESSION_KEY, "{}");
  storage.setItem("ga:analytics:anon:old", "b");
  storage.setItem("ga:analytics:session:old", "c");
  storage.setItem("ga_language", "de");

  clearAnalyticsIdentifiers();

  assert.equal(storage.getItem("ga:analytics:anon:old"), null);
  assert.equal(storage.getItem("ga:analytics:session:old"), null);
  assert.equal(storage.getItem(ANON_KEY), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
  assert.equal(storage.getItem("ga_language"), "de");
});

test("sanitizeAnalyticsPath strips queries, fragments, hosts and path tokens", () => {
  const cases = [
    ["/forgot-password?token=abc123", "/forgot-password"],
    ["/verify?token=xyz#fragment", "/verify"],
    ["/join/team/secret-team-token", "/join/team/:token"],
    ["/join/team/secret-team-token/", "/join/team/:token"],
    ["/join/legacy-code-123", "/join/:code"],
    ["/verify/opaque-token", "/verify/:token"],
    ["/services?q=my%20email%40example.com&page=2#top", "/services"],
    ["/search?query=%3Cscript%3E", "/search"],
    ["/some/path#section", "/some/path"],
    ["/encoded%3Ftoken=secret", "/encoded"],
    ["//evil.example/path?token=abc", "/path"],
    ["///evil.example/path?x=1", "/path"],
    ["https://evil.example/path?token=abc#x", "/path"],
    ["/\\evil.example/path", "/path"],
    ["?token=only-query", "/"],
    ["/", "/"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(sanitizeAnalyticsPath(input), expected, input);
  }

  for (const invalid of [
    null,
    undefined,
    42,
    {},
    [],
    "",
    "   ",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "mailto:someone@example.test",
  ]) {
    assert.equal(sanitizeAnalyticsPath(invalid), null, String(invalid));
  }
});
