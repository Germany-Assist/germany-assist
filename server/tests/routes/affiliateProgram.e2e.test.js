import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import escrowService from "../../src/services/escrow.service.js";
import refundService from "../../src/services/refund.service.js";
import affiliatesServices from "../../src/modules/affiliates/affiliates.services.js";
import { anonymizeAccount } from "../../src/modules/accountDeletion/accountDeletion.anonymize.js";
import affiliateWelcomeTemplate from "../../src/services/email/templates/affiliateWelcomeTemplate.js";
import { NOTIFICATION_EVENTS } from "../../src/configs/constants.js";
import { SIGNUP_LEGAL_VERSIONS } from "../../src/modules/auth/signupLegal.js";

const PASSWORD = "Affiliate@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createAdmin({ email, role = "admin" }) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  if (role !== "super_admin") {
    await permissionServices.initPermissions(user.id, roleTemplates.admin);
  }
  return { user, token: tokenFor(user, { role }) };
}

async function createAffiliate({ email = "affiliate@e2e.test", rate = 0.01 } = {}) {
  const user = await db.User.create(
    {
      firstName: "Fiona",
      lastName: "Affiliate",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "affiliate", relatedType: "Affiliate", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  const profile = await db.AffiliateProfile.create({
    userId: user.id,
    referralCode: `ref${user.id}${Math.random().toString(36).slice(2, 8)}`,
    commissionRate: rate,
    status: "active",
  });
  await user.UserRole.update({ relatedId: profile.id, relatedType: "Affiliate" });
  await permissionServices.initPermissions(user.id, roleTemplates.affiliate);
  return {
    user,
    profile,
    token: tokenFor(user, {
      role: "affiliate",
      relatedType: "Affiliate",
      relatedId: profile.id,
    }),
  };
}

async function createClient({ email, referredByAffiliateId = null }) {
  const user = await db.User.create(
    {
      firstName: "Clara",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      referredByAffiliateId,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function seedOrder({ provider, client, status = "pending_completion", amount = 10000 }) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  const service = await db.Service.create({
    title: "Affiliate Test Service",
    description: "Service used by affiliate program tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    label: "Basic",
    price: amount / 100,
    deliveryTime: 3,
  });
  const order = await db.Order.create({
    status,
    userId: client.user.id,
    relatedId: variant.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount,
    currency: "eur",
    stripePaymentIntentId: `pi_3Aff${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  });
  return { service, variant, order };
}

async function createProvider({ email = "provider@affiliate-e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Affiliate Test Provider",
    about: "Provider used by affiliate program tests.",
    email: `biz-${email}`,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Petra",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(user.id, roleTemplates.service_provider_root);
  return { provider, user };
}

let emailStub;
let notificationStub;

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailQueue, "add").resolves();
  notificationStub = sinon.stub(notificationQueue, "add").resolves();
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: affiliate program (ADR 0014)", () => {
  it("validates referral codes, sets the first-touch cookie and never overwrites it", async () => {
    const affiliate = await createAffiliate();

    const invalid = await request(app).get("/api/affiliates/referral/nope-not-a-code");
    assert.equal(invalid.status, 200);
    assert.equal(invalid.body.valid, false);
    assert.equal(invalid.headers["set-cookie"], undefined);

    const first = await request(app).get(
      `/api/affiliates/referral/${affiliate.profile.referralCode}`,
    );
    assert.equal(first.status, 200);
    assert.equal(first.body.valid, true);
    const cookies = first.headers["set-cookie"] || [];
    assert.ok(
      cookies.some((c) => c.startsWith(`ga_ref=${affiliate.profile.id};`)),
      "ga_ref cookie is set",
    );

    // First touch wins: a second referral link must not overwrite the cookie.
    const other = await createAffiliate({ email: "affiliate2@e2e.test" });
    const second = await request(app)
      .get(`/api/affiliates/referral/${other.profile.referralCode}`)
      .set("Cookie", [`ga_ref=${affiliate.profile.id}`]);
    assert.equal(second.body.valid, true);
    const secondCookies = second.headers["set-cookie"] || [];
    assert.equal(
      secondCookies.some((c) => c.startsWith("ga_ref=")),
      false,
      "existing ga_ref cookie is not overwritten",
    );
  });

  it(" runs the invite-only signup flow and rejects invalid invites", async () => {
    const superAdmin = await createAdmin({
      email: "super@affiliate-e2e.test",
      role: "super_admin",
    });

    // Plain admins cannot generate invites (super-admin-only, D6).
    const plainAdmin = await createAdmin({ email: "admin@affiliate-e2e.test" });
    const forbidden = await request(app)
      .post("/api/affiliates/admin/invites")
      .set("Authorization", `Bearer ${plainAdmin.token}`)
      .send({});
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post("/api/affiliates/admin/invites")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ email: "invited@e2e.test" });
    assert.equal(created.status, 201);
    assert.ok(created.body.code);
    assert.match(created.body.signupUrl, /\/affiliate-signup\//);

    const validation = await request(app).get(
      `/api/affiliates/invite/${created.body.code}`,
    );
    assert.equal(validation.body.valid, true);
    assert.equal(validation.body.email, "invited@e2e.test");

    // Signup with the invite creates user + role + profile and accepts the invite.
    const signup = await request(app)
      .post("/api/auth/affiliate-signup")
      .send({
        firstName: "Invited",
        lastName: "Person",
        email: "invited@e2e.test",
        password: PASSWORD,
        inviteCode: created.body.code,
      });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.user.role, "affiliate");
    // ADR 0016: password signup returns no session before email verification.
    assert.equal(signup.body.accessToken, undefined);
    const signupCookies = signup.headers["set-cookie"] || [];
    assert.equal(
      signupCookies.some((c) => c.startsWith("refreshToken=")),
      false,
      "no refresh cookie before verification",
    );

    // Login is blocked until the email is verified, then succeeds.
    const blockedLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "invited@e2e.test", password: PASSWORD });
    assert.equal(blockedLogin.status, 403);
    assert.equal(blockedLogin.body.code, "EMAIL_NOT_VERIFIED");
    await db.User.update(
      { isVerified: true },
      { where: { email: "invited@e2e.test" } },
    );
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "invited@e2e.test", password: PASSWORD });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(login.body.accessToken);

    const profile = await db.AffiliateProfile.findOne({
      include: [{ model: db.User, as: "user", where: { email: "invited@e2e.test" } }],
    });
    assert.ok(profile, "affiliate profile created");
    assert.equal(Number(profile.commissionRate), 0.01);
    const invite = await db.AffiliateInvite.findByPk(created.body.id);
    assert.equal(invite.status, "accepted");
    assert.equal(invite.affiliateProfileId, profile.id);

    // The invite is single-use.
    const replay = await request(app)
      .post("/api/auth/affiliate-signup")
      .send({
        firstName: "Invited",
        lastName: "Person",
        email: "invited@e2e.test",
        password: PASSWORD,
        inviteCode: created.body.code,
      });
    assert.equal(replay.status, 410);

    // Invalid invite codes are rejected truthfully.
    const badInvite = await request(app)
      .post("/api/auth/affiliate-signup")
      .send({
        firstName: "Bad",
        lastName: "Invite",
        email: "bad@e2e.test",
        password: PASSWORD,
        inviteCode: "does-not-exist",
      });
    assert.equal(badInvite.status, 410);
  });

  it("rejects invalid affiliate signup input with 422 before hashing", async () => {
    // The signup rate limit is 10/hour per IP by default; raise it for this
    // test so the many invalid attempts below are not answered with 429.
    const previousLimit = process.env.AUTH_RL_SIGNUP_LIMIT;
    process.env.AUTH_RL_SIGNUP_LIMIT = "1000";
    try {
    const superAdmin = await createAdmin({
      email: "super-validation@affiliate-e2e.test",
      role: "super_admin",
    });
    const created = await request(app)
      .post("/api/affiliates/admin/invites")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({});
    assert.equal(created.status, 201);
    const inviteCode = created.body.code;

    const signup = (body) =>
      request(app).post("/api/auth/affiliate-signup").send(body);
    const valid = {
      firstName: "Val",
      lastName: "Idated",
      email: "validation@e2e.test",
      password: PASSWORD,
      inviteCode,
    };

    // Weak passwords are refused with 422 (policy runs before hashing).
    for (const weak of [
      "short",
      "alllowercase1!",
      "ALLUPPERCASE1!",
      "NoNumberHere!",
      "NoSpecial123",
    ]) {
      const res = await signup({ ...valid, password: weak });
      assert.equal(res.status, 422, `weak password ${weak} must be 422`);
    }

    // A missing password on the password path is a 422, never a 500 from
    // handing undefined to bcrypt.
    const noPassword = await signup({
      firstName: "Val",
      lastName: "Idated",
      email: "validation@e2e.test",
      inviteCode,
    });
    assert.equal(noPassword.status, 422);

    // Email format, name pattern and invite code shape are enforced.
    const badEmail = await signup({ ...valid, email: "not-an-email" });
    assert.equal(badEmail.status, 422);
    const badLastName = await signup({ ...valid, lastName: "Doe123" });
    assert.equal(badLastName.status, 422);
    const badFirstName = await signup({ ...valid, firstName: "" });
    assert.equal(badFirstName.status, 422);
    const noInvite = await signup({ ...valid, inviteCode: "" });
    assert.equal(noInvite.status, 422);
    const malformedInvite = await signup({ ...valid, inviteCode: "!!!" });
    assert.equal(malformedInvite.status, 422);

    // No user was created by any of the rejected attempts.
    const leaked = await db.User.findOne({
      where: { email: "validation@e2e.test" },
    });
    assert.equal(leaked, null);

    // The Google ticket path needs no password and still succeeds.
    const googleInvite = await request(app)
      .post("/api/affiliates/admin/invites")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ email: "google-affiliate@e2e.test" });
    assert.equal(googleInvite.status, 201);
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-affiliate-validation",
      email: "google-affiliate@e2e.test",
      firstName: "Gina",
      lastName: "Google",
      picture: null,
    });
    const googleSignup = await signup({
      firstName: "Gina",
      lastName: "Google",
      email: "google-affiliate@e2e.test",
      googleSignupTicket: ticket,
      inviteCode: googleInvite.body.code,
    });
    assert.equal(googleSignup.status, 201);
    assert.equal(googleSignup.body.user.role, "affiliate");

    // ...but a present-and-invalid name is still pattern-checked on the
    // Google path (the service prefers the client-sent name).
    const badGoogleName = await signup({
      firstName: "Gina123",
      lastName: "Google",
      email: "google-affiliate@e2e.test",
      googleSignupTicket: ticket,
      inviteCode: googleInvite.body.code,
    });
    assert.equal(badGoogleName.status, 422);
    } finally {
      if (previousLimit === undefined) {
        delete process.env.AUTH_RL_SIGNUP_LIMIT;
      } else {
        process.env.AUTH_RL_SIGNUP_LIMIT = previousLimit;
      }
    }
  });

  it("attributes client signup through the ga_ref cookie and skips self-referrals", async () => {
    const affiliate = await createAffiliate({ email: "owner@e2e.test" });

    // resolveReferralAttribution honors the cookie and blocks self-referral.
    const attributed = await affiliatesServices.resolveReferralAttribution(
      String(affiliate.profile.id),
      "newclient@e2e.test",
    );
    assert.equal(attributed, affiliate.profile.id);

    const selfRef = await affiliatesServices.resolveReferralAttribution(
      String(affiliate.profile.id),
      "owner@e2e.test",
    );
    assert.equal(selfRef, null, "self-referral is skipped");

    const suspended = await createAffiliate({ email: "suspended@e2e.test" });
    await suspended.profile.update({ status: "suspended" });
    const suspendedRef = await affiliatesServices.resolveReferralAttribution(
      String(suspended.profile.id),
      "newclient@e2e.test",
    );
    assert.equal(suspendedRef, null, "suspended affiliates earn nothing");
  });

  it("creates a 1% commission on order completion and claws it back on refund", async () => {
    const provider = await createProvider();
    const affiliate = await createAffiliate();
    const client = await createClient({
      email: "referred@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order } = await seedOrder({ provider, client, amount: 10000 });

    await escrowService.releaseOrderToPayout({ orderId: order.id, notify: false });

    const commission = await db.AffiliateCommission.findOne({
      where: { orderId: order.id },
    });
    assert.ok(commission, "commission created at order completion");
    assert.equal(commission.orderGrossCents, 10000);
    assert.equal(commission.amountCents, 100, "1% of €100 = €1.00");
    assert.equal(commission.status, "pending");
    assert.equal(commission.affiliateProfileId, affiliate.profile.id);
    assert.equal(commission.clientUserId, client.user.id);

    // Ledger entry: signed positive credit to the affiliate's user ledger.
    const credit = await db.LedgerEntry.findOne({
      where: { reference: `order:${order.id}:affiliate-commission` },
    });
    assert.ok(credit, "affiliate_commission ledger entry posted");
    assert.equal(credit.kind, "affiliate_commission");
    assert.equal(Number(credit.amount), 1);
    assert.equal(credit.userId, affiliate.user.id);

    // Idempotency: releasing again does not duplicate the commission.
    await escrowService.releaseOrderToPayout({ orderId: order.id, notify: false });
    assert.equal(
      await db.AffiliateCommission.count({ where: { orderId: order.id } }),
      1,
    );

    // Clawback on refund, in the same flow.
    await refundService.refundOrderToClient({
      order,
      reason: "Dispute resolved in client's favor",
      actorType: "admin",
      actorId: 1,
    });
    await commission.reload();
    assert.equal(commission.status, "clawed_back");
    const reversal = await db.LedgerEntry.findOne({
      where: { reference: `order:${order.id}:affiliate-commission-clawback` },
    });
    assert.ok(reversal, "reversing ledger entry posted");
    assert.equal(Number(reversal.amount), -1);
  });

  it("creates no commission for non-referred clients or suspended affiliates", async () => {
    const provider = await createProvider();
    const plain = await createClient({ email: "plain@e2e.test" });
    const { order: orderA } = await seedOrder({ provider, client: plain });
    await escrowService.releaseOrderToPayout({ orderId: orderA.id, notify: false });
    assert.equal(await db.AffiliateCommission.count(), 0);

    const affiliate = await createAffiliate({ email: "susp@e2e.test" });
    await affiliate.profile.update({ status: "suspended" });
    const referred = await createClient({
      email: "referred2@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order: orderB } = await seedOrder({ provider, client: referred });
    await escrowService.releaseOrderToPayout({ orderId: orderB.id, notify: false });
    assert.equal(await db.AffiliateCommission.count(), 0);
  });

  it("serves the affiliate portal without leaking client PII", async () => {
    const provider = await createProvider();
    const affiliate = await createAffiliate();
    const client = await createClient({
      email: "private-client@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order } = await seedOrder({ provider, client, amount: 20000 });
    await escrowService.releaseOrderToPayout({ orderId: order.id, notify: false });

    const overview = await request(app)
      .get("/api/affiliates/portal/overview")
      .set("Authorization", `Bearer ${affiliate.token}`);
    assert.equal(overview.status, 200);
    assert.equal(overview.body.profile.referralCode, affiliate.profile.referralCode);
    assert.match(overview.body.referralUrl, /\/r\//);
    assert.equal(overview.body.stats.payableCents, 200);
    assert.equal(overview.body.stats.referralCount, 1);

    const commissions = await request(app)
      .get("/api/affiliates/portal/commissions")
      .set("Authorization", `Bearer ${affiliate.token}`);
    assert.equal(commissions.status, 200);
    assert.equal(commissions.body.data.length, 1);
    const row = commissions.body.data[0];
    assert.equal(row.amountCents, 200);
    assert.equal(row.serviceTitle, "Affiliate Test Service");
    // Privacy: no client PII in the affiliate-facing serializer.
    assert.equal(row.clientEmail, undefined);
    assert.equal(row.clientName, undefined);
    assert.equal(JSON.stringify(row).includes("private-client@e2e.test"), false);

    // Role guard: clients cannot use the affiliate portal.
    const forbidden = await request(app)
      .get("/api/affiliates/portal/overview")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbidden.status, 403);
  });

  it("validates SEPA IBANs on the payout method", async () => {
    const affiliate = await createAffiliate();

    const bad = await request(app)
      .put("/api/affiliates/portal/payout-method")
      .set("Authorization", `Bearer ${affiliate.token}`)
      .send({ bank: "Test Bank", iban: "XX00INVALID", holder: "Fiona Affiliate" });
    assert.equal(bad.status, 422);

    // Non-SEPA country (US) is rejected even with a plausible shape.
    const nonSepa = await request(app)
      .put("/api/affiliates/portal/payout-method")
      .set("Authorization", `Bearer ${affiliate.token}`)
      .send({ bank: "Test Bank", iban: "US00123456789012345678", holder: "Fiona Affiliate" });
    assert.equal(nonSepa.status, 422);

    // Valid German IBAN (mod-97 checked): DE89 3704 0044 0532 0130 00.
    const good = await request(app)
      .put("/api/affiliates/portal/payout-method")
      .set("Authorization", `Bearer ${affiliate.token}`)
      .send({
        bank: "Test Bank",
        iban: "DE89370400440532013000",
        holder: "Fiona Affiliate",
      });
    assert.equal(good.status, 200);
    assert.equal(good.body.payoutMethod.iban, "DE••••3000", "IBAN is masked");
    assert.equal(
      JSON.stringify(good.body).includes("DE89370400440532013000"),
      false,
      "full IBAN never leaves the API",
    );
  });

  it("generates monthly batches with the €50 threshold, rollover and skipped state", async () => {
    const provider = await createProvider();
    const low = await createAffiliate({ email: "low@e2e.test" });
    const high = await createAffiliate({ email: "high@e2e.test" });
    const noMethod = await createAffiliate({ email: "nomethod@e2e.test" });
    high.profile.payoutMethod = {
      bank: "Test Bank",
      iban: "DE89370400440532013000",
      holder: "High Earner",
    };
    await high.profile.save();

    // Commissions need real orders: the model associations enforce the FK.
    const seedCommissions = async (profile, amountCents) => {
      const client = await createClient({
        email: `c-${profile.id}@e2e.test`,
        referredByAffiliateId: profile.id,
      });
      const { order } = await seedOrder({ provider, client, amount: amountCents * 100 });
      await db.AffiliateCommission.create({
        affiliateProfileId: profile.id,
        orderId: order.id,
        clientUserId: client.user.id,
        orderGrossCents: amountCents * 100,
        commissionRate: 0.01,
        amountCents,
        currency: "eur",
        status: "pending",
      });
    };
    await seedCommissions(low.profile, 1000); // €10 — below threshold
    await seedCommissions(high.profile, 6000); // €60 — above threshold
    await seedCommissions(noMethod.profile, 7000); // €70 — above, no payout method

    const result = await affiliatesServices.generateMonthlyPayoutBatches("2026-12");
    assert.equal(result.created, 1);
    assert.equal(result.skipped, 1);
    assert.equal(result.rolledOver, 1);

    // Below threshold: no batch, commission stays pending (rollover).
    assert.equal(
      await db.AffiliatePayoutBatch.count({
        where: { affiliateProfileId: low.profile.id },
      }),
      0,
    );
    assert.equal(
      await db.AffiliateCommission.count({
        where: { affiliateProfileId: low.profile.id, status: "pending" },
      }),
      1,
    );

    // Above threshold with method: pending batch, commissions payable, ledger debit.
    const batch = await db.AffiliatePayoutBatch.findOne({
      where: { affiliateProfileId: high.profile.id, periodMonth: "2026-12" },
    });
    assert.ok(batch);
    assert.equal(batch.status, "pending");
    assert.equal(batch.amountCents, 6000);
    assert.equal(
      await db.AffiliateCommission.count({
        where: { affiliateProfileId: high.profile.id, status: "payable", payoutBatchId: batch.id },
      }),
      1,
    );
    const debit = await db.LedgerEntry.findOne({
      where: { reference: `affiliate-batch:${batch.id}:payout` },
    });
    assert.ok(debit);
    assert.equal(debit.kind, "affiliate_payout");
    assert.equal(Number(debit.amount), -60);

    // Above threshold without method: skipped batch + hold notification.
    const skipped = await db.AffiliatePayoutBatch.findOne({
      where: { affiliateProfileId: noMethod.profile.id, periodMonth: "2026-12" },
    });
    assert.ok(skipped);
    assert.equal(skipped.status, "skipped");

    // Idempotent: running the same month again creates nothing new.
    const again = await affiliatesServices.generateMonthlyPayoutBatches("2026-12");
    assert.equal(again.created, 0);
    assert.equal(again.skipped, 0);
  });

  it("lets admins mark batches paid or failed with the right side effects", async () => {
    const admin = await createAdmin({ email: "admin2@affiliate-e2e.test" });
    const provider = await createProvider({ email: "provider2@affiliate-e2e.test" });
    const affiliate = await createAffiliate({ email: "paid@e2e.test" });
    affiliate.profile.payoutMethod = {
      bank: "Test Bank",
      iban: "DE89370400440532013000",
      holder: "Paid Affiliate",
    };
    await affiliate.profile.save();
    const client = await createClient({
      email: "paid-client@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order: order1 } = await seedOrder({ provider, client, amount: 1000000 });
    const commission = await db.AffiliateCommission.create({
      affiliateProfileId: affiliate.profile.id,
      orderId: order1.id,
      clientUserId: client.user.id,
      orderGrossCents: 1000000,
      commissionRate: 0.01,
      amountCents: 10000,
      currency: "eur",
      status: "pending",
    });
    await affiliatesServices.generateMonthlyPayoutBatches("2026-11");
    const batch = await db.AffiliatePayoutBatch.findOne({
      where: { affiliateProfileId: affiliate.profile.id },
    });
    assert.ok(batch);

    // Affiliates cannot access admin endpoints (IDOR guard).
    const forbidden = await request(app)
      .get("/api/affiliates/admin/affiliates")
      .set("Authorization", `Bearer ${affiliate.token}`);
    assert.equal(forbidden.status, 403);

    // Mark paid requires a reference.
    const noRef = await request(app)
      .post(`/api/affiliates/admin/payout-batches/${batch.id}/mark-paid`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(noRef.status, 422);

    const paid = await request(app)
      .post(`/api/affiliates/admin/payout-batches/${batch.id}/mark-paid`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ reference: "SEPA-2026-11-001" });
    assert.equal(paid.status, 200);
    assert.equal(paid.body.status, "paid");
    await commission.reload();
    assert.equal(commission.status, "paid");
    assert.ok(commission.paidAt);

    // A paid batch cannot be failed afterwards.
    const lateFail = await request(app)
      .post(`/api/affiliates/admin/payout-batches/${batch.id}/mark-failed`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ adminNote: "too late" });
    assert.equal(lateFail.status, 409);

    // Second batch: mark failed returns commissions to pending and reverses the debit.
    const { order: order2 } = await seedOrder({ provider, client, amount: 1000000 });
    const commission2 = await db.AffiliateCommission.create({
      affiliateProfileId: affiliate.profile.id,
      orderId: order2.id,
      clientUserId: client.user.id,
      orderGrossCents: 1000000,
      commissionRate: 0.01,
      amountCents: 10000,
      currency: "eur",
      status: "pending",
    });
    await affiliatesServices.generateMonthlyPayoutBatches("2026-10");
    const batch2 = await db.AffiliatePayoutBatch.findOne({
      where: { affiliateProfileId: affiliate.profile.id, periodMonth: "2026-10" },
    });
    assert.ok(batch2);
    const failed = await request(app)
      .post(`/api/affiliates/admin/payout-batches/${batch2.id}/mark-failed`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ adminNote: "Bank rejected the transfer" });
    assert.equal(failed.status, 200);
    await commission2.reload();
    assert.equal(commission2.status, "pending", "commissions roll into the next batch");
    assert.equal(commission2.payoutBatchId, null);
    const reversal = await db.LedgerEntry.findOne({
      where: { reference: `affiliate-batch:${batch2.id}:payout-reversal` },
    });
    assert.ok(reversal, "reservation reversed");
    assert.equal(Number(reversal.amount), 100);
  });

  it("lets super admins suspend affiliates, which stops new commissions", async () => {
    const superAdmin = await createAdmin({
      email: "super2@affiliate-e2e.test",
      role: "super_admin",
    });
    const plainAdmin = await createAdmin({ email: "admin3@affiliate-e2e.test" });
    const affiliate = await createAffiliate({ email: "susp2@e2e.test" });

    // Plain admin cannot change status (super-admin-only).
    const forbidden = await request(app)
      .post(`/api/affiliates/admin/affiliates/${affiliate.profile.id}/status`)
      .set("Authorization", `Bearer ${plainAdmin.token}`)
      .send({ status: "suspended" });
    assert.equal(forbidden.status, 403);

    const suspended = await request(app)
      .post(`/api/affiliates/admin/affiliates/${affiliate.profile.id}/status`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ status: "suspended" });
    assert.equal(suspended.status, 200);
    assert.equal(suspended.body.status, "suspended");

    // Admin detail includes PII (admins see what affiliates never do).
    const detail = await request(app)
      .get(`/api/affiliates/admin/affiliates/${affiliate.profile.id}`)
      .set("Authorization", `Bearer ${plainAdmin.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.email, "susp2@e2e.test");
  });

  it("erases affiliate personal data on account deletion and retains financial rows", async () => {
    const affiliate = await createAffiliate({ email: "erase-affiliate@e2e.test" });
    affiliate.profile.payoutMethod = {
      bank: "Test Bank",
      iban: "DE89370400440532013000",
      holder: "Erase Affiliate",
    };
    await affiliate.profile.save();

    // A pending invite addressed to the affiliate's email must be revoked.
    const invite = await db.AffiliateInvite.create({
      code: "erase-invite-code-1",
      email: "erase-affiliate@e2e.test",
      status: "pending",
    });

    // A referred client with a completed order produces a commission row.
    const provider = await createProvider({
      email: "provider-erase@affiliate-e2e.test",
    });
    const client = await createClient({
      email: "erase-client@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order } = await seedOrder({ provider, client, amount: 10000 });
    await escrowService.releaseOrderToPayout({ orderId: order.id, notify: false });
    const commission = await db.AffiliateCommission.findOne({
      where: { orderId: order.id },
    });
    assert.ok(commission, "commission created before erasure");

    // Deleting the referred client removes the referral attribution from the
    // user row (ADR 0006 §7) but retains the commission as a financial record.
    await anonymizeAccount(client.user.id);
    const erasedClient = await db.User.findByPk(client.user.id, {
      paranoid: false,
    });
    assert.equal(
      erasedClient.referredByAffiliateId,
      null,
      "referral attribution removed on anonymisation",
    );
    assert.equal(erasedClient.email, `deleted-${client.user.id}@deleted.invalid`);
    const retainedAfterClientErasure = await db.AffiliateCommission.findByPk(
      commission.id,
    );
    assert.ok(retainedAfterClientErasure, "commission row retained for audit");
    assert.equal(retainedAfterClientErasure.clientUserId, client.user.id);

    // Deleting the affiliate neutralizes the profile (bank details are PII),
    // revokes pending invites to the removed email and keeps financial rows.
    await anonymizeAccount(affiliate.user.id);
    await affiliate.profile.reload();
    assert.equal(
      affiliate.profile.payoutMethod,
      null,
      "payout method (IBAN) cleared on erasure",
    );
    assert.equal(affiliate.profile.status, "terminated");
    await invite.reload();
    assert.equal(
      invite.status,
      "revoked",
      "pending invite addressed to the removed email is revoked",
    );
    assert.ok(
      await db.AffiliateCommission.findByPk(commission.id),
      "commission rows retained as statutory financial records",
    );
  });

  it("welcome email states the cookie, review window, threshold and SEPA rule", async () => {
    // Transparency guard (ADR 0006 §4): the welcome email must state the same
    // enforced behaviour as the guide page — 30-day first-touch cookie, 14-day
    // review window, 1% rate, €50 threshold with rollover, SEPA-only payouts.
    const html = affiliateWelcomeTemplate({
      recipientName: "Fiona",
      referralUrl: "https://staging.germany-assist.com/r/abc123",
      commissionPercent: "1",
      payoutMinimumEur: 50,
    });
    assert.match(html, /30-day first-touch cookie/);
    assert.match(html, /14-day review window/);
    assert.match(html, /1% of the order amount/);
    assert.match(html, /€50/);
    assert.match(html, /roll over automatically/);
    assert.match(html, /SEPA-zone IBAN/);
  });

  it("serves the referrals page with honest aggregates and zero client PII (ADR 0018 D1)", async () => {
    const provider = await createProvider();
    const affiliate = await createAffiliate();
    const active = await createClient({
      email: "active-referral@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    await createClient({
      email: "quiet-referral@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    await createClient({ email: "not-referred@e2e.test" });

    // The active referral placed two completed orders (two commissions).
    const { order: orderA } = await seedOrder({ provider, client: active, amount: 10000 });
    const { order: orderB } = await seedOrder({ provider, client: active, amount: 20000 });
    await escrowService.releaseOrderToPayout({ orderId: orderA.id, notify: false });
    await escrowService.releaseOrderToPayout({ orderId: orderB.id, notify: false });

    const res = await request(app)
      .get("/api/affiliates/portal/referrals")
      .set("Authorization", `Bearer ${affiliate.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const { summary, meta, data } = res.body;
    assert.equal(summary.totalSignups, 2);
    assert.equal(summary.totalOrders, 2);
    assert.equal(summary.totalCompletedOrders, 2);
    // ADR 0018 D1: conversion counts referred clients with ≥1 completed
    // order over signups — one client with two orders still counts once
    // (1 of 2 signups = 50%, never an order-volume 100%).
    assert.equal(summary.conversionRate, 50);
    assert.equal(meta.total, 2);
    assert.equal(data.length, 2);

    const activeRow = data.find((row) => row.orderCount === 2);
    assert.ok(activeRow, "row with two orders exists");
    assert.equal(activeRow.completedOrderCount, 2);
    assert.equal(activeRow.commissionCents, 300, "1% of €100 + 1% of €200");
    assert.equal(activeRow.status, "active");
    const quietRow = data.find((row) => row.orderCount === 0);
    assert.ok(quietRow, "row without orders exists");
    assert.equal(quietRow.completedOrderCount, 0);
    assert.equal(quietRow.status, "signed_up");

    // Privacy (ADR 0018 §4.1): no identifying field of any referred client —
    // no user id, name or email anywhere in the affiliate-facing payload.
    for (const row of data) {
      assert.equal("id" in row, false, "no client user id exposed");
      assert.equal(row.email, undefined);
      assert.equal(row.firstName, undefined);
      assert.equal(row.lastName, undefined);
    }
    const serialized = JSON.stringify(res.body);
    assert.equal(serialized.includes("active-referral@e2e.test"), false);
    assert.equal(serialized.includes("quiet-referral@e2e.test"), false);
    assert.equal(serialized.includes("Clara"), false, "no client first names");

    // Pagination stays honest.
    const paged = await request(app)
      .get("/api/affiliates/portal/referrals?limit=1&page=2")
      .set("Authorization", `Bearer ${affiliate.token}`);
    assert.equal(paged.status, 200);
    assert.equal(paged.body.data.length, 1);
    assert.equal(paged.body.meta.totalPages, 2);
    assert.equal(paged.body.meta.page, 2);

    // Role guard: clients and guests cannot read the referrals page.
    const forbidden = await request(app)
      .get("/api/affiliates/portal/referrals")
      .set("Authorization", `Bearer ${active.token}`);
    assert.equal(forbidden.status, 403);
    const anonymous = await request(app).get("/api/affiliates/portal/referrals");
    assert.equal(anonymous.status, 401);
  });

  it("counts completed orders on the overview, excluding clawed-back ones (ADR 0018 D2)", async () => {
    const provider = await createProvider();
    const affiliate = await createAffiliate();
    const client = await createClient({
      email: "volume@e2e.test",
      referredByAffiliateId: affiliate.profile.id,
    });
    const { order: first } = await seedOrder({ provider, client, amount: 10000 });
    const { order: second } = await seedOrder({ provider, client, amount: 10000 });
    await escrowService.releaseOrderToPayout({ orderId: first.id, notify: false });
    await escrowService.releaseOrderToPayout({ orderId: second.id, notify: false });

    const readStats = async () => {
      const res = await request(app)
        .get("/api/affiliates/portal/overview")
        .set("Authorization", `Bearer ${affiliate.token}`);
      assert.equal(res.status, 200);
      return res.body.stats;
    };

    const before = await readStats();
    assert.equal(before.completedOrderCount, 2, "one count per commission row");
    assert.equal(before.referralCount, 1, "distinct from the signup count");

    // A refunded order is clawed back and no longer counts as completed volume.
    await refundService.refundOrderToClient({
      order: second,
      reason: "Dispute resolved in client's favor",
      actorType: "admin",
      actorId: 1,
    });
    const afterRefund = await readStats();
    assert.equal(afterRefund.completedOrderCount, 1);
  });

  it("fires exactly one PII-free referral_signup notification per attributed signup (ADR 0018 D3)", async () => {
    const affiliate = await createAffiliate({ email: "notify-owner@e2e.test" });

    const signup = (email, { withCookie = true } = {}) => {
      let req = request(app)
        .post("/api/user/")
        .field("firstName", "Nora")
        .field("lastName", "Newclient")
        .field("email", email)
        .field("phone", "+4915112345678")
        .field("nationality", "Egypt")
        .field("countryOfResidence", "Germany")
        .field("password", PASSWORD)
        .field("termsAccepted", "true")
        .field("ageConfirmed", "true")
        .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
        .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion);
      if (withCookie) req = req.set("Cookie", [`ga_ref=${affiliate.profile.id}`]);
      return req;
    };
    const signupEvents = () =>
      notificationStub
        .getCalls()
        .filter((call) => call.args[0] === NOTIFICATION_EVENTS.AFFILIATE.REFERRAL_SIGNUP);

    const attributed = await signup("nora@e2e.test");
    assert.equal(attributed.status, 201, JSON.stringify(attributed.body));

    assert.equal(signupEvents().length, 1, "exactly one referral_signup event");
    assert.deepEqual(
      signupEvents()[0].args[1],
      { affiliateProfileId: affiliate.profile.id },
      "the queue payload carries no client PII",
    );
    const created = await db.User.findOne({ where: { email: "nora@e2e.test" } });
    assert.equal(created.referredByAffiliateId, affiliate.profile.id);

    // A signup without the referral cookie fires no referral_signup event.
    const plain = await signup("plain-signup@e2e.test", { withCookie: false });
    assert.equal(plain.status, 201, JSON.stringify(plain.body));
    assert.equal(signupEvents().length, 1, "no event without attribution");
  });

  it("serves Open Graph tags for referral links to social crawlers (ADR 0018 D4)", async (t) => {
    // The OG middleware injects tags into the built SPA shell; without a
    // client build there is nothing to inject into.
    if (!fs.existsSync(path.join(process.cwd(), "public", "index.html"))) {
      t.skip("client build (server/public/index.html) is not present");
      return;
    }
    const affiliate = await createAffiliate();
    const code = affiliate.profile.referralCode;

    const crawlers = [
      "WhatsApp/2.23.24.78",
      "Twitterbot/1.0",
      "LinkedInBot/1.0",
      "Slackbot-LinkExpanding 1.0",
      "facebookexternalhit/1.1",
      "Discordbot/2.0",
    ];
    for (const ua of crawlers) {
      const res = await request(app).get(`/r/${code}`).set("User-Agent", ua);
      assert.equal(res.status, 200, ua);
      assert.match(res.headers["content-type"], /text\/html/, ua);
      assert.match(res.text, /property="og:title" content="Join Germany Assist/, ua);
      assert.match(res.text, /property="og:description" content="Verified specialists/, ua);
      assert.match(res.text, new RegExp(`property="og:url" content="[^"]*/r/${code}"`), ua);
      assert.match(res.text, /property="og:image" content="[^"]*\/og\/referral-default\.png"/, ua);
      assert.match(res.text, /property="og:image:width" content="1200"/, ua);
      assert.match(res.text, /property="og:image:height" content="630"/, ua);
      assert.match(res.text, /name="twitter:card" content="summary_large_image"/, ua);
      assert.match(res.text, /<title>Join Germany Assist/, ua);
    }

    // Invalid codes fall through to the SPA with no OG tags and no leak of
    // affiliate existence or the requested code (ADR 0018 §4.4).
    const invalid = await request(app)
      .get("/r/not-a-real-code")
      .set("User-Agent", "WhatsApp/2");
    assert.equal(invalid.status, 200);
    assert.equal(invalid.text.includes('property="og:title"'), false);
    assert.equal(invalid.text.includes("not-a-real-code"), false);
  });
});
