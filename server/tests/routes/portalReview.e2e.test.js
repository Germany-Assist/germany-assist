import { describe, it, beforeEach, afterEach, after } from "node:test";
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
import AssetService from "../../src/services/assts.services.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import handleOrderActive from "../../src/jobs/processors/notification.handlers/order/order.active.js";
import socketNotificationServices from "../../src/sockets/services/notificationService.js";
import stripeUtils from "../../src/utils/stripe.util.js";
import ledgerService from "../../src/services/ledger.service.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = "provider@portal-review.test",
  role = "service_provider_root",
} = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Portal Review Provider",
    about: "A provider used by the portal review tests.",
    description: "A provider used by the portal review tests.",
    phoneNumber: "+4915112345678",
    email: `profile-${email}`,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Petra",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: {
        role,
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(user.id, roleTemplates[role]);
  return {
    provider,
    user,
    token: tokenFor(user, {
      role,
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createClient({ email = "client@portal-review.test" } = {}) {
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

async function createAdmin({ email = "admin@portal-review.test" } = {}) {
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
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function seedService(provider, { title = "Portal Review Service" } = {}) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title,
    description: "A service created by the portal review tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    price: 25,
    deliveryTime: 3,
    label: "Standard",
  });
  return { service, variant, subcategory };
}

async function seedOrder({
  provider,
  client,
  status = "active",
  amount = 2500,
  paymentIntentId = `pi_test_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`,
  service,
  variant,
} = {}) {
  const seeded =
    service && variant ? { service, variant } : await seedService(provider);
  const order = await db.Order.create({
    status,
    userId: client.user.id,
    relatedId: seeded.variant.id,
    relatedType: "oneTime",
    serviceId: seeded.service.id,
    serviceProviderId: provider.provider.id,
    amount,
    currency: "eur",
    stripePaymentIntentId: paymentIntentId,
  });
  return { ...seeded, order };
}

beforeEach(async () => {
  await initDatabase(false);
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("Portal review: security and permission fixes", () => {
  it("scopes notification listing and read updates to the caller", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const admin = await createAdmin();

    const clientRow = await db.Notification.create({
      userId: client.user.id,
      title: "Client only",
      message: "Client notification",
      isRead: false,
    });
    const providerRow = await db.Notification.create({
      serviceProviderId: provider.provider.id,
      title: "Provider only",
      message: "Provider notification",
      isRead: false,
    });
    const adminRow = await db.Notification.create({
      isAdmin: true,
      title: "Admin only",
      message: "Admin notification",
      isRead: false,
    });

    const adminList = await request(app)
      .get("/api/notification")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200);
    assert.deepEqual(
      adminList.body.notifications.map((item) => item.title),
      ["Admin only"],
    );

    const clientList = await request(app)
      .get("/api/notification")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientList.status, 200);
    assert.deepEqual(
      clientList.body.notifications.map((item) => item.title),
      ["Client only"],
    );

    const markAll = await request(app)
      .put("/api/notification/markAllAsRead")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(markAll.status, 200);
    await adminRow.reload();
    await clientRow.reload();
    await providerRow.reload();
    assert.equal(adminRow.isRead, true);
    assert.equal(clientRow.isRead, false);
    assert.equal(providerRow.isRead, false);
  });

  it("respects the provider orderUpdates preference", async () => {
    const provider = await createProvider({ email: "prefs@portal-review.test" });
    const client = await createClient({ email: "prefs-client@portal-review.test" });
    const { service, variant } = await seedService(provider);
    const order = await db.Order.create({
      status: "pending_acceptance",
      userId: client.user.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      amount: 2500,
      currency: "eur",
    });
    await db.ProviderSetting.create({
      serviceProviderId: provider.provider.id,
      notificationPreferences: { orderUpdates: false },
    });
    const emailStub = sinon.stub(emailQueue, "add").resolves();
    sinon.stub(socketNotificationServices, "sendSocketNotification").resolves();
    sinon
      .stub(socketNotificationServices, "sendSocketNotificationToProvider")
      .resolves();

    await handleOrderActive({
      orderId: order.id,
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      amount: 2500,
    });

    const providerNotification = await db.Notification.findOne({
      where: { serviceProviderId: provider.provider.id, title: "Payment confirmed" },
    });
    assert.equal(providerNotification, null);
    const clientNotification = await db.Notification.findOne({
      where: { userId: client.user.id, title: "Payment confirmed" },
    });
    assert.ok(clientNotification);
    assert.equal(clientNotification.metadata.orderId, order.id);
    assert.equal(emailStub.callCount, 1);
    assert.equal(emailStub.firstCall.args[1].to, client.user.email);
  });

  it("blocks provider reps from changing 2FA and payout details", async () => {
    const root = await createProvider({ email: "root-owner@portal-review.test" });
    const rep = await createProvider({
      email: "rep-owner@portal-review.test",
      role: "service_provider_rep",
    });
    // Point the rep at the same provider as the root.
    await rep.user.update({ email: "rep@portal-review.test" });
    await db.UserRole.update(
      { relatedId: root.provider.id },
      { where: { userId: rep.user.id } },
    );
    const repToken = tokenFor(rep.user, {
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: root.provider.id,
    });

    const setup = await request(app)
      .post("/api/settings/provider/2fa/setup")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(setup.status, 403);

    const payout = await request(app)
      .put("/api/settings/provider")
      .set("Authorization", `Bearer ${repToken}`)
      .send({ payoutMethod: { iban: "DE89370400440532013000" } });
    assert.equal(payout.status, 403);
  });
});

describe("Portal review: verification and profile fixes", () => {
  it("allows resubmitting a rejected identity and blocks duplicates while active", async () => {
    const provider = await createProvider();
    const uploadStub = sinon.stub(AssetService, "uploadAsset").resolves({});
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "rejected",
      adminNote: "Blurry document",
    });

    const submit = () =>
      request(app)
        .post("/api/verification-requests/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field("type", "identity")
        .attach("verificationDocument", Buffer.from("doc"), "id.pdf");

    const first = await submit();
    assert.equal(first.status, 201, JSON.stringify(first.body));
    const second = await submit();
    assert.equal(second.status, 409);
    assert.ok(uploadStub.called);
  });

  it("replaces a legacy adminRequest category without a credential key", async () => {
    const provider = await createProvider();
    sinon.stub(AssetService, "uploadAsset").resolves({});
    const subcategory = await firstSubcategory();
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: subcategory.categoryId,
      credentialKey: null,
      status: "adminRequest",
      adminNote: "Please choose a credential",
    });

    const res = await request(app)
      .put("/api/verification-requests/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field("type", "category")
      .field("relatedId", hashIdUtil.hashIdEncode(subcategory.categoryId))
      .field("credentialKey", "coaching_credentials")
      .attach("verificationDocument", Buffer.from("doc"), "credential.pdf");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const stored = await db.VerificationRequest.findOne({
      where: { serviceProviderId: provider.provider.id, type: "category" },
    });
    assert.equal(stored.status, "pending");
    assert.equal(stored.credentialKey, "coaching_credentials");
    assert.equal(stored.adminNote, null);
  });

  it("clears optional provider profile fields and hides contact data publicly", async () => {
    const provider = await createProvider({ email: "profile-clear@portal-review.test" });
    await provider.provider.update({ city: "Berlin", about: "A long enough bio for testing." });

    const invalid = await request(app)
      .put("/api/serviceProvider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ phoneNumber: "abc" });
    assert.equal(invalid.status, 422);

    const cleared = await request(app)
      .put("/api/serviceProvider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ city: "", about: "" });
    assert.equal(cleared.status, 200, JSON.stringify(cleared.body));
    await provider.provider.reload();
    assert.equal(provider.provider.city, null);
    assert.equal(provider.provider.about, null);

    const publicProfile = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}`,
    );
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.body.email, undefined);
    assert.equal(publicProfile.body.phoneNumber, undefined);
  });

  it("returns profile contact fields and keeps legal name off the public provider endpoint", async () => {
    const provider = await createProvider({
      email: "legal-privacy@portal-review.test",
    });
    await provider.provider.update({ legalName: "Private Legal GmbH" });
    const client = await createClient({ email: "profile-fields@portal-review.test" });
    await db.UserProfile.create({
      userId: client.user.id,
      phoneNumber: "+49 30 7654321",
      nationality: "India",
      countryOfResidence: "India",
      city: "Berlin",
    });

    const ownProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(ownProfile.status, 200);
    assert.equal(ownProfile.body.phoneNumber, "+49 30 7654321");
    assert.equal(ownProfile.body.nationality, "India");
    assert.equal(ownProfile.body.countryOfResidence, "India");
    assert.equal(ownProfile.body.city, "Berlin");

    const publicProfile = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}`,
    );
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.body.email, undefined);
    assert.equal(publicProfile.body.phoneNumber, undefined);
    assert.equal(publicProfile.body.legalName, undefined);

    const privateProfile = await request(app)
      .get("/api/serviceProvider/me/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(privateProfile.status, 200);
    assert.equal(privateProfile.body.legalName, "Private Legal GmbH");
  });

  it("resolves provider verification category labels and tolerates stale ids", async () => {
    const provider = await createProvider({
      email: "category-labels@portal-review.test",
    });
    const subcategory = await firstSubcategory();
    const category = await db.Category.findByPk(subcategory.categoryId);
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: subcategory.categoryId,
      status: "approved",
    });
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: 999999,
      status: "approved",
    });

    const res = await request(app)
      .get("/api/verification-requests/provider/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 2);
    const validRow = res.body.data.find(
      (row) =>
        row.relatedId === hashIdUtil.hashIdEncode(subcategory.categoryId),
    );
    const staleRow = res.body.data.find(
      (row) => row.relatedId === hashIdUtil.hashIdEncode(999999),
    );
    assert.ok(validRow);
    assert.ok(validRow.categoryLabel);
    assert.ok(
      [category.label, category.title].includes(validRow.categoryLabel),
    );
    assert.ok(staleRow);
    assert.equal(staleRow.categoryLabel, null);
  });

  it("allows a legacy weak current password and enforces the policy on the new one", async () => {
    const client = await createClient({
      email: "legacy-password@portal-review.test",
    });
    await client.user.update({
      password: bcryptUtil.hashPassword("weakpass"),
    });

    const mismatch = await request(app)
      .put("/api/auth/changePassword")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ password: "wrongpass", newPassword: "NewPass@2026" });
    assert.equal(mismatch.status, 401);

    const weakNew = await request(app)
      .put("/api/auth/changePassword")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ password: "weakpass", newPassword: "weak" });
    assert.equal(weakNew.status, 422);

    const changed = await request(app)
      .put("/api/auth/changePassword")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ password: "weakpass", newPassword: "NewPass@2026" });
    assert.equal(changed.status, 200, JSON.stringify(changed.body));
    await client.user.reload();
    assert.equal(
      bcryptUtil.hashCompare("NewPass@2026", client.user.password),
      true,
    );
  });

  it("lets provider reps create and archive timelines", async () => {
    const root = await createProvider({ email: "timeline-root@portal-review.test" });
    const rep = await createProvider({
      email: "timeline-rep@portal-review.test",
      role: "service_provider_rep",
    });
    await db.UserRole.update(
      { relatedId: root.provider.id },
      { where: { userId: rep.user.id } },
    );
    const repToken = tokenFor(rep.user, {
      role: "service_provider_rep",
      relatedType: "ServiceProvider",
      relatedId: root.provider.id,
    });
    const subcategory = await firstSubcategory();
    const service = await db.Service.create({
      title: "Timeline Rep Course",
      description: "A course used to test representative timeline access.",
      userId: root.user.id,
      serviceProviderId: root.provider.id,
      type: "timeline",
      subcategoryId: subcategory.id,
      status: "approved",
    });
    const day = 24 * 60 * 60 * 1000;
    const created = await request(app)
      .post("/api/service/timeline/provider/createNewTimeline")
      .set("Authorization", `Bearer ${repToken}`)
      .send({
        serviceId: hashIdUtil.hashIdEncode(service.id),
        label: "Rep cohort",
        price: 30,
        maxParticipants: 5,
        deadlineDate: new Date(Date.now() + day).toISOString(),
        startDate: new Date(Date.now() + 2 * day).toISOString(),
        endDate: new Date(Date.now() + 20 * day).toISOString(),
      });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const timeline = await db.Timeline.findOne({ where: { serviceId: service.id } });
    assert.ok(timeline);

    const archived = await request(app)
      .put(
        `/api/service/timeline/provider/archiveTimeline/${hashIdUtil.hashIdEncode(
          timeline.id,
        )}`,
      )
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(archived.status, 200);
  });
});

