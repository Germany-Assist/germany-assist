import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import emailService from "../../src/services/email/email.service.js";
import { s3 } from "../../src/configs/s3Configs.js";
import totpUtil from "../../src/utils/totp.util.js";
import payoutService from "../../src/modules/payouts/payout.services.js";
import { resetRateLimitState } from "../../src/middlewares/rateLimit.js";
import {
  ACCOUNT_DELETION_CONFIRMATION_PHRASES,
  ACCOUNT_DELETION_GRACE_PERIOD_HOURS,
} from "../../src/modules/accountDeletion/accountDeletion.constants.js";
import {
  processDueDeletions,
  sendDeletionReminders,
} from "../../src/modules/accountDeletion/accountDeletion.service.js";

const PASSWORD = "Client@2026";
const PROVIDER_PASSWORD = "Provider@2026";

let emailStub;
let s3SendStub;
let sequence = 0;

function nextEmail(prefix = "account-deletion") {
  sequence += 1;
  return `${prefix}-${Date.now()}-${sequence}@test.local`;
}

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createUser({
  email = nextEmail("user"),
  role = "client",
  relatedType = role,
  relatedId = null,
  firstName = "Cora",
  lastName = "Client",
  password = PASSWORD,
  isVerified = true,
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: bcryptUtil.hashPassword(password),
      isVerified,
      UserRole: { role, relatedType, relatedId },
    },
    { include: [db.UserRole] },
  );
  return {
    user,
    password,
    token: tokenFor(user, { role, relatedType, relatedId }),
  };
}

async function createAdmin(role = "admin") {
  return createUser({
    email: nextEmail(role),
    role,
    relatedType: role,
    relatedId: null,
    firstName: "Ada",
    lastName: "Admin",
    password: "Admin@2026",
  });
}

async function createProviderRow(email = nextEmail("provider")) {
  return db.ServiceProvider.create({
    name: "Test Provider Co",
    about: "A provider used by account deletion tests.",
    email,
    phoneNumber: "+4915112345678",
    type: "company",
    isVerified: true,
    legalName: "Test Provider GmbH",
    registrationNumber: "HRB-TEST-1",
    vatId: "DE123456789",
    legalAddress: "Test Street 1, Berlin",
    city: "Berlin",
    country: "Germany",
  });
}

async function createProviderRoot() {
  const provider = await createProviderRow();
  const account = await createUser({
    email: nextEmail("provider-root"),
    role: "service_provider_root",
    relatedType: "ServiceProvider",
    relatedId: provider.id,
    firstName: "Petra",
    lastName: "Provider",
    password: PROVIDER_PASSWORD,
  });
  return { provider, ...account };
}

async function createService(
  provider,
  userId,
  {
    title = `Deletion test service ${++sequence}`,
    status = "approved",
    isPaused = false,
  } = {},
) {
  const subcategory = await db.Subcategory.findOne({
    order: [["id", "ASC"]],
  });
  assert.ok(subcategory, "seeded subcategories are required");
  return db.Service.create({
    title: title.slice(0, 80),
    description: "A service created for account deletion tests.",
    userId,
    serviceProviderId: provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status,
    isPaused,
  });
}

let paymentIntentCounter = 0;
async function createOrder({ provider, client, service, status = "active" }) {
  paymentIntentCounter += 1;
  return db.Order.create({
    status,
    userId: client.user ? client.user.id : client.id,
    relatedId: service.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.id,
    amount: 25,
    currency: "eur",
    stripePaymentIntentId: `pi_deletion_${Date.now()}_${paymentIntentCounter}`,
  });
}

async function createProviderSetting(provider, overrides = {}) {
  return db.ProviderSetting.create({
    serviceProviderId: provider.id,
    payoutMethod: {
      holder: "Petra Provider",
      bank: "Test Bank",
      iban: "DE89370400440532013000",
    },
    ...(overrides.twoFactorEnabled && !overrides.twoFactorUpdatedAt
      ? { twoFactorUpdatedAt: new Date() }
      : {}),
    ...overrides,
  });
}

function extractCancelToken(mail) {
  const match = String(mail?.html || "").match(/cancelToken=([a-f0-9]{64})/i);
  assert.ok(match, "cancellation token should be embedded in the email");
  return match[1];
}

function submitPayload({
  locale = "en",
  phrase,
  password = PASSWORD,
  reasonCategory = "no_longer_needed",
  reasonText = "Moving on",
  acknowledgements = {
    gracePeriod: true,
    immediateDeactivation: true,
    financialRecordsRetained: true,
  },
  totpCode,
} = {}) {
  return {
    reasonCategory,
    reasonText,
    confirmationPhrase:
      phrase || ACCOUNT_DELETION_CONFIRMATION_PHRASES[locale],
    acknowledgements,
    locale,
    password,
    ...(totpCode !== undefined ? { totpCode } : {}),
  };
}

function emailCalls() {
  return emailStub.getCalls().map((call) => call.args[0]);
}

function lastEmailTo(to) {
  const matches = emailCalls().filter((mail) => mail?.to === to);
  assert.ok(matches.length > 0, `expected an email to ${to}`);
  return matches[matches.length - 1];
}

