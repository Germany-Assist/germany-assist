import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import stripeUtils from "../../src/utils/stripe.util.js";
import totpUtil from "../../src/utils/totp.util.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@platform.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Platform Provider",
    about: "A provider used by the platform end to end tests.",
    description: "A provider used by the platform end to end tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });

  const user = await db.User.create(
    {
      firstName: "Pia",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );

  await permissionServices.initPermissions(
    user.id,
    roleTemplates.service_provider_root,
  );

  return {
    provider,
    user,
    token: tokenFor(user, {
      role: "service_provider_root",
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createClient({ email = "client@platform.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(CLIENT_PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({ email = "admin@platform.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(ADMIN_PASSWORD),
      isVerified: true,
      UserRole: { role: "admin", relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(user.id, roleTemplates.admin);
  return { user, token: tokenFor(user, { role: "admin" }) };
}

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({
    order: [["id", "ASC"]],
  });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function seedOrder({
  provider,
  client,
  price = 25,
  status = "active",
  title = "Platform E2E Service",
} = {}) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title,
    description: "A service created by the platform end to end tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    price,
    deliveryTime: 3,
    label: "Standard",
  });
  const order = await db.Order.create({
    status,
    userId: client.user.id,
    relatedId: variant.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount: Math.round(price * 100),
    currency: "eur",
  });
  return { service, variant, order };
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: EUR currency", () => {
  it("creates Stripe payment intents in EUR with the amount in cents", async () => {
    const provider = await createProvider({ email: "currency@platform.test" });
    const client = await createClient({ email: "currency-client@platform.test" });
    const { service, variant } = await seedOrder({
      provider,
      client,
      price: 42.5,
    });

    const stripeStub = sinon
      .stub(stripeUtils.stripe.paymentIntents, "create")
      .resolves({ client_secret: "pi_platform_secret" });

    try {
      const res = await request(app)
        .get("/api/order/pay")
        .query({
          serviceId: hashIdUtil.hashIdEncode(service.id),
          optionId: hashIdUtil.hashIdEncode(variant.id),
          type: "oneTime",
        })
        .set("Authorization", `Bearer ${client.token}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.message.clientSecret, "pi_platform_secret");
      assert.equal(stripeStub.calledOnce, true);
      const args = stripeStub.firstCall.args[0];
      assert.equal(args.currency, "eur");
      assert.equal(args.amount, 4250);
      assert.equal(args.metadata.serviceId, String(service.id));
    } finally {
      stripeStub.restore();
    }
  });

  it("stores the EUR default on orders", async () => {
    const provider = await createProvider({ email: "currency-default@platform.test" });
    const client = await createClient({ email: "currency-default-client@platform.test" });
    const { variant, order } = await seedOrder({ provider, client });
    assert.equal(order.currency, "eur");

    const freeOrder = await db.Order.create({
      status: "active",
      userId: client.user.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      serviceId: order.serviceId,
      serviceProviderId: provider.provider.id,
      amount: 0,
    });
    assert.equal(freeOrder.currency, "eur");
  });
});

describe("E2E: order detail views", () => {
  it("returns a sanitized client order with provider and related info", async () => {
    const provider = await createProvider({ email: "detail-provider@platform.test" });
    const client = await createClient({ email: "detail-client@platform.test" });
    const stranger = await createClient({ email: "detail-stranger@platform.test" });
    const { order, variant } = await seedOrder({ provider, client, price: 25 });

    const res = await request(app)
      .get(`/api/order/client/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${client.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.orderId, hashIdUtil.hashIdEncode(order.id));
    assert.equal(res.body.serviceTitle, "Platform E2E Service");
    assert.equal(res.body.serviceType, "oneTime");
    assert.equal(res.body.amount, 25);
    assert.equal(res.body.currency, "eur");
    assert.equal(res.body.status, "active");
    assert.ok(res.body.createdAt);
    assert.equal(res.body.provider.name, provider.provider.name);
    assert.equal(res.body.variant.id, hashIdUtil.hashIdEncode(variant.id));
    assert.equal(res.body.dispute, null);
    assert.equal(res.body.client, null);

    const forbidden = await request(app)
      .get(`/api/order/client/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${stranger.token}`);
    assert.equal(forbidden.status, 403);

    const missing = await request(app)
      .get(`/api/order/client/${hashIdUtil.hashIdEncode(999999)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(missing.status, 404);
  });

  it("returns the provider order detail with the client's name and email", async () => {
    const provider = await createProvider({ email: "detail-owner@platform.test" });
    const otherProvider = await createProvider({
      email: "detail-other@platform.test",
    });
    const client = await createClient({ email: "detail-buyer@platform.test" });
    const { order } = await seedOrder({ provider, client });

    const res = await request(app)
      .get(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.orderId, hashIdUtil.hashIdEncode(order.id));
    assert.equal(res.body.client.name, "Cora Client");
    assert.equal(res.body.client.email, client.user.email);
    assert.equal(res.body.provider.name, provider.provider.name);
    assert.equal(res.body.currency, "eur");

    const forbidden = await request(app)
      .get(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(forbidden.status, 403);

    const clientAttempt = await request(app)
      .get(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientAttempt.status, 403);

    const missing = await request(app)
      .get(`/api/order/provider/${hashIdUtil.hashIdEncode(888888)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(missing.status, 404);
  });

  it("includes dispute information when the order is disputed", async () => {
    const provider = await createProvider({ email: "detail-dispute@platform.test" });
    const client = await createClient({ email: "detail-dispute-client@platform.test" });
    const { order } = await seedOrder({ provider, client });
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: order.id,
      reason: "Service not delivered",
      status: "open",
    });

    const res = await request(app)
      .get(`/api/order/client/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.dispute.status, "open");
    assert.equal(res.body.dispute.reason, "Service not delivered");
    assert.ok(res.body.dispute.id);
  });
});

describe("E2E: pre-sale provider chat", () => {
  it("lets a client start a conversation with a provider's root account", async () => {
    const provider = await createProvider({ email: "presale@platform.test" });
    const client = await createClient({ email: "presale-client@platform.test" });

    const res = await request(app)
      .post(`/api/chat/conversations/provider/${provider.provider.id}`)
      .set("Authorization", `Bearer ${client.token}`);

    assert.equal(res.status, 201);
    assert.ok(res.body.id);
    assert.equal(res.body.participants[0].id, provider.user.id);
    assert.equal(res.body.participants[0].name, "Pia Provider");

    const providerList = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerList.status, 200);
    assert.equal(providerList.body.data.length, 1);
    assert.equal(providerList.body.data[0].participants[0].email, client.user.email);

    const providerAttempt = await request(app)
      .post(`/api/chat/conversations/provider/${provider.provider.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerAttempt.status, 403);

    const unknown = await request(app)
      .post("/api/chat/conversations/provider/999999")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(unknown.status, 404);
  });

  it("returns 404 when the provider has no root account", async () => {
    const orphan = await db.ServiceProvider.create({
      name: "Orphan Provider",
      about: "A provider without a dashboard account.",
      phoneNumber: "+4915112345678",
      email: "orphan@platform.test",
      type: "company",
    });
    const client = await createClient({ email: "orphan-client@platform.test" });

    const res = await request(app)
      .post(`/api/chat/conversations/provider/${orphan.id}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 404);
  });
});

describe("E2E: real TOTP two-factor authentication", () => {
  it("sets up, enables, enforces and disables provider 2FA", async () => {
    const provider = await createProvider({ email: "totp@platform.test" });

    const setup = await request(app)
      .post("/api/settings/provider/2fa/setup")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(setup.status, 200);
    assert.ok(setup.body.secret);
    assert.match(setup.body.otpauthUrl, /^otpauth:\/\/totp\//);
    assert.match(setup.body.otpauthUrl, /issuer=Germany%20Assist/);

    let setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.equal(setting.twoFactorEnabled, false);
    assert.equal(setting.twoFactorSecret, setup.body.secret);

    const badEnable = await request(app)
      .post("/api/settings/provider/2fa/enable")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code: "000000" });
    assert.equal(badEnable.status, 422);

    const code = totpUtil.generateCode(setup.body.secret);
    const enable = await request(app)
      .post("/api/settings/provider/2fa/enable")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code });

    assert.equal(enable.status, 200);
    assert.equal(enable.body.success, true);
    assert.equal(enable.body.recoveryCodes.length, 8);

    setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.equal(setting.twoFactorEnabled, true);
    assert.equal(setting.twoFactorMethod, "authenticator");
    assert.ok(Array.isArray(setting.twoFactorRecoveryCodes));

    // The legacy security endpoint can no longer flip 2FA off.
    const legacy = await request(app)
      .put("/api/settings/provider/security")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ twoFactorEnabled: false, twoFactorMethod: "none" });
    assert.equal(legacy.status, 200);
    assert.equal(legacy.body.twoFactorEnabled, true);

    // Login now requires the second factor and must not set a refresh cookie.
    const firstFactor = await request(app)
      .post("/api/auth/login")
      .send({ email: provider.user.email, password: PROVIDER_PASSWORD });
    assert.equal(firstFactor.status, 200);
    assert.equal(firstFactor.body.requires2fa, true);
    assert.ok(firstFactor.body.challengeToken);
    assert.equal(firstFactor.body.email, provider.user.email);
    assert.equal(firstFactor.body.accessToken, undefined);
    assert.equal(firstFactor.headers["set-cookie"], undefined);

    const wrongCode = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken: firstFactor.body.challengeToken, code: "123456" });
    assert.equal(wrongCode.status, 401);

    const validCode = totpUtil.generateCode(setting.twoFactorSecret);
    const secondFactor = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken: firstFactor.body.challengeToken, code: validCode });
    assert.equal(secondFactor.status, 200);
    assert.ok(secondFactor.body.accessToken);
    assert.equal(secondFactor.body.user.email, provider.user.email);

    const disableCode = totpUtil.generateCode(setting.twoFactorSecret);
    const disable = await request(app)
      .post("/api/settings/provider/2fa/disable")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code: disableCode });
    assert.equal(disable.status, 200);
    assert.equal(disable.body.success, true);

    setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.equal(setting.twoFactorEnabled, false);
    assert.equal(setting.twoFactorMethod, "none");
    assert.equal(setting.twoFactorSecret, null);

    const normalLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: provider.user.email, password: PROVIDER_PASSWORD });
    assert.equal(normalLogin.status, 200);
    assert.ok(normalLogin.body.accessToken);
    assert.equal(normalLogin.body.requires2fa, undefined);
  });

  it("accepts a recovery code once and rejects a reused code", async () => {
    const provider = await createProvider({ email: "totp-recovery@platform.test" });
    const setup = await request(app)
      .post("/api/settings/provider/2fa/setup")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(setup.status, 200);

    const code = totpUtil.generateCode(setup.body.secret);
    const enable = await request(app)
      .post("/api/settings/provider/2fa/enable")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code });
    assert.equal(enable.status, 200);
    const recoveryCode = enable.body.recoveryCodes[0];

    const challenge = await request(app)
      .post("/api/auth/login")
      .send({ email: provider.user.email, password: PROVIDER_PASSWORD });
    assert.equal(challenge.body.requires2fa, true);

    const success = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken: challenge.body.challengeToken, code: recoveryCode });
    assert.equal(success.status, 200);
    assert.ok(success.body.accessToken);

    const reused = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken: challenge.body.challengeToken, code: recoveryCode });
    assert.equal(reused.status, 401);
  });

  it("rejects a 2FA challenge token as a bearer token on authenticated routes", async () => {
    const provider = await createProvider({ email: "totp-guard@platform.test" });

    const setup = await request(app)
      .post("/api/settings/provider/2fa/setup")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(setup.status, 200);

    const enableCode = totpUtil.generateCode(setup.body.secret);
    const enable = await request(app)
      .post("/api/settings/provider/2fa/enable")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code: enableCode });
    assert.equal(enable.status, 200);

    const firstFactor = await request(app)
      .post("/api/auth/login")
      .send({ email: provider.user.email, password: PROVIDER_PASSWORD });
    assert.equal(firstFactor.status, 200);
    assert.equal(firstFactor.body.requires2fa, true);
    const challengeToken = firstFactor.body.challengeToken;
    assert.ok(challengeToken);

    const profile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${challengeToken}`);
    assert.equal(profile.status, 401);

    const conversations = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${challengeToken}`);
    assert.equal(conversations.status, 401);

    // The dedicated second-factor endpoint still accepts the challenge token.
    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    const validCode = totpUtil.generateCode(setting.twoFactorSecret);
    const secondFactor = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken, code: validCode });
    assert.equal(secondFactor.status, 200);
    assert.ok(secondFactor.body.accessToken);

    // Normal access tokens continue to work.
    const authorizedProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${secondFactor.body.accessToken}`);
    assert.equal(authorizedProfile.status, 200);
    assert.equal(authorizedProfile.body.email, provider.user.email);
  });
});

describe("E2E: provider order search", () => {
  it("searches by service title, client identity and hashed order id", async () => {
    const provider = await createProvider({ email: "search@platform.test" });
    const client = await createClient({ email: "search-client@platform.test" });
    const { order } = await seedOrder({
      provider,
      client,
      title: "Visa Search Package",
    });

    const base = "/api/order/serviceProvider/getAll";

    const byTitle = await request(app)
      .get(base)
      .query({ search: "Visa Search" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(byTitle.status, 200);
    assert.equal(byTitle.body.data.length, 1);

    const byEmail = await request(app)
      .get(base)
      .query({ search: "search-client@" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(byEmail.status, 200);
    assert.equal(byEmail.body.data.length, 1);

    const byHash = await request(app)
      .get(base)
      .query({ search: hashIdUtil.hashIdEncode(order.id) })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(byHash.status, 200);
    assert.equal(byHash.body.data.length, 1);

    const noMatch = await request(app)
      .get(base)
      .query({ search: "absolutely-no-match" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(noMatch.status, 200);
    assert.equal(noMatch.body.data.length, 0);
  });
});

describe("E2E: verification profile", () => {
  it("returns an empty list for providers without requests", async () => {
    const provider = await createProvider({ email: "verification-empty@platform.test" });

    const res = await request(app)
      .get("/api/verification-requests/provider/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(res.body.data, []);
  });

  it("returns status and documents for a created request", async () => {
    const provider = await createProvider({ email: "verification@platform.test" });
    const created = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "pending",
    });

    const res = await request(app)
      .get("/api/verification-requests/provider/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].id, hashIdUtil.hashIdEncode(created.id));
    assert.equal(res.body.data[0].type, "identity");
    assert.equal(res.body.data[0].status, "pending");
    assert.ok(Array.isArray(res.body.data[0].assets));

    const legacy = await request(app)
      .get("/api/requests/provider/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(legacy.status, 200);
    assert.equal(legacy.body.data.length, 1);
  });
});

describe("E2E: public provider profile", () => {
  it("serves the profile publicly with verification, rating and services", async () => {
    const provider = await createProvider({ email: "public@platform.test" });
    const subcategory = await firstSubcategory();
    await db.Service.create({
      title: "Public Profile Service",
      description: "A service exposed on the public provider profile.",
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "oneTime",
      subcategoryId: subcategory.id,
      status: "approved",
    });
    await provider.provider.update({ rating: 4.5, totalReviews: 3 });

    const res = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}`,
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.isVerified, true);
    assert.equal(res.body.rating, 4.5);
    assert.equal(res.body.totalReviews, 3);
    assert.equal(res.body.services.length, 1);
    assert.equal(res.body.services[0].title, "Public Profile Service");
    assert.ok(res.body.services[0].id);
    assert.equal(res.body.Services, undefined);
  });
});
