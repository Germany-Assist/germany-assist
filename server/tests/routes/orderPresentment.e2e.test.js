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
import ledgerService from "../../src/services/ledger.service.js";
import { STRIPE_EVENTS } from "../../src/configs/constants.js";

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

async function createProvider({ email = "provider@presentment.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Presentment Provider",
    about: "Provider used by multi-currency checkout tests.",
    description: "Provider used by multi-currency checkout tests.",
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

async function createClient({ email = "client@presentment.test" } = {}) {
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
  { title = "Presentment Service", price = 25 } = {},
) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service used by multi-currency checkout tests.",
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

async function addCredit(client, amount) {
  return ledgerService.postEntry({
    userId: client.user.id,
    kind: "credit",
    amount,
    description: "Test account credit",
    reference: `test:presentment:credit:${client.user.id}:${Date.now()}`,
  });
}

function payRequest({ client, service, variant, currency = null, idempotencyKey = null }) {
  const query = {
    serviceId: encode(service.id),
    optionId: encode(variant.id),
    type: "oneTime",
  };
  if (currency) query.currency = currency;
  let req = request(app)
    .get("/api/order/pay")
    .query(query)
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
      const id = `pi_3Presentment${Date.now()}_${counter}`;
      calls.push({ id, args });
      return { id, client_secret: `${id}_secret` };
    });
  return { stub, calls };
}

function successEventFor(call, { currency = "eur", amountCents = null } = {}) {
  return {
    id: `evt_${call.id}`,
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: call.id,
        amount:
          amountCents ?? Math.round(Number(call.args.amount) * 100),
        currency,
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

describe("E2E: multi-currency checkout (presentment currency)", () => {
  it("passes the requested presentment currency to Stripe and the checkout metadata", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, { price: 25 });
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant, currency: "usd" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].args.currency, "usd");
    assert.equal(calls[0].args.metadata.presentmentCurrency, "usd");
    assert.equal(Number(calls[0].args.metadata.orderAmountEuros), 25);
  });

  it("defaults to EUR when no currency is requested", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "default@presentment.test" });
    const { service, variant } = await seedService(provider);
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(calls[0].args.currency, "eur");
    assert.equal(calls[0].args.metadata.presentmentCurrency, "eur");
  });

  it("rejects an unsupported checkout currency before calling Stripe", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "badccy@presentment.test" });
    const { service, variant } = await seedService(provider);
    const { stub, calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant, currency: "xyz" });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(calls.length, 0);
    assert.equal(stub.callCount, 0);
  });

  it("rejects a non-EUR checkout when platform credit would be applied", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "credit@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 10);
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant, currency: "usd" });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(calls.length, 0, "no PaymentIntent may be created");
    // The credit hold is released again, so the client balance is untouched.
    assert.equal(await ledgerService.getRawClientBalance(client.user.id), 10);
    const active = await db.CreditReservation.findAll({
      where: { userId: client.user.id, status: "reserved" },
    });
    assert.equal(
      active.filter((row) => Number(row.amountEuros) > 0).length,
      0,
      "no credit hold may stay reserved after the rejection",
    );
  });

  it("still applies platform credit to an EUR checkout", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "eurcredit@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 10);
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(Number(res.body.message.creditApplied), 10);
    assert.equal(calls[0].args.currency, "eur");
  });

  it("rejects an idempotency key reused with a different currency", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "idem@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    stubPaymentIntents();

    const first = await payRequest({
      client,
      service,
      variant,
      currency: "usd",
      idempotencyKey: "presentment-idem-1",
    });
    assert.equal(first.status, 200, JSON.stringify(first.body));

    const second = await payRequest({
      client,
      service,
      variant,
      currency: "eur",
      idempotencyKey: "presentment-idem-1",
    });
    assert.equal(second.status, 409, JSON.stringify(second.body));
  });
});

