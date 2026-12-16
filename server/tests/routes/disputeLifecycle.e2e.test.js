import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";
import { Op } from "sequelize";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import s3Utils from "../../src/configs/s3Configs.js";
import stripeUtils from "../../src/utils/stripe.util.js";
import escrowService from "../../src/services/escrow.service.js";
import ledgerService from "../../src/services/ledger.service.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import { runOrderDeadlineReminders } from "../../src/modules/order/orderDeadline.service.js";
import { NOTIFICATION_EVENTS } from "../../src/configs/constants.js";
import handleOrderAccepted from "../../src/jobs/processors/notification.handlers/order/order.accepted.js";
import handleOrderCanceled from "../../src/jobs/processors/notification.handlers/order/order.canceled.js";
import handleOrderRefunded from "../../src/jobs/processors/notification.handlers/order/order.refunded.js";
import handleCancellationRequested from "../../src/jobs/processors/notification.handlers/order/order.cancellationRequested.js";
import handleDisputeRaised from "../../src/jobs/processors/notification.handlers/dispute/dispute.raised.js";
import handleDisputeUpdated from "../../src/jobs/processors/notification.handlers/dispute/dispute.updated.js";

const PROVIDER_PASSWORD = "Provider@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@dispute-life.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Dispute Lifecycle Provider",
    about: "A provider used by the dispute lifecycle tests.",
    description: "A provider used by the dispute lifecycle tests.",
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

async function createClient({ email = "client@dispute-life.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword("Client@2026"),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({ email = "admin@dispute-life.test" } = {}) {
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

async function seedService(provider, title = "Dispute Lifecycle Service") {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service used by dispute lifecycle tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    label: "Basic",
    price: 25,
    deliveryTime: 3,
  });
  return { service, variant };
}

let orderCounter = 0;
async function seedOrder({
  provider,
  client,
  service,
  variant,
  status = "active",
  amount = 2500,
  stripePaymentIntentId = null,
  reviewEndsAt = null,
  dueAt = null,
}) {
  orderCounter += 1;
  return db.Order.create({
    status,
    userId: client.user.id,
    relatedId: variant.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount,
    currency: "eur",
    stripePaymentIntentId:
      stripePaymentIntentId ||
      `pi_test_dispute_life_${orderCounter}_${Date.now()}`,
    reviewEndsAt,
    dueAt,
  });
}

function encode(id) {
  return hashIdUtil.hashIdEncode(id);
}