async function createScheduledRequest(userId, overrides = {}) {
  const now = new Date();
  return db.AccountDeletionRequest.create({
    userId,
    status: "scheduled",
    reasonCategory: "no_longer_needed",
    reasonText: "Test deletion",
    requestedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
    scheduledFor: new Date(now.getTime() - 60 * 1000),
    metadata: {
      locale: "en",
      role: "client",
      cancelTokenHash: crypto.randomBytes(32).toString("hex"),
      cancelTokenExpiresAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      pausedServiceIds: [],
      adminNotes: [],
    },
    ...overrides,
  });
}

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailService, "sendEmail").resolves({
    sent: true,
    id: "test-email",
  });
  s3SendStub = sinon.stub(s3, "send").callsFake(async (command) => {
    const name = command?.constructor?.name;
    if (name === "ListObjectVersionsCommand") {
      return { IsTruncated: false, Versions: [], DeleteMarkers: [] };
    }
    if (name === "DeleteObjectsCommand") return { Errors: [] };
    return {};
  });
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("Account deletion user endpoints", () => {
  it("serves initial status, precheck and requires re-auth, phrase and reason", async () => {
    const client = await createUser({ email: "deletion-client@test.local" });

    const status = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(status.status, 200);
    assert.equal(status.body.success, true);
    assert.equal(status.body.data.request, null);
    assert.equal(status.body.data.gracePeriodDays, 14);
    assert.equal(status.body.data.deactivated, false);

    const precheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(precheck.status, 200);
    assert.equal(precheck.body.data.eligibility.canRequest, true);
    assert.equal(precheck.body.data.eligibility.recentAuthLockUntil, null);
    assert.deepEqual(precheck.body.data.blockers, []);
    assert.equal(precheck.body.data.availableBalance, 0);
    assert.equal(precheck.body.data.finalBalanceWithdrawal.eligible, false);
    assert.equal(precheck.body.data.finalBalanceWithdrawal.threshold, 50);
    assert.deepEqual(precheck.body.data.reAuth, {
      requiresPassword: true,
      requiresEmailCode: false,
      requiresTotp: false,
    });

    const badPhrase = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ phrase: "NOT THE PHRASE" }));
    assert.equal(badPhrase.status, 422);
    assert.equal(badPhrase.body.success, false);

    const badPassword = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ password: "Wrong@1234" }));
    assert.equal(badPassword.status, 401);
    assert.equal(badPassword.body.success, false);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: client.user.id },
      }),
      0,
    );

    resetRateLimitState();
    const missingPhrasePayload = submitPayload();
    delete missingPhrasePayload.confirmationPhrase;
    const missingPhrase = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(missingPhrasePayload);
    assert.equal(missingPhrase.status, 422);

    const missingAcknowledgement = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(
        submitPayload({
          acknowledgements: {
            gracePeriod: true,
            immediateDeactivation: true,
            financialRecordsRetained: false,
          },
        }),
      );
    assert.equal(missingAcknowledgement.status, 422);

    const missingOtherReason = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ reasonCategory: "other", reasonText: "   " }));
    assert.equal(missingOtherReason.status, 422);

    const longReason = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ reasonText: "x".repeat(501) }));
    assert.equal(longReason.status, 422);

    const missingPasswordPayload = submitPayload();
    delete missingPasswordPayload.password;
    const missingPassword = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(missingPasswordPayload);
    assert.equal(missingPassword.status, 422);

    resetRateLimitState();

    // A localized phrase is accepted.
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ locale: "de", password: PASSWORD }));
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.success, true);
    assert.ok(created.body.data.request.id);
    assert.equal(created.body.data.request.status, "scheduled");
    const requestedAt = new Date(created.body.data.request.requestedAt).getTime();
    const scheduledFor = new Date(created.body.data.request.scheduledFor).getTime();
    assert.equal(
      scheduledFor - requestedAt,
      ACCOUNT_DELETION_GRACE_PERIOD_HOURS * 60 * 60 * 1000,
    );

    const stored = await db.AccountDeletionRequest.findOne({
      where: { userId: client.user.id },
    });
    assert.ok(stored);
    assert.equal(stored.status, "scheduled");
    assert.ok(stored.metadata.cancelTokenHash);
    assert.equal(stored.metadata.locale, "de");

    const refreshedUser = await db.User.findByPk(client.user.id);
    assert.equal(refreshedUser.isDeactivated, true);

    const audit = await db.AuditLog.findOne({
      where: {
        entityType: "account_deletion_request",
        entityId: stored.id,
        action: "ACCOUNT_DELETION_REQUESTED",
      },
    });
    assert.ok(audit);
    assert.equal(Number(audit.orderId), 0);
    assert.equal(audit.actorType, "client");
    assert.equal(Number(audit.actorId), client.user.id);

    const adminNotification = await db.Notification.findOne({
      where: { isAdmin: true, url: "/dashboard/account-deletions" },
    });
    assert.ok(adminNotification);
    assert.equal(adminNotification.category, "account");
    assert.equal(adminNotification.tag, "account_deletion");
    assert.equal(
      adminNotification.metadata.accountDeletionRequestId,
      hashIdUtil.hashIdEncode(stored.id),
    );

    const confirmation = lastEmailTo(client.user.email);
    const rawCancelToken = extractCancelToken(confirmation);
    assert.equal(
      stored.metadata.cancelTokenHash,
      crypto.createHash("sha256").update(rawCancelToken).digest("hex"),
    );
    assert.notEqual(stored.metadata.cancelTokenHash, rawCancelToken);
    assert.ok(!JSON.stringify(stored.metadata).includes(rawCancelToken));
    assert.ok(!JSON.stringify(created.body).includes(rawCancelToken));

    const duplicate = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.duplicate, true);
    assert.equal(duplicate.body.data.request.id, created.body.data.request.id);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: client.user.id },
      }),
      1,
    );

    const activeStatus = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(activeStatus.status, 200);
    assert.equal(activeStatus.body.data.deactivated, true);
    assert.equal(activeStatus.body.data.request.id, created.body.data.request.id);
    assert.equal(activeStatus.body.data.request.status, "scheduled");
    assert.ok(Array.isArray(activeStatus.body.data.request.blockers));

    const duplicatePrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(duplicatePrecheck.status, 200);
    assert.equal(duplicatePrecheck.body.data.eligibility.canRequest, false);
    assert.ok(
      duplicatePrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "pending_request",
      ),
    );

    const cancelled = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ locale: "en" });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.data.request.status, "cancelled");
    assert.ok(cancelled.body.data.request.cancelledAt);
    assert.equal(
      (await db.User.findByPk(client.user.id)).isDeactivated,
      false,
    );

    const afterCancel = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(afterCancel.status, 200);
    assert.equal(afterCancel.body.data.deactivated, false);
    assert.equal(afterCancel.body.data.request.status, "cancelled");

    const cancelAudit = await db.AuditLog.findOne({
      where: {
        entityType: "account_deletion_request",
        entityId: stored.id,
        action: "ACCOUNT_DELETION_CANCELLED",
      },
    });
    assert.ok(cancelAudit);
    assert.ok(lastEmailTo(client.user.email));

    const secondCancel = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${client.token}`)
      .send({});
    assert.equal(secondCancel.status, 409);

    const completedClient = await createUser({
      email: "completed-cancel@test.local",
    });
    await db.AccountDeletionRequest.create({
      userId: completedClient.user.id,
      status: "completed",
      reasonCategory: "no_longer_needed",
      reasonText: "Completed request",
      requestedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      scheduledFor: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      metadata: {},
    });
    const cancelCompleted = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${completedClient.token}`)
      .send({});
    assert.equal(cancelCompleted.status, 409);
  });

  it("rate limits repeated account deletion submit attempts per account", async () => {
    const client = await createUser({ email: "rate-limit-deletion@test.local" });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const invalid = await request(app)
        .post("/api/user/account-deletion")
        .set("Authorization", `Bearer ${client.token}`)
        .send(submitPayload({ phrase: "WRONG PHRASE" }));
      assert.equal(invalid.status, 422);
    }
    const blocked = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload({ phrase: "WRONG PHRASE" }));
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers["retry-after"]);
    assert.match(blocked.body.message, /Too many account deletion attempts/i);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: client.user.id },
      }),
      0,
    );

    const other = await createUser({
      email: "rate-limit-other@test.local",
    });
    const otherSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${other.token}`)
      .send(submitPayload());
    assert.equal(otherSubmit.status, 201);
  });

  it("cancels a scheduled request anonymously with the one-time email token", async () => {
    const client = await createUser({ email: "email-cancel@test.local" });
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201);

    const mail = lastEmailTo(client.user.email);
    const match = String(mail.html).match(/cancelToken=([a-f0-9]+)/i);
    assert.ok(match, "cancellation token should be embedded in the email");
    const cancelToken = match[1];

    const noAuthNoToken = await request(app)
      .post("/api/user/account-deletion/cancel")
      .send({ locale: "en" });
    assert.equal(noAuthNoToken.status, 401);

    const invalidToken = await request(app)
      .post("/api/user/account-deletion/cancel")
      .send({ cancelToken: "deadbeef" });
    assert.equal(invalidToken.status, 403);
    assert.equal(invalidToken.body.success, false);

    const cancelled = await request(app)
      .post("/api/user/account-deletion/cancel")
      .send({ cancelToken, locale: "en" });
    assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
    assert.equal(cancelled.body.data.request.status, "cancelled");
    assert.equal(
      (await db.User.findByPk(client.user.id)).isDeactivated,
      false,
    );

    const stored = await db.AccountDeletionRequest.findOne({
      where: { userId: client.user.id },
      order: [["createdAt", "DESC"]],
    });
    assert.equal(stored.status, "cancelled");
    assert.equal(stored.metadata.cancelTokenHash, null);
    assert.equal(stored.metadata.cancelledViaEmailLink, true);

    const audit = await db.AuditLog.findOne({
      where: {
        entityType: "account_deletion_request",
        entityId: stored.id,
        action: "ACCOUNT_DELETION_CANCELLED",
      },
    });
    assert.ok(audit);
    assert.match(audit.reason, /one-time email link/);

    const reuse = await request(app)
      .post("/api/user/account-deletion/cancel")
      .send({ cancelToken });
    assert.equal(reuse.status, 403);
  });

  it("keeps organisation services and public profile online for a provider rep request, rejects invalid cancel tokens and never cancels twice", async () => {
    const owner = await createProviderRoot();
    const rep = await createUser({
      email: "deletion-rep@test.local",
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: owner.provider.id,
      firstName: "Rita",
      lastName: "Rep",
      password: PROVIDER_PASSWORD,
    });
    const service = await createService(owner.provider, owner.user.id, {
      status: "approved",
      isPaused: false,
    });
    const payload = submitPayload({ password: PROVIDER_PASSWORD });

    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${rep.token}`)
      .send(payload);
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const requestRow = await db.AccountDeletionRequest.findByPk(
      hashIdUtil.hashIdDecode(created.body.data.request.id),
    );
    assert.ok(requestRow);
    assert.equal(requestRow.status, "scheduled");
    assert.equal(requestRow.metadata.role, "service_provider_rep");
    assert.deepEqual(requestRow.metadata.pausedServiceIds, []);
    assert.equal((await db.User.findByPk(rep.user.id)).isDeactivated, true);
    assert.equal((await db.Service.findByPk(service.id)).isPaused, false);
    const publicProvider = await request(app).get(
      `/api/serviceProvider/${owner.provider.id}`,
    );
    assert.equal(publicProvider.status, 200);
    assert.equal(publicProvider.body.name, owner.provider.name);
    const publicService = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(publicService.status, 200);

    const audit = await db.AuditLog.findOne({
      where: {
        entityType: "account_deletion_request",
        entityId: requestRow.id,
        action: "ACCOUNT_DELETION_REQUESTED",
      },
    });
    assert.ok(audit);
    assert.equal(audit.actorType, "provider");
    assert.equal(Number(audit.actorId), rep.user.id);

    const notification = await db.Notification.findOne({
      where: { isAdmin: true, tag: "account_deletion" },
      order: [["id", "DESC"]],
    });
    assert.ok(notification);
    assert.equal(notification.category, "account");
    assert.equal(notification.url, "/dashboard/account-deletions");
    assert.equal(notification.metadata.status, "scheduled");

    const cancelToken = extractCancelToken(lastEmailTo(rep.user.email));
    assert.equal(
      requestRow.metadata.cancelTokenHash,
      crypto.createHash("sha256").update(cancelToken).digest("hex"),
    );
    assert.notEqual(requestRow.metadata.cancelTokenHash, cancelToken);
    assert.ok(!JSON.stringify(requestRow.metadata).includes(cancelToken));

    const duplicate = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${rep.token}`)
      .send(payload);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.duplicate, true);
    assert.equal(duplicate.body.data.request.id, created.body.data.request.id);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: rep.user.id },
      }),
      1,
    );
    assert.equal(
      emailCalls().filter((mail) => mail.to === rep.user.email).length,
      1,
    );

    const invalidToken = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${rep.token}`)
      .send({ cancelToken: "f".repeat(64) });
    assert.equal(invalidToken.status, 403);
    assert.equal((await db.User.findByPk(rep.user.id)).isDeactivated, true);
    assert.equal((await db.Service.findByPk(service.id)).isPaused, false);

    const cancelled = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${rep.token}`)
      .send({ cancelToken });
    assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
    assert.equal(cancelled.body.data.request.status, "cancelled");
    assert.equal(cancelled.body.data.request.cancelledBy, "user");
    assert.equal((await db.User.findByPk(rep.user.id)).isDeactivated, false);
    assert.equal((await db.Service.findByPk(service.id)).isPaused, false);

    const cancelAudit = await db.AuditLog.findOne({
      where: {
        entityType: "account_deletion_request",
        entityId: requestRow.id,
        action: "ACCOUNT_DELETION_CANCELLED",
      },
    });
    assert.ok(cancelAudit);
    assert.equal(cancelAudit.actorType, "provider");
    assert.equal(Number(cancelAudit.actorId), rep.user.id);
    assert.match(lastEmailTo(rep.user.email).subject, /cancelled/i);
    const cancelNotification = await db.Notification.findOne({
      where: { isAdmin: true, tag: "account_deletion" },
      order: [["id", "DESC"]],
    });
    assert.equal(cancelNotification.metadata.status, "cancelled");

    const secondCancel = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${rep.token}`)
      .send({});
    assert.equal(secondCancel.status, 409);
  });

  it("requires TOTP for provider accounts with 2FA and locks deletion after recent 2FA change", async () => {
    const provider = await createProviderRoot();
    const secret = totpUtil.createSecret();
    await createProviderSetting(provider.provider, {
      twoFactorEnabled: true,
      twoFactorMethod: "authenticator",
      twoFactorSecret: secret,
      twoFactorRecoveryCodes: [],
    });

    const lockedPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(lockedPrecheck.status, 200);
    assert.equal(lockedPrecheck.body.data.reAuth.requiresTotp, true);
    assert.ok(
      lockedPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "auth_change_lock",
      ),
    );

    const lockedSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        submitPayload({
          password: PROVIDER_PASSWORD,
          totpCode: totpUtil.generateCode(secret),
        }),
      );
    assert.equal(lockedSubmit.status, 409);
    assert.ok(
      lockedSubmit.body.blockers.some(
        (blocker) => blocker.code === "auth_change_lock",
      ),
    );

    await sequelize.query(
      `UPDATE provider_settings
          SET updated_at = NOW() - INTERVAL '2 days',
              two_factor_updated_at = NOW() - INTERVAL '2 days'
        WHERE service_provider_id = ?`,
      { replacements: [provider.provider.id] },
    );

    const missingTotp = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(submitPayload({ password: PROVIDER_PASSWORD }));
    assert.equal(missingTotp.status, 422);

    const validCode = totpUtil.generateCode(secret);
    const invalidCode = validCode === "000000" ? "111111" : "000000";
    const wrongTotp = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        submitPayload({
          password: PROVIDER_PASSWORD,
          totpCode: invalidCode,
        }),
      );
    assert.equal(wrongTotp.status, 401);

    const submitted = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        submitPayload({
          password: PROVIDER_PASSWORD,
          totpCode: totpUtil.generateCode(secret),
        }),
      );
    assert.equal(submitted.status, 201, JSON.stringify(submitted.body));
    assert.equal(submitted.body.data.request.status, "scheduled");
  });

  it("computes provider/root, order, withdrawal and recent-auth blockers server-side", async () => {
    const provider = await createProviderRoot();
    const service = await createService(provider.provider, provider.user.id, {
      isPaused: false,
      status: "approved",
    });
    const client = await createUser({ email: "blocker-client@test.local" });
    const order = await createOrder({
      provider: provider.provider,
      client: { user: client.user },
      service,
      status: "active",
    });
    await db.Payout.create({
      orderId: order.id,
      amount: 25,
      amountToPay: 1234,
      currency: "eur",
      status: "pending",
      serviceProviderId: provider.provider.id,
    });

    const providerPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerPrecheck.status, 200);
    const providerData = providerPrecheck.body.data;
    assert.equal(providerData.eligibility.canRequest, false);
    assert.equal(providerData.availableBalance, 12.34);
    assert.equal(providerData.currency, "eur");
    assert.equal(providerData.financeLink, "/dashboard/finance");
    assert.equal(providerData.finalBalanceWithdrawal.eligible, true);
    assert.equal(providerData.finalBalanceWithdrawal.amount, 12.34);
    assert.equal(providerData.finalBalanceWithdrawal.threshold, 50);
    const availableBlocker = providerData.blockers.find(
      (blocker) => blocker.code === "available_balance",
    );
    assert.ok(availableBlocker);
    assert.equal(availableBlocker.amount, 12.34);
    assert.equal(availableBlocker.financeLink, "/dashboard/finance");
    assert.ok(
      providerData.blockers.some((blocker) => blocker.code === "provider_org"),
    );
    assert.ok(
      providerData.blockers.some(
        (blocker) => blocker.code === "pending_earnings",
      ),
    );

    const blockedSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        submitPayload({
          password: PROVIDER_PASSWORD,
          reasonText: "Closing the company",
        }),
      );
    assert.equal(blockedSubmit.status, 409);
    assert.equal(blockedSubmit.body.success, false);
    assert.ok(Array.isArray(blockedSubmit.body.blockers));
    assert.ok(
      blockedSubmit.body.blockers.some(
        (blocker) => blocker.code === "available_balance",
      ),
    );
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: provider.user.id },
      }),
      0,
    );
    assert.equal(
      (await db.User.findByPk(provider.user.id)).isDeactivated,
      false,
    );

    await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 2,
      destination: "Test Bank",
      reference: "WD-BLOCKER-REQUESTED",
      status: "requested",
    });
    await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 3,
      destination: "Test Bank",
      reference: "WD-BLOCKER-PROCESSING",
      status: "processing",
    });
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: order.id,
      reason: "quality",
      description: "Open dispute used by blocker tests",
      status: "open",
    });
    await createUser({
      email: "blocker-team-member@test.local",
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: provider.provider.id,
    });
    await db.ProviderEvent.create(
      {
        serviceProviderId: provider.provider.id,
        title: "Blocker test event",
        description: "A".repeat(120),
        eventDate: "2027-03-01",
        startTime: "10:00",
        endTime: "11:00",
        registrationDeadline: "2027-02-25",
        eventLink: "https://example.test/event",
        capacity: 10,
        status: "active",
      },
      { validate: false },
    );

    const providerPrecheckDetailed = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerPrecheckDetailed.status, 200);
    const detailedData = providerPrecheckDetailed.body.data;
    assert.equal(detailedData.availableBalance, 7.34);
    assert.equal(detailedData.currency, "eur");
    assert.equal(detailedData.financeLink, "/dashboard/finance");
    assert.equal(detailedData.finalBalanceWithdrawal.eligible, true);
    assert.equal(detailedData.finalBalanceWithdrawal.amount, 7.34);
    assert.equal(detailedData.finalBalanceWithdrawal.threshold, 50);
    assert.equal(detailedData.finalBalanceWithdrawal.currency, "eur");
    // Other non-financial blockers (team/services/events/orders) must prevent
    // the final-balance action from being shown as withdrawable.
    assert.equal(detailedData.finalBalanceWithdrawal.canWithdraw, false);
    const detailedCodes = detailedData.blockers.map((blocker) => blocker.code);
    for (const code of [
      "available_balance",
      "pending_withdrawal",
      "open_orders",
      "open_disputes",
      "pending_earnings",
      "provider_org",
    ]) {
      assert.ok(detailedCodes.includes(code), `expected blocker ${code}`);
    }
    const detailedAvailable = detailedData.blockers.find(
      (blocker) => blocker.code === "available_balance",
    );
    assert.equal(detailedAvailable.amount, 7.34);
    assert.equal(detailedAvailable.currency, "eur");
    assert.equal(detailedAvailable.financeLink, "/dashboard/finance");
    const pendingWithdrawal = detailedData.blockers.find(
      (blocker) => blocker.code === "pending_withdrawal",
    );
    assert.equal(pendingWithdrawal.count, 2);
    assert.equal(pendingWithdrawal.amount, 5);
    const orgBlocker = detailedData.blockers.find(
      (blocker) => blocker.code === "provider_org",
    );
    assert.deepEqual(orgBlocker.details, {
      teamMembers: 1,
      activeServices: 1,
      activeEvents: 1,
    });

    const clientPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientPrecheck.status, 200);
    assert.ok(
      clientPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "open_orders",
      ),
    );
    assert.ok(
      clientPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "open_disputes",
      ),
    );

    await db.Token.create({
      token: crypto.randomBytes(32).toString("hex"),
      userId: client.user.id,
      oneTime: true,
      isValid: true,
      type: "passwordReset",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    const lockedPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(lockedPrecheck.status, 200);
    assert.ok(
      lockedPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "auth_change_lock",
      ),
    );
    const lockUntil = new Date(
      lockedPrecheck.body.data.eligibility.recentAuthLockUntil,
    );
    assert.ok(lockUntil.getTime() > Date.now() + 23 * 60 * 60 * 1000);
  });
});

