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
  email = "provider@order-contract.test",
  name = "Contract Provider",
  isVerified = true,
} = {}) {
  const provider = await db.ServiceProvider.create({
    name,
    about: "A provider used by the order list contract tests.",
    description: "A provider used by the order list contract tests.",
    phoneNumber: "+4915112345678",
    email: `profile-${email}`,
    type: "company",
    isVerified,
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

async function createClient({
  email = "client@order-contract.test",
  firstName = "Carla",
  lastName = "Client",
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: bcryptUtil.hashPassword(CLIENT_PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({ email = "admin@order-contract.test" } = {}) {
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

async function seedService(provider, { title = "Contract Service" } = {}) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service created for the order list contract tests.",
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
  amount = 2500,
  createdAt = null,
  acceptanceDeadline = null,
  dueAt = null,
  cancellationRequestedBy = null,
  cancellationRequestedAt = null,
  cancellationReason = null,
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
    stripePaymentIntentId: `pi_3OrderContract${Date.now()}_${orderCounter}`,
    acceptanceDeadline,
    dueAt,
    cancellationRequestedBy,
    cancellationRequestedAt,
    cancellationReason,
    ...(createdAt ? { createdAt, updatedAt: createdAt } : {}),
  });
}

async function createDispute({
  order,
  client,
  provider,
  status = "open",
  reason = "not_delivered",
  resolution = null,
  resolvedAt = null,
}) {
  return db.Dispute.create({
    userId: client.user.id,
    serviceProviderId: provider.provider.id,
    orderId: order.id,
    reason,
    description: "Dispute created by the order list contract tests.",
    status,
    resolution,
    resolvedAt,
  });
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

describe("Order list contract: provider views, disputes and sorting", () => {
  it("returns all statuses by default and agrees across views, counts and filters", async () => {
    const provider = await createProvider({ name: "Alpha Provider" });
    const other = await createProvider({
      email: "other@order-contract.test",
      name: "Beta Provider",
    });
    const client = await createClient();
    const { service, variant } = await seedService(provider, {
      title: "Blue Card Review",
    });
    const otherSeed = await seedService(other, { title: "Other Service" });

    const pending = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
    });
    const active = await createOrder({ provider, client, service, variant });
    const cancelRequested = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "active",
      cancellationRequestedBy: "client",
      cancellationRequestedAt: new Date(),
      cancellationReason: "Schedule changed",
    });
    const pendingCompletion = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    const completed = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "completed",
    });
    const cancelled = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "cancelled",
    });
    const refunded = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "refunded",
    });
    const activeDispute = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "active",
    });
    await createDispute({
      order: activeDispute,
      client,
      provider,
      status: "open",
    });
    const resolvedDispute = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "completed",
    });
    await createDispute({
      order: resolvedDispute,
      client,
      provider,
      status: "resolved",
      resolution: "buyer_won",
      resolvedAt: new Date("2026-12-10T10:00:00.000Z"),
    });
    await createOrder({
      provider: other,
      client,
      service: otherSeed.service,
      variant: otherSeed.variant,
      status: "active",
    });

    const encode = (row) => hashIdUtil.hashIdEncode(row.id);
    const list = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 9);
    assert.equal(list.body.data.length, 9);
    assert.deepEqual(
      new Set(list.body.data.map((row) => row.status)),
      new Set([
        "pending_acceptance",
        "active",
        "pending_completion",
        "completed",
        "cancelled",
        "refunded",
      ]),
    );
    assert.deepEqual(list.body.meta.counts, {
      all: 9,
      active: 3,
      pending: 1,
      delivered: 1,
      completed: 2,
      disputed: 1,
      cancelled: 1,
      refunded: 1,
    });
    assert.deepEqual(list.body.meta.views, {
      all: 9,
      needsAction: 3,
      inProgress: 4,
      completed: 2,
      closed: 2,
    });

    const viewExpectations = [
      {
        view: "needs_action",
        ids: [pending, cancelRequested, activeDispute].map(encode),
      },
      {
        view: "in_progress",
        ids: [active, cancelRequested, pendingCompletion, activeDispute].map(
          encode,
        ),
      },
      { view: "completed", ids: [completed, resolvedDispute].map(encode) },
      { view: "closed", ids: [cancelled, refunded].map(encode) },
    ];
    for (const { view, ids } of viewExpectations) {
      const response = await request(app)
        .get("/api/order/serviceProvider/getAll")
        .query({ view, limit: 50 })
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(response.status, 200, view);
      assert.equal(response.body.meta.total, ids.length, view);
      assert.deepEqual(
        response.body.data.map((row) => row.orderId).sort(),
        [...ids].sort(),
        view,
      );
      assert.deepEqual(response.body.meta.views, list.body.meta.views, view);
      assert.deepEqual(response.body.meta.counts, list.body.meta.counts, view);
    }

    const unknownView = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ view: "not-a-view", limit: 50 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(unknownView.status, 200);
    assert.equal(unknownView.body.meta.total, 9);
    assert.equal(unknownView.body.data.length, 9);

    const statusFilter = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ status: "cancelled" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(statusFilter.status, 200);
    assert.equal(statusFilter.body.meta.total, 1);
    assert.equal(statusFilter.body.data[0].orderId, encode(cancelled));
    assert.deepEqual(statusFilter.body.meta.views, list.body.meta.views);

    const combinedStatusView = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ view: "needs_action", status: "active" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(combinedStatusView.status, 200);
    assert.deepEqual(
      combinedStatusView.body.data.map((row) => row.orderId).sort(),
      [cancelRequested, activeDispute].map(encode).sort(),
    );

    const activeDisputes = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ onlyDisputed: "true" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(activeDisputes.status, 200);
    assert.equal(activeDisputes.body.meta.total, 1);
    assert.equal(activeDisputes.body.data[0].orderId, encode(activeDispute));
    assert.equal(activeDisputes.body.meta.counts.disputed, 1);

    const resolvedDisputes = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ disputeStatus: "resolved" })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(resolvedDisputes.status, 200);
    assert.equal(resolvedDisputes.body.meta.total, 1);
    assert.equal(resolvedDisputes.body.data[0].orderId, encode(resolvedDispute));
  });

  it("applies the sort allowlist in SQL before pagination", async () => {
    const provider = await createProvider({ name: "Sort Provider" });
    const client = await createClient({ email: "sort-client@order-contract.test" });
    const { service, variant } = await seedService(provider, {
      title: "Sort Service",
    });

    const oldest = await createOrder({
      provider,
      client,
      service,
      variant,
      amount: 1000,
      createdAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    const middle = await createOrder({
      provider,
      client,
      service,
      variant,
      amount: 5000,
      createdAt: new Date("2026-01-02T10:00:00.000Z"),
    });
    const newest = await createOrder({
      provider,
      client,
      service,
      variant,
      amount: 2000,
      createdAt: new Date("2026-01-03T10:00:00.000Z"),
    });
    const encode = (row) => hashIdUtil.hashIdEncode(row.id);

    const amountDescPage1 = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ sort: "amount_desc", limit: 2, page: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(amountDescPage1.status, 200);
    assert.deepEqual(
      amountDescPage1.body.data.map((row) => row.orderId),
      [middle, newest].map(encode),
    );
    const amountDescPage2 = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ sort: "amount_desc", limit: 2, page: 2 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.deepEqual(
      amountDescPage2.body.data.map((row) => row.orderId),
      [encode(oldest)],
    );

    const amountAsc = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ sort: "amount_asc", limit: 2, page: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.deepEqual(
      amountAsc.body.data.map((row) => row.orderId),
      [oldest, newest].map(encode),
    );

    const oldestFirst = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ sort: "oldest", limit: 2, page: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.deepEqual(
      oldestFirst.body.data.map((row) => row.orderId),
      [oldest, middle].map(encode),
    );

    const invalidSort = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .query({ sort: "bogus", limit: 2, page: 1 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.deepEqual(
      invalidSort.body.data.map((row) => row.orderId),
      [newest, middle].map(encode),
    );
  });
});

describe("Order list contract: client group counts", () => {
  it("computes groupCounts across the entire filtered result set before pagination", async () => {
    const provider = await createProvider({ name: "Client Counts Provider" });
    const client = await createClient({ email: "counts-client@order-contract.test" });
    const { service, variant } = await seedService(provider, {
      title: "Client Counts Service",
    });
    const base = { provider, client, service, variant };
    const hour = 60 * 60 * 1000;
    const nowMs = Date.now();

    // attention: 6
    await createOrder({ ...base, status: "pending_completion" });
    await createOrder({ ...base, status: "pending_completion" });
    await createOrder({
      ...base,
      status: "active",
      dueAt: new Date(nowMs - hour),
    });
    await createOrder({
      ...base,
      status: "active",
      dueAt: new Date(nowMs + 12 * hour),
    });
    await createOrder({
      ...base,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(nowMs + 12 * hour),
    });
    const activeDispute = await createOrder({ ...base, status: "active" });
    await createDispute({ order: activeDispute, client, provider, status: "open" });

    // inProgress: 2
    await createOrder({
      ...base,
      status: "pending_acceptance",
      acceptanceDeadline: new Date(nowMs + 48 * hour),
    });
    await createOrder({
      ...base,
      status: "active",
      dueAt: new Date(nowMs + 48 * hour),
    });

    // closed: 5
    await createOrder({ ...base, status: "completed" });
    await createOrder({ ...base, status: "completed" });
    await createOrder({ ...base, status: "cancelled" });
    await createOrder({ ...base, status: "refunded" });
    const resolvedDispute = await createOrder({ ...base, status: "completed" });
    await createDispute({
      order: resolvedDispute,
      client,
      provider,
      status: "resolved",
      resolution: "buyer_won",
      resolvedAt: new Date(),
    });

    const expectedGroupCounts = { attention: 6, inProgress: 2, closed: 5 };
    for (const page of [1, 2, 3]) {
      const response = await request(app)
        .get("/api/order/client/getAll")
        .query({ limit: 5, page })
        .set("Authorization", `Bearer ${client.token}`);
      assert.equal(response.status, 200, `page ${page}`);
      assert.equal(response.body.meta.total, 13);
      assert.equal(response.body.meta.totalPages, 3);
      assert.deepEqual(response.body.meta.groupCounts, expectedGroupCounts);
      assert.equal(response.body.data.length, page === 3 ? 3 : 5);
    }

    const firstPage = await request(app)
      .get("/api/order/client/getAll")
      .query({ limit: 5, page: 1 })
      .set("Authorization", `Bearer ${client.token}`);
    assert.ok(firstPage.body.meta.groupCounts.attention > firstPage.body.data.length);

    const completedOnly = await request(app)
      .get("/api/order/client/getAll")
      .query({ status: "completed", limit: 2, page: 1 })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(completedOnly.status, 200);
    assert.equal(completedOnly.body.meta.total, 3);
    assert.deepEqual(completedOnly.body.meta.groupCounts, {
      attention: 0,
      inProgress: 0,
      closed: 3,
    });
  });
});

describe("Order list contract: admin list and sanitized detail", () => {
  it("includes providers, supports search and dispute filters, and returns the same sanitized shape in detail", async () => {
    const provider = await createProvider({
      name: "Pia Searchable Provider",
      email: "pia-search@order-contract.test",
      isVerified: true,
    });
    const other = await createProvider({
      name: "Other Provider",
      email: "other-admin@order-contract.test",
      isVerified: false,
    });
    const client = await createClient({
      email: "carla.search@order-contract.test",
      firstName: "Carla",
      lastName: "Searchable",
    });
    const admin = await createAdmin();
    const { service, variant } = await seedService(provider, {
      title: "Blue Card Review",
    });
    const otherSeed = await seedService(other, { title: "Visa Express" });

    const activeOrder = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "active",
      amount: 2500,
      createdAt: new Date("2026-11-01T10:00:00.000Z"),
    });
    const completedWithPayout = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "completed",
      amount: 5000,
      createdAt: new Date("2026-11-02T10:00:00.000Z"),
    });
    const payout = await db.Payout.create({
      orderId: completedWithPayout.id,
      amount: 5000,
      amountToPay: 4000,
      currency: "eur",
      status: "pending",
      serviceProviderId: provider.provider.id,
    });
    const openDisputeOrder = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
      amount: 8900,
      createdAt: new Date("2026-11-03T10:00:00.000Z"),
    });
    await createDispute({
      order: openDisputeOrder,
      client,
      provider,
      status: "open",
      reason: "not_delivered",
    });
    const resolvedDisputeOrder = await createOrder({
      provider,
      client,
      service,
      variant,
      status: "completed",
      amount: 7500,
      createdAt: new Date("2026-11-04T10:00:00.000Z"),
    });
    const resolvedAt = new Date("2026-12-12T09:00:00.000Z");
    await createDispute({
      order: resolvedDisputeOrder,
      client,
      provider,
      status: "resolved",
      reason: "poor_quality",
      resolution: "buyer_won",
      resolvedAt,
    });
    const otherOrder = await createOrder({
      provider: other,
      client,
      service: otherSeed.service,
      variant: otherSeed.variant,
      status: "active",
      amount: 1000,
      createdAt: new Date("2026-11-05T10:00:00.000Z"),
    });
    const encode = (row) => hashIdUtil.hashIdEncode(row.id);

    const all = await request(app)
      .get("/api/order/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(all.status, 200);
    assert.equal(all.body.meta.total, 5);
    assert.deepEqual(
      all.body.data.map((row) => row.orderId),
      [
        otherOrder,
        resolvedDisputeOrder,
        openDisputeOrder,
        completedWithPayout,
        activeOrder,
      ].map(encode),
    );
    const byId = new Map(all.body.data.map((row) => [row.orderId, row]));
    const providerRow = byId.get(encode(completedWithPayout));
    assert.deepEqual(providerRow.provider, {
      id: hashIdUtil.hashIdEncode(provider.provider.id),
      name: "Pia Searchable Provider",
      image: null,
      isVerified: true,
    });
    assert.equal(byId.get(encode(otherOrder)).provider.isVerified, false);
    assert.equal(byId.get(encode(otherOrder)).provider.name, "Other Provider");
    assert.equal(providerRow.serviceTitle, "Blue Card Review");
    assert.equal(providerRow.relatedLabel, "Basic");
    assert.equal(providerRow.amount, 50);
    assert.deepEqual(providerRow.client, {
      id: hashIdUtil.hashIdEncode(client.user.id),
      name: "Carla Searchable",
      email: "carla.search@order-contract.test",
    });
    assert.equal(providerRow.payoutId, hashIdUtil.hashIdEncode(payout.id));
    assert.equal(providerRow.payoutStatus, "pending");
    assert.equal(providerRow.amountToPay, 40);
    assert.equal(providerRow.payout.amount, 50);
    assert.equal(
      byId.get(encode(openDisputeOrder)).dispute.status,
      "open",
    );
    assert.equal(
      byId.get(encode(openDisputeOrder)).dispute.reason,
      "not_delivered",
    );

    const byService = await request(app)
      .get("/api/order/admin")
      .query({ search: "Blue Card Review" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byService.status, 200);
    assert.equal(byService.body.meta.total, 4);

    const byProviderName = await request(app)
      .get("/api/order/admin")
      .query({ search: "Other Provider" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byProviderName.status, 200);
    assert.equal(byProviderName.body.meta.total, 1);
    assert.equal(byProviderName.body.data[0].orderId, encode(otherOrder));

    const byBuyerName = await request(app)
      .get("/api/order/admin")
      .query({ search: "Carla Searchable" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byBuyerName.status, 200);
    assert.equal(byBuyerName.body.meta.total, 5);

    const byBuyerEmail = await request(app)
      .get("/api/order/admin")
      .query({ search: "carla.search@order-contract.test" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byBuyerEmail.status, 200);
    assert.equal(byBuyerEmail.body.meta.total, 5);

    const byOrderId = await request(app)
      .get("/api/order/admin")
      .query({ search: encode(completedWithPayout) })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byOrderId.status, 200);
    assert.equal(byOrderId.body.meta.total, 1);
    assert.equal(
      byOrderId.body.data[0].orderId,
      encode(completedWithPayout),
    );

    const activeDisputes = await request(app)
      .get("/api/order/admin")
      .query({ disputeStatus: "active" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(activeDisputes.status, 200);
    assert.equal(activeDisputes.body.meta.total, 1);
    assert.equal(
      activeDisputes.body.data[0].orderId,
      encode(openDisputeOrder),
    );

    const resolvedDisputes = await request(app)
      .get("/api/order/admin")
      .query({ disputeStatus: "resolved" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(resolvedDisputes.status, 200);
    assert.equal(resolvedDisputes.body.meta.total, 1);
    assert.equal(
      resolvedDisputes.body.data[0].orderId,
      encode(resolvedDisputeOrder),
    );

    const cancelledDisputes = await request(app)
      .get("/api/order/admin")
      .query({ disputeStatus: "cancelled" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(cancelledDisputes.status, 200);
    assert.equal(cancelledDisputes.body.meta.total, 0);

    const legacyOnlyDisputed = await request(app)
      .get("/api/order/admin")
      .query({ onlyDisputed: "true" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(legacyOnlyDisputed.status, 200);
    assert.equal(legacyOnlyDisputed.body.meta.total, 2);

    const statusFilter = await request(app)
      .get("/api/order/admin")
      .query({ status: "completed" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(statusFilter.status, 200);
    assert.deepEqual(
      statusFilter.body.data.map((row) => row.orderId).sort(),
      [completedWithPayout, resolvedDisputeOrder].map(encode).sort(),
    );

    const detail = await request(app)
      .get(`/api/order/admin/${encode(completedWithPayout)}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(detail.status, 200);
    assert.deepEqual(detail.body, byId.get(encode(completedWithPayout)));

    const resolvedDetail = await request(app)
      .get(`/api/order/admin/${encode(resolvedDisputeOrder)}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(resolvedDetail.status, 200);
    assert.deepEqual(resolvedDetail.body, byId.get(encode(resolvedDisputeOrder)));
    assert.equal(resolvedDetail.body.dispute.status, "resolved");
    assert.equal(resolvedDetail.body.dispute.reason, "poor_quality");
    assert.equal(resolvedDetail.body.dispute.resolution, "buyer_won");
    assert.equal(
      new Date(resolvedDetail.body.dispute.resolvedAt).getTime(),
      resolvedAt.getTime(),
    );

    const forbiddenList = await request(app)
      .get("/api/order/admin")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbiddenList.status, 403);
    const forbiddenDetail = await request(app)
      .get(`/api/order/admin/${encode(completedWithPayout)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbiddenDetail.status, 403);
  });
});