beforeEach(async () => {
  orderCounter = 0;
  await initDatabase(false);
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: dispute lifecycle, evidence and context", () => {
  it("supports client evidence, replies, full admin context and credit-funded buyer_won refunds", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const admin = await createAdmin();
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
      stripePaymentIntentId: `credit_${Date.now()}`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      kind: "credit",
      amount: 25,
      description: "Test credit",
      reference: `test:dispute-life:credit:${client.user.id}`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: order.id,
      kind: "credit_applied",
      amount: -25,
      description: "Credit applied",
      reference: `order:${order.id}:credit-applied`,
    });
    sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const notificationSpy = sinon.spy(notificationQueue, "add");

    const opened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .field("orderId", encode(order.id))
      .field("reason", "poor_quality")
      .field("description", "The delivered files were incomplete.")
      .attach("files", Buffer.from("fake-pdf"), {
        filename: "proof.pdf",
        contentType: "application/pdf",
      });
    assert.equal(opened.status, 201);

    const stored = await db.Dispute.findOne({ where: { orderId: order.id } });
    assert.ok(stored);
    assert.equal(stored.status, "open");
    assert.ok(stored.responseDeadline);
    assert.equal(stored.clientAttachments.length, 1);
    assert.equal(stored.clientAttachments[0].name, "proof.pdf");
    assert.equal(stored.history.length, 1);
    assert.equal(stored.history[0].type, "opened");

    const providerReply = await request(app)
      .post(`/api/dispute/provider/response/${encode(stored.id)}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ response: "The package was delivered on time." });
    assert.equal(providerReply.status, 201);

    const clientReply = await request(app)
      .post(`/api/dispute/${encode(stored.id)}/client-response`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ response: "One required document is still missing." });
    assert.equal(clientReply.status, 201);

    const adminList = await request(app)
      .get("/api/dispute")
      .query({ status: "open" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.length, 1);
    const row = adminList.body.data[0];
    assert.equal(row.refundable, true, "credit-funded orders must be refundable");
    assert.equal(row.payment.totalEuros, 25);
    assert.equal(row.payment.creditEuros, 25);
    assert.equal(row.payment.remainingEuros, 25);
    assert.equal(row.client.email, client.user.email);
    assert.equal(row.provider.name, provider.provider.name);
    assert.equal(row.serviceTitle, "Dispute Lifecycle Service");
    assert.equal(row.history.length, 3);
    assert.equal(row.history[0].type, "opened");
    assert.equal(row.history[0].attachments.length, 1);
    assert.equal(row.history[1].type, "provider_response");
    assert.equal(row.history[2].type, "client_reply");
    assert.ok(row.responseDeadline);
    assert.equal(row.providerTotalOrders, 1);
    assert.equal(row.providerCancelledOrders, 0);

    const resolved = await request(app)
      .patch(`/api/dispute/${encode(stored.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "buyer_won", note: "Required file was not delivered." });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.success, true);
    assert.equal(resolved.body.refundMethod, "credit");

    await order.reload();
    assert.equal(order.status, "refunded");
    assert.equal(order.refundMethod, "credit");
    assert.ok(order.refundedAt);
    await stored.reload();
    assert.equal(stored.status, "resolved");
    assert.equal(stored.resolution, "buyer_won");
    assert.equal(Number(stored.resolutionAmount), 25);
    assert.equal(stored.history[stored.history.length - 1].type, "resolved");
    assert.equal(
      await ledgerService.getClientBalance(client.user.id),
      25,
    );
    assert.ok(
      notificationSpy.calledWith(
        NOTIFICATION_EVENTS.ORDER.REFUNDED,
        sinon.match({ orderId: order.id, refundMethod: "credit" }),
      ),
    );

    const adminOrders = await request(app)
      .get("/api/order/admin")
      .query({ orderId: encode(order.id) })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminOrders.status, 200);
    assert.equal(adminOrders.body.data.length, 1);
    assert.equal(adminOrders.body.data[0].orderId, encode(order.id));
  });

  it("blocks provider cancellation during an open dispute and requires a reason after dismissal", async () => {
    const provider = await createProvider({ email: "cancel@dispute-life.test" });
    const client = await createClient({ email: "cancel-client@dispute-life.test" });
    const admin = await createAdmin({ email: "cancel-admin@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({ provider, client, service, variant });

    const opened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: encode(order.id),
        reason: "late_delivery",
        description: "The order is running late.",
      });
    assert.equal(opened.status, 201);
    const dispute = await db.Dispute.findOne({ where: { orderId: order.id } });

    const blocked = await request(app)
      .post(`/api/order/provider/${encode(order.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Schedule changed" });
    assert.equal(blocked.status, 409);
    await order.reload();
    assert.equal(order.status, "active");

    const dismissed = await request(app)
      .patch(`/api/dispute/${encode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "cancelled", note: "No action needed" });
    assert.equal(dismissed.status, 200);

    const missingReason = await request(app)
      .post(`/api/order/provider/${encode(order.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({});
    assert.equal(missingReason.status, 422);

    const notificationSpy = sinon.spy(notificationQueue, "add");
    const cancelled = await request(app)
      .post(`/api/order/provider/${encode(order.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Schedule changed" });
    assert.equal(cancelled.status, 200);
    await order.reload();
    assert.equal(order.status, "cancelled");
    assert.equal(order.cancelledBy, "provider");
    assert.equal(order.cancellationReason, "Schedule changed");
    assert.equal(order.refundMethod, "credit");
    assert.ok(
      notificationSpy.calledWith(
        NOTIFICATION_EVENTS.ORDER.CANCELED,
        sinon.match({
          orderId: order.id,
          trigger: "provider_cancelled",
          cancellationReason: "Schedule changed",
        }),
      ),
    );
    const refund = await db.LedgerEntry.findOne({
      where: { orderId: order.id, kind: "refund" },
    });
    assert.ok(refund);
    assert.equal(Number(refund.amount), 25);

    const clientDetail = await request(app)
      .get(`/api/order/client/${encode(order.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientDetail.status, 200);
    assert.equal(clientDetail.body.cancellationReason, "Schedule changed");
    assert.equal(clientDetail.body.cancelledBy, "provider");
    assert.equal(clientDetail.body.refundMethod, "credit");
    assert.ok(clientDetail.body.cancelledAt);
  });

  it("refuses a second buyer_won refund for an order that is already refunded", async () => {
    const provider = await createProvider({ email: "double@dispute-life.test" });
    const client = await createClient({ email: "double-client@dispute-life.test" });
    const admin = await createAdmin({ email: "double-admin@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "cancelled",
      stripePaymentIntentId: `pi_test_legacy_refund_${Date.now()}`,
    });
    await ledgerService.recordRefundCredit({
      order,
      amount: 25,
      reason: "Legacy cancellation refund",
      actorType: "system",
    });
    const dispute = await db.Dispute.create({
      orderId: order.id,
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      reason: "not_delivered",
      description: "Legacy dispute on an already refunded order.",
    });
    const refundStub = sinon.stub(stripeUtils, "createRefund").resolves({
      id: "re_should_not_exist",
      status: "succeeded",
    });

    const resolved = await request(app)
      .patch(`/api/dispute/${encode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "buyer_won", note: "Duplicate" });
    assert.equal(resolved.status, 409);
    assert.equal(refundStub.called, false);
    await dispute.reload();
    assert.equal(dispute.status, "open");
    const refundCount = await db.LedgerEntry.count({
      where: { orderId: order.id, kind: { [Op.in]: ["refund", "refund_card"] } },
    });
    assert.equal(refundCount, 1);
  });

  it("supports partial refunds with a reduced provider payout", async () => {
    const provider = await createProvider({ email: "partial@dispute-life.test" });
    const client = await createClient({ email: "partial-client@dispute-life.test" });
    const admin = await createAdmin({ email: "partial-admin@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
      stripePaymentIntentId: `pi_3PartialRefundTest${Date.now()}`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: order.id,
      kind: "order_payment",
      amount: -25,
      description: "Order payment",
      reference: `order:${order.id}:payment`,
    });
    const opened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: encode(order.id),
        reason: "poor_quality",
        description: "Part of the work was incomplete.",
      });
    assert.equal(opened.status, 201);
    const dispute = await db.Dispute.findOne({ where: { orderId: order.id } });
    const refundStub = sinon.stub(stripeUtils, "createRefund").resolves({
      id: "re_partial_1",
      status: "succeeded",
    });

    const resolved = await request(app)
      .patch(`/api/dispute/${encode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        resolution: "partial_refund",
        refundAmount: 5,
        note: "Five euros refunded for the missing part.",
      });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.refundId, "re_partial_1");
    assert.equal(resolved.body.refundMethod, "card");
    assert.equal(resolved.body.refundAmount, 5);
    assert.equal(refundStub.calledOnce, true);
    assert.equal(refundStub.firstCall.args[0].amount, 500);

    await order.reload();
    assert.equal(order.status, "completed");
    assert.equal(order.refundMethod, "card");
    const payout = await db.Payout.findOne({ where: { orderId: order.id } });
    assert.ok(payout);
    assert.equal(Number(payout.amount), 2000);
    assert.equal(Number(payout.amountToPay), 1600);
    await dispute.reload();
    assert.equal(dispute.status, "resolved");
    assert.equal(dispute.resolution, "partial_refund");
    assert.equal(Number(dispute.resolutionAmount), 5);
    const cardRefund = await db.LedgerEntry.findOne({
      where: { orderId: order.id, kind: "refund_card" },
    });
    assert.equal(Number(cardRefund.amount), 5);
  });

  it("reverts provider_won release failures without exposing internal error text", async () => {
    const provider = await createProvider({ email: "revert@dispute-life.test" });
    const client = await createClient({ email: "revert-client@dispute-life.test" });
    const admin = await createAdmin({ email: "revert-admin@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    const opened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: encode(order.id),
        reason: "other",
        description: "A dispute that will be resolved for the provider.",
      });
    assert.equal(opened.status, 201);
    const dispute = await db.Dispute.findOne({ where: { orderId: order.id } });
    sinon
      .stub(escrowService, "releaseOrderToPayout")
      .rejects(new Error("Secret internal payout error"));

    const resolved = await request(app)
      .patch(`/api/dispute/${encode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "provider_won", note: "Release to provider" });
    assert.equal(resolved.status, 200);
    assert.ok(resolved.body.releaseError);

    await dispute.reload();
    assert.equal(dispute.status, "in_review");
    assert.equal(dispute.resolution, null);
    assert.equal(dispute.resolutionNote, null);
    const lastEvent = dispute.history[dispute.history.length - 1];
    assert.equal(lastEvent.type, "resolution_reverted");
    assert.equal(JSON.stringify(dispute.history).includes("Secret internal"), false);
    const clientView = await request(app)
      .get("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientView.status, 200);
    assert.equal(JSON.stringify(clientView.body).includes("Secret internal"), false);
  });

  it("preserves earlier case history when a dispute is reopened and notifies with the real status", async () => {
    const provider = await createProvider({ email: "reopen@dispute-life.test" });
    const client = await createClient({ email: "reopen-client@dispute-life.test" });
    const admin = await createAdmin({ email: "reopen-admin@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({ provider, client, service, variant });

    const firstOpen = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: encode(order.id),
        reason: "late_delivery",
        description: "First issue.",
      });
    assert.equal(firstOpen.status, 201);
    const dispute = await db.Dispute.findOne({ where: { orderId: order.id } });

    const notificationSpy = sinon.spy(notificationQueue, "add");
    const response = await request(app)
      .post(`/api/dispute/provider/response/${encode(dispute.id)}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ response: "Here is the delivery proof." });
    assert.equal(response.status, 201);
    assert.ok(
      notificationSpy.calledWith(
        NOTIFICATION_EVENTS.DISPUTE.UPDATED,
        sinon.match({ disputeId: dispute.id, status: "open" }),
      ),
    );

    const dismissed = await request(app)
      .patch(`/api/dispute/${encode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "cancelled", note: "Dismissed first case" });
    assert.equal(dismissed.status, 200);

    const reopened = await request(app)
      .post("/api/dispute")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        orderId: encode(order.id),
        reason: "poor_quality",
        description: "Second issue after delivery.",
      });
    assert.equal(reopened.status, 201);
    await dispute.reload();
    assert.equal(dispute.status, "open");
    assert.equal(dispute.reopenCount, 1);
    assert.equal(dispute.providerResponse, null);
    assert.equal(dispute.reason, "poor_quality");
    const types = dispute.history.map((event) => event.type);
    assert.deepEqual(types, [
      "opened",
      "provider_response",
      "resolved",
      "reopened",
      "opened",
    ]);
    const reopenedEvent = dispute.history.find(
      (event) => event.type === "reopened",
    );
    assert.equal(
      reopenedEvent.meta.previousProviderResponse,
      "Here is the delivery proof.",
    );
    assert.equal(reopenedEvent.meta.previousResolution, "cancelled");
    assert.ok(new Date(dispute.responseDeadline).getTime() > Date.now());
  });
});