describe("Account deletion admin endpoints", () => {
  it("lists, details, notes and cancels requests while guarding admin roles", async () => {
    const admin = await createAdmin("admin");
    const superAdmin = await createAdmin("super_admin");
    const client = await createUser({ email: "admin-flow-client@test.local" });
    const repProvider = await createProviderRow("admin-rep-provider@test.local");
    const rep = await createUser({
      email: "admin-rep@test.local",
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: repProvider.id,
      password: PROVIDER_PASSWORD,
    });

    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201);
    const requestId = created.body.data.request.id;

    const forbiddenList = await request(app)
      .get("/api/admin/account-deletions")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbiddenList.status, 403);
    const forbiddenRepList = await request(app)
      .get("/api/admin/account-deletions")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(forbiddenRepList.status, 403);
    const forbiddenClientDetail = await request(app)
      .get(`/api/admin/account-deletions/${encodeURIComponent(requestId)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbiddenClientDetail.status, 403);

    const superAdminList = await request(app)
      .get("/api/admin/account-deletions")
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(superAdminList.status, 200);

    const list = await request(app)
      .get("/api/admin/account-deletions")
      .query({ status: "scheduled", search: "admin-flow-client", page: 1, limit: 20 })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.success, true);
    assert.ok(Array.isArray(list.body.data));
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].id, requestId);
    assert.equal(list.body.data[0].status, "scheduled");
    assert.equal(list.body.data[0].user.role, "client");
    assert.equal(list.body.data[0].user.email, client.user.email);
    assert.equal(typeof list.body.data[0].blockersCount, "number");
    assert.ok(list.body.data[0].timeRemainingMs > 0);
    assert.equal(list.body.meta.page, 1);
    assert.equal(list.body.meta.total, 1);
    assert.equal(list.body.meta.totalPages, 1);
    assert.ok(list.body.meta.counts.scheduled >= 1);

    const detail = await request(app)
      .get(`/api/admin/account-deletions/${encodeURIComponent(requestId)}`)
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.id, requestId);
    assert.ok(Array.isArray(detail.body.data.blockers));
    assert.ok(detail.body.data.auditHistory.length >= 1);
    assert.equal(
      detail.body.data.auditHistory[0].action,
      "ACCOUNT_DELETION_REQUESTED",
    );
    assert.equal(detail.body.data.related.user.email, client.user.email);
    assert.ok(Array.isArray(detail.body.data.related.withdrawals));
    assert.ok(Array.isArray(detail.body.data.related.orders));
    assert.ok(Array.isArray(detail.body.data.notifications));

    const note = await request(app)
      .post(`/api/admin/account-deletions/${encodeURIComponent(requestId)}/note`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ note: "Reviewed by support" });
    assert.equal(note.status, 200, JSON.stringify(note.body));
    assert.equal(note.body.data.adminNote, "Reviewed by support");
    assert.equal(note.body.data.adminNotes.length, 1);
    assert.equal(note.body.data.adminNotes[0].note, "Reviewed by support");
    assert.equal(note.body.data.adminNotes[0].adminId, admin.user.id);
    assert.ok(
      await db.AuditLog.findOne({
        where: { action: "ACCOUNT_DELETION_NOTE_ADDED" },
      }),
    );

    const secondNote = await request(app)
      .post(`/api/admin/account-deletions/${encodeURIComponent(requestId)}/note`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ note: "Second internal note" });
    assert.equal(secondNote.status, 200, JSON.stringify(secondNote.body));
    assert.equal(secondNote.body.data.adminNote, "Second internal note");
    assert.equal(secondNote.body.data.adminNotes.length, 2);
    assert.equal(secondNote.body.data.adminNotes[0].note, "Reviewed by support");
    assert.equal(
      secondNote.body.data.adminNotes[1].note,
      "Second internal note",
    );
    const noteRow = await db.AccountDeletionRequest.findByPk(
      hashIdUtil.hashIdDecode(requestId),
    );
    assert.equal(noteRow.metadata.adminNotes.length, 2);
    assert.equal(
      await db.AuditLog.count({
        where: { action: "ACCOUNT_DELETION_NOTE_ADDED", entityId: noteRow.id },
      }),
      2,
    );

    // Internal admin notes must never leak through the self-service API.
    const selfStatus = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(selfStatus.status, 200);
    assert.equal(selfStatus.body.data.request.adminNote, undefined);
    assert.equal(selfStatus.body.data.request.adminNotes, undefined);
    assert.ok(
      !JSON.stringify(selfStatus.body).includes("Second internal note"),
    );

    const missingNote = await request(app)
      .post(`/api/admin/account-deletions/${encodeURIComponent(requestId)}/cancel`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ note: "   " });
    assert.equal(missingNote.status, 422);
    const missingNoteBody = await request(app)
      .post(`/api/admin/account-deletions/${encodeURIComponent(requestId)}/cancel`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(missingNoteBody.status, 422);

    const cancel = await request(app)
      .post(`/api/admin/account-deletions/${encodeURIComponent(requestId)}/cancel`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ note: "User confirmed by phone" });
    assert.equal(cancel.status, 200, JSON.stringify(cancel.body));
    assert.equal(cancel.body.data.status, "cancelled");
    assert.equal(cancel.body.data.cancelledBy, "admin");
    assert.equal(cancel.body.data.cancelledByAdminId, admin.user.id);
    assert.equal(
      (await db.User.findByPk(client.user.id)).isDeactivated,
      false,
    );
    const audit = await db.AuditLog.findOne({
      where: { action: "ACCOUNT_DELETION_CANCELLED_BY_ADMIN" },
    });
    assert.ok(audit);
    assert.equal(audit.reason, "User confirmed by phone");
    assert.equal(Number(audit.actorId), admin.user.id);
    assert.ok(lastEmailTo(client.user.email));

    const blockedNotification = await db.Notification.findOne({
      where: { isAdmin: true, tag: "account_deletion" },
      order: [["id", "DESC"]],
    });
    assert.ok(blockedNotification);

    // Provider-root detail links filled withdrawal and order records.
    const providerOwner = await createProviderRoot();
    const providerService = await createService(
      providerOwner.provider,
      providerOwner.user.id,
      { status: "archived" },
    );
    const orderClient = await createUser({
      email: "admin-detail-order-client@test.local",
    });
    const providerOrder = await createOrder({
      provider: providerOwner.provider,
      client: orderClient,
      service: providerService,
      status: "completed",
    });
    await db.Payout.create({
      orderId: providerOrder.id,
      amount: 25,
      amountToPay: 5000,
      currency: "eur",
      status: "pending",
      serviceProviderId: providerOwner.provider.id,
    });
    const paidWithdrawal = await db.Withdrawal.create({
      serviceProviderId: providerOwner.provider.id,
      amount: 50,
      destination: "Test Bank",
      reference: "WD-ADMIN-DETAIL-PAID",
      status: "paid",
    });
    const providerCreated = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${providerOwner.token}`)
      .send(submitPayload({ password: PROVIDER_PASSWORD }));
    assert.equal(providerCreated.status, 201, JSON.stringify(providerCreated.body));
    const providerDetail = await request(app)
      .get(
        `/api/admin/account-deletions/${encodeURIComponent(
          providerCreated.body.data.request.id,
        )}`,
      )
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(providerDetail.status, 200);
    assert.equal(providerDetail.body.data.related.user.role, "service_provider_root");
    assert.ok(
      providerDetail.body.data.related.withdrawals.some(
        (withdrawal) =>
          withdrawal.id === hashIdUtil.hashIdEncode(paidWithdrawal.id) &&
          withdrawal.status === "paid" &&
          withdrawal.amount === 50 &&
          withdrawal.isFinalBalance === false,
      ),
    );
    assert.ok(
      providerDetail.body.data.related.orders.some(
        (order) =>
          order.id === hashIdUtil.hashIdEncode(providerOrder.id) &&
          order.status === "completed",
      ),
    );
    assert.ok(
      providerDetail.body.data.auditHistory.some(
        (entry) => entry.action === "ACCOUNT_DELETION_REQUESTED",
      ),
    );

    // Admin accounts cannot use the self-service endpoints.
    const adminSelfStatus = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminSelfStatus.status, 403);
    assert.equal(adminSelfStatus.body.code, "ADMIN_NOT_ELIGIBLE");

    const adminSelfPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminSelfPrecheck.status, 403);
    assert.equal(adminSelfPrecheck.body.code, "ADMIN_NOT_ELIGIBLE");

    const adminSelfSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(submitPayload({ password: "Admin@2026" }));
    assert.equal(adminSelfSubmit.status, 403);
    assert.equal(adminSelfSubmit.body.code, "ADMIN_NOT_ELIGIBLE");

    const superAdminSelfSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send(submitPayload({ password: "Admin@2026" }));
    assert.equal(superAdminSelfSubmit.status, 403);
    assert.equal(superAdminSelfSubmit.body.code, "ADMIN_NOT_ELIGIBLE");
  });

  it("does not expose approve/shorten/execute endpoints and lets deactivated admins bypass the deactivation guard", async () => {
    const admin = await createAdmin("admin");
    const client = await createUser({
      email: "admin-guard-client@test.local",
    });
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201);
    const requestId = created.body.data.request.id;
    const requestRow = await db.AccountDeletionRequest.findByPk(
      hashIdUtil.hashIdDecode(requestId),
    );
    const originalScheduledFor = new Date(requestRow.scheduledFor).getTime();
    const encodedId = encodeURIComponent(requestId);

    const approve = await request(app)
      .post(`/api/admin/account-deletions/${encodedId}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(approve.status, 404);
    const shorten = await request(app)
      .post(`/api/admin/account-deletions/${encodedId}/shorten`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ days: 0, scheduledFor: new Date().toISOString() });
    assert.equal(shorten.status, 404);
    const execute = await request(app)
      .post(`/api/admin/account-deletions/${encodedId}/execute`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(execute.status, 404);
    const patch = await request(app)
      .patch(`/api/admin/account-deletions/${encodedId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ scheduledFor: new Date().toISOString() });
    assert.equal(patch.status, 404);

    await requestRow.reload();
    assert.equal(requestRow.status, "scheduled");
    assert.equal(new Date(requestRow.scheduledFor).getTime(), originalScheduledFor);
    assert.equal((await db.User.findByPk(client.user.id)).isDeactivated, true);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: client.user.id },
      }),
      1,
    );

    await db.User.update(
      { isDeactivated: true },
      { where: { id: admin.user.id } },
    );
    assert.equal((await db.User.findByPk(admin.user.id)).isDeactivated, true);

    const note = await request(app)
      .post(`/api/admin/account-deletions/${encodedId}/note`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ note: "Admin guard bypass note" });
    assert.equal(note.status, 200, JSON.stringify(note.body));

    const adminSelfSubmit = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(submitPayload({ password: "Admin@2026" }));
    assert.equal(adminSelfSubmit.status, 403);
    assert.equal(adminSelfSubmit.body.code, "ADMIN_NOT_ELIGIBLE");
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: admin.user.id },
      }),
      0,
    );
  });
});

