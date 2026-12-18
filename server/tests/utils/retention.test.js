import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { Op } from "sequelize";
import db from "../../src/database/index.js";
import {
  getRetentionConfig,
  RETENTION_DEFAULTS,
} from "../../src/modules/retention/retention.config.js";
import {
  runRetentionSweep,
} from "../../src/modules/retention/retention.service.js";
import { OPERATIONAL_CATEGORIES } from "../../src/modules/retention/retention.operational.js";
import {
  SENSITIVE_CATEGORIES,
  UNVERIFIED_ACCOUNT_GUARD_MODELS,
  UNVERIFIED_ACCOUNT_DEPENDENT_MODELS,
  UNVERIFIED_ACCOUNT_SHAPE_MODELS,
} from "../../src/modules/retention/retention.sensitive.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-17T12:00:00.000Z");
const ago = (days) => new Date(NOW.getTime() - days * DAY_MS);

function extractMatchedIds(where = {}, field) {
  const value = where?.[field];
  if (value && typeof value === "object" && Op.in in value) return value[Op.in];
  if (value !== undefined) return [value];
  return null;
}

function rowMatchesWhere(row, where = {}) {
  for (const [field, value] of Object.entries(where || {})) {
    if (value === null && row[field] === null) continue;
    if (value === null) continue;
    if (value && typeof value === "object" && Op.in in value) {
      const ids = value[Op.in] || [];
      if (!ids.map(String).includes(String(row[field]))) return false;
      continue;
    }
    if (value !== undefined && String(row[field]) !== String(value)) {
      return false;
    }
  }
  return true;
}

function createFakeModel(rows = [], { paranoid = false } = {}) {
  const model = {
    rows: rows.map((row) => ({ ...row })),
    paranoid,
    findAllCalls: [],
    destroyCalls: [],
    updateCalls: [],
    async findAll(options = {}) {
      model.findAllCalls.push(options);
      // Simulate Sequelize paranoid semantics: a paranoid model hides
      // soft-deleted rows unless the query passes paranoid: false.
      if (model.paranoid && options.paranoid !== false) {
        return model.rows.filter((row) => !row.deletedAt).slice();
      }
      return model.rows.slice();
    },
    async destroy(options = {}) {
      model.destroyCalls.push(options);
      const where = options?.where || {};
      const before = model.rows.length;
      model.rows = model.rows.filter((row) => !rowMatchesWhere(row, where));
      return before - model.rows.length;
    },
    async update(values, options = {}) {
      model.updateCalls.push({ values, options });
      const where = options?.where || {};
      let count = 0;
      model.rows = model.rows.map((row) => {
        if (!rowMatchesWhere(row, where)) return row;
        count += 1;
        return { ...row, ...values };
      });
      return [count];
    },
  };
  return model;
}

const modelNames = [
  "Token",
  "Notification",
  "AnalyticsEvent",
  "AnalyticsSession",
  "AnalyticsConsent",
  "PathProgress",
  "ProviderTeamInvite",
  "StripeEvent",
  "VerificationRequest",
  "VerificationRequestAsset",
  "Asset",
  "CallRecording",
  "Call",
  "Dispute",
  "SupportReport",
  "ProviderEvent",
  "EventRegistration",
  "Comment",
  // ADR 0016 D4: stale unverified account purge models
  "User",
  "UserRole",
  "UserPermission",
  "Favorite",
  "Subscriber",
  "UserProfile",
  "UserAsset",
  "Chat",
  "Order",
  "Review",
  "Service",
  "Variant",
  "AccountDeletionRequest",
  "CreditReservation",
  "Invoice",
  "LedgerEntry",
  "EmployerProfile",
  "AffiliateProfile",
  "UserTwoFactorSetting",
  // ADR 0011 review: additional user-FK guard models
  "Introduction",
  "AffiliateCommission",
  "SafetySignal",
  "JobPost",
  "EmployerInvite",
  "AffiliateInvite",
  "ProviderTypeRequest",
];

function buildModels(overrides = {}, paranoidModelNames = []) {
  const models = {};
  for (const name of modelNames) {
    models[name] = createFakeModel(overrides[name] || [], {
      paranoid: paranoidModelNames.includes(name),
    });
  }
  return models;
}

const operationalConfig = () => ({
  ...getRetentionConfig({}),
  sensitiveEnabled: false,
});

const minimalStoredPayload = {
  id: "evt_min",
  type: "payment_intent.created",
  created: 1700000000,
  data: { object: { id: "pi_min", object: "payment_intent" } },
};