describe("E2E: webhook presentment storage and EUR ledger", () => {
  it("stores the USD presentment and books the EUR ledger amount", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "webhook@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant, currency: "usd" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const call = calls[0];

    // The client was charged 2500 cents in USD; the order price is EUR 25.
    await stripeProcessor({
      id: `job-${call.id}`,
      data: {
        event: successEventFor(call, { currency: "usd", amountCents: 2500 }),
      },
    });

    const order = await db.Order.findOne({
      where: { stripePaymentIntentId: call.id },
    });
    assert.ok(order, "the webhook must create the order");
    assert.equal(order.currency, "eur", "the ledger currency stays EUR");
    assert.equal(Number(order.amount), 2500, "the order amount stays EUR cents");
    assert.equal(order.presentmentCurrency, "usd");
    assert.equal(Number(order.presentmentAmount), 2500);

    const payment = await db.LedgerEntry.findOne({
      where: { userId: client.user.id, kind: "order_payment" },
    });
    assert.ok(payment, "the checkout must be booked to the ledger");
    assert.equal(
      Number(payment.amount),
      -25,
      "the ledger books the EUR cash amount, not the USD presentment",
    );
    assert.equal(payment.currency, "eur");
  });

  it("keeps EUR webhook behavior unchanged", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "eurwh@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    const { calls } = stubPaymentIntents();

    const res = await payRequest({ client, service, variant });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const call = calls[0];

    await stripeProcessor({
      id: `job-${call.id}`,
      data: { event: successEventFor(call, { currency: "eur" }) },
    });

    const order = await db.Order.findOne({
      where: { stripePaymentIntentId: call.id },
    });
    assert.ok(order);
    assert.equal(order.currency, "eur");
    assert.equal(Number(order.amount), 2500);
    assert.equal(order.presentmentCurrency, "eur");
    assert.equal(Number(order.presentmentAmount), 2500);

    const payment = await db.LedgerEntry.findOne({
      where: { userId: client.user.id, kind: "order_payment" },
    });
    assert.equal(Number(payment.amount), -25);
    assert.equal(payment.currency, "eur");
  });

  it("refunds a non-EUR charge that carries no EUR order amount and creates no order", async () => {
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_presentment", status: "succeeded" });
    const piId = `pi_3NoEurMeta${Date.now()}`;
    const event = {
      id: `evt_${piId}`,
      type: "payment_intent.succeeded",
      data: {
        object: {
          id: piId,
          amount: 2500,
          currency: "usd",
          metadata: {
            serviceId: "1",
            userId: "1",
            serviceProviderId: "1",
            relatedType: "oneTime",
            relatedId: "1",
            // orderAmountEuros deliberately missing
          },
        },
      },
    };

    await stripeProcessor({ id: "job-no-eur-meta", data: { event } });

    assert.equal(refundStub.callCount, 1, "the charge must be refunded");
    assert.equal(refundStub.firstCall.args[0].paymentIntentId, piId);
    assert.equal(
      await db.Order.count({ where: { stripePaymentIntentId: piId } }),
      0,
      "no order may be created without a derivable EUR amount",
    );
    const stored = await db.StripeEvent.findByPk(event.id);
    assert.equal(stored?.status, "processed");
  });

  it("refunds a non-EUR charge that claims platform credit (fail closed)", async () => {
    const provider = await createProvider();
    const client = await createClient({ email: "creditwh@presentment.test" });
    const { service, variant } = await seedService(provider, { price: 25 });
    await addCredit(client, 10);
    // Reserve credit the way checkout does, then simulate a non-EUR charge
    // claiming that credit. The checkout API rejects this combination, so the
    // webhook must fail closed as defense in depth.
    const reserveTx = await sequelize.transaction();
    let reservation;
    try {
      reservation = await ledgerService.reserveCredit({
        userId: client.user.id,
        amountEuros: 10,
        reference: `checkout:test-currency-mismatch:${Date.now()}`,
        idempotencyKey: null,
        metadata: {
          checkout: {
            serviceId: service.id,
            optionId: variant.id,
            relatedType: "oneTime",
            serviceProviderId: provider.provider.id,
            orderAmountEuros: 25,
          },
        },
        transaction: reserveTx,
      });
      await reserveTx.commit();
    } catch (error) {
      if (!reserveTx.finished) await reserveTx.rollback();
      throw error;
    }
    const refundStub = sinon
      .stub(stripeUtils, "createRefund")
      .resolves({ id: "re_currency_mismatch", status: "succeeded" });
    const piId = `pi_3CreditMismatch${Date.now()}`;
    const event = {
      id: `evt_${piId}`,
      type: "payment_intent.succeeded",
      data: {
        object: {
          id: piId,
          amount: 1500,
          currency: "usd",
          metadata: {
            serviceId: String(service.id),
            userId: String(client.user.id),
            serviceProviderId: String(provider.provider.id),
            relatedType: "oneTime",
            relatedId: String(variant.id),
            orderAmountEuros: "25",
            creditAppliedEuros: "10",
            creditReservationRef: reservation.reference,
            deliveryDays: "3",
          },
        },
      },
    };

    await stripeProcessor({ id: "job-currency-mismatch", data: { event } });

    assert.equal(refundStub.callCount, 1, "the charge must be refunded");
    assert.equal(
      await db.Order.count({ where: { stripePaymentIntentId: piId } }),
      0,
      "no order may be created for a non-EUR charge with credit",
    );
    const stored = await db.CreditReservation.findByPk(reservation.id);
    assert.equal(
      stored?.status,
      "released",
      "the credit hold must be released again",
    );
  });

  it("records and acknowledges Connect/payout events without side effects", async () => {
    const types = [
      STRIPE_EVENTS.TRANSFER_CREATED,
      STRIPE_EVENTS.TRANSFER_REVERSED,
      STRIPE_EVENTS.PAYOUT_PAID,
      STRIPE_EVENTS.PAYOUT_FAILED,
      STRIPE_EVENTS.ACCOUNT_UPDATED,
    ];
    for (const type of types) {
      const event = {
        id: `evt_${type.replace(/\./g, "_")}_${Date.now()}`,
        type,
        data: { object: { id: `obj_${counter++}` } },
      };
      await stripeProcessor({ id: `job-${event.id}`, data: { event } });
      const stored = await db.StripeEvent.findByPk(event.id);
      assert.equal(
        stored?.status,
        "processed",
        `${type} must be recorded and acknowledged`,
      );
    }
    assert.equal(await db.Order.count(), 0, "no orders may be created");
  });
});