describe("Account deletion deactivation guard and final-balance withdrawals", () => {
  it("blocks deactivated accounts from mutating routes while allowing status, login, cancellation and a sub-50 final-balance withdrawal", async () => {
    const provider = await createProviderRoot();
    const service = await createService(provider.provider, provider.user.id, {
      status: "archived",
      isPaused: false,
    });
    await createProviderSetting(provider.provider);
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(submitPayload({ password: PROVIDER_PASSWORD }));
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const requestId = created.body.data.request.id;

    const login = await request(app).post("/api/auth/login").send({
      email: provider.user.email,
      password: PROVIDER_PASSWORD,
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.accessToken);

    const client = await createUser({ email: nextEmail("final-balance-client") });
    const order = await createOrder({
      provider: provider.provider,
      client,
      service,
      status: "completed",
    });
    await db.Payout.create({
      orderId: order.id,
      amount: 30,
      amountToPay: 3000,
      currency: "eur",
      status: "pending",
      serviceProviderId: provider.provider.id,
    });

    const statusWithBalance = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(statusWithBalance.status, 200);
    assert.equal(statusWithBalance.body.data.deactivated, true);
    assert.ok(
      statusWithBalance.body.data.request.blockers.some(
        (blocker) => blocker.code === "available_balance",
      ),
    );

    const blockedMutation = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        category: "account",
        subject: "Should be blocked",
        message: "Deactivated users cannot create reports",
      });
    assert.equal(blockedMutation.status, 403);
    assert.match(blockedMutation.body.message, /deactivated/i);
    assert.equal(
      await db.SupportReport.count({
        where: { reporterUserId: provider.user.id },
      }),
      0,
    );

    // User-targeted notifications are suppressed while deactivated, while
    // admin account-deletion notifications remain visible.
    const suppressedNotification = await db.Notification.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      title: "Should be suppressed",
      message: "Deactivated account should not receive outgoing notifications",
      category: "orders",
      tag: "order_accepted",
    });
    assert.equal(suppressedNotification.userId, null);
    assert.equal(suppressedNotification.serviceProviderId, null);
    assert.equal(suppressedNotification.isRead, true);

    const normalBelowMinimum = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 20 });
    assert.equal(normalBelowMinimum.status, 422);
    assert.match(normalBelowMinimum.body.message, /Minimum withdrawal is €50/);

    const finalBalance = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 30, isFinalBalance: true });
    assert.equal(finalBalance.status, 201, JSON.stringify(finalBalance.body));
    assert.equal(finalBalance.body.isFinalBalance, true);
    assert.equal(finalBalance.body.status, "requested");
    assert.equal(finalBalance.body.amount, 30);
    const withdrawalRow = await db.Withdrawal.findByPk(
      hashIdUtil.hashIdDecode(finalBalance.body.id),
    );
    assert.ok(withdrawalRow);
    assert.equal(withdrawalRow.serviceProviderId, provider.provider.id);
    assert.equal(withdrawalRow.isFinalBalance, true);
    assert.equal(withdrawalRow.status, "requested");

    const statusPendingWithdrawal = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(statusPendingWithdrawal.status, 200);
    assert.ok(
      statusPendingWithdrawal.body.data.request.blockers.some(
        (blocker) => blocker.code === "pending_withdrawal",
      ),
    );
    assert.equal(
      await db.Withdrawal.count({
        where: { serviceProviderId: provider.provider.id },
      }),
      1,
    );

    const paid = await payoutService.markWithdrawalPaid(
      hashIdUtil.hashIdDecode(finalBalance.body.id),
      { adminNote: "Final balance paid" },
    );
    assert.equal(paid.status, "paid");

    const statusAfterPaid = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(statusAfterPaid.status, 200);
    assert.deepEqual(statusAfterPaid.body.data.request.blockers, []);

    const requestRow = await db.AccountDeletionRequest.findByPk(
      hashIdUtil.hashIdDecode(requestId),
    );
    const dueNow = new Date(
      new Date(requestRow.scheduledFor).getTime() + 60 * 1000,
    );
    const summary = await processDueDeletions({ now: dueNow });
    assert.equal(summary.completed, 1, JSON.stringify(summary));
    const deletedUser = await db.User.findByPk(provider.user.id, {
      paranoid: false,
    });
    assert.ok(deletedUser.deletedAt);
    const retainedWithdrawal = await db.Withdrawal.findByPk(withdrawalRow.id);
    assert.ok(retainedWithdrawal);
    assert.equal(
      retainedWithdrawal.serviceProviderId,
      provider.provider.id,
    );

    const cancelledAfterCompletion = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({});
    assert.equal(cancelledAfterCompletion.status, 403);
  });

  it("accepts isFinalBalance only for the full sub-50 balance during the eligible deletion flow and keeps the 50 minimum", async () => {
    async function createBalanceFixture(balance, { withOpenOrder = false } = {}) {
      const provider = await createProviderRoot();
      const service = await createService(
        provider.provider,
        provider.user.id,
        { status: "archived", isPaused: false },
      );
      const client = await createUser({ email: nextEmail("balance-client") });
      const completedOrder = await createOrder({
        provider: provider.provider,
        client,
        service,
        status: "completed",
      });
      await db.Payout.create({
        orderId: completedOrder.id,
        amount: 25,
        amountToPay: Math.round(balance * 100),
        currency: "eur",
        status: "pending",
        serviceProviderId: provider.provider.id,
      });
      if (withOpenOrder) {
        await createOrder({
          provider: provider.provider,
          client,
          service,
          status: "active",
        });
      }
      await createProviderSetting(provider.provider);
      return { provider, service, client };
    }

    const aboveThreshold = await createBalanceFixture(60);
    const normalBelowMinimum = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${aboveThreshold.provider.token}`)
      .send({ amount: 20 });
    assert.equal(normalBelowMinimum.status, 422);
    assert.match(normalBelowMinimum.body.message, /Minimum withdrawal is €50/);

    const finalAboveThreshold = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${aboveThreshold.provider.token}`)
      .send({ amount: 60, isFinalBalance: true });
    assert.equal(finalAboveThreshold.status, 422);
    assert.match(finalAboveThreshold.body.message, /Final-balance withdrawal/);

    const normalAtMinimum = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${aboveThreshold.provider.token}`)
      .send({ amount: 50 });
    assert.equal(normalAtMinimum.status, 201, JSON.stringify(normalAtMinimum.body));
    assert.equal(normalAtMinimum.body.isFinalBalance, false);
    assert.equal(normalAtMinimum.body.status, "requested");

    const subThreshold = await createBalanceFixture(30);
    const wrongAmount = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${subThreshold.provider.token}`)
      .send({ amount: 20, isFinalBalance: true });
    assert.equal(wrongAmount.status, 422);
    assert.match(wrongAmount.body.message, /Final-balance withdrawal/);
    assert.equal(
      await db.Withdrawal.count({
        where: { serviceProviderId: subThreshold.provider.provider.id },
      }),
      0,
    );

    const acceptedFinal = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${subThreshold.provider.token}`)
      .send({ amount: 30, isFinalBalance: true });
    assert.equal(acceptedFinal.status, 201, JSON.stringify(acceptedFinal.body));
    assert.equal(acceptedFinal.body.isFinalBalance, true);
    assert.equal(acceptedFinal.body.amount, 30);
    assert.equal(acceptedFinal.body.status, "requested");

    const ineligible = await createBalanceFixture(30, { withOpenOrder: true });
    const rejectedIneligible = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${ineligible.provider.token}`)
      .send({ amount: 30, isFinalBalance: true });
    assert.equal(rejectedIneligible.status, 422);
    assert.match(rejectedIneligible.body.message, /Final-balance withdrawal/);
    assert.equal(
      await db.Withdrawal.count({
        where: { serviceProviderId: ineligible.provider.provider.id },
      }),
      0,
    );
  });
});

