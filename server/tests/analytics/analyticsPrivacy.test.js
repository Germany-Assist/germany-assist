import { describe, it } from "node:test";
import assert from "node:assert/strict";

// Keep this as a pure unit test that can run without the full test.env: the
// server config refuses to load without secrets unless NODE_ENV is "test".
process.env.NODE_ENV = process.env.NODE_ENV || "test";

const {
  sanitizeAnalyticsPath,
  pathNeedsScrub,
} = await import("../../src/modules/analytics/pathSanitizer.js");
const { sanitizeEvent, sanitizeProps } = await import(
  "../../src/modules/analytics/ingestion/event.registry.js"
);
const { EVENTS, CONSENT_VERSION } = await import(
  "../../src/modules/analytics/analytics.constants.js"
);
const {
  recordServerEvent,
  recordServerEvents,
  recordConsent,
  composeConsentVersion,
  latestConsentAllowsAnalytics,
} = await import(
  "../../src/modules/analytics/ingestion/ingestion.service.js"
);
const storageSanitizer = await import(
  "../../src/modules/analytics/pathSanitizer.js"
);
const { auditStoredAnalyticsPaths } = await import(
  "../../src/modules/analytics/maintenance/auditStoredAnalyticsPaths.js"
);

function createModelDb({
  consents = [],
  failConsentLookup = false,
  failWrites = false,
  eventRows = [],
  sessionRows = [],
} = {}) {
  const consentRows = consents.map((row, index) => ({
    id: index + 1,
    ...row,
  }));
  const eventWrites = [];
  const bulkWrites = [];
  const consentCreateWrites = [];
  const eventUpdates = [];
  const sessionUpdates = [];

  return {
    consentRows,
    eventWrites,
    bulkWrites,
    consentCreateWrites,
    eventUpdates,
    sessionUpdates,
    AnalyticsConsent: {
      async findOne({ where }) {
        if (failConsentLookup) throw new Error("lookup failed");
        const matches = consentRows
          .filter((row) => row.userId === where.userId)
          .sort((a, b) => b.id - a.id);
        return matches[0] || null;
      },
      async create(row) {
        consentCreateWrites.push(row);
        const created = { id: consentRows.length + 1, ...row };
        consentRows.push(created);
        return created;
      },
    },
    AnalyticsEvent: {
      async create(row) {
        if (failWrites) throw new Error("write failed");
        eventWrites.push(row);
        return row;
      },
      async bulkCreate(rows) {
        if (failWrites) throw new Error("write failed");
        bulkWrites.push(...rows);
        return rows;
      },
      async findAll() {
        return eventRows;
      },
      async update(values, options) {
        eventUpdates.push({ values, options });
        return [1];
      },
    },
    AnalyticsSession: {
      async findAll() {
        return sessionRows;
      },
      async update(values, options) {
        sessionUpdates.push({ values, options });
        return [1];
      },
    },
  };
}

