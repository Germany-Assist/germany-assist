import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";

const PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@owned-service.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Owned Service Provider",
    about: "A provider used by the owned-service tests.",
    description: "A provider used by the owned-service tests.",
    phoneNumber: "+4915112345678",
    email,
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

async function createClient({
  email = "client@owned-service.test",
  firstName = "Clara",
  lastName = "Client",
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createService(provider, { title = "Owned Service" } = {}) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service created for the owned-service endpoint tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
    deliveryMode: "online",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    label: "Basic",
    price: 25,
    deliveryTime: 3,
  });
  const timeline = await db.Timeline.create({
    serviceId: service.id,
    label: "Spring Cohort",
    price: 120,
    startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    deadlineDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
  });
  return { service, variant, timeline };
}

let orderSequence = 0;
function intentId(prefix = "pi_Owned") {
  orderSequence += 1;
  return `${prefix}${Date.now()}${orderSequence}`;
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("GET /api/order/client/owned-service/:serviceId", () => {
  it("requires a client: guest 401, provider 403, client with no orders gets an empty list", async () => {
    const provider = await createProvider({ email: "roles@owned-service.test" });
    const client = await createClient({ email: "roles-client@owned-service.test" });
    const { service } = await createService(provider, {
      title: "Role Check Service",
    });
    const encodedServiceId = hashIdUtil.hashIdEncode(service.id);

    const guest = await request(app).get(
      `/api/order/client/owned-service/${encodedServiceId}`,
    );
    assert.equal(guest.status, 401);

    const providerRes = await request(app)
      .get(`/api/order/client/owned-service/${encodedServiceId}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerRes.status, 403);

    const clientRes = await request(app)
      .get(`/api/order/client/owned-service/${encodedServiceId}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientRes.status, 200);
    assert.deepEqual(clientRes.body, { data: [] });
  });

  it("returns only the current client's orders for the service, newest first, with hashed ids, labels and dispute status", async () => {
    const provider = await createProvider({ email: "orders@owned-service.test" });
    const client = await createClient({ email: "orders-client@owned-service.test" });
    const otherClient = await createClient({
      email: "orders-other@owned-service.test",
      firstName: "Other",
      lastName: "Client",
    });
    const { service, variant, timeline } = await createService(provider, {
      title: "Owned Orders Service",
    });
    const { service: otherService, variant: otherVariant } = await createService(
      provider,
      { title: "Other Owned Service" },
    );

    const dueAt = new Date("2026-12-20T12:00:00.000Z");
    const timelineOrder = await db.Order.create({
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: timeline.id,
      relatedType: "timeline",
      amount: 12000,
      currency: "eur",
      status: "active",
      dueAt,
      stripePaymentIntentId: intentId("pi_Timeline"),
      createdAt: new Date("2026-12-01T10:00:00.000Z"),
    });
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: timelineOrder.id,
      reason: "late_delivery",
      description: "The delivery is late.",
      status: "in_review",
    });

    const variantOrder = await db.Order.create({
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      amount: 2500,
      currency: "eur",
      status: "completed",
      stripePaymentIntentId: intentId("pi_Variant"),
      createdAt: new Date("2026-12-10T10:00:00.000Z"),
    });

    // Another client's order for the same service must not leak.
    await db.Order.create({
      userId: otherClient.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      amount: 2500,
      currency: "eur",
      status: "active",
      stripePaymentIntentId: intentId("pi_OtherClient"),
    });

    // Same client, different service must not leak.
    await db.Order.create({
      userId: client.user.id,
      serviceId: otherService.id,
      serviceProviderId: provider.provider.id,
      relatedId: otherVariant.id,
      relatedType: "oneTime",
      amount: 2500,
      currency: "eur",
      status: "active",
      stripePaymentIntentId: intentId("pi_OtherService"),
    });

    // Soft-deleted orders are excluded.
    const deletedOrder = await db.Order.create({
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: variant.id,
      relatedType: "oneTime",
      amount: 2500,
      currency: "eur",
      status: "active",
      stripePaymentIntentId: intentId("pi_Deleted"),
    });
    await deletedOrder.destroy();

    const res = await request(app)
      .get(`/api/order/client/owned-service/${hashIdUtil.hashIdEncode(service.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    assert.equal(res.body.data.length, 2);

    const [newest, oldest] = res.body.data;
    const expectedKeys = [
      "dispute",
      "dueAt",
      "id",
      "optionId",
      "optionLabel",
      "serviceId",
      "serviceType",
      "status",
      "timelineId",
    ];
    assert.deepEqual(Object.keys(newest).sort(), expectedKeys);
    assert.deepEqual(Object.keys(oldest).sort(), expectedKeys);

    // Newest first: the variant order created second.
    assert.equal(newest.id, hashIdUtil.hashIdEncode(variantOrder.id));
    assert.notEqual(newest.id, String(variantOrder.id));
    assert.equal(hashIdUtil.hashIdDecode(newest.id), variantOrder.id);
    assert.equal(newest.serviceId, hashIdUtil.hashIdEncode(service.id));
    assert.notEqual(newest.serviceId, String(service.id));
    assert.equal(hashIdUtil.hashIdDecode(newest.serviceId), service.id);
    assert.equal(newest.serviceType, "oneTime");
    assert.equal(newest.optionId, hashIdUtil.hashIdEncode(variant.id));
    assert.notEqual(newest.optionId, String(variant.id));
    assert.equal(hashIdUtil.hashIdDecode(newest.optionId), variant.id);
    assert.equal(newest.optionLabel, "Basic");
    assert.equal(newest.status, "completed");
    assert.equal(newest.dueAt, null);
    assert.equal(newest.timelineId, null);
    assert.equal(newest.dispute, null);

    assert.equal(oldest.id, hashIdUtil.hashIdEncode(timelineOrder.id));
    assert.equal(oldest.serviceType, "timeline");
    assert.equal(oldest.optionId, hashIdUtil.hashIdEncode(timeline.id));
    assert.equal(oldest.optionLabel, "Spring Cohort");
    assert.equal(oldest.status, "active");
    assert.equal(new Date(oldest.dueAt).getTime(), dueAt.getTime());
    assert.equal(oldest.timelineId, hashIdUtil.hashIdEncode(timeline.id));
    assert.deepEqual(oldest.dispute, { status: "in_review" });

    // No private or unrelated fields are exposed.
    for (const row of res.body.data) {
      assert.equal("userId" in row, false);
      assert.equal("serviceProviderId" in row, false);
      assert.equal("amount" in row, false);
      assert.equal("serviceProvider" in row, false);
    }
  });

  it("rejects an invalid hashed serviceId with 422", async () => {
    const client = await createClient({ email: "invalid@owned-service.test" });
    const res = await request(app)
      .get("/api/order/client/owned-service/not-a-valid-hash")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 422);
    assert.equal(res.body.message.errors[0].path, "serviceId");
    assert.equal(res.body.message.errors[0].msg, "invalid service id");
  });
});
