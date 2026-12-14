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
import ledgerService from "../../src/services/ledger.service.js";
import badgeService from "../../src/services/badge.service.js";
import AssetService from "../../src/services/assts.services.js";
import { backfillServiceImages } from "../../src/database/seeds/backfillServiceImages.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import handleVerificationStatusUpdated from "../../src/jobs/processors/notification.handlers/verification/verification.statusUpdated.js";
import { NOTIFICATION_EVENTS } from "../../src/configs/constants.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "E2E Provider",
    about: "A provider used by the end to end tests.",
    description: "A provider used by the end to end tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });

  const user = await db.User.create(
    {
      firstName: "Erin",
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

async function createClient({ email = "client@e2e.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Carla",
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

async function createAdmin({
  email = "admin@e2e.test",
  role = "admin",
} = {}) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(ADMIN_PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  // super_admin bypasses permission checks, and its template is not required
  // for this test; the admin role needs its permissions initialised.
  if (role !== "super_admin") {
    await permissionServices.initPermissions(user.id, roleTemplates[role]);
  }
  return { user, token: tokenFor(user, { role }) };
}

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({
    order: [["id", "ASC"]],
  });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

/* Providers can only list in categories approved by the verification centre.
 * Tests grant that approval explicitly before creating a service. */
async function approveCategory(provider, subcategory) {
  const where = {
    serviceProviderId: provider.provider.id,
    type: "category",
    relatedId: subcategory.categoryId,
  };
  const existing = await db.VerificationRequest.findOne({ where });
  if (existing) {
    await existing.update({ status: "approved" });
    return existing;
  }
  return db.VerificationRequest.create({
    ...where,
    userId: provider.user.id,
    status: "approved",
  });
}

async function createServiceViaApi({ provider, subcategory, overrides = {} }) {
  await approveCategory(provider, subcategory);
  return await request(app)
    .post("/api/service/provider")
    .set("Authorization", `Bearer ${provider.token}`)
    .send({
      title: "E2E Relocation Package",
      description: "A complete end to end relocation support package.",
      type: "oneTime",
      subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
      status: "review",
      variants: [
        { label: "Basic", price: 25, deliveryTime: 3 },
        { label: "Premium", price: 50, deliveryTime: 1 },
      ],
      ...overrides,
    });
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: auth", () => {
  it("logs in a verified user", async () => {
    const client = await createClient();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });

    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    assert.equal(res.body.user.email, client.user.email);
  });
});

describe("E2E: service provider creation (admin)", () => {
  it("creates a provider, exposes it by id and lets its root account log in", async () => {
    const admin = await createAdmin();
    const email = "new.provider@e2e.test";

    const createRes = await request(app)
      .post("/api/serviceProvider")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "New E2E Company",
        about: "Short tagline",
        description: "A newly created provider profile.",
        email,
        phone_number: "+4915112345678",
        password: PROVIDER_PASSWORD,
      });

    assert.equal(createRes.status, 201);
    assert.ok(createRes.body.serviceProvider.id);
    assert.equal(createRes.body.serviceProvider.name, "New E2E Company");

    const getRes = await request(app).get(
      `/api/serviceProvider/${createRes.body.serviceProvider.id}`,
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.name, "New E2E Company");
    assert.ok(Array.isArray(getRes.body.services));

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email, password: PROVIDER_PASSWORD });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.accessToken);
    assert.equal(loginRes.body.user.role, "service_provider_root");
  });
});