describe("ANA-01: analytics path sanitization", () => {
  it("strips query strings, fragments, hosts and token-bearing segments", () => {
    const cases = [
      ["/forgot-password?token=abc123", "/forgot-password"],
      ["/verify?token=xyz#fragment", "/verify"],
      ["/join/team/secret-team-token", "/join/team/:token"],
      ["/join/legacy-code-1", "/join/:code"],
      ["/verify/opaque-token", "/verify/:token"],
      ["/services?q=user%40example.test&page=2#top", "/services"],
      ["//evil.example/path?token=abc", "/path"],
      ["https://evil.example/path?token=abc#x", "/path"],
      ["/encoded%3Ftoken=secret", "/encoded"],
      ["/", "/"],
    ];
    for (const [input, expected] of cases) {
      assert.equal(sanitizeAnalyticsPath(input), expected, input);
    }
    for (const invalid of [
      null,
      undefined,
      42,
      "",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      assert.equal(sanitizeAnalyticsPath(invalid), null, String(invalid));
    }
    assert.equal(storageSanitizer.sanitizeAnalyticsPath("/a?b=1"), "/a");
  });

  it("sanitizes event paths and path-like props in the registry", () => {
    const event = sanitizeEvent({
      name: EVENTS.PAGE_VIEWED,
      path: "/forgot-password?token=leak",
      referrer: "https://example.test/search?q=private",
      props: {
        path: "/join/team/secret-token",
        landing_path: "/verify?token=abc",
        label: "plain",
      },
    });
    assert.equal(event.path, "/forgot-password");
    assert.equal(event.props.path, "/join/team/:token");
    assert.equal(event.props.landing_path, "/verify");
    assert.equal(event.props.label, "plain");

    const props = sanitizeProps({ nested: { pagePath: "/x?token=1" } });
    assert.equal(props.nested.pagePath, "/x");
  });

  it("flags stored paths that need scrubbing but leaves clean paths alone", () => {
    assert.equal(pathNeedsScrub("/forgot-password?token=abc"), true);
    assert.equal(pathNeedsScrub("/join/team/secret-token"), true);
    assert.equal(pathNeedsScrub("/join/team/:token"), false);
    assert.equal(pathNeedsScrub("/services"), false);
    assert.equal(pathNeedsScrub(null), false);
  });

  it("audits and scrubs stored event/session paths without printing raw values", async () => {
    const fakeDb = createModelDb({
      eventRows: [
        { id: 1, path: "/forgot-password?token=raw-reset-secret" },
        { id: 2, path: "/join/team/raw-team-secret" },
        { id: 3, path: "/services" },
        { id: 4, path: "/join/team/:token" },
      ],
      sessionRows: [
        {
          id: "s1",
          entryPath: "/verify?token=raw-verify-secret",
          exitPath: "/dashboard?tab=1#raw-fragment",
        },
        { id: "s2", entryPath: "/clean", exitPath: "/clean" },
      ],
    });

    const dryRunReport = await auditStoredAnalyticsPaths({
      dryRun: true,
      now: new Date("2026-12-17T10:00:00.000Z"),
      db: fakeDb,
    });
    assert.equal(dryRunReport.dryRun, true);
    assert.equal(dryRunReport.auditedAt, "2026-12-17T10:00:00.000Z");
    assert.equal(dryRunReport.events.affected, 2);
    assert.equal(dryRunReport.events.updated, 0);
    assert.equal(dryRunReport.sessions.affected, 1);
    assert.equal(dryRunReport.sessions.entryPaths, 1);
    assert.equal(dryRunReport.sessions.exitPaths, 1);
    assert.equal(dryRunReport.sessions.updated, 0);
    assert.equal(fakeDb.eventUpdates.length, 0);
    assert.equal(fakeDb.sessionUpdates.length, 0);

    const serializedReport = JSON.stringify(dryRunReport);
    assert.ok(!serializedReport.includes("raw-reset-secret"));
    assert.ok(!serializedReport.includes("raw-team-secret"));
    assert.ok(!serializedReport.includes("raw-verify-secret"));
    assert.ok(!serializedReport.includes("raw-fragment"));

    const applied = await auditStoredAnalyticsPaths({
      dryRun: false,
      db: fakeDb,
    });
    assert.equal(applied.events.affected, 2);
    assert.equal(applied.events.updated, 2);
    assert.equal(applied.sessions.updated, 1);
    assert.equal(fakeDb.eventUpdates.length, 2);
    assert.deepEqual(
      fakeDb.eventUpdates.map((item) => item.values.path).sort(),
      ["/forgot-password", "/join/team/:token"].sort(),
    );
    assert.equal(fakeDb.sessionUpdates.length, 1);
    assert.deepEqual(fakeDb.sessionUpdates[0].values, {
      entryPath: "/verify",
      exitPath: "/dashboard",
    });
  });
});

describe("ANA-02: server events are gated on user analytics consent", () => {
  it("drops user-linked events without consent and keeps fire-and-forget safety", async () => {
    const fakeDb = createModelDb();
    const result = await recordServerEvent(
      EVENTS.SUPPORT_TICKET_CREATED,
      { userId: 42, props: { category: "technical" } },
      { db: fakeDb },
    );
    assert.deepEqual(result, { accepted: 0, reason: "no_consent" });
    assert.equal(fakeDb.eventWrites.length, 0);
  });

  it("uses the latest consent row and allows accepted user-linked events", async () => {
    const fakeDb = createModelDb({
      consents: [
        { userId: 7, analytics: true },
        { userId: 7, analytics: false },
        { userId: 8, analytics: false },
        { userId: 8, analytics: true },
      ],
    });

    const denied = await recordServerEvent(
      EVENTS.SUPPORT_TICKET_CREATED,
      { userId: 7 },
      { db: fakeDb },
    );
    assert.deepEqual(denied, { accepted: 0, reason: "no_consent" });

    const allowed = await recordServerEvent(
      EVENTS.SUPPORT_TICKET_RESOLVED,
      {
        userId: 8,
        path: "/dashboard/support-reports/1?token=leak",
      },
      { db: fakeDb },
    );
    assert.deepEqual(allowed, { accepted: 1 });
    assert.equal(fakeDb.eventWrites.length, 1);
    assert.equal(fakeDb.eventWrites[0].userId, 8);
    assert.equal(fakeDb.eventWrites[0].path, "/dashboard/support-reports/1");
  });

  it("allows aggregate server events without userId and gates bulk user rows", async () => {
    const fakeDb = createModelDb({
      consents: [{ userId: 1, analytics: true }],
    });
    const bulk = await recordServerEvents(
      [
        [EVENTS.SUPPORT_TICKET_CREATED, { userId: 1 }],
        [EVENTS.SUPPORT_TICKET_CREATED, { userId: 2 }],
        [EVENTS.ORDER_PAID, { props: { order_id: 9 } }],
      ],
      { db: fakeDb },
    );
    assert.equal(bulk.accepted, 2);
    assert.equal(bulk.dropped, 1);
    assert.equal(bulk.reason, "no_consent");
    assert.equal(fakeDb.bulkWrites.length, 2);
    assert.ok(fakeDb.bulkWrites.every((row) => row.userId !== 2));

    const allDenied = await recordServerEvents(
      [
        [EVENTS.SUPPORT_TICKET_CREATED, { userId: 2 }],
        [EVENTS.SUPPORT_TICKET_RESOLVED, { userId: 3 }],
      ],
      { db: createModelDb() },
    );
    assert.deepEqual(allDenied, { accepted: 0, reason: "no_consent" });
  });

  it("fails closed on consent lookup errors and never rejects on write errors", async () => {
    const lookupErrorDb = createModelDb({ failConsentLookup: true });
    const denied = await recordServerEvent(
      EVENTS.SUPPORT_TICKET_CREATED,
      { userId: 5 },
      { db: lookupErrorDb },
    );
    assert.deepEqual(denied, { accepted: 0, reason: "no_consent" });
    assert.equal(lookupErrorDb.eventWrites.length, 0);

    const writeErrorDb = createModelDb({
      consents: [{ userId: 5, analytics: true }],
      failWrites: true,
    });
    const failed = await recordServerEvent(
      EVENTS.SUPPORT_TICKET_CREATED,
      { userId: 5 },
      { db: writeErrorDb },
    );
    assert.deepEqual(failed, { accepted: 0, reason: "error" });
  });

  it("pure consent helper only accepts analytics === true", () => {
    assert.equal(latestConsentAllowsAnalytics({ analytics: true }), true);
    assert.equal(latestConsentAllowsAnalytics({ analytics: false }), false);
    assert.equal(latestConsentAllowsAnalytics(null), false);
  });
});

describe("ANA-03: consent records store user, version and purpose hash", () => {
  it("composes version and purpose hash within the stored column limit", () => {
    assert.equal(composeConsentVersion("1", "abcd1234"), "1:abcd1234");
    assert.equal(composeConsentVersion("1"), "1");
    assert.equal(composeConsentVersion(CONSENT_VERSION, "zz"), CONSENT_VERSION);
    assert.ok(composeConsentVersion("1", "abcdefghijklmnop").length <= 24);
  });

  it("records userId from optional auth and withdrawal with purpose hash", async () => {
    const fakeDb = createModelDb();
    const result = await recordConsent(
      {
        auth: { id: 99 },
        headers: { "user-agent": "test-agent", "cf-ipcountry": "DE" },
      },
      {
        analytics: false,
        marketing: false,
        version: "1",
        purposeHash: "abcd1234",
        anonId: "11111111-1111-4111-8111-111111111111",
      },
      { db: fakeDb },
    );
    assert.equal(result.recorded, true);
    assert.equal(fakeDb.consentCreateWrites.length, 1);
    const row = fakeDb.consentCreateWrites[0];
    assert.equal(row.userId, 99);
    assert.equal(row.analytics, false);
    assert.equal(row.marketing, false);
    assert.equal(row.version, "1:abcd1234");
    assert.equal(row.country, "DE");
    assert.equal(typeof row.userAgentHash, "string");
    assert.equal(
      row.userAgentHash.includes("test-agent"),
      false,
      "raw user agent must not be stored",
    );
  });
});