describe("retention config", () => {
  test("defaults match the proposed schedule and env overrides are parsed", () => {
    const defaults = getRetentionConfig({});
    assert.equal(defaults.dryRun, RETENTION_DEFAULTS.dryRun);
    assert.equal(defaults.sensitiveEnabled, false);
    assert.equal(defaults.cronEnabled, true);
    assert.equal(defaults.tokensGraceDays, 30);
    assert.equal(defaults.notificationReadDays, 90);
    assert.equal(defaults.notificationUnreadDays, 180);
    assert.equal(defaults.analyticsDays, 395);
    assert.equal(defaults.analyticsConsentDays, 1095);
    assert.equal(defaults.pathProgressDays, 730);
    assert.equal(defaults.inviteDays, 30);
    assert.equal(defaults.stripePayloadDays, 90);
    assert.equal(defaults.verificationDocsDays, 30);
    assert.equal(defaults.callRecordingDays, 60);
    assert.equal(defaults.supportReportDays, 730);
    assert.equal(defaults.eventContentDays, 365);
    assert.equal(defaults.unverifiedAccountDays, 30);

    const overridden = getRetentionConfig({
      RETENTION_DRY_RUN: "yes",
      RETENTION_SENSITIVE_ENABLED: "true",
      RETENTION_CRON_ENABLED: "false",
      RETENTION_CRON_SCHEDULE: "0 4 * * *",
      RETENTION_CRON_TIMEZONE: "UTC",
      RETENTION_TOKEN_GRACE_DAYS: "45",
      RETENTION_NOTIFICATION_READ_DAYS: "10",
      RETENTION_NOTIFICATION_UNREAD_DAYS: "20",
      RETENTION_ANALYTICS_DAYS: "100",
      RETENTION_ANALYTICS_CONSENT_DAYS: "200",
      RETENTION_PATH_PROGRESS_DAYS: "300",
      RETENTION_INVITE_DAYS: "5",
      RETENTION_STRIPE_PAYLOAD_DAYS: "15",
      RETENTION_VERIFICATION_DOCS_DAYS: "7",
      RETENTION_CALL_RECORDING_DAYS: "45",
      RETENTION_SUPPORT_REPORT_DAYS: "400",
      RETENTION_EVENT_CONTENT_DAYS: "180",
      RETENTION_UNVERIFIED_ACCOUNT_DAYS: "14",
    });
    assert.equal(overridden.dryRun, true);
    assert.equal(overridden.sensitiveEnabled, true);
    assert.equal(overridden.cronEnabled, false);
    assert.equal(overridden.cronSchedule, "0 4 * * *");
    assert.equal(overridden.cronTimezone, "UTC");
    assert.equal(overridden.tokensGraceDays, 45);
    assert.equal(overridden.notificationReadDays, 10);
    assert.equal(overridden.notificationUnreadDays, 20);
    assert.equal(overridden.analyticsDays, 100);
    assert.equal(overridden.analyticsConsentDays, 200);
    assert.equal(overridden.pathProgressDays, 300);
    assert.equal(overridden.inviteDays, 5);
    assert.equal(overridden.stripePayloadDays, 15);
    assert.equal(overridden.verificationDocsDays, 7);
    assert.equal(overridden.callRecordingDays, 45);
    assert.equal(overridden.supportReportDays, 400);
    assert.equal(overridden.eventContentDays, 180);
    assert.equal(overridden.unverifiedAccountDays, 14);
  });

  test("recording days stay inside the 30-90 day window and invalid values fall back", () => {
    assert.equal(
      getRetentionConfig({ RETENTION_CALL_RECORDING_DAYS: "1" }).callRecordingDays,
      30,
    );
    assert.equal(
      getRetentionConfig({ RETENTION_CALL_RECORDING_DAYS: "500" }).callRecordingDays,
      90,
    );
    assert.equal(
      getRetentionConfig({ RETENTION_TOKEN_GRACE_DAYS: "not-a-number" }).tokensGraceDays,
      30,
    );
    assert.equal(
      getRetentionConfig({ RETENTION_DRY_RUN: "maybe" }).dryRun,
      false,
    );
    // ADR 0016 D4: the stale-unverified window is clamped to at least 1 day
    // and invalid values fall back to the 30-day default.
    assert.equal(
      getRetentionConfig({ RETENTION_UNVERIFIED_ACCOUNT_DAYS: "0" })
        .unverifiedAccountDays,
      1,
    );
    assert.equal(
      getRetentionConfig({ RETENTION_UNVERIFIED_ACCOUNT_DAYS: "abc" })
        .unverifiedAccountDays,
      30,
    );
    assert.equal(
      getRetentionConfig({ RETENTION_UNVERIFIED_ACCOUNT_DAYS: "-5" })
        .unverifiedAccountDays,
      30,
    );
  });
});