describe("E2E: create and publish a service", () => {
  it("creates a one-time service with variants linked to the service", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();

    const res = await createServiceViaApi({
      provider,
      subcategory,
    });

    assert.equal(res.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    assert.ok(serviceId);

    const service = await db.Service.findByPk(serviceId);
    assert.ok(service);
    assert.equal(service.serviceProviderId, provider.provider.id);
    assert.equal(service.status, "pending");

    const variants = await db.Variant.findAll({ where: { serviceId } });
    assert.equal(variants.length, 2);
    for (const variant of variants) {
      assert.equal(variant.serviceId, serviceId);
      assert.equal(Number.isInteger(variant.serviceId), true);
    }
  });

  it("stores the individual session calendar, meeting link and total hours", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    const sessions = [
      { date: "2027-03-04", start: "09:00", end: "10:30" },
      { date: "2027-03-11", start: "14:00", end: "16:00" },
    ];

    const res = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        sessions,
        meetingLink: "https://meet.example.com/relocation-room",
      },
    });

    assert.equal(res.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    const service = await db.Service.findByPk(serviceId);
    assert.deepEqual(service.sessions, sessions);
    assert.equal(
      service.meetingLink,
      "https://meet.example.com/relocation-room",
    );

    const profile = await request(app)
      .get(`/api/service/provider/services/${res.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(profile.status, 200);
    assert.deepEqual(profile.body.sessions, sessions);
    assert.equal(profile.body.sessionCount, 2);
    assert.equal(profile.body.totalHours, 3.5);
    assert.equal(
      profile.body.meetingLink,
      "https://meet.example.com/relocation-room",
    );
  });

  it("rejects a session that ends before it starts", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();

    const res = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        sessions: [{ date: "2027-03-04", start: "10:00", end: "09:00" }],
      },
    });

    assert.equal(res.status, 422);
  });

  it("rejects two sessions on the same day", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();

    const res = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        sessions: [
          { date: "2027-03-04", start: "09:00", end: "10:00" },
          { date: "2027-03-04", start: "11:00", end: "12:00" },
        ],
      },
    });

    assert.equal(res.status, 422);
    const error = res.body?.message?.errors?.[0];
    assert.match(error?.msg ?? "", /only one session/i);
  });

  it("rejects a meeting link without an http(s) protocol", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();

    const res = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        sessions: [{ date: "2027-03-04", start: "09:00", end: "10:00" }],
        meetingLink: "meet.example.com/room",
      },
    });

    assert.equal(res.status, 422);
  });

  it("creates a timeline service and links timelines to the service", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        title: "E2E German Course",
        description: "A timeline based German language course.",
        type: "timeline",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        status: "review",
        timelines: [
          {
            label: "Spring intake",
            price: 99,
            maxParticipants: 12,
            deadlineDate: new Date(now + day).toISOString(),
            startDate: new Date(now + 2 * day).toISOString(),
            endDate: new Date(now + 30 * day).toISOString(),
          },
        ],
      });

    assert.equal(res.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    const timelines = await db.Timeline.findAll({ where: { serviceId } });
    assert.equal(timelines.length, 1);
    assert.equal(timelines[0].serviceId, serviceId);
    assert.equal(Number.isInteger(timelines[0].serviceId), true);
  });

  it("lets the owning provider read and answer timeline comments", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        title: "E2E Timeline Conversation",
        description: "A timeline service used to test provider replies.",
        type: "timeline",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        timelines: [
          {
            label: "Spring intake",
            price: 99,
            maxParticipants: 12,
            deadlineDate: new Date(now + day).toISOString(),
            startDate: new Date(now + 2 * day).toISOString(),
            endDate: new Date(now + 30 * day).toISOString(),
          },
        ],
      });

    assert.equal(created.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update({ status: "approved" }, { where: { id: serviceId } });
    const timeline = await db.Timeline.findOne({ where: { serviceId } });
    assert.ok(timeline);

    const post = await db.Post.create({
      timelineId: timeline.id,
      description: "Welcome to the sprint. Read the checklist.",
      isPinned: true,
    });

    const order = await db.Order.create({
      status: "active",
      userId: client.user.id,
      relatedId: timeline.id,
      relatedType: "timeline",
      serviceId,
      serviceProviderId: provider.provider.id,
      stripePaymentIntentId: `pi_test_${Date.now()}`,
      amount: 9900,
      currency: "eur",
    });

    const timelineHash = hashIdUtil.hashIdEncode(timeline.id);
    const postHash = hashIdUtil.hashIdEncode(post.id);

    const providerView = await request(app)
      .get(`/api/service/timeline/provider/view/${timelineHash}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(providerView.status, 200);
    assert.equal(providerView.body.success, true);
    assert.equal(providerView.body.posts.serviceId, created.body.data.id);
    assert.equal(providerView.body.posts.label, "Spring intake");
    assert.equal(providerView.body.posts.posts.length, 1);
    assert.ok(providerView.body.posts.posts[0].createdAt);
    assert.equal(providerView.body.posts.posts[0].isPinned, true);

    const providerReply = await request(app)
      .post("/api/post/comment")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ postId: postHash, commentBody: "Bring your transcript." });

    assert.equal(providerReply.status, 201);
    assert.equal(providerReply.body.commentBody, "Bring your transcript.");
    assert.equal(providerReply.body.user.email, provider.user.email);

    const providerThread = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(providerThread.status, 200);
    assert.equal(providerThread.body.length, 1);
    assert.equal(providerThread.body[0].commentBody, "Bring your transcript.");

    const clientReply = await request(app)
      .post("/api/post/comment")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        postId: postHash,
        commentBody: "Thanks, I will.",
        commentId: providerReply.body.id,
      });

    assert.equal(clientReply.status, 201);
    assert.equal(clientReply.body.parentId, providerReply.body.id);

    const members = await request(app)
      .get(
        `/api/order/serviceProvider/getAll?serviceId=${created.body.data.id}&relatedId=${timelineHash}&limit=100`,
      )
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(members.status, 200);
    assert.equal(members.body.meta.total, 1);
    assert.equal(members.body.data[0].orderId, hashIdUtil.hashIdEncode(order.id));

    const otherProvider = await createProvider({ email: "other@e2e.test" });
    const otherThread = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);

    assert.equal(otherThread.status, 403);
  });

  it("shows archived timelines only in the provider service console", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        title: "E2E Archived Timeline",
        description: "A timeline service used to test previous cohorts.",
        type: "timeline",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        timelines: [
          {
            label: "Old intake",
            price: 99,
            maxParticipants: 12,
            deadlineDate: new Date(now + day).toISOString(),
            startDate: new Date(now + 2 * day).toISOString(),
            endDate: new Date(now + 30 * day).toISOString(),
          },
        ],
      });

    assert.equal(created.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update({ status: "approved" }, { where: { id: serviceId } });
    const timeline = await db.Timeline.findOne({ where: { serviceId } });
    await timeline.update({ isArchived: true });

    const providerView = await request(app)
      .get(`/api/service/provider/services/${created.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(providerView.status, 200);
    assert.equal(providerView.body.timelines.length, 1);
    assert.equal(providerView.body.timelines[0].isArchived, true);

    const publicView = await request(app).get(
      `/api/service/${created.body.data.id}`,
    );

    assert.equal(publicView.status, 200);
    assert.equal(publicView.body.timelines.length, 0);
  });

  it("returns provider services instead of treating 'provider' as a service id", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await createServiceViaApi({ provider, subcategory });

    const res = await request(app)
      .get("/api/service/provider/services")
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].title, "E2E Relocation Package");
  });

  it("backfills a cover image for services without uploaded assets", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    const created = await createServiceViaApi({
      provider,
      subcategory,
    });
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update(
      { status: "approved" },
      { where: { id: serviceId } },
    );

    const result = await backfillServiceImages();
    assert.ok(result.created >= 1);

    const list = await request(app).get("/api/service");
    const service = list.body.data.find((item) => item.title === "E2E Relocation Package");
    assert.match(service.image, /^https:\/\//);

    const profile = await request(app).get(`/api/service/${created.body.data.id}`);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.assets.length, 1);
    assert.equal(profile.body.assets[0].url, service.image);
  });

  it("lets an admin approve it and serves the public profile", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const subcategory = await firstSubcategory();

    const created = await createServiceViaApi({
      provider,
      subcategory,
    });
    const serviceId = created.body.data.id;

    const approve = await request(app)
      .put(`/api/service/admin/services/status/${serviceId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });
    assert.equal(approve.status, 200);

    const adminList = await request(app)
      .get("/api/service/admin/services")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.total, 1);

    const profile = await request(app).get(`/api/service/${serviceId}`);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.title, "E2E Relocation Package");
    assert.equal(profile.body.variants.length, 2);

    const client = await createClient();
    const clientList = await request(app)
      .get("/api/service/client/services")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientList.status, 200);
    assert.ok(Array.isArray(clientList.body));
  });
});