describe("E2E: review window and overdue reminders", () => {
  it("reminds the client before auto-release and escalates overdue one-time orders", async () => {
    const provider = await createProvider({ email: "remind@dispute-life.test" });
    const client = await createClient({ email: "remind-client@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const now = new Date("2026-12-16T10:00:00.000Z");
    const reviewOrder = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
      reviewEndsAt: new Date(now.getTime() + 6 * 60 * 60 * 1000),
    });
    const overdueOrder = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "active",
      dueAt: new Date(now.getTime() - 60 * 60 * 1000),
    });
    const emailSpy = sinon.spy(emailQueue, "add");

    const summary = await runOrderDeadlineReminders({ now, windowHours: 24 });
    assert.deepEqual(summary, {
      remindersCompletion: 0,
      remindersAcceptance: 0,
      remindersReview: 1,
      remindersOverdue: 1,
      failures: 0,
    });

    await reviewOrder.reload();
    await overdueOrder.reload();
    assert.ok(reviewOrder.reviewReminderSentAt);
    assert.ok(overdueOrder.overdueReminderSentAt);

    const userNotifications = await db.Notification.findAll({
      where: { userId: client.user.id },
    });
    assert.equal(userNotifications.length, 2);
    assert.ok(userNotifications.some((item) => item.metadata.orderId === reviewOrder.id));
    assert.ok(
      userNotifications.some(
        (item) =>
          item.metadata.orderId === overdueOrder.id && item.tag === "overdue",
      ),
    );
    const providerNotifications = await db.Notification.findAll({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.equal(providerNotifications.length, 1);
    assert.equal(providerNotifications[0].metadata.orderId, overdueOrder.id);
    const subjects = emailSpy.getCalls().map((call) => call.args[1].subject);
    assert.ok(subjects.some((subject) => /review window/i.test(subject)));
    assert.ok(subjects.some((subject) => /overdue/i.test(subject)));

    const emailCountBefore = emailSpy.callCount;
    const second = await runOrderDeadlineReminders({ now, windowHours: 24 });
    assert.deepEqual(second, {
      remindersCompletion: 0,
      remindersAcceptance: 0,
      remindersReview: 0,
      remindersOverdue: 0,
      failures: 0,
    });
    assert.equal(emailSpy.callCount, emailCountBefore);
  });
});

