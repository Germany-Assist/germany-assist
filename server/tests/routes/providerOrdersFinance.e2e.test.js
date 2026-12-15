import { describe, it, beforeEach, afterEach, after } from "node:test";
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

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = "provider@orders-finance.test",
  role = "service_provider_root",
  provider = null,
} = {}) {
  const owner =
    provider ||
    (await db.ServiceProvider.create({
      name: "Orders Finance Provider",
      about: "A provider used by the orders and finance tests.",
      description: "A provider used by the orders and finance tests.",
      phoneNumber: "+4915112345678",
      email: `profile-${email}`,
      type: "company",
      isVerified: true,
    }));
  const user = await db.User.create(
    {
      firstName: role === "service_provider_rep" ? "Rene" : "Petra",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: {
        role,
        relatedType: "ServiceProvider",
        relatedId: owner.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(user.id, roleTemplates[role]);
  return {
    provider: owner,
    user,
    token: tokenFor(user, {
      role,
      relatedType: "ServiceProvider",
      relatedId: owner.id,
    }),
  };
}

async function createClient({ email = "client@orders-finance.test" } = {}) {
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

async function seedService(provider, { title = "Orders Finance Service" } = {}) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service created for provider orders and finance tests.",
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
async function createOrder({
  provider,
  client,
  service,
  variant,
  status = "active",
  acceptanceDeadline = null,
  amount = 2500,
  createdAt = null,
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
    stripePaymentIntentId: `pi_test_orders_finance_${orderCounter}_${Date.now()}`,
    acceptanceDeadline,
    ...(createdAt ? { createdAt, updatedAt: createdAt } : {}),
  });
}

beforeEach(async () => {
  orderCounter = 0;
  await initDatabase(false);
});

afterEach(() => {});

after(async () => {
  await sequelize.close();
});

describe("Provider orders: counts, deadlines and cancellation", () => {
  it("returns tab counts scoped to the provider, search and status filters", async () => {
    const provider = await createProvider();
    const other = await createProvider({ email: "other@orders-finance.test" });
    const client = await createClient();
    const { service, variant } = await seedService(provider, {
      title: "Blue Card Review",
    });
    const otherSeed = await seedService(other, { title: "Other Service" });

    const active = await createOrder({ provider, client, service, variant });
    await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() - 24 * 60 * 60 * 1000),
    });
    await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    await createOrder({ provider, client, service, variant, status: "completed" });
    await createOrder({ provider, client, service, variant, status: "cancelled" });
    await createOrder({ provider, client, service, variant, status: "refunded" });
    const disputed = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "active",
    });
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: disputed.id,
      reason: "not_delivered",
      status: "open",
    });
    // Another provider's order must never leak into counts or results.
    await db.Order.create({
      status: "active",
      userId: client.user.id,
      relatedId: otherSeed.variant.id,
      relatedType: "oneTime",
      serviceId: otherSeed.service.id,
      serviceProviderId: other.provider.id,
      amount: 2500,
      currency: "eur",
      stripePaymentIntentId: `pi_test_other_${Date.now()}`,
    });

    const all = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(all.status, 200);
    assert.deepEqual(all.body.meta.counts, {
      all: 6,
      active: 2,
      pending: 2,
      delivered: 1,
      completed: 1,
      disputed: 1,
      cancelled: 1,
      refunded: 1,
    });
    assert.equal(all.body.meta.total, 6);
    assert.ok(
      all.body.data.some(
        (row) => row.orderId === hashIdUtil.hashIdEncode(active.id),
      ),
    );

    const cancelled = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ status: "cancelled" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.data.length, 1);
    assert.equal(cancelled.body.data[0].status, "cancelled");
    assert.equal(cancelled.body.meta.total, 1);
    assert.equal(cancelled.body.meta.counts.all, 6);
    assert.equal(cancelled.body.meta.counts.cancelled, 1);

    const disputedList = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ onlyDisputed: "true" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(disputedList.status, 200);
    assert.equal(disputedList.body.data.length, 1);
    assert.equal(disputedList.body.meta.counts.disputed, 1);

    const searched = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ search: "Blue Card" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(searched.status, 200);
    assert.equal(searched.body.meta.total, 6);
    assert.equal(searched.body.meta.counts.all, 6);

    const noMatch = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ search: "does-not-exist-anywhere" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(noMatch.status, 200);
    assert.equal(noMatch.body.meta.total, 0);
    assert.equal(noMatch.body.meta.counts.all, 0);
    assert.equal(noMatch.body.meta.counts.pending, 0);
  });

  it("rejects accept and decline after the acceptance deadline", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);

    const expired = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() - 60 * 1000),
    });
    const expiredId = hashIdUtil.hashIdEncode(expired.id);

    const accepted = await request(app)
      .post(`/api/order/provider/${expiredId}/accept`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(accepted.status, 409);
    await expired.reload();
    assert.equal(expired.status, "pending_acceptance");

    const declined = await request(app)
      .post(`/api/order/provider/${expiredId}/decline`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Too late" });
    assert.equal(declined.status, 409);
    await expired.reload();
    assert.equal(expired.status, "pending_acceptance");

    const fresh = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() + 60 * 60 * 1000),
    });
    const other = await createProvider({ email: "other2@orders-finance.test" });
    const foreign = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(fresh.id)}/accept`)
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(foreign.status, 404);

    const freshAccepted = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(fresh.id)}/accept`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(freshAccepted.status, 200);
    await fresh.reload();
    assert.equal(fresh.status, "active");
  });

  it("allows a provider to cancel an own active order but not a completed or foreign one", async () => {
    const provider = await createProvider();
    const other = await createProvider({ email: "other3@orders-finance.test" });
    const client = await createClient();
    const { service, variant } = await seedService(provider);
    const otherSeed = await seedService(other);

    const active = await createOrder({ provider, client, service, variant });
    const completed = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "completed",
    });
    const foreign = await createOrder({
      provider: other,
      client,
      service: otherSeed.service,
      variant: otherSeed.variant,
    });

    const forbidden = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(active.id)}/cancel`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ reason: "Client token" });
    assert.equal(forbidden.status, 403);

    const wrongProvider = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(foreign.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(wrongProvider.status, 404);

    const notCancellable = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(completed.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(notCancellable.status, 409);

    const cancelled = await request(app)
      .post(`/api/order/provider/${hashIdUtil.hashIdEncode(active.id)}/cancel`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ reason: "Schedule changed" });
    assert.equal(cancelled.status, 200);
    await active.reload();
    assert.equal(active.status, "cancelled");
    assert.equal(active.cancellationReason, "Schedule changed");

    const credit = await db.LedgerEntry.findOne({
      where: { orderId: active.id, kind: "refund" },
    });
    assert.ok(credit, "provider cancellation refunds the client");
  });
});

describe("Provider finance: transaction filters, withdrawals and permissions", () => {
  it("filters transactions by status and inclusive date range", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider);

    const makePayout = async (status, createdAt) => {
      const order = await createOrder({ provider, client, service, variant });
      return db.Payout.create(
        {
          orderId: order.id,
          amount: 25,
          amountToPay: 22.5,
          currency: "eur",
          status,
          serviceProviderId: provider.provider.id,
          createdAt,
          updatedAt: createdAt,
        },
        { silent: true },
      );
    };
    const first = await makePayout("pending", new Date("2026-03-01T10:00:00.000Z"));
    const second = await makePayout("paid", new Date("2026-03-15T10:00:00.000Z"));
    const third = await makePayout("failed", new Date("2026-04-01T10:00:00.000Z"));
    assert.ok(first && second && third);

    const all = await request(app)
      .get("/api/payouts/provider/transactions")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(all.status, 200);
    assert.equal(all.body.meta.total, 3);

    const paid = await request(app)
      .get("/api/payouts/provider/transactions")
      .query({ status: "paid" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(paid.status, 200);
    assert.equal(paid.body.meta.total, 1);
    assert.equal(paid.body.data[0].status, "paid");

    const sameDay = await request(app)
      .get("/api/payouts/provider/transactions")
      .query({ from: "2026-03-15", to: "2026-03-15" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(sameDay.status, 200);
    assert.equal(sameDay.body.meta.total, 1);
    assert.equal(sameDay.body.data[0].status, "paid");

    const range = await request(app)
      .get("/api/payouts/provider/transactions")
      .query({ from: "2026-03-02", to: "2026-03-31" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(range.status, 200);
    assert.equal(range.body.meta.total, 1);
    assert.equal(range.body.data[0].status, "paid");

    const reversed = await request(app)
      .get("/api/payouts/provider/transactions")
      .query({ from: "2026-04-02", to: "2026-03-01" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(reversed.status, 200);
    assert.equal(reversed.body.meta.total, 0);
    assert.deepEqual(reversed.body.data, []);
  });

  it("exposes payoutReference and adminNote on provider withdrawals", async () => {
    const provider = await createProvider();
    const withdrawal = await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 100,
      destination: "Pia Provider · Test Bank · ••••1234",
      reference: "WD-REF-1",
      payoutReference: "BANK-TX-9988",
      adminNote: "Paid in March batch",
      status: "paid",
    });
    const list = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].id, hashIdUtil.hashIdEncode(withdrawal.id));
    assert.equal(list.body.data[0].payoutReference, "BANK-TX-9988");
    assert.equal(list.body.data[0].adminNote, "Paid in March batch");
  });

  it("keeps owner-only withdrawal actions and blocks clients", async () => {
    const root = await createProvider({ email: "root-finance@orders-finance.test" });
    const rep = await createProvider({
      email: "rep-finance@orders-finance.test",
      role: "service_provider_rep",
      provider: root.provider,
    });
    const client = await createClient({ email: "client-finance@orders-finance.test" });
    const withdrawal = await db.Withdrawal.create({
      serviceProviderId: root.provider.id,
      amount: 100,
      destination: "Pia Provider · Test Bank · ••••1234",
      reference: "WD-OWNER-1",
      status: "requested",
    });
    const encodedId = hashIdUtil.hashIdEncode(withdrawal.id);

    const repSummary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repSummary.status, 403);

    await permissionServices.adjustPermission(
      rep.user.id,
      "access",
      "financial",
      "assign",
    );
    const financeRepSummary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(financeRepSummary.status, 200);

    const repWithdraw = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${rep.token}`)
      .send({ amount: 100 });
    assert.equal(repWithdraw.status, 403);

    const repCancel = await request(app)
      .post(`/api/payouts/provider/withdrawals/${encodedId}/cancel`)
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repCancel.status, 403);

    const clientSummary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientSummary.status, 403);

    const clientTransactions = await request(app)
      .get("/api/payouts/provider/transactions")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientTransactions.status, 403);

    const clientWithdrawals = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientWithdrawals.status, 403);
  });
});