describe("E2E: buying a service", () => {
  async function approvedService(provider, subcategory, price = 25) {
    const created = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        variants: [{ label: "Basic", price, deliveryTime: 3 }],
      },
    });
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update(
      { status: "approved" },
      { where: { id: serviceId } },
    );
    const variant = await db.Variant.findOne({ where: { serviceId } });
    return { serviceId, variant };
  }

  it("completes a free order end to end (persists the order)", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    // make it a free service for the no-stripe path
    await variant.update({ price: 0 });

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);

    assert.equal(pay.status, 200);
    assert.equal(pay.body.success, true);

    const order = await db.Order.findOne({ where: { serviceId } });
    assert.ok(order, "the free order must be committed");
    assert.equal(order.userId, client.user.id);
    assert.equal(order.status, "pending_acceptance");
    assert.ok(order.acceptanceDeadline, "the acceptance window must be set");
    assert.equal(order.relatedType, "oneTime");

    const orders = await request(app)
      .get("/api/order/client/getAll")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(orders.status, 200);
    assert.equal(orders.body.data.length, 1);

    const bought = await request(app)
      .get(
        `/api/order/client/checkIfBought/${hashIdUtil.hashIdEncode(serviceId)}`,
      )
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(bought.status, 200);
    assert.deepEqual(bought.body, [hashIdUtil.hashIdEncode(variant.id)]);

    const clientServices = await request(app)
      .get("/api/service/client/services")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientServices.status, 200);
    assert.equal(clientServices.body.length, 1);
    assert.equal(clientServices.body[0].id, hashIdUtil.hashIdEncode(serviceId));
    assert.equal(clientServices.body[0].timelines.length, 1);
    assert.equal(
      clientServices.body[0].timelines[0].orderId,
      hashIdUtil.hashIdEncode(order.id),
    );
  });

  it("lets the provider list and close the order", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    await variant.update({ price: 0 });

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pay.status, 200);

    const providerOrders = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerOrders.status, 200);
    assert.equal(providerOrders.body.data.length, 1);

    const order = await db.Order.findOne({ where: { serviceId } });
    const accept = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}/accept`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(accept.status, 200);
    await order.reload();
    assert.equal(order.status, "active");

    const close = await request(app)
      .post(`/api/order/serviceProvider/close/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(close.status, 200);
    assert.equal(close.body.success, true);
    await order.reload();
    assert.equal(order.status, "pending_completion");

    const finance = await request(app)
      .get("/api/dashboard/provider/finance")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(finance.status, 200);
  });

  it("exposes enrollment metrics and filters provider orders by service", async () => {
    const provider = await createProvider({ email: "metrics@e2e.test" });
    const otherProvider = await createProvider({
      email: "other-metrics@e2e.test",
    });
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    await variant.update({ price: 0 });

    await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`)
      .expect(200);

    // Older dev/test fixtures store euros behind a pi_dev_/pi_test_ intent;
    // the provider feed must normalise them to EUR like real Stripe cents.
    await db.Order.create({
      userId: client.user.id,
      serviceId,
      serviceProviderId: provider.provider.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      amount: 129,
      currency: "eur",
      status: "active",
      stripePaymentIntentId: "pi_dev_metrics_e2e",
    });

    const encodedServiceId = hashIdUtil.hashIdEncode(serviceId);
    const profile = await request(app)
      .get(`/api/service/provider/services/${encodedServiceId}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.status, "approved");
    assert.equal(profile.body.isPaused, false);
    assert.equal(profile.body.purchaseCount, 2);
    assert.equal(profile.body.activeStudents, 1);
    assert.equal(profile.body.completedCount, 0);
    assert.equal(profile.body.revenue, 129);
    assert.equal(profile.body.variants[0].participantCount, 2);

    const filtered = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ serviceId: encodedServiceId })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 2);
    const legacy = filtered.body.data.find(
      (order) => Number(order.amount) === 129,
    );
    assert.ok(legacy, "the legacy euro amount must be returned as 129 EUR");

    const other = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ serviceId: encodedServiceId })
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(other.status, 200);
    assert.equal(other.body.data.length, 0);

    const foreignProfile = await request(app)
      .get(`/api/service/provider/services/${encodedServiceId}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(foreignProfile.status, 404);

    const publicProfile = await request(app).get(
      `/api/service/${encodedServiceId}`,
    );
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.body.revenue, undefined);
    assert.equal(publicProfile.body.completedCount, undefined);
    assert.equal(publicProfile.body.variants[0].participantCount, undefined);

    await db.Order.create({
      userId: client.user.id,
      serviceId,
      serviceProviderId: provider.provider.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      amount: 999,
      currency: "eur",
      status: "refunded",
      stripePaymentIntentId: "pi_refunded_metrics_e2e",
    });
    const afterRefund = await request(app)
      .get(`/api/service/provider/services/${encodedServiceId}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(afterRefund.status, 200);
    assert.equal(afterRefund.body.purchaseCount, 2);
    assert.equal(afterRefund.body.revenue, 129);
  });

  it("creates a Stripe payment intent for a paid service", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      50,
    );

    const stub = sinon
      .stub(stripeUtils, "createPaymentIntent")
      .resolves({ client_secret: "pi_secret_e2e" });

    try {
      const pay = await request(app)
        .get("/api/order/pay")
        .query({
          serviceId: hashIdUtil.hashIdEncode(serviceId),
          optionId: hashIdUtil.hashIdEncode(variant.id),
          type: "oneTime",
        })
        .set("Authorization", `Bearer ${client.token}`);

      assert.equal(pay.status, 200);
      assert.equal(pay.body.success, true);
      assert.equal(pay.body.message.clientSecret, "pi_secret_e2e");
      assert.equal(stub.calledOnce, true);
      assert.equal(stub.firstCall.args[0].amount, 50);
      assert.equal(
        stub.firstCall.args[0].metadata.relatedType,
        "oneTime",
      );
    } finally {
      stub.restore();
    }
  });

  it("opens a dispute through POST /api/dispute", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    await variant.update({ price: 0 });

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pay.status, 200);

    const order = await db.Order.findOne({ where: { serviceId } });
    await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}/accept`)
      .set("Authorization", `Bearer ${provider.token}`)
      .expect(200);
    const dispute = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: hashIdUtil.hashIdEncode(order.id),
        reason: "Service not delivered",
        description: "The provider did not deliver the agreed service.",
      });

    assert.equal(dispute.status, 201);
    assert.equal(dispute.body.success, true);

    const stored = await db.Dispute.findOne({ where: { orderId: order.id } });
    assert.ok(stored);
    assert.equal(stored.status, "open");
  });

  it("declines an unaccepted order and records the refund as client credit", async () => {
    const provider = await createProvider({ email: "decline@e2e.test" });
    const client = await createClient({ email: "decline-client@e2e.test" });
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );

    const order = await db.Order.create({
      status: "pending_acceptance",
      amount: 1000,
      userId: client.user.id,
      serviceId,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      stripePaymentIntentId: `pi_test_decline_${Date.now()}`,
      currency: "eur",
      acceptanceDeadline: new Date(Date.now() + 60 * 60 * 1000),
    });

    const decline = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(order.id)}/decline`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Outside my availability" });
    assert.equal(decline.status, 200);

    await order.reload();
    assert.equal(order.status, "cancelled");
    assert.equal(order.declineReason, "Outside my availability");

    const refund = await db.LedgerEntry.findOne({
      where: { orderId: order.id, kind: "refund" },
    });
    assert.ok(refund, "the decline must record a client refund entry");
    assert.equal(Number(refund.amount), 10);
  });

  it("refuses a second enrollment once a timeline is full", async () => {
    const provider = await createProvider({ email: "capacity@e2e.test" });
    const clientA = await createClient({ email: "capacity-a@e2e.test" });
    const clientB = await createClient({ email: "capacity-b@e2e.test" });
    const subcategory = await firstSubcategory();
    const service = await db.Service.create({
      title: "Full cohort",
      description: "A cohort that only has one seat for this test.",
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "timeline",
      subcategoryId: subcategory.id,
      status: "approved",
      deliveryMode: "online",
    });
    const timeline = await db.Timeline.create({
      serviceId: service.id,
      price: 0,
      label: "Cohort",
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      deadlineDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      maxParticipants: 1,
    });

    const first = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(service.id),
        optionId: hashIdUtil.hashIdEncode(timeline.id),
        type: "timeline",
      })
      .set("Authorization", `Bearer ${clientA.token}`);
    assert.equal(first.status, 200);

    const second = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(service.id),
        optionId: hashIdUtil.hashIdEncode(timeline.id),
        type: "timeline",
      })
      .set("Authorization", `Bearer ${clientB.token}`);
    assert.equal(second.status, 409);
  });

  it("uses account credit before charging the card", async () => {
    const provider = await createProvider({ email: "credit@e2e.test" });
    const client = await createClient({ email: "credit-client@e2e.test" });
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    await ledgerService.postEntry({
      userId: client.user.id,
      kind: "credit",
      amount: 25,
      description: "Test credit",
      reference: `test:credit:${client.user.id}`,
    });

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pay.status, 200);
    assert.equal(pay.body.message.success, true);

    const order = await db.Order.findOne({ where: { serviceId } });
    assert.ok(order);
    assert.equal(order.status, "pending_acceptance");
    assert.equal(Number(order.amount), 2500);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientTotalSpent(client.user.id), 25);
  });

  it("masks contact details in order chat messages", async () => {
    const provider = await createProvider({ email: "mask@e2e.test" });
    const client = await createClient({ email: "mask-client@e2e.test" });
    const subcategory = await firstSubcategory();
    const { serviceId, variant } = await approvedService(
      provider,
      subcategory,
      25,
    );
    const order = await db.Order.create({
      status: "active",
      amount: 2500,
      userId: client.user.id,
      serviceId,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      stripePaymentIntentId: `pi_test_mask_${Date.now()}`,
      currency: "eur",
    });

    const conversation = await request(app)
      .post(`/api/chat/conversations/order/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(conversation.status, 201);

    const sent = await request(app)
      .post(`/api/chat/conversations/${conversation.body.id}/messages`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ body: "Email me at jane.doe@example.com or call +49 170 1234567" });
    assert.equal(sent.status, 201);
    assert.match(sent.body.body, /\[email hidden\]/);
    assert.match(sent.body.body, /\[phone hidden\]/);
    assert.equal(sent.body.masked, true);
  });
});

describe("E2E: provider own profile", () => {
  it("returns the editable provider profile to the signed-in provider", async () => {
    const provider = await createProvider({ email: "own-profile@e2e.test" });
    const res = await request(app)
      .get("/api/serviceProvider/me/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.id, provider.provider.id);
    assert.equal(res.body.email, "own-profile@e2e.test");
    assert.ok(Array.isArray(res.body.badges));
  });
});

describe("E2E: verification requests", () => {
  it("lets providers read their status and admins review requests", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();

    const verification = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "pending",
    });

    const providerView = await request(app)
      .get("/api/requests/provider/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerView.status, 200);
    assert.equal(providerView.body.data.length, 1);
    assert.equal(providerView.body.data[0].status, "pending");

    const adminView = await request(app)
      .get("/api/requests/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminView.status, 200);
    assert.equal(adminView.body.data.length, 1);
    assert.deepEqual(adminView.body.meta.counts, {
      pending: 1,
      approved: 0,
      adminRequest: 0,
      rejected: 0,
    });
    assert.equal(
      adminView.body.data[0].submittedBy.email,
      provider.user.email,
      "the admin queue must identify who submitted the request",
    );
    assert.equal(
      adminView.body.data[0].serviceProvider.name,
      provider.provider.name,
      "the admin queue must expose the provider profile link data",
    );
    assert.equal(
      adminView.body.data[0].serviceProvider.id,
      provider.provider.id,
      "the provider id must match the public profile route",
    );

    const update = await request(app)
      .put(`/api/requests/admin/${hashIdUtil.hashIdEncode(verification.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved", adminNote: "Verified by E2E" });
    assert.equal(update.status, 200);
    await verification.reload();
    assert.equal(verification.status, "approved");
  });
});

describe("E2E: verification decisions notify the submitter", () => {
  it("queues the notification event when an admin changes a client decision", async () => {
    const admin = await createAdmin({ email: "verifier-admin@e2e.test" });
    const client = await createClient({ email: "verified-client@e2e.test" });
    const verification = await db.VerificationRequest.create({
      userId: client.user.id,
      serviceProviderId: null,
      type: "identity",
      status: "pending",
    });
    const queueStub = sinon.stub(notificationQueue, "add").resolves();

    try {
      const res = await request(app)
        .put(
          `/api/verification-requests/admin/${hashIdUtil.hashIdEncode(
            verification.id,
          )}`,
        )
        .set("Authorization", `Bearer ${admin.token}`)
        .send({
          status: "adminRequest",
          adminNote: "Send a clearer photo of the ID.",
        });

      assert.equal(res.status, 200);
      assert.equal(queueStub.calledOnce, true);
      assert.equal(
        queueStub.firstCall.args[0],
        NOTIFICATION_EVENTS.VERIFICATION.STATUS_UPDATED,
      );
      assert.deepEqual(queueStub.firstCall.args[1], {
        requestId: verification.id,
      });

      // A second request for more information with a new note is a new
      // decision for the submitter and must notify them again.
      const followUp = await request(app)
        .put(
          `/api/verification-requests/admin/${hashIdUtil.hashIdEncode(
            verification.id,
          )}`,
        )
        .set("Authorization", `Bearer ${admin.token}`)
        .send({
          status: "adminRequest",
          adminNote: "Please add a clearer selfie.",
        });
      assert.equal(followUp.status, 200);
      assert.equal(queueStub.callCount, 2);
    } finally {
      queueStub.restore();
    }
  });

  it("creates an in-app notification and queues an email for the client", async () => {
    const client = await createClient({ email: "declined-client@e2e.test" });
    const verification = await db.VerificationRequest.create({
      userId: client.user.id,
      serviceProviderId: null,
      type: "identity",
      status: "rejected",
      adminNote: "The selfie does not match the ID.",
    });
    const emailStub = sinon.stub(emailQueue, "add").resolves();

    try {
      await handleVerificationStatusUpdated({ requestId: verification.id });

      const notification = await db.Notification.findOne({
        where: {
          userId: client.user.id,
          category: "verification",
        },
      });
      assert.ok(notification, "the client inbox must receive a notification");
      assert.equal(notification.title, "Verification declined");
      assert.equal(notification.type, "warning");
      assert.equal(notification.url, "/dashboard/verification");
      assert.match(notification.message, /does not match the ID/);

      assert.equal(emailStub.calledOnce, true);
      const email = emailStub.firstCall.args[1];
      assert.deepEqual(email.to, [client.user.email]);
      assert.match(email.subject, /Verification declined/);
      assert.match(email.html, /does not match the ID/);
    } finally {
      emailStub.restore();
    }
  });

  it("writes to the provider inbox and emails the provider on approval", async () => {
    const provider = await createProvider({ email: "approved-provider@e2e.test" });
    const verification = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      status: "approved",
      adminNote: "Credential verified.",
    });
    const emailStub = sinon.stub(emailQueue, "add").resolves();

    try {
      await handleVerificationStatusUpdated({ requestId: verification.id });

      const providerNotification = await db.Notification.findOne({
        where: {
          serviceProviderId: provider.provider.id,
          category: "verification",
        },
      });
      assert.ok(
        providerNotification,
        "the provider inbox must receive a notification",
      );
      assert.equal(providerNotification.title, "Verification approved");

      const userNotification = await db.Notification.findOne({
        where: {
          userId: provider.user.id,
          category: "verification",
        },
      });
      assert.ok(
        userNotification,
        "the submitting account must receive a notification",
      );

      assert.equal(emailStub.calledOnce, true);
      const email = emailStub.firstCall.args[1];
      assert.deepEqual(email.to, [provider.user.email]);
      assert.match(email.subject, /Verification approved/);
    } finally {
      emailStub.restore();
    }
  });
});