describe("Portal review: client workflows", () => {
  it("searches client orders on the server by title and hashed id", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const other = await createClient({ email: "other-client@portal-review.test" });
    const first = await seedService(provider, { title: "Anmeldung Express" });
    const second = await seedService(provider, { title: "Visa Consultation" });
    const { order: target } = await seedOrder({
      provider,
      client,
      service: first.service,
      variant: first.variant,
    });
    await seedOrder({
      provider,
      client,
      service: second.service,
      variant: second.variant,
    });
    await seedOrder({
      provider,
      client: other,
      service: first.service,
      variant: first.variant,
    });

    const byTitle = await request(app)
      .get("/api/order/client/getAll")
      .query({ search: "anmeldung" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(byTitle.status, 200);
    assert.equal(byTitle.body.data.length, 1);
    assert.equal(byTitle.body.data[0].orderId, hashIdUtil.hashIdEncode(target.id));

    const byId = await request(app)
      .get("/api/order/client/getAll")
      .query({ search: hashIdUtil.hashIdEncode(target.id) })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(byId.status, 200);
    assert.equal(byId.body.data.length, 1);
  });

  it("filters cancelled disputes by resolution and returns resolution data", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { order } = await seedOrder({ provider, client });

    const opened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: hashIdUtil.hashIdEncode(order.id),
        reason: "poor_quality",
        description: "The work did not match the description.",
      });
    assert.equal(opened.status, 201);
    const dispute = await db.Dispute.findOne({ where: { orderId: order.id } });
    const cancelled = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(dispute.id)}/cancel`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(cancelled.status, 200);

    const list = await request(app)
      .get("/api/dispute")
      .query({ status: "cancelled" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].status, "resolved");
    assert.equal(list.body.data[0].resolution, "cancelled");
    assert.ok(list.body.data[0].updatedAt);
  });

  it("refunds the card and credit portions correctly on decline", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const service = await db.Service.create({
      title: "Split Payment Service",
      description: "A service used to test split refunds.",
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "oneTime",
      subcategoryId: subcategory.id,
      status: "approved",
    });
    const variant = await db.Variant.create({
      serviceId: service.id,
      price: 25,
      deliveryTime: 3,
      label: "Standard",
    });
    const order = await db.Order.create({
      status: "pending_acceptance",
      userId: client.user.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      amount: 2500,
      currency: "eur",
      stripePaymentIntentId: "pi_3SplitPaymentReview",
      acceptanceDeadline: new Date(Date.now() + 60 * 60 * 1000),
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: order.id,
      kind: "credit",
      amount: 15,
      description: "Test credit",
      reference: `test:split:credit:${client.user.id}`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: order.id,
      kind: "order_payment",
      amount: -10,
      reference: `order:${order.id}:payment`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: order.id,
      kind: "credit_applied",
      amount: -15,
      reference: `order:${order.id}:credit-applied`,
    });
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_split_1", status: "succeeded" });

    const decline = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}/decline`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Not available" });
    assert.equal(decline.status, 200);
    assert.equal(refundStub.calledOnce, true);
    assert.equal(refundStub.firstCall.args[0].amount, 1000);

    const cardRefund = await db.LedgerEntry.findOne({
      where: { orderId: order.id, kind: "refund_card" },
    });
    const creditRefund = await db.LedgerEntry.findOne({
      where: { orderId: order.id, kind: "refund", reference: `order:${order.id}:refund-credit` },
    });
    assert.equal(Number(cardRefund.amount), 10);
    assert.equal(Number(creditRefund.amount), 15);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 15);
  });

  it("serves reviews publicly and rejects duplicate reviews", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, order } = await seedOrder({
      provider,
      client,
      status: "completed",
    });
    assert.ok(order);

    const created = await request(app)
      .post("/api/review")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(service.id),
        rating: 5,
        body: "Excellent support from start to finish.",
      });
    assert.equal(created.status, 201);

    const duplicate = await request(app)
      .post("/api/review")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(service.id),
        rating: 4,
        body: "Trying to review twice.",
      });
    assert.equal(duplicate.status, 409);

    const publicList = await request(app).get(
      `/api/review/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.length, 1);
    assert.equal(publicList.body[0].body, "Excellent support from start to finish.");
  });

  it("does not leak registrant details on duplicate event registration", async () => {
    const admin = await createAdmin();
    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "PII check session",
        description:
          "A session used to verify duplicate registrations do not reveal stored attendee details to other callers.",
        eventDate: "2027-04-10",
        startTime: "18:00",
        registrationDeadline: "2027-04-08",
        eventLink: "https://meet.google.com/pii-check",
        capacity: 5,
      });
    assert.equal(created.status, 201);
    const payload = {
      name: "Private Person",
      profession: "Engineer",
      email: "private@example.com",
    };
    const first = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send(payload);
    assert.equal(first.status, 201);
    const repeat = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send(payload);
    assert.equal(repeat.status, 201);
    assert.deepEqual(repeat.body, first.body);
    assert.equal(repeat.body.alreadyRegistered, undefined);
    assert.equal(repeat.body.registration, undefined);
  });

  it("answers 404 for the removed client invite endpoints", async () => {
    const provider = await createProvider();
    // The retired /api/clients router was unmounted (ADR 0014), so the old
    // invite endpoints no longer exist at all.
    const invites = await request(app)
      .post("/api/clients/provider/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ emails: ["invited-ok@portal-review.test"] });
    assert.equal(invites.status, 404);
    const accept = await request(app)
      .post("/api/clients/accept")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code: "anything" });
    assert.equal(accept.status, 404);
  });
});

describe("Portal review: provider list pagination and counts", () => {
  it("paginates provider lists with totals and status counts", async () => {
    const provider = await createProvider({ email: "page-provider@portal-review.test" });
    const client = await createClient({ email: "page-client@portal-review.test" });

    /* Services: two statuses, page size one, title search and status filters */
    const approvedService = await seedService(provider, {
      title: "Approved Relocation",
    });
    const draftService = await seedService(provider, {
      title: "Draft Visa",
    });
    await draftService.service.update({ status: "draft" });

    const services = await request(app)
      .get("/api/service/provider/services")
      .query({ page: 1, limit: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(services.status, 200);
    assert.equal(services.body.data.length, 1);
    assert.equal(services.body.total, 2);
    assert.equal(services.body.totalPages, 2);
    assert.deepEqual(services.body.counts, {
      all: 2,
      approved: 1,
      paused: 0,
      draft: 1,
      pending: 0,
      rejected: 0,
      archived: 0,
    });

    const draftList = await request(app)
      .get("/api/service/provider/services")
      .query({ status: "draft", limit: 10 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(draftList.status, 200);
    assert.equal(draftList.body.data.length, 1);
    assert.equal(
      draftList.body.data[0].id,
      hashIdUtil.hashIdEncode(draftService.service.id),
    );

    const searchList = await request(app)
      .get("/api/service/provider/services")
      .query({ title: "visa", limit: 10 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(searchList.status, 200);
    assert.equal(searchList.body.data.length, 1);
    assert.equal(
      searchList.body.data[0].id,
      hashIdUtil.hashIdEncode(draftService.service.id),
    );
    assert.equal(searchList.body.counts.all, 1);
    assert.ok(approvedService.service.id);

    /* Team invites: pagination, status filter and global stats */
    const sent = [];
    for (const email of [
      "invite-one@portal-review.test",
      "invite-two@portal-review.test",
      "invite-three@portal-review.test",
    ]) {
      const res = await request(app)
        .post("/api/team/invites")
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ email, accessLevel: "operations" });
      assert.equal(res.status, 201);
      sent.push(res.body.data);
    }
    const revoked = await request(app)
      .delete(`/api/team/invites/${sent[0].id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(revoked.status, 200);

    const team = await request(app)
      .get("/api/team")
      .query({ status: "all", page: 1, limit: 2 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(team.status, 200);
    assert.equal(team.body.invites.length, 2);
    assert.equal(team.body.meta.total, 3);
    assert.equal(team.body.meta.totalPages, 2);
    assert.equal(team.body.stats.pendingInvites, 2);

    const pendingInvites = await request(app)
      .get("/api/team")
      .query({ status: "pending", page: 1, limit: 20 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(pendingInvites.status, 200);
    assert.equal(pendingInvites.body.invites.length, 2);
    assert.ok(
      pendingInvites.body.invites.every((invite) => invite.status === "pending"),
    );

    /* Disputes: status filter, counts and pagination */
    const orderA = await seedOrder({
      provider,
      client,
      service: approvedService.service,
      variant: approvedService.variant,
    });
    const orderB = await seedOrder({
      provider,
      client,
      service: approvedService.service,
      variant: approvedService.variant,
    });
    const openDispute = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: hashIdUtil.hashIdEncode(orderA.order.id),
        reason: "poor_quality",
        description: "The delivered work did not match the service description.",
      });
    const cancelledDispute = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: hashIdUtil.hashIdEncode(orderB.order.id),
        reason: "not_delivered",
        description: "The service was never delivered after the agreed date.",
      });
    assert.equal(openDispute.status, 201);
    assert.equal(cancelledDispute.status, 201);
    const cancelRow = await db.Dispute.findOne({ where: { orderId: orderB.order.id } });
    const cancelRes = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(cancelRow.id)}/cancel`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(cancelRes.status, 200);

    const disputes = await request(app)
      .get("/api/dispute")
      .query({ page: 1, limit: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(disputes.status, 200);
    assert.equal(disputes.body.data.length, 1);
    assert.equal(disputes.body.meta.total, 2);
    assert.equal(disputes.body.meta.totalPages, 2);
    assert.equal(disputes.body.meta.counts.all, 2);
    assert.equal(disputes.body.meta.counts.open, 1);
    assert.equal(disputes.body.meta.counts.resolved, 1);
    assert.equal(disputes.body.meta.counts.cancelled, 1);

    const openList = await request(app)
      .get("/api/dispute")
      .query({ status: "open", limit: 20 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(openList.status, 200);
    assert.equal(openList.body.data.length, 1);
    assert.equal(openList.body.data[0].status, "open");

    /* Events: status counts, past filter and pagination */
    const eventDescription =
      "A detailed session description that is long enough to satisfy the event validator for provider events in tests.";
    const activeEvent = await db.ProviderEvent.create({
      serviceProviderId: provider.provider.id,
      createdByUserId: provider.user.id,
      title: "Future Provider Session",
      description: eventDescription,
      eventDate: "2027-05-20",
      startTime: "18:00",
      timezone: "Europe/Berlin",
      registrationDeadline: "2027-05-18",
      eventLink: "https://meet.example.com/future-session",
      capacity: 20,
      isRecorded: true,
      status: "active",
    });
    const pastEvent = await db.ProviderEvent.create({
      serviceProviderId: provider.provider.id,
      createdByUserId: provider.user.id,
      title: "Past Provider Session",
      description: eventDescription,
      eventDate: "2020-05-20",
      startTime: "18:00",
      timezone: "Europe/Berlin",
      registrationDeadline: "2020-05-18",
      eventLink: "https://meet.example.com/past-session",
      capacity: 20,
      isRecorded: true,
      status: "completed",
    });

    const events = await request(app)
      .get("/api/events/provider/mine")
      .query({ page: 1, limit: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(events.status, 200);
    assert.equal(events.body.data.length, 1);
    assert.equal(events.body.meta.total, 2);
    assert.equal(events.body.meta.totalPages, 2);
    assert.equal(events.body.meta.counts.all, 2);
    assert.equal(events.body.meta.counts.active, 1);
    assert.equal(events.body.meta.counts.completed, 1);

    const pastEvents = await request(app)
      .get("/api/events/provider/mine")
      .query({ past: "true", page: 1, limit: 20 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(pastEvents.status, 200);
    assert.equal(pastEvents.body.data.length, 1);
    assert.equal(
      pastEvents.body.data[0].id,
      hashIdUtil.hashIdEncode(pastEvent.id),
    );
    assert.ok(activeEvent.id);

    /* Withdrawals: paginated response keeps the data array and adds meta */
    await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 100,
      destination: "Test Bank · ••••1111",
      reference: "WD-PAGE-1",
      status: "requested",
    });
    await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 50,
      destination: "Test Bank · ••••1111",
      reference: "WD-PAGE-2",
      status: "paid",
    });
    const withdrawals = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .query({ page: 1, limit: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(withdrawals.status, 200);
    assert.equal(withdrawals.body.data.length, 1);
    assert.equal(withdrawals.body.meta.total, 2);
    assert.equal(withdrawals.body.meta.totalPages, 2);
  });
});