describe("Account deletion worker and reminders", () => {
  it("sends the 48h reminder once inside the window only", async () => {
    const inside = await createUser({ email: "reminder-inside@test.local" });
    const outside = await createUser({ email: "reminder-outside@test.local" });
    const now = new Date();
    const insideRequest = await createScheduledRequest(inside.user.id, {
      scheduledFor: new Date(now.getTime() + 47 * 60 * 60 * 1000),
      requestedAt: new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000),
      reminderSentAt: null,
    });
    const outsideRequest = await createScheduledRequest(outside.user.id, {
      scheduledFor: new Date(now.getTime() + 49 * 60 * 60 * 1000),
      requestedAt: new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000),
      reminderSentAt: null,
    });

    const first = await sendDeletionReminders({ now });
    assert.equal(first.remindersSent, 1);
    assert.ok((await insideRequest.reload()).reminderSentAt);
    assert.equal((await outsideRequest.reload()).reminderSentAt, null);
    assert.ok(
      emailCalls().some((mail) => mail.to === inside.user.email),
      "reminder email should be sent to the inside user",
    );
    assert.ok(
      !emailCalls().some((mail) => mail.to === outside.user.email),
      "reminder email must not be sent outside the 48h window",
    );

    const second = await sendDeletionReminders({ now });
    assert.equal(second.remindersSent, 0);

    const notDue = await processDueDeletions({ now });
    assert.equal(notDue.processed, 0);
    assert.equal(
      (await db.User.findByPk(inside.user.id, { paranoid: false })).deletedAt,
      null,
    );
  });

  it("supports Google-only accounts with a one-time email re-auth code", async () => {
    const email = "google-only-deletion@test.local";
    const user = await db.User.create(
      {
        firstName: "Gina",
        lastName: "Google",
        email,
        password: null,
        googleId: `google-${Date.now()}`,
        isVerified: true,
        UserRole: { role: "client", relatedType: "client", relatedId: null },
      },
      { include: [db.UserRole] },
    );
    const token = tokenFor(user, {
      role: "client",
      relatedType: "client",
      relatedId: null,
    });

    const precheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(precheck.status, 200);
    assert.deepEqual(precheck.body.data.reAuth, {
      requiresPassword: false,
      requiresEmailCode: true,
      requiresTotp: false,
    });

    const codeRes = await request(app)
      .post("/api/user/account-deletion/reauth-code")
      .set("Authorization", `Bearer ${token}`)
      .send({ locale: "en" });
    assert.equal(codeRes.status, 200);
    const mail = lastEmailTo(email);
    const codeMatch = String(mail.html).match(/>(\d{6})</);
    assert.ok(codeMatch, "verification code should appear in the email");
    const firstToken = await db.Token.findOne({
      where: { userId: user.id, type: "accountDeletionOtp" },
    });
    assert.ok(firstToken);
    assert.equal(
      firstToken.token.trim(),
      crypto.createHash("sha256").update(codeMatch[1]).digest("hex"),
    );
    assert.notEqual(firstToken.token.trim(), codeMatch[1]);
    assert.equal(firstToken.oneTime, true);

    const resendCode = await request(app)
      .post("/api/user/account-deletion/reauth-code")
      .set("Authorization", `Bearer ${token}`)
      .send({ locale: "en" });
    assert.equal(resendCode.status, 200);

    // The latest code is the only valid one; the first was invalidated by the
    // resend above, so request a fresh one and submit with it.
    const freshMail = lastEmailTo(email);
    const freshMatch = String(freshMail.html).match(/>(\d{6})</);
    assert.ok(freshMatch);
    const validTokens = await db.Token.findAll({
      where: { userId: user.id, type: "accountDeletionOtp", isValid: true },
    });
    assert.equal(validTokens.length, 1);
    assert.equal(
      validTokens[0].token.trim(),
      crypto.createHash("sha256").update(freshMatch[1]).digest("hex"),
    );
    assert.notEqual(validTokens[0].token.trim(), freshMatch[1]);

    const payload = submitPayload({ password: undefined });
    delete payload.password;
    payload.emailCode = freshMatch[1];
    const submitted = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);
    assert.equal(submitted.status, 201, JSON.stringify(submitted.body));
    assert.equal(submitted.body.data.request.status, "scheduled");
    assert.equal(
      await db.Token.count({
        where: { userId: user.id, type: "accountDeletionOtp", isValid: true },
      }),
      0,
    );

    const storedRequest = await db.AccountDeletionRequest.findOne({
      where: { userId: user.id },
      order: [["createdAt", "DESC"]],
    });
    assert.ok(storedRequest);
    const cancelToken = extractCancelToken(lastEmailTo(email));
    assert.equal(
      storedRequest.metadata.cancelTokenHash,
      crypto.createHash("sha256").update(cancelToken).digest("hex"),
    );
    assert.ok(!JSON.stringify(storedRequest.metadata).includes(cancelToken));

    const cancelled = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    assert.equal(cancelled.status, 200);
    assert.equal(
      (await db.User.findByPk(user.id)).isDeactivated,
      false,
    );

    const reusePayload = submitPayload();
    delete reusePayload.password;
    reusePayload.emailCode = freshMatch[1];
    const reused = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${token}`)
      .send(reusePayload);
    assert.equal(reused.status, 401);
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: user.id, status: "scheduled" },
      }),
      0,
    );
  });

  it("blocks a due request when a precondition appears, and allows resubmission", async () => {
    const provider = await createProviderRoot();
    const service = await createService(provider.provider, provider.user.id, {
      status: "approved",
      isPaused: false,
    });
    const client = await createUser({ email: "worker-blocked@test.local" });
    const order = await createOrder({
      provider: provider.provider,
      client: { user: client.user },
      service,
      status: "active",
    });
    const deletionRequest = await createScheduledRequest(client.user.id);
    await db.User.update(
      { isDeactivated: true },
      { where: { id: client.user.id } },
    );

    const summary = await processDueDeletions({ now: new Date() });
    assert.equal(summary.processed, 1);
    assert.equal(summary.blocked, 1);
    assert.equal(summary.completed, 0);
    assert.equal(summary.errors, 0);

    const blocked = await deletionRequest.reload();
    assert.equal(blocked.status, "blocked");
    assert.ok(blocked.blockedAt);
    assert.match(blocked.blockedReason, /open order/i);
    assert.ok(
      blocked.metadata.blockedBlockers.some(
        (blocker) => blocker.code === "open_orders",
      ),
    );
    assert.ok(
      await db.AuditLog.findOne({
        where: {
          action: "ACCOUNT_DELETION_BLOCKED",
          entityId: deletionRequest.id,
        },
      }),
    );
    const user = await db.User.findByPk(client.user.id);
    assert.ok(user);
    assert.equal(user.email, "worker-blocked@test.local");
    assert.equal(user.isDeactivated, false);
    const blockedMail = lastEmailTo(client.user.email);
    assert.match(blockedMail.subject, /paused/i);
    assert.match(String(blockedMail.html), /open order/i);
    const blockedNotification = await db.Notification.findOne({
      where: { isAdmin: true, tag: "account_deletion" },
      order: [["id", "DESC"]],
    });
    assert.ok(blockedNotification);
    assert.equal(blockedNotification.metadata.status, "blocked");
    assert.match(blockedNotification.message, /blocked/i);

    // Resolve the order, then the blocked request can be replaced.
    await db.Order.update({ status: "completed" }, { where: { id: order.id } });
    const precheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(precheck.status, 200);
    assert.equal(precheck.body.data.eligibility.canRequest, true);
    assert.ok(
      !precheck.body.data.blockers.some(
        (blocker) => blocker.code === "pending_request",
      ),
    );

    const resubmitted = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(resubmitted.status, 201, JSON.stringify(resubmitted.body));
    assert.notEqual(
      resubmitted.body.data.request.id,
      hashIdUtil.hashIdEncode(deletionRequest.id),
    );
    assert.equal(resubmitted.body.data.request.status, "scheduled");
    const old = await deletionRequest.reload();
    assert.equal(old.status, "cancelled");
    assert.equal(old.cancelledBy, "system");
    assert.equal(old.metadata.supersededByNewRequest, true);
    const fresh = await db.AccountDeletionRequest.findByPk(
      hashIdUtil.hashIdDecode(resubmitted.body.data.request.id),
    );
    assert.ok(fresh);
    assert.equal(fresh.status, "scheduled");
    assert.equal(
      new Date(fresh.scheduledFor).getTime() -
        new Date(fresh.requestedAt).getTime(),
      ACCOUNT_DELETION_GRACE_PERIOD_HOURS * 60 * 60 * 1000,
    );
    assert.ok(
      new Date(fresh.requestedAt).getTime() >
        new Date(old.requestedAt).getTime(),
    );
    assert.ok(
      new Date(fresh.scheduledFor).getTime() >
        new Date(old.scheduledFor).getTime(),
    );
    assert.equal((await db.User.findByPk(client.user.id)).isDeactivated, true);
  });

  it("anonymizes the account across the full data map while retaining financial records", async () => {
    const provider = await createProviderRow("map-provider@test.local");
    const providerUser = await createUser({
      email: "map-provider-user@test.local",
      role: "service_provider_root",
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    });
    const service = await createService(provider, providerUser.user.id);
    const client = await createUser({
      email: "map-client@test.local",
      firstName: "Marta",
      lastName: "Map",
    });
    const other = await createUser({ email: "map-other@test.local" });
    const event = await db.ProviderEvent.create(
      {
        serviceProviderId: provider.id,
        createdByUserId: providerUser.user.id,
        title: "Map Test Event",
        description: "A".repeat(120),
        eventDate: "2027-01-15",
        startTime: "10:00",
        endTime: "11:00",
        registrationDeadline: "2027-01-14",
        eventLink: "https://example.test/event",
        capacity: 20,
        registeredCount: 1,
        price: 0,
        isRecorded: true,
        status: "active",
      },
      { validate: false },
    );

    await db.UserProfile.create({
      userId: client.user.id,
      nationality: "DE",
      countryOfResidence: "DE",
      phoneNumber: "+491701234567",
      dob: new Date("1990-01-02"),
      city: "Berlin",
      background: "student",
      objective: "study",
      readiness: "preparing",
      germanLevel: "b1",
      englishLevel: "b2",
    });
    await db.UserTwoFactorSetting.create({
      userId: client.user.id,
      twoFactorEnabled: true,
      twoFactorSecret: "JBSWY3DPEHPK3PXP",
      twoFactorRecoveryCodes: ["hash-1", "hash-2"],
    });
    // The 24h recent-auth-change lock applies to freshly enabled 2FA. Age the
    // setting so the scheduled deletion can execute in this test.
    await sequelize.query(
      "UPDATE user_two_factor_settings SET updated_at = NOW() - INTERVAL '2 days' WHERE user_id = :userId",
      { replacements: { userId: client.user.id } },
    );
    await db.Token.create({
      token: crypto.randomBytes(32).toString("hex"),
      userId: client.user.id,
      type: "emailVerification",
      expiresAt: new Date(Date.now() + 3600000),
    });

    const avatar = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "image",
      userId: client.user.id,
      key: "userImage",
      url: "images/avatars/client.webp",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    await db.UserAsset.create({
      userId: client.user.id,
      assetId: avatar.id,
    });
    const verificationRequest = await db.VerificationRequest.create({
      userId: client.user.id,
      type: "identity",
      status: "pending",
      relatedId: null,
    });
    const verificationAsset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "image",
      userId: client.user.id,
      key: "verificationImage",
      url: "verification/selfies/client.webp",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    await db.VerificationRequestAsset.create({
      verificationRequestId: verificationRequest.id,
      assetId: verificationAsset.id,
    });

    const commentAsset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "image",
      userId: client.user.id,
      key: "commentAttachmentsImage",
      url: "posts/comments/comment.webp",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    const comment = await db.Comment.create({
      userId: client.user.id,
      eventId: event.id,
      postId: null,
      body: "My personal comment",
    });
    await db.CommentAsset.create({
      commentId: comment.id,
      assetId: commentAsset.id,
    });

    await db.Review.create({
      userId: client.user.id,
      serviceId: service.id,
      rating: 5,
      body: "Excellent service",
    });
    await db.Favorite.create({
      userId: client.user.id,
      serviceId: service.id,
    });
    await db.EventRegistration.create({
      eventId: event.id,
      userId: client.user.id,
      name: "Marta Map",
      email: client.user.email,
      profession: "Student",
      status: "confirmed",
    });
    await db.PathProgress.create({
      userId: client.user.id,
      pathId: "germany-study",
      completed: { step1: true },
      nationality: "DE",
    });
    await db.Notification.create({
      userId: client.user.id,
      title: "Welcome",
      message: "Hello Marta",
      url: "/dashboard",
      type: "info",
      category: "account",
    });
    await db.SupportReport.create({
      reference: `SR-2026-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      reporterUserId: client.user.id,
      reporterRole: "client",
      category: "account",
      subject: "Need help with account",
      message: "My personal support message",
      status: "received",
      internalNote: "Internal note about Marta",
    });
    await db.ProviderTeamInvite.create({
      serviceProviderId: provider.id,
      email: client.user.email,
      tokenHash: crypto.randomBytes(32).toString("hex"),
      invitedByUserId: client.user.id,
      expiresAt: new Date(Date.now() + 86400000),
    });
    await db.ClientInvite.create({
      serviceProviderId: provider.id,
      code: crypto.randomBytes(8).toString("hex"),
      email: client.user.email,
      invitedUserId: client.user.id,
    });

    const anonId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    await db.AnalyticsConsent.create({
      userId: client.user.id,
      anonymousId: anonId,
      analytics: true,
      marketing: false,
    });
    await db.AnalyticsEvent.create({
      name: "page_viewed",
      anonymousId: anonId,
      sessionId,
      userId: client.user.id,
      path: "/dashboard",
      props: {},
    });
    await db.AnalyticsSession.create({
      id: sessionId,
      anonymousId: anonId,
      userId: client.user.id,
      startedAt: new Date(),
      pageviews: 1,
    });

    const order = await createOrder({
      provider,
      client,
      service,
      status: "completed",
    });
    const invoice = await db.Invoice.create({
      number: `GA-2026-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      orderId: order.id,
      userId: client.user.id,
      serviceProviderId: provider.id,
      amount: 25,
      currency: "eur",
      lineItems: [{ description: "Service", quantity: 1, total: 25 }],
      billedTo: { name: "Marta Map", email: client.user.email },
    });
    const ledger = await db.LedgerEntry.create({
      userId: client.user.id,
      serviceProviderId: provider.id,
      orderId: order.id,
      kind: "order_payment",
      amount: 25,
      currency: "eur",
      description: "Order payment",
      reference: `ledger:${order.id}:payment`,
    });
    const piiActorSnapshot = {
      id: client.user.id,
      userId: client.user.id,
      firstName: "Marta",
      lastName: "Map",
      email: client.user.email,
      phoneNumber: "+491701234567",
      dob: "1990-01-02",
      password: "hashed-password",
      UserRole: { role: "client" },
    };
    const orderStyleAuditRows = await Promise.all([
      db.AuditLog.create({
        orderId: order.id,
        action: "ORDER_UPDATE",
        reason: "Order accepted by client",
        actorType: "client",
        actorId: client.user.id,
        actorSnapshot: { ...piiActorSnapshot },
        oldValue: { status: "pending_acceptance", amount: 25 },
        newValue: { status: "active", amount: 25 },
      }),
      db.AuditLog.create({
        orderId: order.id,
        action: "ORDER_UPDATE",
        reason: "Order delivered by provider on behalf of client snapshot",
        actorType: "client",
        actorId: null,
        actorSnapshot: { ...piiActorSnapshot },
        oldValue: { status: "active", amount: 25 },
        newValue: { status: "pending_completion", amount: 25 },
      }),
      db.AuditLog.create({
        orderId: order.id,
        action: "ORDER_UPDATE",
        reason: "Order confirmed with legacy userId snapshot",
        actorType: "client",
        actorId: null,
        actorSnapshot: {
          userId: client.user.id,
          firstName: "Marta",
          lastName: "Map",
          email: client.user.email,
          phoneNumber: "+491701234567",
        },
        oldValue: { status: "pending_completion", amount: 25 },
        newValue: { status: "completed", amount: 25 },
      }),
    ]);
    const dispute = await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.id,
      orderId: order.id,
      reason: "unfulfilled",
      description: "My dispute description",
      providerResponse: "Provider private response",
      clientResponse: "Client private reply",
      resolutionNote: "Private resolution note",
      status: "resolved",
      resolution: "buyer_won",
      clientAttachments: [
        { key: "disputes/client/evidence.png", name: "evidence.png" },
      ],
      providerResponseAttachments: [
        { key: "disputes/provider/reply.pdf", name: "reply.pdf" },
      ],
      history: [
        {
          type: "opened",
          attachments: [
            { key: "disputes/history/opened.png", name: "opened.png" },
          ],
        },
        {
          type: "resolution_reverted",
          previousStatus: "resolved",
          previousDescription: "Sensitive previous description",
          previousResolutionNote: "Sensitive previous resolution note",
          previousProviderResponse: "Sensitive previous provider response",
          previousClientResponse: "Sensitive previous client response",
          previousReason: "Sensitive previous reason",
          reason: "Sensitive reopen reason",
        },
      ],
    });

    const chat = await db.Chat.create({
      context: "general",
      conversation: [
        {
          senderId: client.user.id,
          body: "My private chat message",
          sender: {
            name: "Marta Map",
            firstName: "Marta",
            lastName: "Map",
            email: client.user.email,
          },
          attachments: [
            { key: "chat/thread/secret.png", name: "secret.png" },
          ],
        },
        {
          senderId: other.user.id,
          body: "Other participant message",
        },
      ],
      participants: {
        [String(client.user.id)]: { lastFetch: "1", lastUpdated: "1" },
        [String(other.user.id)]: { lastFetch: "1", lastUpdated: "1" },
      },
    });
    const call = await db.Call.create({
      id: crypto.randomUUID(),
      chatId: chat.id,
      initiatedBy: client.user.id,
      participants: [client.user.id, other.user.id],
      consent: {
        [String(client.user.id)]: new Date().toISOString(),
        [String(other.user.id)]: new Date().toISOString(),
      },
      status: "ended",
      durationSeconds: 120,
      metadata: { note: "personal call metadata" },
    });
    const recording = await db.CallRecording.create({
      id: crypto.randomUUID(),
      callId: call.id,
      chatId: chat.id,
      userId: client.user.id,
      key: "chat-calls/thread/call/recording.webm",
      mimeType: "audio/webm",
      size: 100,
      durationMs: 120000,
      status: "stored",
    });

    const deletionRequest = await createScheduledRequest(client.user.id);
    await db.User.update(
      { isDeactivated: true },
      { where: { id: client.user.id } },
    );
    const originalEmail = client.user.email;

    const summary = await processDueDeletions({ now: new Date() });
    assert.equal(summary.completed, 1, JSON.stringify(summary));
    assert.equal(summary.blocked, 0);
    assert.equal(summary.errors, 0);

    assert.equal(await db.User.findByPk(client.user.id), null);
    const anonymized = await db.User.findByPk(client.user.id, {
      paranoid: false,
    });
    assert.ok(anonymized);
    assert.equal(anonymized.firstName, "Deleted");
    assert.equal(anonymized.lastName, "user");
    assert.equal(anonymized.email, `deleted-${client.user.id}@deleted.invalid`);
    assert.equal(anonymized.password, null);
    assert.equal(anonymized.googleId, null);
    assert.equal(anonymized.dob, null);
    assert.equal(anonymized.isVerified, false);
    assert.equal(anonymized.isDeactivated, true);
    assert.equal(anonymized.identityVerified, false);
    assert.ok(anonymized.deletedAt);
    assert.equal(anonymized.tokenVersion, 1);

    // An access token minted before completion must not keep mutating access.
    const postCompletionMutation = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        category: "account",
        subject: "Post deletion attempt",
        message: "This token should be rejected after anonymization",
      });
    assert.equal(postCompletionMutation.status, 403);

    const profile = await db.UserProfile.findOne({
      where: { userId: client.user.id },
    });
    assert.equal(profile.nationality, null);
    assert.equal(profile.countryOfResidence, null);
    assert.equal(profile.phoneNumber, null);
    assert.equal(profile.dob, null);
    assert.equal(profile.city, null);
    assert.equal(profile.background, null);
    assert.equal(profile.objective, null);
    assert.equal(profile.readiness, null);
    assert.equal(profile.germanLevel, null);
    assert.equal(profile.englishLevel, null);

    assert.equal(
      await db.Token.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.UserTwoFactorSetting.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.Asset.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.VerificationRequest.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(await db.VerificationRequestAsset.count(), 0);
    assert.equal(
      await db.Comment.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(await db.CommentAsset.count(), 0);
    assert.equal(
      await db.Review.count({ where: { userId: client.user.id } }),
      1,
    );
    assert.equal(
      await db.Favorite.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.EventRegistration.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.PathProgress.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.Notification.count({ where: { userId: client.user.id } }),
      0,
    );
    const support = await db.SupportReport.findOne({
      where: { reporterUserId: client.user.id },
    });
    assert.equal(support.subject, "[redacted]");
    assert.equal(support.message, "[redacted]");
    assert.equal(support.internalNote, null);
    assert.equal(
      await db.ProviderTeamInvite.count({ where: { invitedByUserId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.ClientInvite.count({ where: { invitedUserId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.AnalyticsConsent.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.AnalyticsEvent.count({ where: { userId: client.user.id } }),
      0,
    );
    assert.equal(
      await db.AnalyticsEvent.count({ where: { anonymousId: anonId } }),
      0,
    );
    assert.equal(
      await db.AnalyticsSession.count({ where: { userId: client.user.id } }),
      0,
    );

    const scrubDispute = await db.Dispute.findByPk(dispute.id);
    assert.deepEqual(scrubDispute.clientAttachments, []);
    assert.deepEqual(scrubDispute.providerResponseAttachments, []);
    assert.deepEqual(scrubDispute.history[0].attachments, []);
    assert.equal(scrubDispute.description, "[removed]");
    assert.equal(scrubDispute.providerResponse, "[removed]");
    assert.equal(scrubDispute.clientResponse, "[removed]");
    assert.equal(scrubDispute.resolutionNote, "[removed]");
    assert.equal(scrubDispute.history.length, 2);
    const reopenedHistory = scrubDispute.history[1];
    assert.equal(reopenedHistory.previousStatus, "resolved");
    assert.equal(reopenedHistory.previousDescription, "[removed]");
    assert.equal(reopenedHistory.previousResolutionNote, "[removed]");
    assert.equal(reopenedHistory.previousProviderResponse, "[removed]");
    assert.equal(reopenedHistory.previousClientResponse, "[removed]");
    assert.equal(reopenedHistory.previousReason, "[removed]");
    assert.equal(reopenedHistory.reason, "[removed]");

    const scrubChat = await db.Chat.findByPk(chat.id);
    assert.equal(
      scrubChat.participants[String(client.user.id)],
      undefined,
    );
    assert.equal(scrubChat.conversation[0].body, "[removed]");
    assert.deepEqual(scrubChat.conversation[0].attachments, []);
    assert.equal(scrubChat.conversation[0].sender.name, "Deleted user");
    assert.equal(scrubChat.conversation[0].sender.firstName, null);
    assert.equal(scrubChat.conversation[0].sender.lastName, null);
    assert.equal(scrubChat.conversation[0].sender.email, null);
    assert.equal(scrubChat.conversation[1].body, "Other participant message");

    const scrubCall = await db.Call.findByPk(call.id);
    assert.ok(!scrubCall.participants.includes(client.user.id));
    assert.equal(scrubCall.consent[String(client.user.id)], undefined);
    assert.equal(scrubCall.metadata, null);
    assert.equal(
      await db.CallRecording.count({ where: { id: recording.id } }),
      0,
    );

    // Financial/statutory records remain attached to the internal user id.
    const keptOrder = await db.Order.findByPk(order.id);
    assert.ok(keptOrder);
    assert.equal(keptOrder.userId, client.user.id);
    const keptInvoice = await db.Invoice.findByPk(invoice.id);
    assert.ok(keptInvoice);
    assert.equal(keptInvoice.userId, client.user.id);
    assert.equal(keptInvoice.billedTo.name, "Deleted user");
    assert.equal(
      keptInvoice.billedTo.email,
      `deleted-${client.user.id}@deleted.invalid`,
    );
    assert.ok(!JSON.stringify(keptInvoice.billedTo).includes("Marta"));
    const keptLedger = await db.LedgerEntry.findByPk(ledger.id);
    assert.ok(keptLedger);
    assert.equal(keptLedger.userId, client.user.id);

    const expectedAuditValues = [
      {
        oldValue: { status: "pending_acceptance", amount: 25 },
        newValue: { status: "active", amount: 25 },
      },
      {
        oldValue: { status: "active", amount: 25 },
        newValue: { status: "pending_completion", amount: 25 },
      },
      {
        oldValue: { status: "pending_completion", amount: 25 },
        newValue: { status: "completed", amount: 25 },
      },
    ];
    for (let index = 0; index < orderStyleAuditRows.length; index += 1) {
      const keptAudit = await db.AuditLog.findByPk(orderStyleAuditRows[index].id);
      assert.ok(keptAudit);
      assert.deepEqual(keptAudit.actorSnapshot, {
        id: client.user.id,
        role: "client",
        redacted: true,
      });
      const snapshotText = JSON.stringify(keptAudit.actorSnapshot);
      assert.ok(!snapshotText.includes("Marta"));
      assert.ok(!snapshotText.includes("Map"));
      assert.ok(!snapshotText.includes(client.user.email));
      assert.ok(!snapshotText.includes("+491701234567"));
      assert.ok(!snapshotText.includes("hashed-password"));
      assert.equal(Number(keptAudit.orderId), order.id);
      assert.deepEqual(keptAudit.oldValue, expectedAuditValues[index].oldValue);
      assert.deepEqual(keptAudit.newValue, expectedAuditValues[index].newValue);
    }

    const completed = await deletionRequest.reload();
    assert.equal(completed.status, "completed");
    assert.ok(completed.completedAt);
    assert.equal(completed.metadata.cancelTokenHash, null);
    assert.equal(completed.metadata.erasureCounts.users, 1);
    assert.ok(completed.metadata.erasureCounts.assets >= 3);
    assert.ok(completed.metadata.erasureCounts.callRecordings >= 1);
    assert.ok(completed.metadata.erasureCounts.chatMessages >= 1);

    const completionAudit = await db.AuditLog.findOne({
      where: {
        action: "ACCOUNT_DELETION_COMPLETED",
        entityId: deletionRequest.id,
      },
    });
    assert.ok(completionAudit);
    assert.equal(completionAudit.entityType, "account_deletion_request");
    assert.equal(completionAudit.entityId, deletionRequest.id);
    assert.ok(completionAudit.newValue.erasureCounts);
    const completionNotification = await db.Notification.findOne({
      where: { isAdmin: true, tag: "account_deletion" },
      order: [["id", "DESC"]],
    });
    assert.ok(completionNotification);
    assert.match(completionNotification.message, /completed/i);
    assert.ok(lastEmailTo(originalEmail));
    assert.ok(s3SendStub.callCount > 0);
    const s3KeysTouched = s3SendStub
      .getCalls()
      .map((call) => call.args[0])
      .map((command) => command.input?.Key || command.input?.Prefix)
      .filter(Boolean);
    assert.ok(s3KeysTouched.includes("images/avatars/client.webp"));
    assert.ok(s3KeysTouched.includes("verification/selfies/client.webp"));
    assert.ok(s3KeysTouched.includes("chat/thread/secret.png"));

    const secondRun = await processDueDeletions({ now: new Date() });
    assert.equal(secondRun.completed, 0);
    assert.equal(secondRun.processed, 0);

    const stillReview = await db.Review.findOne({
      where: { userId: client.user.id },
    });
    assert.ok(stillReview);
    assert.equal(stillReview.userId, client.user.id);

    const deletedAuthorId = hashIdUtil.hashIdEncode(client.user.id);
    const reviewList = await request(app).get(
      `/api/review/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(reviewList.status, 200);
    const deletedReview = reviewList.body.find(
      (item) => item.body === "Excellent service",
    );
    assert.ok(deletedReview);
    assert.equal(deletedReview.user.name, "Deleted user");
    assert.equal(deletedReview.user.id, deletedAuthorId);

    const publicProfile = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(publicProfile.status, 200);
    const publicReview = publicProfile.body.reviews.find(
      (item) => item.body === "Excellent service",
    );
    assert.ok(publicReview);
    assert.equal(publicReview.user.name, "Deleted user");
    assert.equal(publicReview.user.id, deletedAuthorId);

    const providerProfile = await request(app)
      .get(
        `/api/service/provider/services/${hashIdUtil.hashIdEncode(service.id)}`,
      )
      .set("Authorization", `Bearer ${providerUser.token}`);
    assert.equal(providerProfile.status, 200);
    assert.ok(
      providerProfile.body.reviews.some(
        (item) =>
          item.body === "Excellent service" &&
          item.user.name === "Deleted user",
      ),
    );
  });

  it("anonymizes provider-root org profile/settings/posts and clears service media", async () => {
    const provider = await createProviderRoot();
    await db.ProviderSetting.create({
      serviceProviderId: provider.provider.id,
      payoutMethod: { holder: "Petra Provider", bank: "Test Bank", iban: "DE00000000000000000000" },
      twoFactorEnabled: false,
      twoFactorMethod: "none",
      twoFactorSecret: "JBSWY3DPEHPK3PXP",
      twoFactorRecoveryCodes: ["hash-a"],
    });
    const service = await createService(provider.provider, provider.user.id, {
      status: "approved",
      isPaused: true,
    });
    const timeline = await db.Timeline.create({
      serviceId: service.id,
      price: 10,
      label: "Test timeline",
      maxParticipants: 10,
      startDate: new Date(Date.now() + 86400000),
      deadlineDate: new Date(Date.now() + 2 * 86400000),
      endDate: new Date(Date.now() + 10 * 86400000),
    });
    const post = await db.Post.create({
      timelineId: timeline.id,
      description: "Provider personal update",
    });
    const postAsset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "image",
      userId: provider.user.id,
      key: "postAttachmentsImage",
      url: "posts/provider/update.webp",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    await db.PostAsset.create({ postId: post.id, assetId: postAsset.id });
    const serviceAsset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "image",
      userId: provider.user.id,
      key: "serviceProfileImage",
      url: "services/provider/service.webp",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    await db.ServiceAsset.create({
      serviceId: service.id,
      assetId: serviceAsset.id,
    });
    const otherClient = await createUser({ email: "timeline-commenter@test.local" });
    const postComment = await db.Comment.create({
      userId: otherClient.user.id,
      postId: post.id,
      body: "Comment on provider post",
    });
    const verificationRequest = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      status: "approved",
      relatedId: 1,
    });
    const verificationAsset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "document",
      userId: provider.user.id,
      key: "verificationDocument",
      url: "verification/provider/license.pdf",
      confirmed: true,
      size: 100,
      thumb: false,
    });
    await db.VerificationRequestAsset.create({
      verificationRequestId: verificationRequest.id,
      assetId: verificationAsset.id,
    });
    const paidWithdrawal = await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 40,
      destination: "Petra Provider · Test Bank · ••••3000",
      reference: "WD-PROVIDER-KEEP-PAID",
      payoutReference: "PAYOUT-REF-KEEP",
      status: "paid",
      isFinalBalance: true,
    });

    const deletionRequest = await createScheduledRequest(provider.user.id, {
      metadata: {
        locale: "en",
        role: "service_provider_root",
        cancelTokenHash: null,
        cancelTokenExpiresAt: null,
        pausedServiceIds: [service.id],
        adminNotes: [],
      },
    });
    await db.User.update(
      { isDeactivated: true },
      { where: { id: provider.user.id } },
    );
    const hiddenDuringGrace = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}`,
    );
    assert.equal(hiddenDuringGrace.status, 404);

    const summary = await processDueDeletions({ now: new Date() });
    assert.equal(summary.completed, 1, JSON.stringify(summary));
    assert.equal(summary.errors, 0);

    const scrubProvider = await db.ServiceProvider.findByPk(provider.provider.id);
    assert.equal(scrubProvider.name, "Deleted provider");
    assert.equal(
      scrubProvider.email,
      `deleted-provider-${provider.provider.id}@deleted.invalid`,
    );
    assert.equal(scrubProvider.about, null);
    assert.equal(scrubProvider.phoneNumber, null);
    assert.equal(scrubProvider.legalName, null);
    assert.equal(scrubProvider.legalAddress, null);
    assert.equal(scrubProvider.registrationNumber, null);
    assert.equal(scrubProvider.vatId, null);
    assert.equal(scrubProvider.isVerified, false);
    assert.equal(scrubProvider.isAnonymized, true);

    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.deepEqual(setting.payoutMethod, {});
    assert.equal(setting.twoFactorEnabled, false);
    assert.equal(setting.twoFactorSecret, null);
    assert.equal(setting.twoFactorRecoveryCodes, null);

    assert.equal(await db.Post.count({ where: { id: post.id } }), 0);
    assert.equal(await db.Comment.count({ where: { id: postComment.id } }), 0);
    assert.equal(await db.PostAsset.count(), 0);
    assert.equal(await db.ServiceAsset.count(), 0);
    assert.equal(await db.Asset.count({ where: { userId: provider.user.id } }), 0);
    assert.equal(await db.VerificationRequest.count({ where: { serviceProviderId: provider.provider.id } }), 0);
    assert.equal(await db.VerificationRequestAsset.count(), 0);
    assert.equal(
      await db.Service.count({ where: { id: service.id } }),
      1,
      "service row is retained for historical order references",
    );
    const keptWithdrawal = await db.Withdrawal.findByPk(paidWithdrawal.id);
    assert.ok(keptWithdrawal);
    assert.equal(keptWithdrawal.serviceProviderId, provider.provider.id);
    assert.equal(Number(keptWithdrawal.amount), 40);
    assert.equal(keptWithdrawal.currency, "eur");
    assert.equal(keptWithdrawal.isFinalBalance, true);
    assert.equal(keptWithdrawal.status, "paid");
    assert.equal(keptWithdrawal.reference, "WD-PROVIDER-KEEP-PAID");
    assert.equal(keptWithdrawal.payoutReference, "PAYOUT-REF-KEEP");
    assert.equal(keptWithdrawal.destination, "Deleted payout method");
    assert.ok(!String(keptWithdrawal.destination).includes("Petra"));
    assert.ok(!String(keptWithdrawal.destination).includes("3000"));
    assert.equal(
      new Date(keptWithdrawal.createdAt).getTime(),
      new Date(paidWithdrawal.createdAt).getTime(),
    );

    // Even if a retained service row were approved/unpaused, public provider
    // and service queries must hide the anonymized organisation.
    await db.Service.update(
      { status: "approved", isPaused: false },
      { where: { id: service.id } },
    );
    const hiddenProviderProfile = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}`,
    );
    assert.equal(hiddenProviderProfile.status, 404);
    const providerList = await request(app).get("/api/serviceProvider");
    assert.equal(providerList.status, 200);
    assert.ok(
      !providerList.body.some(
        (item) => Number(item.id) === Number(provider.provider.id),
      ),
    );
    const hiddenServiceProfile = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(hiddenServiceProfile.status, 404);
    const publicCatalogue = await request(app)
      .get("/api/service")
      .query({ limit: 50 });
    assert.equal(publicCatalogue.status, 200);
    assert.ok(
      !publicCatalogue.body.data.some(
        (item) => item.id === hashIdUtil.hashIdEncode(service.id),
      ),
    );

    const completed = await deletionRequest.reload();
    assert.equal(completed.status, "completed");
    assert.ok(completed.metadata.erasureCounts.providerRows >= 1);
    assert.ok(completed.metadata.erasureCounts.posts >= 1);
  });

  it("completes a provider rep deletion without pausing, hiding or deleting the active organisation", async () => {
    const owner = await createProviderRoot();
    const rep = await createUser({
      email: nextEmail("rep-completion"),
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: owner.provider.id,
      firstName: "Rita",
      lastName: "Rep",
      password: PROVIDER_PASSWORD,
    });
    const service = await createService(owner.provider, owner.user.id, {
      status: "approved",
      isPaused: true,
    });
    const deletionRequest = await createScheduledRequest(rep.user.id, {
      metadata: {
        locale: "en",
        role: "service_provider_rep",
        cancelTokenHash: null,
        cancelTokenExpiresAt: null,
        // Simulate a legacy request that paused organisation services.
        pausedServiceIds: [service.id],
        adminNotes: [],
      },
    });
    await db.User.update(
      { isDeactivated: true },
      { where: { id: rep.user.id } },
    );

    const summary = await processDueDeletions({ now: new Date() });
    assert.equal(summary.completed, 1, JSON.stringify(summary));
    assert.equal(summary.errors, 0);

    const freshService = await db.Service.findByPk(service.id);
    assert.ok(freshService);
    assert.equal(freshService.isPaused, false);
    const freshProvider = await db.ServiceProvider.findByPk(owner.provider.id);
    assert.ok(freshProvider);
    assert.equal(freshProvider.isAnonymized, false);
    assert.equal(freshProvider.name, owner.provider.name);
    const anonymizedRep = await db.User.findByPk(rep.user.id, {
      paranoid: false,
    });
    assert.ok(anonymizedRep);
    assert.ok(anonymizedRep.deletedAt);
    assert.equal(
      anonymizedRep.email,
      `deleted-${rep.user.id}@deleted.invalid`,
    );
    const completed = await deletionRequest.reload();
    assert.equal(completed.status, "completed");

    const providerProfile = await request(app).get(
      `/api/serviceProvider/${owner.provider.id}`,
    );
    assert.equal(providerProfile.status, 200);
    assert.equal(providerProfile.body.name, owner.provider.name);
    const serviceProfile = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(serviceProfile.status, 200);
    const providerList = await request(app).get("/api/serviceProvider");
    assert.equal(providerList.status, 200);
    assert.ok(
      providerList.body.some(
        (item) => Number(item.id) === Number(owner.provider.id),
      ),
    );
  });

  it("blocks provider-root deletion while the organisation still has active obligations", async () => {
    const provider = await createProviderRoot();
    await createService(provider.provider, provider.user.id, {
      status: "approved",
      isPaused: false,
    });
    const request = await createScheduledRequest(provider.user.id, {
      metadata: {
        locale: "en",
        role: "service_provider_root",
        cancelTokenHash: null,
        cancelTokenExpiresAt: null,
        pausedServiceIds: [],
        adminNotes: [],
      },
    });
    await db.User.update(
      { isDeactivated: true },
      { where: { id: provider.user.id } },
    );

    const summary = await processDueDeletions({ now: new Date() });
    assert.equal(summary.blocked, 1);
    assert.equal(summary.completed, 0);

    const blocked = await request.reload();
    assert.equal(blocked.status, "blocked");
    assert.ok(
      blocked.metadata.blockedBlockers.some(
        (blocker) => blocker.code === "provider_org",
      ),
    );
    const user = await db.User.findByPk(provider.user.id);
    assert.equal(user.email, provider.user.email);
    assert.equal(user.isDeactivated, false);
    assert.ok(lastEmailTo(provider.user.email));
  });
});