describe("E2E: verification request ordering", () => {
  it("accepts a category request before identity approval but blocks its approval", async () => {
    const provider = await createProvider({ email: "identity-first@e2e.test" });
    const admin = await createAdmin({ email: "order-admin@e2e.test" });
    const uploadStub = sinon.stub(AssetService, "uploadAsset").resolves({});

    try {
      // The identity approval is not required to submit a category request.
      const accepted = await request(app)
        .post("/api/verification-requests/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field("type", "category")
        .field("relatedId", hashIdUtil.hashIdEncode(3))
        .field("credentialKey", "teaching_certificate")
        .attach("verificationDocument", Buffer.from("test"), "doc.pdf");

      assert.equal(accepted.status, 201);

      const categoryRequest = await db.VerificationRequest.findOne({
        where: {
          serviceProviderId: provider.provider.id,
          type: "category",
        },
      });
      assert.ok(categoryRequest, "the category request must be stored");

      // An admin cannot approve the category before the identity is approved.
      const blocked = await request(app)
        .put(
          `/api/requests/admin/${hashIdUtil.hashIdEncode(categoryRequest.id)}`,
        )
        .set("Authorization", `Bearer ${admin.token}`)
        .send({ status: "approved" });

      assert.equal(blocked.status, 409);
      assert.match(blocked.body.message, /identity verification/i);
      await categoryRequest.reload();
      assert.equal(categoryRequest.status, "pending");

      // Approving the identity first unlocks the category decision.
      const identity = await db.VerificationRequest.create({
        userId: provider.user.id,
        serviceProviderId: provider.provider.id,
        type: "identity",
        status: "pending",
      });
      const identityApproval = await request(app)
        .put(`/api/requests/admin/${hashIdUtil.hashIdEncode(identity.id)}`)
        .set("Authorization", `Bearer ${admin.token}`)
        .send({ status: "approved" });
      assert.equal(identityApproval.status, 200);

      const approved = await request(app)
        .put(
          `/api/requests/admin/${hashIdUtil.hashIdEncode(categoryRequest.id)}`,
        )
        .set("Authorization", `Bearer ${admin.token}`)
        .send({ status: "approved" });

      assert.equal(approved.status, 200);
      await categoryRequest.reload();
      assert.equal(categoryRequest.status, "approved");
    } finally {
      uploadStub.restore();
    }
  });
});

describe("E2E: provider signup documents", () => {
  it("stores freelancer documents without requiring a business registration", async () => {
    const uploadStub = sinon.stub(AssetService, "uploadAsset").resolves({});
    const emailStub = sinon.stub(emailQueue, "add").resolves();

    try {
      const res = await request(app)
        .post("/api/serviceProvider/freelancer/signup")
        .field("firstName", "Frida")
        .field("lastName", "Freelance")
        .field("email", "freelancer-docs@e2e.test")
        .field("phone", "+4915112345678")
        .field("password", "Frida@2026")
        .field("nationality", "DE")
        .field("countryOfResidence", "DE")
        .attach("proofOfResidence", Buffer.from("test"), "proof.pdf");

      assert.equal(res.status, 201);

      const provider = await db.ServiceProvider.findOne({
        where: { email: "freelancer-docs@e2e.test" },
      });
      assert.ok(provider, "the freelancer provider profile must be created");

      const requestRow = await db.VerificationRequest.findOne({
        where: { serviceProviderId: provider.id, type: "identity" },
      });
      assert.ok(
        requestRow,
        "an identity request must be created for an optional freelancer document",
      );

      const labels = uploadStub.getCalls().map((call) => call.args[0].label);
      assert.ok(
        labels.includes("proofOfResidence"),
        "the optional proof of residence must be stored",
      );
    } finally {
      uploadStub.restore();
      emailStub.restore();
    }
  });
});

describe("E2E: automatic qualification badges", () => {
  it("awards the matching badge when an admin approves a category credential", async () => {
    const provider = await createProvider({ email: "badge-auto@e2e.test" });
    const admin = await createAdmin();
    await badgeService.ensureBadgeCatalog();
    const category = await db.Category.findOne({ order: [["id", "ASC"]] });
    assert.ok(category, "seeded categories are required");

    // Admin approvals of categories require an approved provider identity.
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "approved",
    });

    const verification = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: category.id,
      credentialKey: "teaching_certificate",
      status: "pending",
    });

    const updated = await request(app)
      .put(`/api/requests/admin/${hashIdUtil.hashIdEncode(verification.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });
    assert.equal(updated.status, 200);

    const badges = await request(app)
      .get("/api/serviceProvider/me/badges")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(badges.status, 200);
    const keys = badges.body.data.map((badge) => badge.key);
    assert.ok(
      keys.includes("certified_teacher"),
      "approving the credential must award its badge without a badge request",
    );

    const publicBadges = await request(app).get(
      `/api/serviceProvider/${provider.provider.id}/badges`,
    );
    assert.equal(publicBadges.status, 200);
    assert.ok(
      publicBadges.body.data.some((badge) => badge.key === "certified_teacher"),
    );
  });

  it("backfills badges from credentials approved before the catalogue existed", async () => {
    const provider = await createProvider({ email: "badge-backfill@e2e.test" });
    await badgeService.ensureBadgeCatalog();
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: 4,
      credentialKey: "sworn_translator_appointment",
      status: "approved",
    });

    const synced = await badgeService.backfillQualificationBadges();
    assert.ok(synced >= 1, "the backfill must visit the provider");

    const awards = await badgeService.getProviderBadges(provider.provider.id);
    assert.ok(
      awards.some((award) => award.badge?.key === "sworn_translator"),
      "the pre-existing approval must be backfilled",
    );
  });

  it("exposes active badges on the public service profile", async () => {
    const provider = await createProvider({ email: "badge-service@e2e.test" });
    await badgeService.ensureBadgeCatalog();
    const subcategory = await firstSubcategory();

    // The credential earns the badge; the service only needs its own category
    // approved so it can be public.
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      status: "approved",
      relatedId: 3,
      credentialKey: "teaching_certificate",
    });
    await badgeService.syncQualificationBadges(provider.provider.id);

    const created = await createServiceViaApi({ provider, subcategory });
    assert.equal(created.status, 201);
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update(
      { status: "approved" },
      { where: { id: serviceId } },
    );

    const res = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(serviceId)}`,
    );
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.serviceProvider.badges));
    assert.ok(
      res.body.serviceProvider.badges.some(
        (badge) => badge.key === "certified_teacher",
      ),
      "the public service payload must carry the provider's active badges",
    );
    assert.equal(res.body.serviceProvider.type, "company");
  });

  it("accepts a second credential for one category but blocks an exact repeat", async () => {
    const provider = await createProvider({ email: "badge-repeat@e2e.test" });
    await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "approved",
    });
    // Use the German-language gate so both credentials below are valid there.
    const languageCategoryId = 3;
    const uploadStub = sinon.stub(AssetService, "uploadAsset").resolves({});

    try {
      const submit = (credentialKey) =>
        request(app)
          .post("/api/verification-requests/provider")
          .set("Authorization", `Bearer ${provider.token}`)
          .field("type", "category")
          .field("relatedId", hashIdUtil.hashIdEncode(languageCategoryId))
          .field("credentialKey", credentialKey)
          .attach("verificationDocument", Buffer.from("test"), "doc.pdf");

      const first = await submit("teaching_certificate");
      assert.equal(first.status, 201);

      const repeat = await submit("teaching_certificate");
      assert.equal(repeat.status, 409);

      const second = await submit("examiner_certification");
      assert.equal(second.status, 201);
    } finally {
      uploadStub.restore();
    }
  });
});

