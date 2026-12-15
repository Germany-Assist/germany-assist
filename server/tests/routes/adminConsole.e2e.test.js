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
import { AUDIT_LOGS_CONSTANTS } from "../../src/configs/constants.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@admin-console.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Admin Console Provider",
    about: "A provider used by the admin console tests.",
    description: "A provider used by the admin console tests.",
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
  email = "client@admin-console.test",
  isVerified = true,
} = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(CLIENT_PASSWORD),
      isVerified,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole, db.UserProfile] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({
  email = "admin@admin-console.test",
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
  if (role !== "super_admin") {
    await permissionServices.initPermissions(user.id, roleTemplates.admin);
  }
  return { user, token: tokenFor(user, { role }) };
}

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function seedService(provider, overrides = {}) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title: "Admin Console Service",
    description: "A service created by the admin console tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "pending",
    ...overrides,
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
  service,
  variant,
  status = "active",
  relatedType = "oneTime",
  amount = 2500,
} = {}) {
  return db.Order.create({
    status,
    userId: client.user.id,
    relatedId: variant?.id || service.id,
    relatedType,
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount,
    currency: "eur",
  });
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: admin user registry", () => {
  it("filters, paginates, enriches and verifies user accounts", async () => {
    const admin = await createAdmin();
    const client = await createClient({
      email: "verified@user-registry.test",
      isVerified: true,
    });
    profilePhoneNumber();
    async function profilePhoneNumber() {
      await db.UserProfile.create({
        userId: client.user.id,
        phoneNumber: "+491511111111",
      });
    }
    const unverified = await createClient({
      email: "unverified@user-registry.test",
      isVerified: false,
    });

    const filtered = await request(app)
      .get("/api/user/admin/all")
      .query({ page: 1, limit: 10, isVerified: "false", search: "unverified" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.page, 1);
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].email, unverified.user.email);
    assert.equal(filtered.body.data[0].isVerified, false);
    assert.ok(filtered.body.data[0].createdAt);
    assert.ok(filtered.body.data[0].role);

    const all = await request(app)
      .get("/api/user/admin/all")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(all.status, 200);
    assert.ok(Array.isArray(all.body));
    const verifiedRow = all.body.find((user) => user.email === client.user.email);
    assert.ok(verifiedRow, "verified client should be listed");
    assert.equal(verifiedRow.phoneNumber, "+491511111111");

    const verify = await request(app)
      .get(`/api/auth/admin/verify/${hashIdUtil.hashIdEncode(unverified.user.id)}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(verify.status, 200);
    await unverified.user.reload();
    assert.equal(unverified.user.isVerified, true);

    const forbidden = await request(app)
      .get("/api/user/admin/all")
      .query({ page: 1, limit: 10 })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbidden.status, 403);
  });

  it("lets only super admins create admins with the minimal admin payload", async () => {
    const superAdmin = await createAdmin({
      email: "super@admin-create.test",
      role: "super_admin",
    });
    const admin = await createAdmin({ email: "regular@admin-create.test" });
    const payload = {
      firstName: "Nora",
      lastName: "Newman",
      email: "new.admin@admin-create.test",
      password: "Strong#2026",
      phone: "+491512222222",
    };

    const created = await request(app)
      .post("/api/user/admin")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send(payload);
    assert.equal(created.status, 201);
    assert.equal(created.body.user.email, payload.email);
    assert.equal(created.body.user.role, "admin");

    const stored = await db.User.findOne({
      where: { email: payload.email },
      include: [db.UserRole, db.UserProfile],
    });
    assert.ok(stored);
    assert.equal(stored.UserRole.role, "admin");
    assert.equal(stored.isVerified, false);
    assert.equal(stored.UserProfile.phoneNumber, payload.phone);

    const duplicate = await request(app)
      .post("/api/user/admin")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send(payload);
    assert.equal(duplicate.status, 409);

    const forbidden = await request(app)
      .post("/api/user/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        firstName: "Eve",
        lastName: "Admin",
        email: "forbidden.admin@admin-create.test",
        password: "Strong#2026",
      });
    assert.equal(forbidden.status, 403);
  });
});

describe("E2E: admin service console", () => {
  it("lists, filters, approves, pauses, resumes, rejects and restores services", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const pending = await seedService(provider, {
      title: "Pending Review Listing",
      status: "pending",
    });
    const approved = await seedService(provider, {
      title: "Approved Paused Listing",
      status: "approved",
      isPaused: false,
    });
    const archived = await seedService(provider, {
      title: "Archived Listing",
      status: "archived",
    });

    const filtered = await request(app)
      .get("/api/service/admin/services")
      .query({ status: "pending", title: "Pending Review" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.data[0].id, hashIdUtil.hashIdEncode(pending.service.id));

    const approve = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(pending.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });
    assert.equal(approve.status, 200);
    await pending.service.reload();
    assert.equal(pending.service.status, "approved");

    const pause = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(approved.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved", isPaused: true });
    assert.equal(pause.status, 200);
    await approved.service.reload();
    assert.equal(approved.service.isPaused, true);

    const resume = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(approved.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isPaused: false });
    assert.equal(resume.status, 200);
    await approved.service.reload();
    assert.equal(approved.service.isPaused, false);

    const rejectWithoutReason = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(approved.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "rejected" });
    assert.equal(rejectWithoutReason.status, 400);

    const reject = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(approved.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "rejected", rejectionReason: "Missing documents" });
    assert.equal(reject.status, 200);
    await approved.service.reload();
    assert.equal(approved.service.status, "rejected");
    assert.equal(approved.service.rejectionReason, "Missing documents");

    const restore = await request(app)
      .post(`/api/service/admin/services/${hashIdUtil.hashIdEncode(archived.service.id)}/restore`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(restore.status, 200);
    await archived.service.reload();
    assert.equal(archived.service.status, "approved");

    const detail = await request(app)
      .get(`/api/service/admin/services/${hashIdUtil.hashIdEncode(archived.service.id)}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.serviceProvider.name, provider.provider.name);
    assert.equal(detail.body.serviceProvider.email, provider.provider.email);

    const forbidden = await request(app)
      .put(`/api/service/admin/services/status/${hashIdUtil.hashIdEncode(pending.service.id)}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ isPaused: true });
    assert.equal(forbidden.status, 403);
  });

  it("serves dashboard statistics and blocks non-admins", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    await seedService(provider, { status: "pending" });
    await seedService(provider, { status: "approved" });

    const services = await request(app)
      .get("/api/dashboard/admin/services")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(services.status, 200);
    assert.equal(services.body.data.totalServices, 2);
    assert.equal(services.body.data.totalPendingServices, 1);
    assert.equal(services.body.data.totalLiveServices, 1);

    const finance = await request(app)
      .get("/api/dashboard/admin/finance")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(finance.status, 200);
    assert.equal(finance.body.success, true);
    assert.equal(typeof finance.body.data.grossTotal, "number");

    const forbidden = await request(app)
      .get("/api/dashboard/admin/services")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(forbidden.status, 403);
  });
});

describe("E2E: service provider registry", () => {
  it("creates, lists, deletes and restores service providers", async () => {
    const admin = await createAdmin();
    const email = "registry.provider@admin-console.test";
    const created = await request(app)
      .post("/api/serviceProvider")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Registry Academy",
        about: "Short tagline",
        description: "A provider profile for the registry test.",
        email,
        phone_number: "+4915112345678",
      });
    assert.equal(created.status, 201);
    const providerId = created.body.serviceProvider.id;

    const list = await request(app).get("/api/serviceProvider");
    assert.equal(list.status, 200);
    assert.ok(list.body.some((provider) => provider.name === "Registry Academy"));

    const removed = await request(app)
      .delete(`/api/serviceProvider/${providerId}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(removed.status, 200);

    const missing = await request(app).get(`/api/serviceProvider/${providerId}`);
    assert.equal(missing.status, 404);

    const restored = await request(app)
      .get(`/api/serviceProvider/restore/${providerId}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(restored.status, 200);

    const visible = await request(app).get(`/api/serviceProvider/${providerId}`);
    assert.equal(visible.status, 200);
    assert.equal(visible.body.name, "Registry Academy");
  });
});

describe("E2E: admin orders and finance", () => {
  it("filters admin orders by status, type and dispute state", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const client = await createClient();
    const first = await seedService(provider, { status: "approved" });
    const second = await seedService(provider, {
      title: "Admin Timeline Service",
      type: "timeline",
      status: "approved",
    });
    const activeOrder = await seedOrder({
      provider,
      client,
      service: first.service,
      variant: first.variant,
      status: "active",
    });
    const completedOrder = await seedOrder({
      provider,
      client,
      service: second.service,
      variant: null,
      status: "completed",
      relatedType: "timeline",
    });
    await db.Dispute.create({
      orderId: activeOrder.id,
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      reason: "not_delivered",
      description: "The provider did not deliver.",
    });

    const byStatus = await request(app)
      .get("/api/order/admin")
      .query({ status: "completed", type: "timeline" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(byStatus.status, 200);
    assert.equal(byStatus.body.meta.total, 1);
    assert.equal(
      byStatus.body.data[0].orderId,
      hashIdUtil.hashIdEncode(completedOrder.id),
    );

    const disputed = await request(app)
      .get("/api/order/admin")
      .query({ onlyDisputed: "true" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(disputed.status, 200);
    assert.equal(disputed.body.meta.total, 1);
    assert.equal(
      disputed.body.data[0].orderId,
      hashIdUtil.hashIdEncode(activeOrder.id),
    );
    assert.equal(disputed.body.data[0].dispute.status, "open");

    const forbidden = await request(app)
      .get("/api/order/admin")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbidden.status, 403);
  });

  it("rejects a withdrawal and enforces admin-only transitions", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const client = await createClient();
    const withdrawal = await db.Withdrawal.create({
      serviceProviderId: provider.provider.id,
      amount: 50,
      destination: "Test Bank · ••••1234",
      reference: "WD-E2E-REJECT",
      status: "requested",
    });

    const listed = await request(app)
      .get("/api/payouts/admin/withdrawals")
      .query({ status: "requested" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(listed.status, 200);
    assert.ok(listed.body.data.some((row) => row.id === hashIdUtil.hashIdEncode(withdrawal.id)));

    const rejected = await request(app)
      .patch(`/api/payouts/admin/withdrawals/${hashIdUtil.hashIdEncode(withdrawal.id)}/reject`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ adminNote: "IBAN mismatch" });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.status, "failed");
    assert.equal(rejected.body.adminNote, "IBAN mismatch");

    const approveAfterReject = await request(app)
      .patch(`/api/payouts/admin/withdrawals/${hashIdUtil.hashIdEncode(withdrawal.id)}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(approveAfterReject.status, 409);

    const forbidden = await request(app)
      .patch(`/api/payouts/admin/withdrawals/${hashIdUtil.hashIdEncode(withdrawal.id)}/approve`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({});
    assert.equal(forbidden.status, 403);
  });

  it("marks a dispute in review and resolves it as cancelled", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await seedService(provider, {
      status: "approved",
    });
    const order = await seedOrder({
      provider,
      client,
      service,
      variant,
      status: "pending_completion",
    });
    const dispute = await db.Dispute.create({
      orderId: order.id,
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      reason: "not_delivered",
      description: "The service has not been delivered yet.",
    });

    const list = await request(app)
      .get("/api/dispute")
      .query({ status: "open" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 1);
    assert.equal(list.body.data[0].orderStatus, "pending_completion");

    const inReview = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(dispute.id)}/in-review`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(inReview.status, 200);
    await dispute.reload();
    assert.equal(dispute.status, "in_review");

    const resolved = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "cancelled", note: "Duplicate claim" });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.success, true);
    await dispute.reload();
    assert.equal(dispute.status, "resolved");
    assert.equal(dispute.resolution, "cancelled");
    assert.equal(dispute.resolutionNote, "Duplicate claim");

    const logs = await db.AuditLog.findAll({
      where: {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
      },
    });
    assert.ok(logs.length >= 1);

    const resolveAgain = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(dispute.id)}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ resolution: "cancelled" });
    assert.equal(resolveAgain.status, 409);

    const forbidden = await request(app)
      .patch(`/api/dispute/${hashIdUtil.hashIdEncode(dispute.id)}/in-review`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbidden.status, 403);
  });
});

describe("E2E: verification, events, calls and notifications", () => {
  it("filters verification requests and enforces the identity gate", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const identity = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "identity",
      status: "pending",
    });
    const category = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      status: "pending",
      relatedId: 1,
    });
    const badge = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "badge",
      status: "pending",
      credentialKey: "teaching_certificate",
    });

    const badgeList = await request(app)
      .get("/api/requests/admin")
      .query({ type: "badge", status: "pending" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(badgeList.status, 200);
    assert.equal(badgeList.body.data.length, 1);
    assert.equal(badgeList.body.data[0].id, hashIdUtil.hashIdEncode(badge.id));
    assert.equal(badgeList.body.meta.counts.pending, 1);

    const categoryId = hashIdUtil.hashIdEncode(category.id);
    const blocked = await request(app)
      .put(`/api/requests/admin/${categoryId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });
    assert.equal(blocked.status, 409);

    const approveIdentity = await request(app)
      .put(`/api/requests/admin/${hashIdUtil.hashIdEncode(identity.id)}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved", adminNote: "Verified" });
    assert.equal(approveIdentity.status, 200);
    await provider.provider.reload();
    assert.equal(provider.provider.isVerified, true);

    const approveCategory = await request(app)
      .put(`/api/requests/admin/${categoryId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });
    assert.equal(approveCategory.status, 200);

    const forbidden = await request(app)
      .get("/api/requests/admin")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(forbidden.status, 403);
  });

  it("publishes an event recording and changes its status through the admin API", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const payload = {
      title: "Admin Console Event",
      description:
        "A complete walkthrough of the admin event workflow covering titles, descriptions, schedules, capacity and recordings.",
      eventDate: "2027-05-20",
      startTime: "18:00",
      timezone: "Europe/Berlin",
      registrationDeadline: "2027-05-18",
      eventLink: "https://meet.google.com/abc-defg-hij",
      capacity: 40,
    };
    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(payload);
    assert.equal(created.status, 201);
    const eventId = created.body.id;

    const updated = await request(app)
      .put(`/api/events/admin/${eventId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ recordingUrl: "https://example.com/recording.mp4" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.recordingUrl, "https://example.com/recording.mp4");

    const archived = await request(app)
      .patch(`/api/events/admin/${eventId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "archive" });
    assert.equal(archived.status, 200);
    assert.equal(archived.body.status, "archived");

    const activated = await request(app)
      .patch(`/api/events/admin/${eventId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "activate" });
    assert.equal(activated.status, 200);
    assert.equal(activated.body.status, "active");

    const forbidden = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(payload);
    assert.equal(forbidden.status, 403);
  });

  it("serves admin call logs and notification feeds to admins", async () => {
    const admin = await createAdmin();
    const superAdmin = await createAdmin({
      email: "super-notify@admin-console.test",
      role: "super_admin",
    });
    const client = await createClient();

    const calls = await request(app)
      .get("/api/chat/admin/calls")
      .query({ status: "ended", hasRecording: "true", search: "nobody" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(calls.status, 200);
    assert.ok(Array.isArray(calls.body.data));
    assert.equal(typeof calls.body.stats.total, "number");

    const forbiddenCalls = await request(app)
      .get("/api/chat/admin/calls")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(forbiddenCalls.status, 403);

    await db.Notification.create({
      isAdmin: true,
      title: "Admin alert",
      message: "An admin notification for the feed.",
      type: "info",
      category: "system",
    });
    for (const account of [admin, superAdmin]) {
      const feed = await request(app)
        .get("/api/notification")
        .query({ isRead: "all", page: 1, limit: 10 })
        .set("Authorization", `Bearer ${account.token}`);
      assert.equal(feed.status, 200);
      assert.ok(feed.body.notifications.some((item) => item.title === "Admin alert"));
    }
  });
});

describe("E2E: super admin analytics API", () => {
  it("serves every analytics endpoint to super admins and blocks admins", async () => {
    const superAdmin = await createAdmin({
      email: "super-analytics@admin-console.test",
      role: "super_admin",
    });
    const admin = await createAdmin({ email: "admin-analytics@admin-console.test" });

    const endpoints = [
      "/api/analytics/overview",
      "/api/analytics/traffic",
      "/api/analytics/geography",
      "/api/analytics/registrations",
      "/api/analytics/marketplace",
      "/api/analytics/revenue",
      "/api/analytics/retention",
      "/api/analytics/operations",
      "/api/analytics/paths",
      "/api/analytics/alerts",
    ];
    for (const endpoint of endpoints) {
      const ok = await request(app)
        .get(endpoint)
        .query({ from: "2026-11-01", to: "2026-11-30" })
        .set("Authorization", `Bearer ${superAdmin.token}`);
      assert.equal(ok.status, 200, `${endpoint} should return 200`);
      assert.equal(ok.body.success, true, `${endpoint} envelope`);
      assert.ok(ok.body.data, `${endpoint} returns data`);

      const denied = await request(app)
        .get(endpoint)
        .query({ from: "2026-11-01", to: "2026-11-30" })
        .set("Authorization", `Bearer ${admin.token}`);
      assert.equal(denied.status, 403, `${endpoint} denies admins`);
    }

    const csv = await request(app)
      .get("/api/analytics/export")
      .query({ from: "2026-11-01", to: "2026-11-30", metric: "overview" })
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers["content-type"], /text\/csv/);
    assert.match(csv.text, /date,visitors,registrations,paidOrders,gmv/);

    const deniedCsv = await request(app)
      .get("/api/analytics/export")
      .query({ from: "2026-11-01", to: "2026-11-30" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(deniedCsv.status, 403);
  });
});
