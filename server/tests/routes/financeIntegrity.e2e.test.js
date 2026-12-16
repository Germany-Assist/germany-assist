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
import stripeUtils from "../../src/utils/stripe.util.js";
import stripeProcessor from "../../src/jobs/processors/stripe.processor.js";
import escrowService from "../../src/services/escrow.service.js";
import ledgerService from "../../src/services/ledger.service.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

let counter = 0;
function encode(id) {
  return hashIdUtil.hashIdEncode(id);
}

async function createProvider({ email = "provider@finance-sec.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Finance Security Provider",
    about: "Provider used by finance security tests.",
    description: "Provider used by finance security tests.",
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

async function createClient({ email = "client@finance-sec.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Clara",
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

async function seedService(
  provider,
  { title = "Finance Security Service", price = 25 } = {},
) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service used by finance security tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    label: "Basic",
    price,
    deliveryTime: 3,
  });
  return { service, variant };
}

async function createOrder({
  provider,
  client,
  service,
  variant,
  status = "active",
  amount = 2500,
  acceptanceDeadline = null,
  stripePaymentIntentId = null,
}) {
  counter += 1;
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
      `pi_3FinanceSec${Date.now()}_${counter}_${Math.random().toString(36).slice(2, 7)}`,
    acceptanceDeadline,
  });
}

async function addCredit(client, amount, reference) {
  return ledgerService.postEntry({
    userId: client.user.id,
    kind: "credit",
    amount,
    description: "Test account credit",
    reference: reference || `test:finance-sec:credit:${client.user.id}:${Date.now()}`,
  });
}

function payRequest({ client, service, variant, idempotencyKey = null }) {
  let req = request(app)
    .get("/api/order/pay")
    .query({
      serviceId: encode(service.id),
      optionId: encode(variant.id),
      type: "oneTime",
    })
    .set("Authorization", `Bearer ${client.token}`);
  if (idempotencyKey) req = req.set("idempotency-key", idempotencyKey);
  return req;
}

function stubPaymentIntents() {
  const calls = [];
  const stub = sinon
    .stub(stripeUtils, "createPaymentIntent")
    .callsFake(async (args) => {
      counter += 1;
      const id = `pi_3FinStub${Date.now()}_${counter}`;
      const record = { id, args };
      calls.push(record);
      return { id, client_secret: `${id}_secret` };
    });
  return { stub, calls };
}

function successEventFor(call, eventId = null) {
  return {
    id: eventId || `evt_${call.id}`,
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: call.id,
        amount: Math.round(Number(call.args.amount) * 100),
        currency: "eur",
        metadata: call.args.metadata,
      },
    },
  };
}

function eventForCall(call, type, eventId = null) {
  return {
    id: eventId || `evt_${type}_${call.id}`,
    type,
    data: {
      object: {
        id: call.id,
        amount: Math.round(Number(call.args.amount) * 100),
        currency: "eur",
        metadata: call.args.metadata,
      },
    },
  };
}