describe("E2E: admin dashboards", () => {
  it("serves the finance and services statistics used by the dashboard", async () => {
    const admin = await createAdmin();

    const finance = await request(app)
      .get("/api/dashboard/admin/finance")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(finance.status, 200);
    assert.equal(finance.body.success, true);
    assert.equal(typeof finance.body.data.grossTotal, "number");
    assert.equal(typeof finance.body.data.escrow, "number");

    const services = await request(app)
      .get("/api/dashboard/admin/services")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(services.status, 200);
    assert.equal(services.body.success, true);
    assert.equal(typeof services.body.data.totalServices, "number");
  });
});

describe("E2E: admin order routes", () => {
  it("lists and fetches orders for admins", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const admin = await createAdmin();
    const subcategory = await firstSubcategory();

    const created = await createServiceViaApi({
      provider,
      subcategory,
      overrides: {
        variants: [{ label: "Basic", price: 1, deliveryTime: 3 }],
      },
    });
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    await db.Service.update(
      { status: "approved" },
      { where: { id: serviceId } },
    );
    const variant = await db.Variant.findOne({ where: { serviceId } });
    await variant.update({ price: 0 });

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(serviceId),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pay.status, 200);
    assert.equal(pay.body.success, true);

    const list = await request(app)
      .get("/api/order/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 1);
    assert.equal(list.body.data.length, 1);

    const order = await db.Order.findOne({ where: { serviceId } });
    const detail = await request(app)
      .get(`/api/order/admin/${hashIdUtil.hashIdEncode(order.id)}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.id, order.id);
  });
});

describe("E2E: platform events (admin-managed)", () => {
  it("lets only admins create events and exposes them to providers and the public", async () => {
    const admin = await createAdmin({ email: "events-admin@e2e.test" });
    const provider = await createProvider({ email: "events@e2e.test" });

    const payload = {
      title: "How to apply for a German student visa",
      description:
        "A complete walkthrough of the student visa process, required documents and common rejection reasons. Bring your questions.",
      eventDate: "2027-01-20",
      startTime: "18:00",
      registrationDeadline: "2027-01-18",
      eventLink: "https://meet.google.com/abc-defg-hij",
      capacity: 100,
      timezone: "Europe/Berlin",
    };

    const createRes = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(payload);

    assert.equal(createRes.status, 201);
    assert.ok(createRes.body.id);
    assert.equal(createRes.body.price, 0);
    assert.equal(createRes.body.hostName, "Germany Assists");

    const providerCreate = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...payload, title: "Provider-hosted visa clinic" });
    assert.equal(providerCreate.status, 201);
    assert.equal(providerCreate.body.hostName, "E2E Provider");

    const providerList = await request(app)
      .get("/api/events/provider/mine")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerList.status, 200);
    assert.equal(providerList.body.data.length, 2);
    assert.ok(
      providerList.body.data.some((event) => event.id === createRes.body.id),
    );
    assert.ok(
      providerList.body.data.some(
        (event) => event.title === "Provider-hosted visa clinic",
      ),
    );
    const adminEventForProvider = providerList.body.data.find(
      (event) => event.id === createRes.body.id,
    );
    assert.equal(adminEventForProvider.canManage, false);
    assert.equal(adminEventForProvider.isOwner, false);
    assert.equal(adminEventForProvider.eventLink, undefined);
    const ownEventForProvider = providerList.body.data.find(
      (event) => event.title === "Provider-hosted visa clinic",
    );
    assert.equal(ownEventForProvider.canManage, true);
    assert.equal(ownEventForProvider.isOwner, true);
    assert.equal(
      ownEventForProvider.eventLink,
      payload.eventLink,
    );
    const providerUpdatePlatform = await request(app)
      .put(`/api/events/provider/${createRes.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ capacity: 10 });
    assert.equal(providerUpdatePlatform.status, 403);
    const providerStatusPlatform = await request(app)
      .patch(`/api/events/provider/${createRes.body.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "archive" });
    assert.equal(providerStatusPlatform.status, 403);
    assert.equal(providerList.body.stats.active, 2);

    const publicList = await request(app).get("/api/events");
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.data.length, 2);

    const publicDetail = await request(app).get(
      `/api/events/${createRes.body.id}`,
    );
    assert.equal(publicDetail.status, 200);
    assert.equal(publicDetail.body.title, payload.title);

    const updateRes = await request(app)
      .put(`/api/events/admin/${createRes.body.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ capacity: 150 });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.capacity, 150);

    const cancelRes = await request(app)
      .patch(`/api/events/admin/${createRes.body.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "cancel" });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.status, "cancelled");

    const afterCancel = await request(app).get("/api/events");
    assert.equal(afterCancel.status, 200);
    // The provider-hosted event is still active; only the admin event closed.
    assert.equal(afterCancel.body.data.length, 1);
    assert.ok(
      afterCancel.body.data.some(
        (event) => event.title === "Provider-hosted visa clinic",
      ),
    );
  });

  it("rejects invalid events and blocks provider management", async () => {
    const admin = await createAdmin({ email: "events-admin-2@e2e.test" });
    const provider = await createProvider({ email: "events-owner@e2e.test" });

    const invalid = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Too short",
        description: "nope",
        eventDate: "2027-01-20",
        startTime: "18:00",
        registrationDeadline: "2027-01-18",
        eventLink: "not-a-url",
        capacity: 0,
      });
    assert.equal(invalid.status, 422);

    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Career coaching live session",
        description:
          "Learn how to tailor your CV for the German market, understand the hiring timeline and get feedback on your application.",
        eventDate: "2027-02-01",
        startTime: "17:30",
        registrationDeadline: "2027-01-30",
        eventLink: "https://zoom.us/j/123456789",
        capacity: 50,
      });
    assert.equal(created.status, 201);

    const providerUpdate = await request(app)
      .put(`/api/events/admin/${created.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ capacity: 10 });
    assert.equal(providerUpdate.status, 403);

    const adminList = await request(app)
      .get("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.length, 1);

    const providerAdminList = await request(app)
      .get("/api/events/admin")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerAdminList.status, 403);
  });

  it("registers anonymous and signed-in attendees and hides the join link", async () => {
    const admin = await createAdmin({ email: "events-register-admin@e2e.test" });
    const provider = await createProvider({ email: "events-register-provider@e2e.test" });
    const client = await createClient({ email: "events-register-client@e2e.test" });

    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Registration flow live session",
        description:
          "A session used to verify that attendees can register and receive the join link by email instead of being sent straight into the call.",
        eventDate: "2027-03-10",
        startTime: "18:00",
        registrationDeadline: "2027-03-08",
        eventLink: "https://meet.google.com/registration-flow",
        capacity: 2,
      });
    assert.equal(created.status, 201);

    const anonymous = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send({
        name: "Amina Visitor",
        profession: "Student",
        email: "amina@example.com",
      });
    assert.equal(anonymous.status, 201);
    assert.equal(anonymous.body.alreadyRegistered, false);
    assert.equal(anonymous.body.email, "amina@example.com");

    const duplicate = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send({
        name: "Amina Visitor",
        profession: "Student",
        email: "amina@example.com",
      });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.alreadyRegistered, true);

    const invalid = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send({ name: "A", profession: "", email: "not-an-email" });
    assert.equal(invalid.status, 422);

    const signedIn = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({});
    assert.equal(signedIn.status, 201);
    assert.equal(signedIn.body.registration.name, "Carla Client");
    assert.equal(signedIn.body.registration.email, client.user.email);

    const full = await request(app)
      .post(`/api/events/${created.body.id}/register`)
      .send({
        name: "Third Visitor",
        profession: "Engineer",
        email: "third@example.com",
      });
    assert.equal(full.status, 409);

    const publicDetail = await request(app).get(
      `/api/events/${created.body.id}`,
    );
    assert.equal(publicDetail.status, 200);
    assert.equal(publicDetail.body.registeredCount, 2);
    assert.equal(publicDetail.body.eventLink, undefined);
    assert.equal(publicDetail.body.registrationOpen, false);

    const providerDetail = await request(app)
      .get(`/api/events/provider/${created.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerDetail.status, 200);
    assert.equal(providerDetail.body.eventLink, undefined);

    const adminDetail = await request(app)
      .get(`/api/events/admin/${created.body.id}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminDetail.status, 200);
    assert.equal(adminDetail.body.eventLink, "https://meet.google.com/registration-flow");
  });
});