describe("Account deletion: additional contract coverage", () => {
  it("does not apply provider_org blockers to a service provider rep", async () => {
    const owner = await createProviderRoot();
    await createService(owner.provider, owner.user.id, {
      status: "approved",
      isPaused: false,
    });
    const rep = await createUser({
      email: nextEmail("org-rep"),
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: owner.provider.id,
      firstName: "Rita",
      lastName: "Rep",
    });

    const ownerPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${owner.token}`);
    assert.equal(ownerPrecheck.status, 200);
    assert.ok(
      ownerPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "provider_org",
      ),
    );

    const repPrecheck = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repPrecheck.status, 200);
    assert.ok(
      !repPrecheck.body.data.blockers.some(
        (blocker) => blocker.code === "provider_org",
      ),
      "a rep must not receive the provider_org blocker for org state alone",
    );
    assert.equal(repPrecheck.body.data.eligibility.canRequest, true);
  });

  it("settles a sub-€50 balance before deletion and succeeds once the final withdrawal is paid", async () => {
    const provider = await createProviderRoot();
    const service = await createService(provider.provider, provider.user.id, {
      status: "archived",
      isPaused: false,
    });
    await createProviderSetting(provider.provider);
    const client = await createUser({ email: nextEmail("sub50-client") });
    const order = await createOrder({
      provider: provider.provider,
      client,
      service,
      status: "completed",
    });
    await db.Payout.create({
      orderId: order.id,
      amount: 2500,
      amountToPay: 2500,
      currency: "eur",
      status: "pending",
      serviceProviderId: provider.provider.id,
    });

    const pre = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(pre.status, 200);
    assert.equal(pre.body.data.finalBalanceWithdrawal.eligible, true);
    assert.equal(pre.body.data.finalBalanceWithdrawal.amount, 25);
    assert.equal(pre.body.data.availableBalance, 25);

    const blocked = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(submitPayload({ password: PROVIDER_PASSWORD }));
    assert.equal(blocked.status, 409);
    assert.ok(
      blocked.body.blockers.some((blocker) => blocker.code === "available_balance"),
    );
    assert.equal(
      await db.AccountDeletionRequest.count({
        where: { userId: provider.user.id },
      }),
      0,
    );

    const finalWithdrawal = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 25, isFinalBalance: true });
    assert.equal(finalWithdrawal.status, 201, JSON.stringify(finalWithdrawal.body));
    assert.equal(finalWithdrawal.body.isFinalBalance, true);
    assert.equal(finalWithdrawal.body.amount, 25);

    const normalSub50 = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 25 });
    assert.equal(normalSub50.status, 422);

    const paid = await payoutService.markWithdrawalPaid(
      hashIdUtil.hashIdDecode(finalWithdrawal.body.id),
      { adminNote: "Paid final balance" },
    );
    assert.equal(paid.status, "paid");

    const cleared = await request(app)
      .get("/api/user/account-deletion/precheck")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(cleared.status, 200);
    assert.deepEqual(cleared.body.data.blockers, []);
    assert.equal(cleared.body.data.eligibility.canRequest, true);

    const submitted = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(submitPayload({ password: PROVIDER_PASSWORD }));
    assert.equal(submitted.status, 201, JSON.stringify(submitted.body));
    assert.equal(submitted.body.data.request.status, "scheduled");
    assert.equal(
      (await db.User.findByPk(provider.user.id)).isDeactivated,
      true,
    );
  });

  it("enforces the partial unique index for active deletion requests at the database level", async () => {
    const client = await createUser({ email: nextEmail("unique-index") });
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201, JSON.stringify(created.body));

    await assert.rejects(
      () =>
        db.AccountDeletionRequest.create({
          userId: client.user.id,
          status: "scheduled",
          reasonCategory: "no_longer_needed",
          requestedAt: new Date(),
          scheduledFor: new Date(Date.now() + 60 * 60 * 1000),
          metadata: { locale: "en", role: "client", adminNotes: [] },
        }),
      (error) =>
        error?.name === "SequelizeUniqueConstraintError" ||
        /unique|duplicate/i.test(String(error?.message || "")),
    );
  });

  it("keeps the admin account-deletions notification link and category count through the notification API", async () => {
    const admin = await createUser({
      email: nextEmail("notification-admin"),
      role: "admin",
      relatedType: "admin",
      relatedId: null,
      firstName: "Ada",
      lastName: "Admin",
      password: "Admin@2026",
    });
    const superAdmin = await createUser({
      email: nextEmail("notification-super"),
      role: "super_admin",
      relatedType: "super_admin",
      relatedId: null,
      firstName: "Sam",
      lastName: "Super",
      password: "Admin@2026",
    });
    const client = await createUser({ email: nextEmail("notification-client") });
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201, JSON.stringify(created.body));

    for (const account of [admin, superAdmin]) {
      const res = await request(app)
        .get("/api/notification")
        .query({ isRead: "all" })
        .set("Authorization", `Bearer ${account.token}`);
      assert.equal(res.status, 200, JSON.stringify(res.body));
      const notification = res.body.notifications.find(
        (item) =>
          item.url === "/dashboard/account-deletions" &&
          item.tag === "account_deletion",
      );
      assert.ok(notification, "account deletion notification should be listed");
      assert.equal(notification.link, "/dashboard/account-deletions");
      assert.equal(notification.linkType, "account");
      assert.equal(notification.category, "account");
      assert.equal(notification.title, "Account deletion requested");
      assert.ok(res.body.meta.categories.account >= 1);
    }

    const filtered = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", category: "account" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(filtered.status, 200);
    assert.ok(filtered.body.notifications.length >= 1);
    assert.ok(
      filtered.body.notifications.every((item) => item.category === "account"),
    );
    assert.ok(filtered.body.meta.categories.account >= 1);
  });
});

describe("Account deletion: notification suppression and stale tokens", () => {
  it("suppresses notifications for deactivated/deleted users and closing orgs without silencing an active org for one rep", async () => {
    const owner = await createProviderRoot();
    const rep = await createUser({
      email: nextEmail("suppress-rep"),
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: owner.provider.id,
      firstName: "Rita",
      lastName: "Rep",
    });
    await db.User.update(
      { isDeactivated: true },
      { where: { id: rep.user.id } },
    );

    const orgNotice = await db.Notification.create({
      serviceProviderId: owner.provider.id,
      title: "Org notice",
      message: "Still deliver to active organisation",
      url: "/dashboard/notifications",
      type: "info",
      category: "orders",
      tag: "order_accepted",
      metadata: { org: "keep" },
    });
    assert.equal(orgNotice.serviceProviderId, owner.provider.id);
    assert.equal(orgNotice.title, "Org notice");
    assert.equal(orgNotice.message, "Still deliver to active organisation");
    assert.equal(orgNotice.isRead, false);
    assert.deepEqual(orgNotice.metadata, { org: "keep" });

    await db.User.update(
      { isDeactivated: true },
      { where: { id: owner.user.id } },
    );
    const closingNotice = await db.Notification.create({
      serviceProviderId: owner.provider.id,
      title: "Closing org notice",
      message: "Should be suppressed",
      url: "/dashboard/notifications",
      type: "info",
      category: "orders",
      metadata: { org: "hide" },
    });
    assert.equal(closingNotice.serviceProviderId, null);
    assert.equal(closingNotice.isRead, true);
    assert.equal(closingNotice.title, null);
    assert.equal(closingNotice.message, null);
    assert.equal(closingNotice.url, null);
    assert.equal(closingNotice.metadata, null);

    const flaggedOwner = await createProviderRoot();
    await db.ServiceProvider.update(
      { isAnonymized: true },
      { where: { id: flaggedOwner.provider.id } },
    );
    const flaggedNotice = await db.Notification.create({
      serviceProviderId: flaggedOwner.provider.id,
      title: "Anonymized org notice",
      message: "Should be suppressed",
      category: "orders",
    });
    assert.equal(flaggedNotice.serviceProviderId, null);
    assert.equal(flaggedNotice.title, null);

    const emptyProvider = await createProviderRow(
      nextEmail("empty-notification-provider"),
    );
    const emptyProviderNotice = await db.Notification.create({
      serviceProviderId: emptyProvider.id,
      title: "No active members",
      message: "Fail closed when no active provider members exist",
      category: "orders",
    });
    assert.equal(emptyProviderNotice.serviceProviderId, null);
    assert.equal(emptyProviderNotice.title, null);

    const deactivatedUser = await createUser({
      email: nextEmail("suppress-user"),
    });
    await db.User.update(
      { isDeactivated: true },
      { where: { id: deactivatedUser.user.id } },
    );
    const suppressedUserNotice = await db.Notification.create({
      userId: deactivatedUser.user.id,
      title: "User notice",
      message: "Should be suppressed",
      url: "/dashboard/notifications",
      type: "warning",
      category: "orders",
      tag: "order_update",
      metadata: { secret: "hide" },
    });
    assert.equal(suppressedUserNotice.userId, null);
    assert.equal(suppressedUserNotice.serviceProviderId, null);
    assert.equal(suppressedUserNotice.isRead, true);
    assert.equal(suppressedUserNotice.title, null);
    assert.equal(suppressedUserNotice.message, null);
    assert.equal(suppressedUserNotice.url, null);
    assert.equal(suppressedUserNotice.metadata, null);

    const nonAdminAccountNotice = await db.Notification.create({
      userId: deactivatedUser.user.id,
      title: "Account notice",
      message: "Account category is not an exemption for users",
      url: "/dashboard/account",
      type: "info",
      category: "account",
      tag: "account_update",
      metadata: { hide: true },
    });
    assert.equal(nonAdminAccountNotice.userId, null);
    assert.equal(nonAdminAccountNotice.title, null);
    assert.equal(nonAdminAccountNotice.isRead, true);
    assert.equal(nonAdminAccountNotice.metadata, null);

    const completedUser = await createUser({
      email: nextEmail("suppress-completed"),
    });
    await completedUser.user.destroy();
    const completedUserNotice = await db.Notification.create({
      userId: completedUser.user.id,
      title: "Completed user notice",
      message: "Should be suppressed after soft delete",
      category: "orders",
    });
    assert.equal(completedUserNotice.userId, null);
    assert.equal(completedUserNotice.title, null);
    assert.equal(completedUserNotice.isRead, true);

    const missingUserNotice = await db.Notification.create({
      userId: 987654321,
      title: "Missing user notice",
      message: "Fail closed for missing users",
      category: "orders",
    });
    assert.equal(missingUserNotice.userId, null);
    assert.equal(missingUserNotice.title, null);

    const adminNotice = await db.Notification.create({
      isAdmin: true,
      title: "Admin account notice",
      message: "Admin notifications are always kept",
      url: "/dashboard/account-deletions",
      type: "warning",
      category: "account",
      tag: "account_deletion",
      metadata: { admin: "keep" },
    });
    assert.equal(adminNotice.isAdmin, true);
    assert.equal(adminNotice.title, "Admin account notice");
    assert.equal(adminNotice.message, "Admin notifications are always kept");
    assert.equal(adminNotice.url, "/dashboard/account-deletions");
    assert.deepEqual(adminNotice.metadata, { admin: "keep" });
  });

  it("rejects stale access tokens on reads after completion while grace-period reads and cancel still work", async () => {
    const client = await createUser({ email: nextEmail("stale-token-client") });
    const created = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`)
      .send(submitPayload());
    assert.equal(created.status, 201, JSON.stringify(created.body));

    const graceRead = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(graceRead.status, 200);
    assert.equal(graceRead.body.data.deactivated, true);

    const cancelClient = await createUser({
      email: nextEmail("grace-cancel-client"),
    });
    const cancelCreated = await request(app)
      .post("/api/user/account-deletion")
      .set("Authorization", `Bearer ${cancelClient.token}`)
      .send(submitPayload());
    assert.equal(cancelCreated.status, 201, JSON.stringify(cancelCreated.body));
    const graceCancelRead = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${cancelClient.token}`);
    assert.equal(graceCancelRead.status, 200);
    const graceCancel = await request(app)
      .post("/api/user/account-deletion/cancel")
      .set("Authorization", `Bearer ${cancelClient.token}`)
      .send({});
    assert.equal(graceCancel.status, 200);
    assert.equal(graceCancel.body.data.request.status, "cancelled");

    const requestRow = await db.AccountDeletionRequest.findOne({
      where: { userId: client.user.id, status: "scheduled" },
    });
    assert.ok(requestRow);
    const dueNow = new Date(
      new Date(requestRow.scheduledFor).getTime() + 60 * 1000,
    );
    const summary = await processDueDeletions({ now: dueNow });
    assert.equal(summary.completed, 1, JSON.stringify(summary));

    const staleRead = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${client.token}`);
    assert.ok([401, 403].includes(staleRead.status));
    const staleProfileRead = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${client.token}`);
    assert.ok([401, 403].includes(staleProfileRead.status));
    const staleMutation = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        category: "account",
        subject: "Stale token mutation",
        message: "Must not succeed after account completion",
      });
    assert.ok([401, 403].includes(staleMutation.status));

    const ghostToken = tokenFor(
      { id: 987654321 },
      { role: "client", relatedType: "client", relatedId: null },
    );
    const ghostRead = await request(app)
      .get("/api/user/account-deletion")
      .set("Authorization", `Bearer ${ghostToken}`);
    assert.ok([401, 403].includes(ghostRead.status));
  });
});
