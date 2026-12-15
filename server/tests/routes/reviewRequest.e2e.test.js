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
import emailQueue from "../../src/jobs/queues/email.queue.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import socketNotificationServices from "../../src/sockets/services/notificationService.js";
import handleOrderCompleted from "../../src/jobs/processors/notification.handlers/order/order.completed.js";
import { NOTIFICATION_EVENTS } from "../../src/configs/constants.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@review-request.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Review Request Provider",
    about: "A provider used by the review request tests.",
    description: "A provider used by the review request tests.",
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

async function createClient({ email = "client@review-request.test" } = {}) {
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

async function seedService(provider, { title = "Review Request Service" } = {}) {
  const subcategory = await db.Subcategory.findOne({
    order: [["id", "ASC"]],
  });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service created by the review request tests.",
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
  return { service, variant };
}

async function seedOrder({
  provider,
  client,
  service,
  variant,
  status = "completed",
}) {
  return db.Order.create({
    status,
    userId: client.user.id,
    relatedId: variant.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount: 2500,
    currency: "eur",
    stripePaymentIntentId: `pi_test_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`,
  });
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

describe("E2E: review request after order completion", () => {
  it("sends the client a notification and email linking to the service review section", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    const emailStub = sinon.stub(emailQueue, "add").resolves();
    const notificationSpy = sinon.stub(notificationQueue, "add").resolves();
    sinon.stub(socketNotificationServices, "sendSocketNotification").resolves();
    sinon
      .stub(socketNotificationServices, "sendSocketNotificationToProvider")
      .resolves();

    const confirmed = await request(app)
      .post(`/api/order/client/${hashIdUtil.hashIdEncode(order.id)}/confirm`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body));
    await order.reload();
    assert.equal(order.status, "completed");
    assert.ok(
      notificationSpy.calledWith(
        NOTIFICATION_EVENTS.ORDER.COMPLETED,
        sinon.match({ orderId: order.id }),
      ),
      "confirming delivery must queue the order completion event",
    );

    await handleOrderCompleted({ orderId: order.id });

    const hashedServiceId = hashIdUtil.hashIdEncode(service.id);
    const expectedPath = `/service/${hashedServiceId}#reviews`;
    const notification = await db.Notification.findOne({
      where: { userId: client.user.id },
      order: [["id", "DESC"]],
    });
    assert.ok(notification, "the client must receive a completion notification");
    assert.equal(notification.url, expectedPath);
    assert.equal(notification.tag, "review");
    assert.equal(notification.category, "orders");
    assert.match(notification.title, /review/i);
    assert.match(notification.message, /review/i);
    assert.equal(notification.metadata.orderId, order.id);
    assert.equal(notification.metadata.serviceId, service.id);
    assert.equal(notification.metadata.reviewUrl, expectedPath);

    const notificationList = await request(app)
      .get("/api/notification")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(notificationList.status, 200);
    const serialized = notificationList.body.notifications.find(
      (item) => item.id === hashIdUtil.hashIdEncode(notification.id),
    );
    assert.ok(serialized);
    assert.equal(serialized.link, expectedPath);
    assert.equal(serialized.linkType, "service");

    const clientEmail = emailStub
      .getCalls()
      .map((call) => call.args[1])
      .find((mail) => mail.to === client.user.email);
    assert.ok(clientEmail, "the client must receive a review request email");
    assert.match(clientEmail.subject, /review/i);
    assert.match(clientEmail.html, /Leave a review/i);
    assert.ok(
      clientEmail.html.includes(`${expectedPath}`),
      "the email must link to the service review section",
    );
    assert.ok(
      clientEmail.html.includes(`/service/${hashedServiceId}#reviews`),
    );
  });
});

describe("E2E: review eligibility by order status", () => {
  it("allows completed, cancelled and disputed orders and rejects other states", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const stranger = await createClient({
      email: "stranger@review-request.test",
    });
    const reviewBody = {
      rating: 5,
      body: "The service matched the description and was delivered on time.",
    };

    const createCase = async (label, status, { dispute = false } = {}) => {
      const { service, variant } = await seedService(provider, {
        title: `Eligibility ${label}`,
      });
      const order = await seedOrder({
        provider,
        client,
        service,
        variant,
        status,
      });
      if (dispute) {
        await db.Dispute.create({
          userId: client.user.id,
          serviceProviderId: provider.provider.id,
          orderId: order.id,
          reason: "poor_quality",
          description: "The delivered work did not match the listing.",
        });
      }
      return { service, order };
    };

    const eligibleCases = [
      await createCase("completed", "completed"),
      await createCase("cancelled", "cancelled"),
      await createCase("disputed", "active", { dispute: true }),
      await createCase("refunded-disputed", "refunded", { dispute: true }),
    ];

    for (const { service } of eligibleCases) {
      const eligibility = await request(app)
        .get(`/api/review/eligibility/${hashIdUtil.hashIdEncode(service.id)}`)
        .set("Authorization", `Bearer ${client.token}`);
      assert.equal(eligibility.status, 200, JSON.stringify(eligibility.body));
      assert.equal(eligibility.body.canReview, true);

      const review = await request(app)
        .post("/api/review")
        .set("Authorization", `Bearer ${client.token}`)
        .send({
          ...reviewBody,
          id: hashIdUtil.hashIdEncode(service.id),
        });
      assert.equal(review.status, 201, JSON.stringify(review.body));
    }

    const rejectedCases = [
      await createCase("active", "active"),
      await createCase("pending-acceptance", "pending_acceptance"),
      await createCase("pending-completion", "pending_completion"),
      await createCase("refunded", "refunded"),
    ];

    for (const { service } of rejectedCases) {
      const eligibility = await request(app)
        .get(`/api/review/eligibility/${hashIdUtil.hashIdEncode(service.id)}`)
        .set("Authorization", `Bearer ${client.token}`);
      assert.equal(eligibility.status, 200);
      assert.equal(eligibility.body.canReview, false);

      const review = await request(app)
        .post("/api/review")
        .set("Authorization", `Bearer ${client.token}`)
        .send({
          ...reviewBody,
          id: hashIdUtil.hashIdEncode(service.id),
        });
      assert.equal(review.status, 403, JSON.stringify(review.body));
      assert.match(review.body.message, /completed, cancelled, or disputed/i);
    }

    const unpurchased = await seedService(provider, {
      title: "Eligibility unpurchased",
    });
    const strangerReview = await request(app)
      .post("/api/review")
      .set("Authorization", `Bearer ${stranger.token}`)
      .send({
        ...reviewBody,
        id: hashIdUtil.hashIdEncode(eligibleCases[0].service.id),
      });
    assert.equal(strangerReview.status, 403);
    const unpurchasedReview = await request(app)
      .post("/api/review")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        ...reviewBody,
        id: hashIdUtil.hashIdEncode(unpurchased.service.id),
      });
    assert.equal(unpurchasedReview.status, 403);
  });
});