describe("E2E: provider client invites", () => {
  it("creates a personal link, invites clients and accepts an invite", async () => {
    const provider = await createProvider({ email: "clients@e2e.test" });
    const client = await createClient({ email: "invited@e2e.test" });

    const linkRes = await request(app)
      .get("/api/clients/provider/link")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(linkRes.status, 200);
    assert.match(linkRes.body.link, /\/join\//);

    const inviteRes = await request(app)
      .post("/api/clients/provider/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ emails: ["invited@e2e.test", "second@e2e.test"] });
    assert.equal(inviteRes.status, 201);
    assert.equal(inviteRes.body.data.length, 2);
    assert.equal(inviteRes.body.data[0].isNew, true);
    assert.equal(inviteRes.body.meta.createdCount, 2);
    assert.equal(inviteRes.body.meta.existingCount, 0);

    const repeatInviteRes = await request(app)
      .post("/api/clients/provider/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ emails: ["invited@e2e.test"] });
    assert.equal(repeatInviteRes.status, 201);
    assert.equal(repeatInviteRes.body.data[0].isNew, false);
    assert.equal(repeatInviteRes.body.meta.createdCount, 0);
    assert.equal(repeatInviteRes.body.meta.existingCount, 1);

    const resolveRes = await request(app).get(
      `/api/clients/join/${inviteRes.body.data[0].code}`,
    );
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.provider.name, provider.provider.name);

    const listRes = await request(app)
      .get("/api/clients/provider/invites")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 2);
    assert.equal(listRes.body.stats.pending, 2);

    const acceptRes = await request(app)
      .post("/api/clients/accept")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ code: inviteRes.body.data[0].code });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.status, "accepted");

    const afterRes = await request(app)
      .get("/api/clients/provider/invites?status=accepted")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(afterRes.status, 200);
    assert.equal(afterRes.body.data.length, 1);

    const revokeRes = await request(app)
      .delete(`/api/clients/provider/invites/${inviteRes.body.data[1].id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.body.status, "revoked");
  });
});

async function seedProviderPayout(provider) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title: "Finance E2E Service",
    description: "Service created by the finance end to end test.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const client = await createClient({ email: `finance-client-${Date.now()}@e2e.test` });
  const order = await db.Order.create({
    status: "completed",
    userId: client.user.id,
    relatedId: 1,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount: 100,
    currency: "eur",
  });
  await db.Payout.create({
    orderId: order.id,
    amount: 10000,
    amountToPay: 9000,
    currency: "eur",
    status: "pending",
    serviceProviderId: provider.provider.id,
  });
  await db.ProviderSetting.create({
    serviceProviderId: provider.provider.id,
    payoutMethod: {
      holder: "E2E Provider",
      bank: "Deutsche Bank",
      iban: "DE89370400440532013000",
    },
  });
  return { service, order, client };
}

describe("E2E: provider finance and withdrawals", () => {
  it("reports the wallet, lists transactions and processes a withdrawal", async () => {
    const provider = await createProvider({ email: "finance@e2e.test" });
    await seedProviderPayout(provider);

    const summaryRes = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.body.balance, 90);
    assert.equal(summaryRes.body.available, 90);

    const txRes = await request(app)
      .get("/api/payouts/provider/transactions")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(txRes.status, 200);
    assert.equal(txRes.body.data.length, 1);
    assert.equal(txRes.body.data[0].net, 90);
    assert.equal(txRes.body.data[0].service.title, "Finance E2E Service");

    const tooMuch = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 500, destination: "Deutsche Bank ···4821" });
    assert.equal(tooMuch.status, 422);

    const created = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 50, destination: "Deutsche Bank ···4821" });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, "requested");

    const after = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(after.body.available, 40);

    const list = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);

    const cancelled = await request(app)
      .post(`/api/payouts/provider/withdrawals/${created.body.id}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, "cancelled");
  });

  it("enforces the minimum withdrawal amount", async () => {
    const provider = await createProvider({ email: "finance-min@e2e.test" });
    await seedProviderPayout(provider);

    const res = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 10, destination: "Commerzbank ···3309" });
    assert.equal(res.status, 422);
  });

  it("lets an admin approve and pay a requested withdrawal", async () => {
    const provider = await createProvider({ email: "finance-admin@e2e.test" });
    await seedProviderPayout(provider);
    const admin = await createAdmin({ email: "finance-admin-user@e2e.test" });

    const created = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ amount: 50 });
    assert.equal(created.status, 201);

    const approved = await request(app)
      .patch(`/api/payouts/admin/withdrawals/${created.body.id}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ adminNote: "approved by test" });
    assert.equal(approved.status, 200);
    assert.equal(approved.body.status, "processing");

    const paid = await request(app)
      .patch(`/api/payouts/admin/withdrawals/${created.body.id}/pay`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ reference: "po_test_e2e" });
    assert.equal(paid.status, 200);
    assert.equal(paid.body.status, "paid");
    assert.equal(paid.body.payoutReference, "po_test_e2e");
    assert.equal(paid.body.reference.startsWith("WD-"), true);

    const summary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(summary.status, 200);
    assert.equal(summary.body.available, 40);
    assert.equal(summary.body.withdrawals.paid, 50);
  });
});

describe("E2E: provider settings", () => {
  it("returns defaults and persists notification, region and 2FA settings", async () => {
    const provider = await createProvider({ email: "settings@e2e.test" });

    const getRes = await request(app)
      .get("/api/settings/provider")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.notificationPreferences.orderUpdates, true);

    const putRes = await request(app)
      .put("/api/settings/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        language: "de",
        timezone: "Europe/Berlin",
        notificationPreferences: { performanceReports: true, clientMessages: false },
      });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.language, "de");
    assert.equal(putRes.body.notificationPreferences.performanceReports, true);
    assert.equal(putRes.body.notificationPreferences.clientMessages, false);

    const secRes = await request(app)
      .put("/api/settings/provider/security")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ twoFactorEnabled: true, twoFactorMethod: "authenticator" });
    assert.equal(secRes.status, 200);
    // 2FA can only be enabled through the verified TOTP setup flow.
    assert.equal(secRes.body.twoFactorEnabled, false);
    assert.equal(secRes.body.twoFactorMethod, "none");
  });
});

describe("E2E: platform documentation", () => {
  it("serves the README to super admins only", async () => {
    const superAdmin = await createAdmin({
      email: "docs-super@e2e.test",
      role: "super_admin",
    });
    const admin = await createAdmin({ email: "docs-admin@e2e.test" });

    const guest = await request(app).get("/api/docs/readme");
    assert.equal(guest.status, 401);

    const forbidden = await request(app)
      .get("/api/docs/readme")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(forbidden.status, 403);

    const ok = await request(app)
      .get("/api/docs/readme")
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(ok.status, 200);
    assert.match(ok.body.content, /Germany Assist/);
    assert.ok(ok.body.updatedAt);
  });
});

describe("E2E: provider chat", () => {
  it("lists conversations, sends and reads messages, and enforces membership", async () => {
    const provider = await createProvider({ email: "chat@e2e.test" });
    const client = await createClient({ email: "chat-client@e2e.test" });
    const outsider = await createClient({ email: "chat-outsider@e2e.test" });

    const chat = await db.Chat.create({
      conversation: [],
      participants: {
        [provider.user.id]: { lastFetch: Date.now().toString() },
        [client.user.id]: { lastFetch: Date.now().toString() },
      },
    });

    const listRes = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);
    assert.equal(listRes.body.data[0].participants[0].name, "Carla Client");

    const sendRes = await request(app)
      .post(`/api/chat/conversations/${chat.id}/messages`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ body: "Welcome! I have received your order." });
    assert.equal(sendRes.status, 201);
    assert.equal(sendRes.body.senderId, provider.user.id);

    const getRes = await request(app)
      .get(`/api/chat/conversations/${chat.id}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.conversation.length, 1);

    const invalidSend = await request(app)
      .post(`/api/chat/conversations/${chat.id}/messages`)
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ body: "I should not be here" });
    assert.equal(invalidSend.status, 403);

    const seenRes = await request(app)
      .post(`/api/chat/conversations/${chat.id}/seen`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(seenRes.status, 200);

    const afterSeen = await request(app)
      .get(`/api/chat/conversations/${chat.id}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(afterSeen.body.conversation[0].seen, true);
  });
});