describe("E2E: order and dispute notification handlers", () => {
  it("runs cancellation, refund, accepted, dispute raised and dispute updated handlers", async () => {
    const provider = await createProvider({ email: "notify@dispute-life.test" });
    const client = await createClient({ email: "notify-client@dispute-life.test" });
    const { service, variant } = await seedService(provider);
    const order = await seedOrder({ provider, client, service, variant });
    sinon.stub(emailQueue, "add").resolves();

    await handleOrderAccepted({ orderId: order.id });
    await request(app)
      .post(`/api/order/client/${encode(order.id)}/cancel`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ reason: "Changed my mind" })
      .expect(200);
    await handleCancellationRequested({ orderId: order.id });
    await handleOrderCanceled({
      orderId: order.id,
      cancelledBy: "provider",
      cancellationReason: "Schedule changed",
      refundMethod: "credit",
    });
    await handleOrderRefunded({
      orderId: order.id,
      refundMethod: "card",
      refundAmount: 5,
      reason: "Partial refund after dispute review",
    });

    const dispute = await db.Dispute.create({
      orderId: order.id,
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      reason: "poor_quality",
      description: "Handler dispute description.",
      history: [
        {
          id: "ev_handler_1",
          type: "opened",
          actor: "client",
          at: new Date().toISOString(),
          text: "Handler dispute description.",
        },
      ],
    });
    await handleDisputeRaised({ disputeId: dispute.id });
    await handleDisputeUpdated({ disputeId: dispute.id });

    const userNotifications = await db.Notification.findAll({
      where: { userId: client.user.id },
    });
    const titles = userNotifications.map((item) => item.title);
    assert.ok(titles.includes("Order accepted"));
    assert.ok(titles.includes("Order cancelled"));
    assert.ok(titles.includes("Order refunded"));
    assert.ok(titles.includes("Dispute opened"));
    assert.ok(titles.includes("Dispute updated"));
    assert.equal(
      userNotifications.some((item) =>
        String(item.message || "").includes("undefined"),
      ),
      false,
    );
    const providerNotifications = await db.Notification.findAll({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.ok(
      providerNotifications.some(
        (item) => item.title === "Cancellation requested",
      ),
    );
  });
});