beforeEach(async () => {
  counter = 0;
  await initDatabase(false);
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("SEC-07: order state transition safety", () => {
  it("rejects closing an order after it was cancelled", async () => {
    sinon.stub(stripeUtils, "createRefund").resolves({
      id: "re_cancel_1",
      status: "succeeded",
    });
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const order = await createOrder({ provider, client, service, variant });

    const cancelled = await request(app)
      .post(`/api/order/provider/${encode(order.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Schedule changed" });
    assert.equal(cancelled.status, 200);

    const closed = await request(app)
      .post(`/api/order/serviceProvider/close/${encode(order.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(closed.status, 404);

    await order.reload();
    assert.equal(order.status, "cancelled");
    assert.equal(await db.Payout.count({ where: { orderId: order.id } }), 0);
  });

  it("serialises close against a concurrent cancellation holding the order lock", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const order = await createOrder({ provider, client, service, variant });

    const lockTx = await sequelize.transaction();
    try {
      await db.Order.findByPk(order.id, {
        transaction: lockTx,
        lock: lockTx.LOCK.UPDATE,
      });
      const closePromise = request(app)
        .post(`/api/order/serviceProvider/close/${encode(order.id)}`)
        .set("Authorization", `Bearer ${provider.token}`)
        .then((res) => res);
      await new Promise((resolve) => setTimeout(resolve, 150));
      await db.Order.update(
        {
          status: "cancelled",
          cancelledAt: new Date(),
          cancelledBy: "provider",
          cancellationReason: "Concurrent cancel",
        },
        { where: { id: order.id }, transaction: lockTx },
      );
      await lockTx.commit();
      const closed = await closePromise;
      assert.equal(closed.status, 404);
    } finally {
      if (!lockTx.finished) await lockTx.rollback();
    }

    await order.reload();
    assert.equal(order.status, "cancelled");
    assert.equal(await db.Payout.count({ where: { orderId: order.id } }), 0);
  });

  it("refuses provider cancellation once a close transition has committed", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const order = await createOrder({ provider, client, service, variant });

    const lockTx = await sequelize.transaction();
    try {
      await db.Order.findByPk(order.id, {
        transaction: lockTx,
        lock: lockTx.LOCK.UPDATE,
      });
      const cancelPromise = request(app)
        .post(`/api/order/provider/${encode(order.id)}/cancel`)
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ reason: "Late cancel" })
        .then((res) => res);
      await new Promise((resolve) => setTimeout(resolve, 150));
      await db.Order.update(
        {
          status: "pending_completion",
          deliveredAt: new Date(),
          reviewEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
        { where: { id: order.id }, transaction: lockTx },
      );
      await lockTx.commit();
      const cancelled = await cancelPromise;
      assert.equal(cancelled.status, 409);
    } finally {
      if (!lockTx.finished) await lockTx.rollback();
    }

    await order.reload();
    assert.equal(order.status, "pending_completion");
  });

  it("refuses closing an active order that already has refund ledger state", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const order = await createOrder({ provider, client, service, variant });
    await ledgerService.recordRefundCredit({
      order,
      amount: 5,
      reason: "Stale refund",
      reference: `test:stale-refund:${order.id}`,
    });

    const closed = await request(app)
      .post(`/api/order/serviceProvider/close/${encode(order.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(closed.status, 409);
    await order.reload();
    assert.equal(order.status, "active");
  });

  it("blocks confirming or releasing refunded/cancelled orders and keeps the normal flow working", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);

    const refunded = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: refunded.id,
      kind: "order_payment",
      amount: -25,
      reference: `order:${refunded.id}:payment`,
    });
    await ledgerService.postEntry({
      userId: client.user.id,
      orderId: refunded.id,
      kind: "refund",
      amount: 25,
      reference: `order:${refunded.id}:refund`,
    });
    const confirmRefunded = await request(app)
      .post(`/api/order/client/${encode(refunded.id)}/confirm`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(confirmRefunded.status, 409);
    await refunded.reload();
    assert.equal(refunded.status, "pending_completion");
    assert.equal(await db.Payout.count({ where: { orderId: refunded.id } }), 0);

    const cancelled = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "cancelled",
    });
    await assert.rejects(
      escrowService.releaseOrderToPayout({
        orderId: cancelled.id,
        notify: false,
      }),
      (error) => error.httpCode === 409,
    );
    assert.equal(await db.Payout.count({ where: { orderId: cancelled.id } }), 0);

    const normal = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() + 60 * 60 * 1000),
    });
    const accepted = await request(app)
      .post(`/api/order/provider/${encode(normal.id)}/accept`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(accepted.status, 200);
    const closed = await request(app)
      .post(`/api/order/serviceProvider/close/${encode(normal.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(closed.status, 200);
    const confirmed = await request(app)
      .post(`/api/order/client/${encode(normal.id)}/confirm`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(confirmed.status, 200);
    await normal.reload();
    assert.equal(normal.status, "completed");
    const payout = await db.Payout.findOne({ where: { orderId: normal.id } });
    assert.ok(payout, "normal escrow release creates the provider payout");
  });
});

describe("SEC-06: credit reservation and checkout safety", () => {
  it("prevents two parallel payOrder calls from spending the same credit", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { stub, calls } = stubPaymentIntents();

    const [first, second] = await Promise.all([
      payRequest({ client, service, variant }),
      payRequest({ client, service, variant }),
    ]);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.equal(stub.callCount, 2);
    const credits = [
      Number(first.body.message.creditApplied),
      Number(second.body.message.creditApplied),
    ].sort((a, b) => a - b);
    assert.deepEqual(credits, [0, 15]);
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 15);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
    const active = await db.CreditReservation.findAll({
      where: { userId: client.user.id, status: "reserved" },
    });
    // The card-only attempt reserves 0; only one attempt holds the credit.
    assert.equal(
      active.filter((row) => Number(row.amountEuros) > 0).length,
      1,
    );
    assert.equal(
      active.reduce((sum, row) => sum + Number(row.amountEuros), 0),
      15,
    );

    for (const call of calls) {
      await stripeProcessor({
        id: `job-${call.id}`,
        data: { event: successEventFor(call) },
      });
    }
    const orders = await db.Order.findAll({
      where: { userId: client.user.id, serviceId: service.id },
    });
    assert.equal(orders.length, 2);
    const applied = await db.LedgerEntry.findAll({
      where: {
        userId: client.user.id,
        kind: "credit_applied",
      },
    });
    assert.equal(applied.length, 1);
    assert.equal(Number(applied[0].amount), -15);
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
    const reservations = await db.CreditReservation.findAll({
      where: { userId: client.user.id },
    });
    assert.ok(reservations.every((row) => row.status === "consumed"));
  });

  it("refunds a card payment that claims credit without a server reservation", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_forged_1", status: "succeeded" });
    const piId = `pi_3Forged${Date.now()}`;
    const event = {
      id: `evt_forged_${Date.now()}`,
      type: "payment_intent.succeeded",
      data: {
        object: {
          id: piId,
          amount: 1000,
          currency: "eur",
          metadata: {
            serviceId: String(service.id),
            userId: String(client.user.id),
            serviceProviderId: String(provider.provider.id),
            relatedType: "oneTime",
            relatedId: String(variant.id),
            orderAmountEuros: "25",
            creditAppliedEuros: "15",
            deliveryDays: "3",
          },
        },
      },
    };

    await stripeProcessor({ id: "job-forged", data: { event } });
    assert.equal(refundStub.calledOnce, true);
    assert.equal(refundStub.firstCall.args[0].paymentIntentId, piId);
    assert.equal(
      await db.Order.count({ where: { stripePaymentIntentId: piId } }),
      0,
    );
    const storedEvent = await db.StripeEvent.findByPk(event.id);
    assert.equal(storedEvent.status, "processed");
  });

  it("refunds expired and insufficiently backed reservations without creating an order", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { calls } = stubPaymentIntents();
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_invalid_res", status: "succeeded" });

    const expiredPay = await payRequest({ client, service, variant });
    assert.equal(expiredPay.status, 200);
    const expiredReservation = await db.CreditReservation.findOne({
      where: { userId: client.user.id, status: "reserved" },
    });
    assert.ok(expiredReservation);
    await expiredReservation.update({
      expiresAt: new Date(Date.now() - 60 * 1000),
    });
    await stripeProcessor({
      id: "job-expired-reservation",
      data: { event: successEventFor(calls[0]) },
    });
    assert.equal(refundStub.calledOnce, true);
    assert.equal(
      await db.Order.count({
        where: { stripePaymentIntentId: calls[0].id },
      }),
      0,
    );
    await expiredReservation.reload();
    assert.equal(expiredReservation.status, "released");
    assert.equal(await ledgerService.getClientBalance(client.user.id), 15);

    const secondPay = await payRequest({ client, service, variant });
    assert.equal(secondPay.status, 200);
    const secondReservation = await db.CreditReservation.findOne({
      where: { userId: client.user.id, status: "reserved" },
    });
    assert.ok(secondReservation);
    // Simulate an out-of-band debit that consumed the ledger credit after the
    // reservation was created.
    await ledgerService.postEntry({
      userId: client.user.id,
      kind: "credit_applied",
      amount: -15,
      description: "Out-of-band debit",
      reference: `test:out-of-band-debit:${client.user.id}`,
    });
    await stripeProcessor({
      id: "job-insufficient-reservation",
      data: { event: successEventFor(calls[1]) },
    });
    assert.equal(refundStub.callCount, 2);
    assert.equal(
      await db.Order.count({
        where: { stripePaymentIntentId: calls[1].id },
      }),
      0,
    );
    await secondReservation.reload();
    assert.equal(secondReservation.status, "released");
    assert.equal(secondReservation.releaseReason, "insufficient_credit");
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
  });

  it("releases reservations on payment failure and cancellation events", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { calls } = stubPaymentIntents();

    const firstPay = await payRequest({ client, service, variant });
    assert.equal(firstPay.status, 200);
    await stripeProcessor({
      id: "job-failed",
      data: {
        event: eventForCall(calls[0], "payment_intent.payment_failed"),
      },
    });
    let reservation = await db.CreditReservation.findOne({
      where: { userId: client.user.id },
      order: [["id", "DESC"]],
    });
    assert.equal(reservation.status, "released");
    assert.equal(reservation.releaseReason, "payment_failed");
    assert.equal(await ledgerService.getClientBalance(client.user.id), 15);

    const secondPay = await payRequest({ client, service, variant });
    assert.equal(secondPay.status, 200);
    await stripeProcessor({
      id: "job-canceled",
      data: {
        event: eventForCall(calls[1], "payment_intent.canceled"),
      },
    });
    reservation = await db.CreditReservation.findOne({
      where: { userId: client.user.id },
      order: [["id", "DESC"]],
    });
    assert.equal(reservation.status, "released");
    assert.equal(reservation.releaseReason, "payment_canceled");
    assert.equal(await ledgerService.getClientBalance(client.user.id), 15);
    assert.equal(
      await db.Order.count({ where: { userId: client.user.id } }),
      0,
    );
  });

  it("does not double-debit when the same PaymentIntent webhook is retried", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { calls } = stubPaymentIntents();

    const pay = await payRequest({ client, service, variant });
    assert.equal(pay.status, 200);
    const event = successEventFor(calls[0]);
    await stripeProcessor({ id: "job-retry-1", data: { event } });
    await stripeProcessor({ id: "job-retry-2", data: { event } });
    await stripeProcessor({
      id: "job-retry-3",
      data: { event: { ...event, id: `${event.id}_second` } },
    });

    assert.equal(
      await db.Order.count({
        where: { stripePaymentIntentId: calls[0].id },
      }),
      1,
    );
    assert.equal(
      await db.LedgerEntry.count({
        where: { userId: client.user.id, kind: "credit_applied" },
      }),
      1,
    );
    assert.equal(
      await db.LedgerEntry.count({
        where: { userId: client.user.id, kind: "order_payment" },
      }),
      1,
    );
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
  });

  it("rejects a second PaymentIntent reusing an already consumed credit reservation", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { calls } = stubPaymentIntents();
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_duplicate_pi", status: "succeeded" });

    const pay = await payRequest({ client, service, variant });
    assert.equal(pay.status, 200);
    await stripeProcessor({
      id: "job-first-intent",
      data: { event: successEventFor(calls[0]) },
    });

    const secondPiId = `pi_3Duplicate${Date.now()}`;
    const secondEvent = successEventFor(calls[0], `evt_duplicate_${Date.now()}`);
    secondEvent.data.object.id = secondPiId;
    await stripeProcessor({
      id: "job-second-intent",
      data: { event: secondEvent },
    });

    assert.equal(refundStub.calledOnce, true);
    assert.equal(refundStub.firstCall.args[0].paymentIntentId, secondPiId);
    assert.equal(
      await db.Order.count({ where: { userId: client.user.id } }),
      1,
    );
    assert.equal(
      await db.LedgerEntry.count({
        where: { userId: client.user.id, kind: "credit_applied" },
      }),
      1,
    );
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
  });

  it("reuses one reservation when a card checkout is retried with the same idempotency key", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 15);
    const { calls } = stubPaymentIntents();
    const key = `idem-card-${Date.now()}`;

    const [first, second] = await Promise.all([
      payRequest({ client, service, variant, idempotencyKey: key }),
      payRequest({ client, service, variant, idempotencyKey: key }),
    ]);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.ok(first.body.message.clientSecret);
    assert.ok(second.body.message.clientSecret);
    assert.equal(calls.length, 2);
    assert.ok(
      calls.every(
        (call) =>
          call.args.idempotencyKey === key &&
          call.args.metadata.creditReservationRef ===
            calls[0].args.metadata.creditReservationRef,
      ),
    );
    const reservations = await db.CreditReservation.findAll({
      where: { userId: client.user.id },
    });
    assert.equal(reservations.length, 1);
    assert.equal(reservations[0].status, "reserved");
    assert.equal(Number(reservations[0].amountEuros), 15);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
  });

  it("serialises concurrent credit-only checkouts so only one order is credit funded", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 25);
    const { stub } = stubPaymentIntents();

    const [first, second] = await Promise.all([
      payRequest({ client, service, variant }),
      payRequest({ client, service, variant }),
    ]);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    const responses = [first.body.message, second.body.message];
    const creditOnly = responses.filter((message) => message.success === true);
    assert.equal(creditOnly.length, 1);
    assert.equal(creditOnly[0].creditApplied, 25);
    const cardCheckout = responses.find((message) => message.clientSecret);
    assert.ok(cardCheckout, "the second checkout should ask for a card charge");
    assert.equal(cardCheckout.creditApplied, 0);
    assert.equal(cardCheckout.amountDue, 25);
    assert.equal(stub.callCount, 1);
    assert.equal(stub.firstCall.args[0].amount, 25);

    assert.equal(
      await db.Order.count({
        where: { userId: client.user.id, serviceId: service.id },
      }),
      1,
    );
    assert.equal(
      await db.LedgerEntry.count({
        where: { userId: client.user.id, kind: "credit_applied" },
      }),
      1,
    );
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
  });

  it("makes concurrent credit-only requests idempotent per idempotency key", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 25);
    const key = `idem-credit-${Date.now()}`;

    const [first, second] = await Promise.all([
      payRequest({ client, service, variant, idempotencyKey: key }),
      payRequest({ client, service, variant, idempotencyKey: key }),
    ]);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.equal(first.body.message.success, true);
    assert.equal(second.body.message.success, true);
    assert.equal(first.body.message.creditApplied, 25);
    assert.equal(second.body.message.creditApplied, 25);

    assert.equal(
      await db.Order.count({
        where: { userId: client.user.id, serviceId: service.id },
      }),
      1,
    );
    assert.equal(
      await db.LedgerEntry.count({
        where: { userId: client.user.id, kind: "credit_applied" },
      }),
      1,
    );
    const reservations = await db.CreditReservation.findAll({
      where: { userId: client.user.id },
    });
    assert.equal(reservations.length, 1);
    assert.equal(reservations[0].status, "consumed");
    assert.equal(Number(reservations[0].amountEuros), 25);
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 0);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);
  });

  it("makes concurrent free orders idempotent per idempotency key", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 0 });
    const key = `idem-free-${Date.now()}`;

    const [first, second] = await Promise.all([
      payRequest({ client, service, variant, idempotencyKey: key }),
      payRequest({ client, service, variant, idempotencyKey: key }),
    ]);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.equal(first.body.success, true);
    assert.equal(second.body.success, true);
    assert.equal(
      await db.Order.count({
        where: { userId: client.user.id, serviceId: service.id },
      }),
      1,
    );
    const reservations = await db.CreditReservation.findAll({
      where: { userId: client.user.id },
    });
    assert.equal(reservations.length, 1);
    assert.equal(reservations[0].status, "consumed");
    assert.equal(Number(reservations[0].amountEuros), 0);
  });

  it("returns credit to the client when a credit-funded order is declined", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 25);

    const pay = await payRequest({ client, service, variant });
    assert.equal(pay.status, 200);
    assert.equal(pay.body.message.success, true);
    assert.equal(await ledgerService.getClientBalance(client.user.id), 0);

    const order = await db.Order.findOne({
      where: { userId: client.user.id, serviceId: service.id },
    });
    assert.ok(order);
    const declined = await request(app)
      .post(`/api/order/provider/${encode(order.id)}/decline`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Cannot deliver" });
    assert.equal(declined.status, 200);
    await order.reload();
    assert.equal(order.status, "cancelled");
    assert.equal(order.refundMethod, "credit");
    assert.equal(await ledgerService.getClientBalance(client.user.id), 25);
    assert.equal(
      await ledgerService.getRawClientBalance(client.user.id),
      25,
    );
  });
});