describe("operational retention sweep", () => {
  function buildOperationalModels() {
    return buildModels({
      Token: [
        { id: 1, expiresAt: ago(40) },
        { id: 2, expiresAt: ago(10) },
        { id: 3, expiresAt: null },
      ],
      Notification: [
        { id: 1, isRead: true, createdAt: ago(100) },
        { id: 2, isRead: false, createdAt: ago(100) },
        { id: 3, isRead: false, createdAt: ago(200) },
        { id: 4, isRead: true, createdAt: ago(10) },
      ],
      AnalyticsEvent: [
        { id: 1, occurredAt: ago(400) },
        { id: 2, occurredAt: ago(300) },
      ],
      AnalyticsSession: [
        { id: 1, startedAt: ago(400) },
        { id: 2, startedAt: ago(100) },
      ],
      AnalyticsConsent: [
        { id: 1, createdAt: ago(1100) },
        { id: 2, createdAt: ago(1000) },
      ],
      PathProgress: [
        { id: 1, updatedAt: ago(800) },
        { id: 2, updatedAt: ago(700) },
        { id: 3, updatedAt: null, startedAt: ago(800) },
      ],
      ProviderTeamInvite: [
        { id: 1, status: "expired", expiresAt: ago(40), updatedAt: ago(40) },
        { id: 2, status: "pending", expiresAt: ago(10), updatedAt: ago(10) },
        { id: 3, status: "accepted", acceptedAt: ago(40), updatedAt: ago(40) },
        { id: 4, status: "revoked", expiresAt: ago(100), updatedAt: ago(40) },
        { id: 5, status: "accepted", acceptedAt: ago(10), updatedAt: ago(10) },
      ],
      StripeEvent: [
        {
          id: "evt_old_raw",
          type: "payment_intent.succeeded",
          objectId: "pi_old",
          createdAt: ago(100),
          payload: {
            id: "evt_old_raw",
            type: "payment_intent.succeeded",
            created: 1700000000,
            data: {
              object: {
                id: "pi_old",
                status: "succeeded",
                amount: 1200,
                currency: "eur",
                receipt_email: "secret@example.com",
                metadata: { userId: "7", orderId: "9", email: "secret@example.com" },
              },
            },
          },
        },
      ],
    });
  }

  test("deletes/anonymises only rows past their configured age", async () => {
    const models = buildOperationalModels();
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: operationalConfig(),
      categories: OPERATIONAL_CATEGORIES,
    });

    assert.deepEqual(Object.keys(result).sort(), [...OPERATIONAL_CATEGORIES].sort());
    assert.deepEqual(result.expired_tokens, {
      found: 1,
      deleted: 1,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.deepEqual(result.notifications, {
      found: 2,
      deleted: 2,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.equal(result.analytics_events.deleted, 1);
    assert.equal(result.analytics_sessions.deleted, 1);
    assert.equal(result.analytics_consents.deleted, 1);
    assert.equal(result.path_progress.found, 2);
    assert.equal(result.path_progress.deleted, 2);
    assert.equal(result.provider_team_invites.found, 3);
    assert.equal(result.provider_team_invites.deleted, 3);
    assert.equal(result.stripe_event_payloads.found, 1);
    assert.equal(result.stripe_event_payloads.anonymized, 1);
    assert.equal(result.stripe_event_payloads.deleted, 0);

    assert.deepEqual(
      models.Token.rows.map((row) => row.id),
      [2, 3],
    );
    assert.deepEqual(
      models.Notification.rows.map((row) => row.id),
      [2, 4],
    );
    assert.deepEqual(
      models.AnalyticsEvent.rows.map((row) => row.id),
      [2],
    );
    assert.deepEqual(
      models.AnalyticsSession.rows.map((row) => row.id),
      [2],
    );
    assert.deepEqual(
      models.AnalyticsConsent.rows.map((row) => row.id),
      [2],
    );
    assert.deepEqual(
      models.PathProgress.rows.map((row) => row.id),
      [2],
    );
    assert.deepEqual(
      models.ProviderTeamInvite.rows.map((row) => row.id),
      [2, 5],
    );
    assert.equal(models.StripeEvent.updateCalls.length, 1);
    const storedPayload = models.StripeEvent.rows[0].payload;
    assert.equal(storedPayload.data.object.receipt_email, undefined);
    assert.equal(storedPayload.data.object.metadata.email, undefined);
    assert.equal(storedPayload.data.object.metadata.userId, "7");
    assert.equal(storedPayload.data.object.metadata.orderId, "9");

    // Second run is idempotent: nothing left to purge.
    const second = await runRetentionSweep({
      now: NOW,
      models,
      config: operationalConfig(),
      categories: OPERATIONAL_CATEGORIES,
    });
    for (const category of OPERATIONAL_CATEGORIES) {
      assert.equal(second[category].found, 0, `${category} found`);
      assert.equal(second[category].deleted, 0, `${category} deleted`);
      assert.equal(second[category].anonymized, 0, `${category} anonymized`);
    }
  });

  test("dry-run reports counts without deleting or updating rows", async () => {
    const models = buildOperationalModels();
    const result = await runRetentionSweep({
      now: NOW,
      dryRun: true,
      models,
      config: operationalConfig(),
      categories: ["expired_tokens", "notifications", "stripe_event_payloads"],
    });

    assert.equal(result.expired_tokens.found, 1);
    assert.equal(result.expired_tokens.deleted, 0);
    assert.equal(result.expired_tokens.dryRun, true);
    assert.equal(result.notifications.found, 2);
    assert.equal(result.notifications.deleted, 0);
    assert.equal(result.notifications.dryRun, true);
    assert.equal(result.stripe_event_payloads.found, 1);
    assert.equal(result.stripe_event_payloads.anonymized, 0);
    assert.equal(result.stripe_event_payloads.dryRun, true);

    assert.equal(models.Token.destroyCalls.length, 0);
    assert.equal(models.Notification.destroyCalls.length, 0);
    assert.equal(models.StripeEvent.updateCalls.length, 0);
    assert.equal(models.Token.rows.length, 3);
    assert.equal(models.Notification.rows.length, 4);
  });

  test("the generic expired-token sweep also purges passwordSetup code rows", async () => {
    const models = buildModels({
      Token: [
        { id: 1, type: "passwordSetup", expiresAt: ago(40) },
        { id: 2, type: "passwordSetup", expiresAt: ago(10) },
        { id: 3, type: "passwordReset", expiresAt: ago(40) },
        { id: 4, type: "passwordSetup", expiresAt: null },
      ],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: operationalConfig(),
      categories: ["expired_tokens"],
    });

    // Rows past the 30-day grace are purged regardless of token purpose;
    // recent and non-expiring rows stay.
    assert.deepEqual(result.expired_tokens, {
      found: 2,
      deleted: 2,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.deepEqual(
      models.Token.rows.map((row) => row.id),
      [2, 4],
    );
  });

  test("a failing category is isolated and does not block other categories", async () => {
    const models = buildOperationalModels();
    models.Token.findAll = async () => {
      throw new Error("token query failed");
    };
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: operationalConfig(),
      categories: ["expired_tokens", "notifications"],
    });

    assert.deepEqual(result.expired_tokens, {
      found: 0,
      deleted: 0,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.equal(result.notifications.found, 2);
    assert.equal(result.notifications.deleted, 2);
    assert.equal(models.Notification.rows.length, 2);
  });
});

describe("sensitive retention categories", () => {
  function buildSensitiveModels(overrides = {}) {
    return buildModels({
      VerificationRequest: [
        { id: 1, status: "approved", updatedAt: ago(40) },
        { id: 2, status: "rejected", updatedAt: ago(40), legalHold: true },
        { id: 3, status: "approved", updatedAt: ago(5) },
      ],
      VerificationRequestAsset: [
        { id: 1, verificationRequestId: 1, assetId: 10 },
        { id: 2, verificationRequestId: 2, assetId: 11 },
        { id: 3, verificationRequestId: 3, assetId: 12 },
      ],
      Asset: [
        {
          id: 10,
          key: "verification/documents/10.pdf",
          isLocal: true,
          userId: 1,
        },
        {
          id: 11,
          key: "verification/documents/11.pdf",
          isLocal: true,
          userId: 2,
        },
        {
          id: 12,
          key: "verification/documents/12.pdf",
          isLocal: true,
          userId: 3,
        },
      ],
      CallRecording: [
        { id: "rec-old", callId: "call-1", key: "chat-calls/call-1/old.webm", createdAt: ago(70) },
        { id: "rec-held", callId: "call-2", key: "chat-calls/call-2/held.webm", createdAt: ago(70) },
        { id: "rec-dispute", callId: "call-3", key: "chat-calls/call-3/dispute.webm", createdAt: ago(70) },
        { id: "rec-new", callId: "call-4", key: "chat-calls/call-4/new.webm", createdAt: ago(10) },
      ],
      Call: [
        { id: "call-1", orderId: 100, metadata: {} },
        { id: "call-2", orderId: 101, metadata: { legalHold: true } },
        { id: "call-3", orderId: 102, metadata: {} },
        { id: "call-4", orderId: 103, metadata: {} },
      ],
      Dispute: [
        { id: 1, orderId: 102, status: "open" },
        { id: 2, orderId: 103, status: "resolved" },
      ],
      SupportReport: [
        { id: 1, status: "resolved", resolvedAt: ago(800) },
        { id: 2, status: "resolved", resolvedAt: ago(100) },
        { id: 3, status: "received", createdAt: ago(900) },
      ],
      ProviderEvent: [
        { id: 1, eventDate: "2024-01-01", registeredCount: 2 },
        { id: 2, eventDate: "2026-11-01", registeredCount: 1 },
      ],
      EventRegistration: [
        { id: 1, eventId: 1, email: "a@example.com" },
        { id: 2, eventId: 1, email: "b@example.com" },
        { id: 3, eventId: 2, email: "c@example.com" },
      ],
      Comment: [
        { id: 1, eventId: 1, body: "old comment" },
        { id: 2, eventId: 2, body: "new comment" },
      ],
      ...overrides,
    });
  }

  const enabledConfig = () => ({
    ...getRetentionConfig({}),
    sensitiveEnabled: true,
  });

  test("sensitive categories stay in dry-run mode unless explicitly enabled", async () => {
    const models = buildSensitiveModels();
    const deletedKeys = [];
    const result = await runRetentionSweep({
      now: NOW,
      dryRun: false,
      models,
      config: operationalConfig(),
      categories: SENSITIVE_CATEGORIES,
      deleteObject: async (key) => deletedKeys.push(key),
    });

    for (const category of SENSITIVE_CATEGORIES) {
      assert.equal(result[category].dryRun, true, `${category} dryRun`);
      assert.equal(result[category].deleted, 0, `${category} deleted`);
    }
    assert.equal(result.verification_credentials.found, 2);
    assert.equal(result.verification_credentials.skipped, 1);
    assert.equal(result.call_recordings.found, 3);
    assert.equal(result.call_recordings.skipped, 2);
    assert.equal(result.support_reports.found, 1);
    assert.equal(result.event_content.found, 3);

    assert.equal(deletedKeys.length, 0);
    assert.equal(models.Asset.rows.length, 3);
    assert.equal(models.CallRecording.rows.length, 4);
    assert.equal(models.SupportReport.rows.length, 3);
    assert.equal(models.EventRegistration.rows.length, 3);
    assert.equal(models.Comment.rows.length, 2);
  });

  test("enabled sweep deletes verification documents after decision + appeal while keeping reviewer records and honouring legal hold", async () => {
    const models = buildSensitiveModels();
    const deletedKeys = [];
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["verification_credentials"],
      deleteObject: async (key) => deletedKeys.push(key),
    });

    assert.deepEqual(result.verification_credentials, {
      found: 2,
      deleted: 1,
      anonymized: 0,
      skipped: 1,
      dryRun: false,
    });
    assert.deepEqual(deletedKeys, ["verification/documents/10.pdf"]);
    assert.deepEqual(
      models.Asset.rows.map((row) => row.id),
      [11, 12],
    );
    assert.deepEqual(
      models.VerificationRequestAsset.rows.map((row) => row.assetId),
      [11, 12],
    );
    // Outcome/reviewer rows are retained.
    assert.equal(models.VerificationRequest.rows.length, 3);
    assert.equal(models.VerificationRequest.destroyCalls.length, 0);
  });

  test("enabled sweep deletes old call recordings unless dispute or legal hold", async () => {
    const models = buildSensitiveModels();
    const deletedKeys = [];
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["call_recordings"],
      deleteObject: async (key) => deletedKeys.push(key),
    });

    assert.deepEqual(result.call_recordings, {
      found: 3,
      deleted: 1,
      anonymized: 0,
      skipped: 2,
      dryRun: false,
    });
    assert.deepEqual(deletedKeys, ["chat-calls/call-1/old.webm"]);
    assert.deepEqual(
      models.CallRecording.rows.map((row) => row.id),
      ["rec-held", "rec-dispute", "rec-new"],
    );
  });

  test("enabled sweep deletes old resolved support reports and old event registrations/comments while keeping aggregates", async () => {
    const models = buildSensitiveModels();
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["support_reports", "event_content"],
    });

    assert.deepEqual(result.support_reports, {
      found: 1,
      deleted: 1,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.deepEqual(result.event_content, {
      found: 3,
      deleted: 3,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.deepEqual(
      models.SupportReport.rows.map((row) => row.id),
      [2, 3],
    );
    assert.deepEqual(
      models.EventRegistration.rows.map((row) => row.id),
      [3],
    );
    assert.deepEqual(
      models.Comment.rows.map((row) => row.id),
      [2],
    );
    assert.deepEqual(
      models.ProviderEvent.rows.map((row) => row.id),
      [1, 2],
    );
    assert.equal(models.ProviderEvent.rows[0].registeredCount, 2);
  });

  test("ADR 0016 D4: enabled sweep hard-deletes stale unverified client accounts and skips protected ones", async () => {
    const models = buildModels({
      User: [
        // Eligible: stale, unverified, plain client, no protected data.
        { id: 1, isVerified: false, createdAt: ago(40) },
        // Too new: inside the 30-day window.
        { id: 2, isVerified: false, createdAt: ago(10) },
        // Verified accounts are never targets.
        { id: 3, isVerified: true, createdAt: ago(40) },
        // Stale but holds an order -> skipped (full deletion flow instead).
        { id: 4, isVerified: false, createdAt: ago(40) },
        // Stale but a provider role -> skipped.
        { id: 5, isVerified: false, createdAt: ago(40) },
        // Already soft-deleted -> not a target.
        { id: 6, isVerified: false, createdAt: ago(40), deletedAt: ago(1) },
        // Stale client with a chat thread -> skipped.
        { id: 7, isVerified: false, createdAt: ago(40) },
      ],
      UserRole: [
        { id: 1, userId: 1, role: "client" },
        { id: 2, userId: 2, role: "client" },
        { id: 3, userId: 3, role: "client" },
        { id: 4, userId: 4, role: "client" },
        { id: 5, userId: 5, role: "service_provider_root" },
        { id: 6, userId: 6, role: "client" },
        { id: 7, userId: 7, role: "client" },
      ],
      Order: [{ id: 1, userId: 4 }],
      Chat: [{ id: "chat-1", participants: { "7": true, "8": true } }],
      Token: [{ id: 1, userId: 1 }],
      UserPermission: [{ id: 1, userId: 1, permissionId: 1 }],
      Notification: [{ id: 1, userId: 1 }],
      UserProfile: [{ id: 1, userId: 1 }],
      Asset: [{ id: 10, userId: 1, key: "images/users/1.png", isLocal: true }],
      UserAsset: [{ id: 1, userId: 1, assetId: 10 }],
      VerificationRequest: [{ id: 1, userId: 1, type: "identity" }],
      VerificationRequestAsset: [{ id: 1, verificationRequestId: 1, assetId: 10 }],
    });
    const deletedKeys = [];
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
      deleteObject: async (key) => deletedKeys.push(key),
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 4,
      deleted: 1,
      anonymized: 0,
      skipped: 3,
      dryRun: false,
    });
    // Only the eligible account is gone; every other user row remains.
    assert.deepEqual(
      models.User.rows.map((row) => row.id).sort((a, b) => a - b),
      [2, 3, 4, 5, 6, 7],
    );
    // Dependent rows of the deleted account are removed too.
    assert.equal(models.Token.rows.length, 0);
    assert.equal(models.UserPermission.rows.length, 0);
    assert.equal(models.Notification.rows.length, 0);
    assert.equal(models.UserProfile.rows.length, 0);
    assert.equal(models.Asset.rows.length, 0);
    assert.equal(models.UserAsset.rows.length, 0);
    assert.equal(models.VerificationRequest.rows.length, 0);
    assert.equal(models.VerificationRequestAsset.rows.length, 0);
    assert.deepEqual(
      models.UserRole.rows.map((row) => row.userId).sort((a, b) => a - b),
      [2, 3, 4, 5, 6, 7],
    );
    assert.deepEqual(deletedKeys, ["images/users/1.png"]);
  });

  test("ADR 0016 D4: support reports keyed by reporterUserId protect the account from the purge", async () => {
    const models = buildModels({
      User: [
        // Stale unverified client whose only protected row is a support
        // report keyed by reporterUserId (SupportReport has no userId
        // attribute) -> must be skipped, not hard-deleted.
        { id: 8, isVerified: false, createdAt: ago(40) },
        // Control: stale unverified client with no protected data -> deleted.
        { id: 9, isVerified: false, createdAt: ago(40) },
      ],
      UserRole: [
        { id: 8, userId: 8, role: "client" },
        { id: 9, userId: 9, role: "client" },
      ],
      SupportReport: [{ id: 1, reporterUserId: 8, reporterRole: "client" }],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 2,
      deleted: 1,
      anonymized: 0,
      skipped: 1,
      dryRun: false,
    });
    // The account holding the support report survives with its report; the
    // control account is hard-deleted.
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [8],
    );
    assert.equal(models.SupportReport.rows.length, 1);
    // The guard queried SupportReport by its real foreign-key attribute.
    assert.ok(
      models.SupportReport.findAllCalls.some(
        (call) => call?.where && "reporterUserId" in call.where,
      ),
      "expected the guard to query SupportReport by reporterUserId",
    );
  });

  test("ADR 0016 D4: unverified account purge stays dry-run unless sensitive categories are enabled", async () => {
    const models = buildModels({
      User: [{ id: 1, isVerified: false, createdAt: ago(40) }],
      UserRole: [{ id: 1, userId: 1, role: "client" }],
    });
    const result = await runRetentionSweep({
      now: NOW,
      dryRun: false,
      models,
      config: operationalConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 1,
      deleted: 0,
      anonymized: 0,
      skipped: 0,
      dryRun: true,
    });
    assert.equal(models.User.rows.length, 1);
  });

  test("ADR 0016 D4: unverified accounts without exactly one client role are skipped fail-closed", async () => {
    const models = buildModels({
      User: [
        // No UserRole row at all -> skipped (fail-closed).
        { id: 1, isVerified: false, createdAt: ago(40) },
        // Two roles (client + provider) -> skipped (fail-closed).
        { id: 2, isVerified: false, createdAt: ago(40) },
        // Control: exactly one client role -> deleted.
        { id: 3, isVerified: false, createdAt: ago(40) },
      ],
      UserRole: [
        { id: 1, userId: 2, role: "client" },
        { id: 2, userId: 2, role: "service_provider_root" },
        { id: 3, userId: 3, role: "client" },
      ],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 3,
      deleted: 1,
      anonymized: 0,
      skipped: 2,
      dryRun: false,
    });
    // Both guard-violating accounts survive with their role rows; only the
    // plain single-client-role account is hard-deleted.
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [1, 2],
    );
    assert.deepEqual(
      models.UserRole.rows.map((row) => row.userId),
      [2, 2],
    );
  });

  test("ADR 0016 D4: unverified account purge is idempotent — an immediate second run finds nothing", async () => {
    const models = buildModels({
      User: [
        { id: 1, isVerified: false, createdAt: ago(40) },
        { id: 2, isVerified: false, createdAt: ago(40) },
      ],
      UserRole: [
        { id: 1, userId: 1, role: "client" },
        { id: 2, userId: 2, role: "client" },
      ],
      Token: [{ id: 1, userId: 1 }],
      Notification: [{ id: 1, userId: 2 }],
    });
    const first = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });
    assert.deepEqual(first.unverified_accounts, {
      found: 2,
      deleted: 2,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.equal(models.User.rows.length, 0);

    // Privacy-by-design item 7 requires a tested, idempotent purge path:
    // re-running the sweep right after must find and destroy nothing.
    const second = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });
    assert.deepEqual(second.unverified_accounts, {
      found: 0,
      deleted: 0,
      anonymized: 0,
      skipped: 0,
      dryRun: false,
    });
    assert.equal(models.User.rows.length, 0);
    assert.equal(models.UserRole.rows.length, 0);
    assert.equal(models.Token.rows.length, 0);
    assert.equal(models.Notification.rows.length, 0);
  });

  test("ADR 0011 review: an introduction candidate is skipped before any dependent is deleted", async () => {
    const models = buildModels({
      User: [
        // Stale unverified client who is the candidate of a contact_request
        // introduction (legacy openToWork path, no chat involved) -> skipped.
        { id: 1, isVerified: false, createdAt: ago(40) },
        // Control: no protected rows -> deleted.
        { id: 2, isVerified: false, createdAt: ago(40) },
      ],
      UserRole: [
        { id: 1, userId: 1, role: "client" },
        { id: 2, userId: 2, role: "client" },
      ],
      Introduction: [
        {
          id: "intro-1",
          candidateUserId: 1,
          employerProfileId: 9,
          source: "contact_request",
          status: "sent",
        },
      ],
      // Dependents of the skipped account must survive untouched.
      Token: [{ id: 1, userId: 1 }],
      UserProfile: [{ id: 1, userId: 1, openToWork: true }],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 2,
      deleted: 1,
      anonymized: 0,
      skipped: 1,
      dryRun: false,
    });
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [1],
    );
    // Skipped before ANY dependent delete: token, profile and the
    // introduction row itself are all still present.
    assert.equal(models.Token.rows.length, 1);
    assert.equal(models.UserProfile.rows.length, 1);
    assert.equal(models.Introduction.rows.length, 1);
    // The guard queried the real FK attribute with paranoid: false.
    assert.ok(
      models.Introduction.findAllCalls.some(
        (call) =>
          call?.where &&
          "candidateUserId" in call.where &&
          call.paranoid === false,
      ),
      "expected the guard to query Introduction by candidateUserId with paranoid: false",
    );
  });

  test("ADR 0011 review: commissions, safety signals and role-restricted user FKs all skip the purge", async () => {
    const models = buildModels({
      User: [
        { id: 1, isVerified: false, createdAt: ago(40) }, // commission client
        { id: 2, isVerified: false, createdAt: ago(40) }, // safety actor
        { id: 3, isVerified: false, createdAt: ago(40) }, // safety subject
        { id: 4, isVerified: false, createdAt: ago(40) }, // job post creator
        { id: 5, isVerified: false, createdAt: ago(40) }, // event creator
        { id: 6, isVerified: false, createdAt: ago(40) }, // employer invitee
        { id: 7, isVerified: false, createdAt: ago(40) }, // team inviter
        { id: 8, isVerified: false, createdAt: ago(40) }, // invite admin
        { id: 9, isVerified: false, createdAt: ago(40) }, // type reviewer
        { id: 10, isVerified: false, createdAt: ago(40) }, // control
      ],
      UserRole: Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        userId: i + 1,
        role: "client",
      })),
      AffiliateCommission: [{ id: 1, clientUserId: 1, orderId: 5 }],
      SafetySignal: [
        { id: 1, actorUserId: 2, subjectUserId: null },
        { id: 2, actorUserId: null, subjectUserId: 3 },
      ],
      JobPost: [{ id: 1, createdByUserId: 4 }],
      ProviderEvent: [{ id: 1, createdByUserId: 5 }],
      EmployerInvite: [{ id: 1, acceptedByUserId: 6 }],
      ProviderTeamInvite: [{ id: 1, invitedByUserId: 7 }],
      AffiliateInvite: [{ id: 1, createdByAdminId: 8 }],
      ProviderTypeRequest: [{ id: 1, reviewedBy: 9 }],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 10,
      deleted: 1,
      anonymized: 0,
      skipped: 9,
      dryRun: false,
    });
    // Only the control account is hard-deleted; every protected account and
    // its protected row survives.
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    );
    assert.equal(models.AffiliateCommission.rows.length, 1);
    assert.equal(models.SafetySignal.rows.length, 2);
    assert.equal(models.JobPost.rows.length, 1);
    assert.equal(models.ProviderEvent.rows.length, 1);
    assert.equal(models.EmployerInvite.rows.length, 1);
    assert.equal(models.ProviderTeamInvite.rows.length, 1);
    assert.equal(models.AffiliateInvite.rows.length, 1);
    assert.equal(models.ProviderTypeRequest.rows.length, 1);
  });

  test("ADR 0011 review: soft-deleted protected rows still skip the account (paranoid: false guards)", async () => {
    // Order is a paranoid model in the real schema: without paranoid: false
    // the guard query would hide the soft-deleted order and the account
    // would be purged, orphaning the row. The fake simulates that semantics.
    const models = buildModels(
      {
        User: [
          { id: 1, isVerified: false, createdAt: ago(40) },
          { id: 2, isVerified: false, createdAt: ago(40) }, // control
        ],
        UserRole: [
          { id: 1, userId: 1, role: "client" },
          { id: 2, userId: 2, role: "client" },
        ],
        Order: [{ id: 1, userId: 1, deletedAt: ago(1) }],
      },
      ["Order"],
    );
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 2,
      deleted: 1,
      anonymized: 0,
      skipped: 1,
      dryRun: false,
    });
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [1],
    );
    assert.ok(
      models.Order.findAllCalls.some((call) => call?.paranoid === false),
      "expected guard queries to pass paranoid: false",
    );
  });

  test("ADR 0011 review: account-level legal holds skip the purge, consistent with other sensitive purges", async () => {
    const models = buildModels({
      User: [
        { id: 1, isVerified: false, createdAt: ago(40), legalHold: true },
        {
          id: 2,
          isVerified: false,
          createdAt: ago(40),
          metadata: { legalHold: true },
        },
        { id: 3, isVerified: false, createdAt: ago(40) }, // control
      ],
      UserRole: [
        { id: 1, userId: 1, role: "client" },
        { id: 2, userId: 2, role: "client" },
        { id: 3, userId: 3, role: "client" },
      ],
      Token: [
        { id: 1, userId: 1 },
        { id: 2, userId: 2 },
      ],
    });
    const result = await runRetentionSweep({
      now: NOW,
      models,
      config: enabledConfig(),
      categories: ["unverified_accounts"],
    });

    assert.deepEqual(result.unverified_accounts, {
      found: 3,
      deleted: 1,
      anonymized: 0,
      skipped: 2,
      dryRun: false,
    });
    assert.deepEqual(
      models.User.rows.map((row) => row.id),
      [1, 2],
    );
    // Held accounts keep their dependents untouched.
    assert.equal(models.Token.rows.length, 2);
  });

  test("ADR 0011 review: guard list completeness — every real user FK is guarded, dependent or shape-handled", () => {
    // Enumerate user foreign keys from the REAL model definitions,
    // independent of the purge's lists:
    // (a) BelongsTo associations targeting User, and HasMany/HasOne
    //     associations declared on User (FK column lives on the other model);
    // (b) raw attributes named userId/*UserId (catches attribute-only FKs
    //     without a declared association, e.g. SafetySignal.actorUserId).
    // BelongsToMany junctions are covered by the attribute scan (UserAsset).
    const dbKeyByModel = new Map();
    for (const [key, model] of Object.entries(db)) {
      if (model && model.rawAttributes) dbKeyByModel.set(model, key);
    }
    const userFkPairs = new Set();
    for (const [key, model] of Object.entries(db)) {
      if (!model || !model.rawAttributes) continue;
      for (const assoc of Object.values(model.associations || {})) {
        if (assoc.associationType === "BelongsTo" && assoc.target === db.User) {
          const sourceKey = dbKeyByModel.get(assoc.source) || assoc.source.name;
          userFkPairs.add(`${sourceKey}.${assoc.foreignKey}`);
        } else if (
          (assoc.associationType === "HasMany" ||
            assoc.associationType === "HasOne") &&
          assoc.source === db.User
        ) {
          const targetKey = dbKeyByModel.get(assoc.target) || assoc.target.name;
          userFkPairs.add(`${targetKey}.${assoc.foreignKey}`);
        }
      }
      for (const attr of Object.keys(model.rawAttributes)) {
        if (/userid$/i.test(attr)) userFkPairs.add(`${key}.${attr}`);
      }
    }

    const guarded = new Set(
      UNVERIFIED_ACCOUNT_GUARD_MODELS.map(([m, fk]) => `${m}.${fk}`),
    );
    const dependents = new Set(UNVERIFIED_ACCOUNT_DEPENDENT_MODELS);
    const shape = new Set(UNVERIFIED_ACCOUNT_SHAPE_MODELS);

    const uncovered = [...userFkPairs].filter((pair) => {
      const dot = pair.indexOf(".");
      const modelName = pair.slice(0, dot);
      const fk = pair.slice(dot + 1);
      if (guarded.has(pair)) return false;
      if (dependents.has(modelName) && fk === "userId") return false;
      if (shape.has(modelName)) return false;
      return true;
    });
    assert.deepEqual(
      uncovered,
      [],
      `user FKs not covered by the unverified-account purge: ${uncovered.join(", ")}`,
    );

    // Reverse direction: every list entry must reference a real model and a
    // real attribute, so a typo'd FK cannot silently weaken the guards.
    for (const [modelName, fk] of UNVERIFIED_ACCOUNT_GUARD_MODELS) {
      const model = db[modelName];
      assert.ok(model, `guard model ${modelName} exists in db`);
      assert.ok(
        model.rawAttributes[fk],
        `guard FK ${modelName}.${fk} is a real attribute`,
      );
    }
    for (const modelName of UNVERIFIED_ACCOUNT_DEPENDENT_MODELS) {
      const model = db[modelName];
      assert.ok(model, `dependent model ${modelName} exists in db`);
      assert.ok(
        model.rawAttributes.userId,
        `dependent model ${modelName} has a userId attribute`,
      );
    }
    for (const modelName of UNVERIFIED_ACCOUNT_SHAPE_MODELS) {
      assert.ok(db[modelName], `shape model ${modelName} exists in db`);
    }

    // The assessed, intentionally-not-queried exemptions must be real models
    // so the documented assessment cannot rot silently.
    for (const modelName of ["AuditLog", "Event", "StripeEvent"]) {
      assert.ok(db[modelName], `assessed exemption ${modelName} exists in db`);
    }
  });
});
