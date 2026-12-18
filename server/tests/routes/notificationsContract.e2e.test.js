import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
import payoutService from "../../src/modules/payouts/payout.services.js";
import badgeService from "../../src/services/badge.service.js";
import notificationServices from "../../src/modules/notification/notification.services.js";
import { sendOrderDeadlineReminder } from "../../src/modules/order/orderDeadline.service.js";
import {
  NOTIFICATION_CATEGORIES,
  normalizeTemplateKey,
  normalizeTemplateParams,
  parseNotificationCategoryQuery,
} from "../../src/utils/notification.util.js";
import { notificationRoomFor } from "../../src/sockets/services/notificationService.js";

const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createClient({ email = "client@notifications.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(CLIENT_PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole, db.UserProfile] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({
  email = "admin@notifications.test",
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

async function createProvider({
  email = "provider@notifications.test",
  name = "Notification Provider",
} = {}) {
  const provider = await db.ServiceProvider.create({
    name,
    email: `profile-${email}`,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Petra",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword("Provider@2026"),
      isVerified: true,
      UserRole: {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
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

async function createNotification(overrides = {}) {
  return db.Notification.create({
    title: "Test notification",
    message: "A test notification message.",
    type: "info",
    category: "system",
    ...overrides,
  });
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("notification contract: pure helpers", () => {
  it("parses category/urgent filters with intersection semantics", () => {
    assert.deepEqual(parseNotificationCategoryQuery("orders,finance", "true"), {
      categories: ["orders", "finance"],
      isUrgent: true,
    });
    assert.deepEqual(parseNotificationCategoryQuery("urgent", undefined), {
      categories: [],
      isUrgent: true,
    });
    assert.deepEqual(parseNotificationCategoryQuery("urgent,orders", "false"), {
      categories: ["orders"],
      isUrgent: true,
    });
    assert.deepEqual(parseNotificationCategoryQuery("bogus", "false"), {
      categories: [],
      isUrgent: false,
    });
    assert.equal(NOTIFICATION_CATEGORIES.includes("urgent"), false);
  });

  it("sanitizes template key and template params", () => {
    assert.equal(normalizeTemplateKey({ templateKey: " order.accepted " }), "order.accepted");
    assert.equal(normalizeTemplateKey({ templateKey: 123 }), null);
    assert.equal(normalizeTemplateKey({ templateKey: "bad key!" }), null);

    const params = normalizeTemplateParams({
      templateParams: {
        orderRef: "AB12",
        amount: 1120,
        currency: "eur",
        urgent: true,
        nested: { leak: true },
        list: ["x"],
        ignoredNull: null,
      },
    });
    assert.deepEqual(params, {
      orderRef: "AB12",
      amount: 1120,
      currency: "eur",
      urgent: true,
    });
    assert.deepEqual(normalizeTemplateParams({ templateParams: ["x"] }), {});
    assert.deepEqual(normalizeTemplateParams({}), {});
  });

  it("maps notification recipients to socket rooms", () => {
    assert.equal(notificationRoomFor(7, "client"), "user:7");
    assert.equal(notificationRoomFor(9, "service_provider_root"), "provider:9");
    assert.equal(notificationRoomFor(9, "service_provider_rep"), "provider:9");
    assert.equal(notificationRoomFor(1, "admin"), "admin");
    assert.equal(notificationRoomFor(1, "super_admin"), "admin");
    assert.equal(notificationRoomFor(1, "unknown"), null);
  });
});

describe("E2E: notification read contract", () => {
  it("returns updated count from updateRead and keeps 404 scoping", async () => {
    const client = await createClient({ email: "client-read@notifications.test" });
    const other = await createClient({ email: "other-read@notifications.test" });
    const own = await createNotification({
      userId: client.user.id,
      title: "Own row",
      isRead: false,
    });
    const otherRow = await createNotification({
      userId: other.user.id,
      title: "Other row",
      isRead: false,
    });
    const ownId = hashIdUtil.hashIdEncode(own.id);
    const otherId = hashIdUtil.hashIdEncode(otherRow.id);

    const markedRead = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: [ownId], markAs: "read" });
    assert.equal(markedRead.status, 200, JSON.stringify(markedRead.body));
    assert.equal(markedRead.body.success, true);
    assert.equal(markedRead.body.updated, 1);
    assert.match(markedRead.body.message, /read/i);
    await own.reload();
    assert.equal(own.isRead, true);
    await otherRow.reload();
    assert.equal(otherRow.isRead, false);

    const noChange = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: [ownId], markAs: "read" });
    assert.equal(noChange.status, 200);
    assert.equal(noChange.body.updated, 0);

    const markedUnread = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: [ownId], markAs: "unread" });
    assert.equal(markedUnread.status, 200);
    assert.equal(markedUnread.body.updated, 1);
    await own.reload();
    assert.equal(own.isRead, false);

    const foreign = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: [otherId], markAs: "read" });
    assert.equal(foreign.status, 404);

    const invalid = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: [ownId], markAs: "archived" });
    assert.equal(invalid.status, 422);

    const tooMany = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({
        notificationIds: Array.from({ length: 501 }, (_, index) => `id${index}`),
        markAs: "read",
      });
    assert.equal(tooMany.status, 422);
  });

  it("markAllAsRead returns exact changed ids/count and supports full undo", async () => {
    const client = await createClient({ email: "client-markall@notifications.test" });
    const other = await createClient({ email: "other-markall@notifications.test" });
    const first = await createNotification({
      userId: client.user.id,
      title: "Unread 1",
      isRead: false,
    });
    const second = await createNotification({
      userId: client.user.id,
      title: "Unread 2",
      isRead: false,
    });
    const alreadyRead = await createNotification({
      userId: client.user.id,
      title: "Already read",
      isRead: true,
    });
    const otherUnread = await createNotification({
      userId: other.user.id,
      title: "Other unread",
      isRead: false,
    });

    const markAll = await request(app)
      .put("/api/notification/markAllAsRead")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(markAll.status, 200, JSON.stringify(markAll.body));
    assert.equal(markAll.body.success, true);
    assert.equal(markAll.body.markedReadCount, 2);
    assert.deepEqual(
      new Set(markAll.body.markedReadIds),
      new Set([
        hashIdUtil.hashIdEncode(first.id),
        hashIdUtil.hashIdEncode(second.id),
      ]),
    );
    assert.equal(
      markAll.body.markedReadIds.includes(hashIdUtil.hashIdEncode(alreadyRead.id)),
      false,
    );

    await Promise.all([
      first.reload(),
      second.reload(),
      alreadyRead.reload(),
      otherUnread.reload(),
    ]);
    assert.equal(first.isRead, true);
    assert.equal(second.isRead, true);
    assert.equal(alreadyRead.isRead, true);
    assert.equal(otherUnread.isRead, false);

    const undo = await request(app)
      .put("/api/notification/updateRead")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ notificationIds: markAll.body.markedReadIds, markAs: "unread" });
    assert.equal(undo.status, 200, JSON.stringify(undo.body));
    assert.equal(undo.body.updated, 2);
    await Promise.all([first.reload(), second.reload()]);
    assert.equal(first.isRead, false);
    assert.equal(second.isRead, false);
    await alreadyRead.reload();
    assert.equal(alreadyRead.isRead, true);

    const empty = await request(app)
      .put("/api/notification/markAllAsRead")
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(empty.status, 200);
    assert.equal(empty.body.markedReadCount, 1);
    const none = await request(app)
      .put("/api/notification/markAllAsRead")
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(none.status, 200);
    assert.equal(none.body.markedReadCount, 0);
    assert.deepEqual(none.body.markedReadIds, []);
  });

  it("intersects urgent with category and filters by date range", async () => {
    const client = await createClient({ email: "client-filters@notifications.test" });
    const rows = [
      await createNotification({
        userId: client.user.id,
        title: "Orders urgent",
        category: "orders",
        isUrgent: true,
        createdAt: new Date("2026-12-10T10:00:00.000Z"),
      }),
      await createNotification({
        userId: client.user.id,
        title: "Orders normal",
        category: "orders",
        isUrgent: false,
        createdAt: new Date("2026-12-11T10:00:00.000Z"),
      }),
      await createNotification({
        userId: client.user.id,
        title: "Finance urgent",
        category: "finance",
        isUrgent: true,
        createdAt: new Date("2026-12-12T10:00:00.000Z"),
      }),
      await createNotification({
        userId: client.user.id,
        title: "Finance normal",
        category: "finance",
        isUrgent: false,
        createdAt: new Date("2026-12-13T10:00:00.000Z"),
      }),
    ];
    for (const row of rows) {
      await db.Notification.update(
        { createdAt: row.createdAt },
        { where: { id: row.id }, silent: true },
      );
    }
    const idsOf = (body) =>
      new Set(body.notifications.map((item) => item.title));

    const urgentOrders = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", category: "orders", urgent: "true" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(urgentOrders.status, 200);
    assert.deepEqual(idsOf(urgentOrders.body), new Set(["Orders urgent"]));

    const urgentBothCategories = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", category: "orders,finance", urgent: "true" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(urgentBothCategories.status, 200);
    assert.deepEqual(
      idsOf(urgentBothCategories.body),
      new Set(["Orders urgent", "Finance urgent"]),
    );

    const legacyUrgent = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", category: "urgent" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(legacyUrgent.status, 200);
    assert.deepEqual(
      idsOf(legacyUrgent.body),
      new Set(["Orders urgent", "Finance urgent"]),
    );

    const nonUrgent = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", urgent: "false" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(nonUrgent.status, 200);
    assert.deepEqual(
      idsOf(nonUrgent.body),
      new Set(["Orders normal", "Finance normal"]),
    );

    const dateFiltered = await request(app)
      .get("/api/notification")
      .query({
        isRead: "all",
        from: "2026-12-11T00:00:00.000Z",
        to: "2026-12-13T00:00:00.000Z",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(dateFiltered.status, 200);
    assert.deepEqual(
      idsOf(dateFiltered.body),
      new Set(["Orders normal", "Finance urgent"]),
    );
  });

  it("defaults to 20 per page and clamps limit to 1–100", async () => {
    const client = await createClient({ email: "client-limit@notifications.test" });
    const rows = Array.from({ length: 23 }, (_, index) => ({
      userId: client.user.id,
      title: `Bulk ${index + 1}`,
      message: "Bulk notification",
      type: "info",
      category: "system",
      isUrgent: false,
      isRead: false,
    }));
    await db.Notification.bulkCreate(rows);

    const defaults = await request(app)
      .get("/api/notification")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(defaults.status, 200);
    assert.equal(defaults.body.meta.limit, 20);
    assert.equal(defaults.body.notifications.length, 20);
    assert.equal(defaults.body.meta.total, 23);
    assert.equal(defaults.body.meta.pages, 2);

    const clampedHigh = await request(app)
      .get("/api/notification")
      .query({ limit: 500 })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clampedHigh.status, 200);
    assert.equal(clampedHigh.body.meta.limit, 100);

    const clampedLow = await request(app)
      .get("/api/notification")
      .query({ limit: 0 })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clampedLow.status, 200);
    assert.equal(clampedLow.body.meta.limit, 1);
  });

  it("hides analytics alerts/digests from plain admins in list, counts and profile unread", async () => {
    const admin = await createAdmin({
      email: "admin-scope@notifications.test",
      role: "admin",
    });
    const superAdmin = await createAdmin({
      email: "super-scope@notifications.test",
      role: "super_admin",
    });
    await createNotification({
      isAdmin: true,
      title: "Ops notice",
      category: "orders",
      tag: "new_order",
      isUrgent: false,
      isRead: false,
    });
    await createNotification({
      isAdmin: true,
      title: "Ops read notice",
      category: "system",
      tag: "system",
      isUrgent: false,
      isRead: true,
    });
    await createNotification({
      isAdmin: true,
      title: "Analytics alert",
      category: "system",
      tag: "analytics_alert",
      isUrgent: true,
      isRead: false,
      metadata: { audience: "super_admin", analyticsAlertKey: "x" },
    });
    await createNotification({
      isAdmin: true,
      title: "Analytics digest",
      category: "system",
      tag: "analytics_digest",
      isUrgent: false,
      isRead: false,
      metadata: { audience: "super_admin", analyticsDigest: "daily" },
    });

    const adminList = await request(app)
      .get("/api/notification")
      .query({ isRead: "all" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200, JSON.stringify(adminList.body));
    assert.deepEqual(
      new Set(adminList.body.notifications.map((item) => item.title)),
      new Set(["Ops notice", "Ops read notice"]),
    );
    assert.equal(adminList.body.meta.total, 2);
    assert.equal(adminList.body.meta.unread, 1);
    assert.equal(adminList.body.meta.categories.all, 2);
    assert.equal(adminList.body.meta.categories.orders, 1);
    assert.equal(adminList.body.meta.categories.system, 1);
    assert.equal(adminList.body.meta.categories.urgent, 0);

    const superList = await request(app)
      .get("/api/notification")
      .query({ isRead: "all" })
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(superList.status, 200);
    assert.deepEqual(
      new Set(superList.body.notifications.map((item) => item.title)),
      new Set([
        "Ops notice",
        "Ops read notice",
        "Analytics alert",
        "Analytics digest",
      ]),
    );
    assert.equal(superList.body.meta.total, 4);
    assert.equal(superList.body.meta.unread, 3);
    assert.equal(superList.body.meta.categories.urgent, 1);

    const adminProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminProfile.status, 200);
    assert.equal(adminProfile.body.unReadNotifications, 1);

    const superProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(superProfile.status, 200);
    assert.equal(superProfile.body.unReadNotifications, 3);

    // Plain admin mark-all only changes rows in their visible scope.
    await request(app)
      .put("/api/notification/markAllAsRead")
      .set("Authorization", `Bearer ${admin.token}`);
    const analyticsRows = await db.Notification.findAll({
      where: { isAdmin: true, tag: ["analytics_alert", "analytics_digest"] },
      order: [["id", "ASC"]],
    });
    assert.equal(analyticsRows.length, 2);
    assert.ok(analyticsRows.every((row) => row.isRead === false));
  });

  it("exposes sanitized templateKey/params and strips phantom channels", async () => {
    const client = await createClient({ email: "client-template@notifications.test" });
    const templated = await createNotification({
      userId: client.user.id,
      title: "Order accepted",
      message: "Safe English fallback.",
      isRead: false,
      metadata: {
        source: "dev_seed",
        templateKey: "order.accepted",
        templateParams: {
          orderRef: "AB12",
          serviceTitle: "Visa Application Assistance",
          dueDate: "2026-12-20T10:00:00.000Z",
          amount: 250,
          currency: "eur",
          urgent: true,
          nested: { secret: true },
          list: ["x"],
          ignored: null,
        },
        extraMetadata: "kept-in-metadata-only",
        channels: ["platform", "email", "whatsapp", "sms"],
      },
    });
    const legacy = await createNotification({
      userId: client.user.id,
      title: "Legacy row",
      message: "Legacy English fallback.",
      isRead: false,
      metadata: { source: "dev_seed" },
    });

    const res = await request(app)
      .get("/api/notification")
      .query({ isRead: "all" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 200);
    const byId = new Map(res.body.notifications.map((item) => [item.id, item]));

    const templatedItem = byId.get(hashIdUtil.hashIdEncode(templated.id));
    assert.ok(templatedItem);
    assert.equal(templatedItem.templateKey, "order.accepted");
    assert.deepEqual(templatedItem.params, {
      orderRef: "AB12",
      serviceTitle: "Visa Application Assistance",
      dueDate: "2026-12-20T10:00:00.000Z",
      amount: 250,
      currency: "eur",
      urgent: true,
    });
    assert.equal(templatedItem.metadata.extraMetadata, "kept-in-metadata-only");
    assert.equal(templatedItem.extraMetadata, undefined);
    assert.deepEqual(templatedItem.channels, ["platform", "email"]);
    assert.ok(Array.isArray(templatedItem.chips));
    assert.ok(Array.isArray(templatedItem.actions));
    assert.ok(Array.isArray(templatedItem.details));

    const legacyItem = byId.get(hashIdUtil.hashIdEncode(legacy.id));
    assert.ok(legacyItem);
    assert.equal(legacyItem.templateKey, null);
    assert.deepEqual(legacyItem.params, {});
  });
});

describe("E2E: live producer template metadata", () => {
  it("tags payout and badge producer notifications with template metadata", async () => {
    const provider = await db.ServiceProvider.create({
      name: "Metadata Provider",
      email: "metadata-provider@notifications.test",
      type: "company",
      isVerified: true,
    });
    await db.User.create(
      {
        firstName: "Mara",
        lastName: "Member",
        email: "metadata-provider-root@notifications.test",
        password: bcryptUtil.hashPassword("Provider@2026"),
        isVerified: true,
        UserRole: {
          role: "service_provider_root",
          relatedType: "ServiceProvider",
          relatedId: provider.id,
        },
      },
      { include: [db.UserRole] },
    );

    const withdrawal = await db.Withdrawal.create({
      serviceProviderId: provider.id,
      amount: 120,
      currency: "eur",
      destination: "Test Bank ···0001",
      reference: "WD-NOTIF-1",
      status: "requested",
    });
    await payoutService.rejectWithdrawal(withdrawal.id);

    const payoutNotification = await db.Notification.findOne({
      where: { serviceProviderId: provider.id, tag: "payout" },
      order: [["id", "DESC"]],
    });
    assert.ok(payoutNotification, "payout rejection should notify the provider");
    assert.equal(payoutNotification.metadata.templateKey, "payout.updated");
    assert.deepEqual(payoutNotification.metadata.templateParams, {
      amount: 120,
      currency: "eur",
      status: "rejected",
    });

    await badgeService.ensureBadgeCatalog();
    await db.ProviderSetting.findOrCreate({
      where: { serviceProviderId: provider.id },
      defaults: {
        serviceProviderId: provider.id,
        notificationPreferences: { performanceReports: true },
      },
    });
    const award = await badgeService.awardQualificationBadge({
      serviceProviderId: provider.id,
      credentialKey: "teaching_certificate",
      categoryId: 1,
    });
    assert.ok(award, "the qualification badge should be awarded");
    const badgeNotification = await db.Notification.findOne({
      where: { serviceProviderId: provider.id, tag: "quality_badge" },
      order: [["id", "DESC"]],
    });
    assert.ok(badgeNotification, "badge award should notify the provider");
    assert.equal(badgeNotification.metadata.templateKey, "badge.awarded");
    assert.equal(
      badgeNotification.metadata.templateParams.badgeName,
      "Certified Teacher",
    );
  });
});

describe("E2E: role-reachable notification links", () => {
  const loadLinks = async (token) => {
    const res = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", limit: 100 })
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return new Map(
      res.body.notifications.map((item) => [item.title, item.link]),
    );
  };

  it("normalizes legacy and direct links for clients to client/public routes", async () => {
    const client = await createClient({ email: "client-links@notifications.test" });
    const cases = [
      ["/services/55", "/service/55"],
      ["/settings", "/dashboard/profile"],
      ["/orders/9", "/dashboard/orders/9"],
      ["/verification", "/dashboard/profile"],
      ["/messages?conversation=7", "/dashboard/messages?conversation=7"],
      ["/disputes", "/dashboard/disputes"],
      ["/favorite", "/dashboard/favorite"],
      ["/events", "/dashboard/events"],
      ["/guide", "/dashboard/profile"],
      ["/dashboard/orders/9", "/dashboard/orders/9"],
      ["/dashboard/settings", "/dashboard/profile"],
      ["/dashboard/services/55", "/service/55"],
      ["/dashboard/services", "/services"],
    ];
    for (const [url] of cases) {
      await createNotification({
        userId: client.user.id,
        title: `client:${url}`,
        url,
        isRead: false,
      });
    }

    const links = await loadLinks(client.token);
    for (const [url, expected] of cases) {
      assert.equal(links.get(`client:${url}`), expected, url);
    }
    for (const link of links.values()) {
      assert.ok(
        link.startsWith("/dashboard/") ||
          link.startsWith("/services") ||
          link.startsWith("/service/"),
        `client link not reachable: ${link}`,
      );
      assert.equal(link.startsWith("/dashboard/services"), false, link);
      assert.equal(link.startsWith("/dashboard/settings"), false, link);
    }
  });

  it("normalizes legacy and direct links for admins to admin routes", async () => {
    const admin = await createAdmin({ email: "admin-links@notifications.test" });
    const cases = [
      ["/services/55", "/admin/service/55"],
      ["/settings", "/dashboard/profile"],
      ["/orders/9", "/dashboard/orders"],
      ["/verification", "/dashboard/service-providers/verification"],
      ["/messages", "/dashboard"],
      ["/clients", "/dashboard"],
      ["/favorite", "/dashboard"],
      ["/guide", "/dashboard"],
      ["/finance", "/dashboard/finance"],
      ["/disputes", "/dashboard/disputes"],
      ["/events", "/dashboard/events"],
      ["/notifications", "/dashboard/notifications"],
      ["/profile", "/dashboard/profile"],
      ["/dashboard/orders/9", "/dashboard/orders"],
      ["/dashboard/orders", "/dashboard/orders"],
      ["/dashboard/settings", "/dashboard/profile"],
      ["/dashboard/services/55", "/admin/service/55"],
    ];
    for (const [url] of cases) {
      await createNotification({
        isAdmin: true,
        title: `admin:${url}`,
        url,
        isRead: false,
      });
    }

    const links = await loadLinks(admin.token);
    for (const [url, expected] of cases) {
      assert.equal(links.get(`admin:${url}`), expected, url);
    }
    for (const link of links.values()) {
      assert.ok(
        link === "/dashboard" ||
          link.startsWith("/dashboard/") ||
          link.startsWith("/admin/service/"),
        `admin link not reachable: ${link}`,
      );
      assert.equal(link.startsWith("/dashboard/orders/"), false, link);
      assert.equal(link.startsWith("/dashboard/settings"), false, link);
      assert.equal(link.startsWith("/dashboard/services/"), false, link);
    }
  });

  it("normalizes legacy and direct links for providers to provider routes", async () => {
    const provider = await createProvider({ email: "provider-links@notifications.test" });
    const cases = [
      ["/services/55", "/dashboard/services/55/edit"],
      ["/settings", "/dashboard/settings"],
      ["/orders/9", "/dashboard/orders/9"],
      ["/messages?conversation=7", "/dashboard/messages?conversation=7"],
      ["/verification", "/dashboard/verification"],
      ["/favorite", "/dashboard/services"],
      ["/dashboard/settings", "/dashboard/settings"],
      ["/dashboard/services/55/edit", "/dashboard/services/55/edit"],
      ["/dashboard/orders/9", "/dashboard/orders/9"],
    ];
    for (const [url] of cases) {
      await createNotification({
        serviceProviderId: provider.provider.id,
        title: `provider:${url}`,
        url,
        isRead: false,
      });
    }

    const links = await loadLinks(provider.token);
    for (const [url, expected] of cases) {
      assert.equal(links.get(`provider:${url}`), expected, url);
    }
    for (const link of links.values()) {
      assert.ok(
        link === "/dashboard" || link.startsWith("/dashboard/"),
        `provider link not reachable: ${link}`,
      );
    }
  });
});

describe("E2E: unread counts returned by read mutations", () => {
  it("returns remaining recipient-scope unread after specific and mark-all updates", async () => {
    const client = await createClient({ email: "client-unread@notifications.test" });
    const first = await createNotification({
      userId: client.user.id,
      title: "Unread one",
      isRead: false,
    });
    await createNotification({
      userId: client.user.id,
      title: "Unread two",
      isRead: false,
    });
    await createNotification({
      userId: client.user.id,
      title: "Already read",
      isRead: true,
    });

    const oneRead = await notificationServices.updateRead({
      recipientId: client.user.id,
      userType: "client",
      notificationIds: [hashIdUtil.hashIdEncode(first.id)],
      markAs: "read",
    });
    assert.equal(oneRead.updated, 1);
    assert.equal(oneRead.unread, 1);

    const oneUnread = await notificationServices.updateRead({
      recipientId: client.user.id,
      userType: "client",
      notificationIds: [hashIdUtil.hashIdEncode(first.id)],
      markAs: "unread",
    });
    assert.equal(oneUnread.updated, 1);
    assert.equal(oneUnread.unread, 2);

    const all = await notificationServices.updateRead({
      recipientId: client.user.id,
      userType: "client",
      all: true,
    });
    assert.equal(all.updated, 2);
    assert.equal(all.unread, 0);
    assert.equal(all.markedReadIds.length, 2);
  });
});

describe("E2E: approaching deadline reminder template metadata", () => {
  it("tags acceptance and completion reminders with template metadata and no phantom channels", async () => {
    const provider = await createProvider({
      email: "provider-reminder@notifications.test",
    });
    const service = { id: 4242, title: "Deadline Reminder Service" };
    const acceptanceDeadline = new Date("2026-12-20T12:00:00.000Z");
    const dueAt = new Date("2026-12-21T12:00:00.000Z");
    const order = {
      id: 555,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      acceptanceDeadline,
      dueAt,
      Service: service,
      ServiceProvider: {
        id: provider.provider.id,
        name: "Reminder Provider",
        email: null,
      },
    };
    const hashedOrderId = hashIdUtil.hashIdEncode(order.id);

    const acceptance = await sendOrderDeadlineReminder(order, {
      kind: "acceptance",
    });
    assert.ok(acceptance.notification);
    assert.equal(acceptance.emailed, false);
    assert.match(acceptance.notification.message, /must be accepted by/);
    assert.equal(
      acceptance.notification.metadata.templateKey,
      "order.acceptance.reminder",
    );
    assert.deepEqual(acceptance.notification.metadata.templateParams, {
      orderRef: hashedOrderId,
      serviceTitle: service.title,
      date: acceptanceDeadline.toISOString(),
    });
    assert.equal(acceptance.notification.metadata.deadlineKind, "acceptance");
    assert.equal(acceptance.notification.metadata.orderId, order.id);
    assert.equal(acceptance.notification.metadata.channels, undefined);

    const completion = await sendOrderDeadlineReminder(order, {
      kind: "completion",
    });
    assert.ok(completion.notification);
    assert.equal(completion.emailed, false);
    assert.match(completion.notification.message, /is due by/);
    assert.equal(
      completion.notification.metadata.templateKey,
      "order.delivery.reminder",
    );
    assert.deepEqual(completion.notification.metadata.templateParams, {
      orderRef: hashedOrderId,
      serviceTitle: service.title,
      date: dueAt.toISOString(),
    });
    assert.equal(completion.notification.metadata.deadlineKind, "completion");
    assert.equal(completion.notification.metadata.channels, undefined);

    const res = await request(app)
      .get("/api/notification")
      .query({ isRead: "all", limit: 100 })
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const byId = new Map(res.body.notifications.map((item) => [item.id, item]));
    const acceptanceItem = byId.get(
      hashIdUtil.hashIdEncode(acceptance.notification.id),
    );
    const completionItem = byId.get(
      hashIdUtil.hashIdEncode(completion.notification.id),
    );
    assert.equal(acceptanceItem.templateKey, "order.acceptance.reminder");
    assert.equal(completionItem.templateKey, "order.delivery.reminder");
    assert.deepEqual(acceptanceItem.channels, []);
    assert.deepEqual(completionItem.channels, []);
  });
});

describe("producer/template source contract", () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const srcDir = path.resolve(testDir, "../../src");

  const EXPECTED_TEMPLATE_KEYS = {
    "modules/order/orderDeadline.service.js": [
      "order.acceptance.reminder",
      "order.delivery.reminder",
      "order.review.closing",
      "order.deadline.overdue",
    ],
    "modules/chat/chat.services.js": ["message.new"],
    "modules/payouts/payout.services.js": ["payout.updated"],
    "services/badge.service.js": ["badge.awarded"],
  };

  const HANDLER_TEMPLATE_KEYS = {
    "dispute/dispute.raised.js": ["dispute.raised"],
    "dispute/dispute.updated.js": ["dispute.updated"],
    "order/order.accepted.js": ["order.accepted"],
    "order/order.active.js": ["order.paymentConfirmed"],
    "order/order.canceled.js": ["order.cancelled"],
    "order/order.cancellationRequested.js": ["order.cancellationRequested"],
    "order/order.closed.js": ["order.closed"],
    "order/order.completed.js": ["order.completed"],
    "order/order.refunded.js": ["order.refunded"],
    "order/order.rejected.js": ["order.rejected"],
    "service/service.approved.js": ["service.approved"],
    "service/service.created.js": ["service.created"],
    "service/service.paused.js": ["service.paused"],
    "service/service.rejected.js": ["service.rejected"],
    "service/service.requestedReview.js": ["service.reviewRequested"],
    "service/service.resumed.js": ["service.resumed"],
    "verification/verification.statusUpdated.js": ["verification.updated"],
    // Affiliate program (ADR 0014). helpers.js is a shared module, not an
    // event handler, so it carries no template key of its own.
    "affiliate/helpers.js": [],
    "affiliate/affiliate.welcome.js": ["affiliate.welcome"],
    "affiliate/affiliate.commission_earned.js": ["affiliate.commission_earned"],
    "affiliate/affiliate.commission_clawed_back.js": ["affiliate.commission_clawed_back"],
    "affiliate/affiliate.payout_paid.js": ["affiliate.payout_paid"],
    "affiliate/affiliate.payout_failed.js": ["affiliate.payout_failed"],
    "affiliate/affiliate.payout_hold.js": ["affiliate.payout_hold"],
    "affiliate/affiliate.monthly_summary.js": ["affiliate.monthly_summary"],
    // ADR 0018 D3: referred-client signup notification.
    "affiliate/affiliate.referral_signup.js": ["affiliate.referral_signup"],
  };

  const listHandlerFiles = (dir, base = dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listHandlerFiles(full, base);
      if (!entry.isFile() || !entry.name.endsWith(".js")) return [];
      return [path.relative(base, full).split(path.sep).join("/")];
    });

  it("every producer handler and owned producer writes its expected template key and no whatsapp channel", () => {
    const handlerDir = path.join(
      srcDir,
      "jobs/processors/notification.handlers",
    );
    const handlerFiles = listHandlerFiles(handlerDir).filter(
      (file) => file !== "index.js",
    );
    assert.deepEqual(
      handlerFiles.sort(),
      Object.keys(HANDLER_TEMPLATE_KEYS).sort(),
      "handler list and template expectations drifted",
    );

    const checks = [
      ...Object.entries(EXPECTED_TEMPLATE_KEYS),
      ...handlerFiles.map((file) => [
        `jobs/processors/notification.handlers/${file}`,
        HANDLER_TEMPLATE_KEYS[file],
      ]),
    ];

    for (const [relativeFile, keys] of checks) {
      const fullPath = path.join(srcDir, relativeFile);
      const source = fs.readFileSync(fullPath, "utf8");
      assert.equal(
        /whatsapp/i.test(source),
        false,
        `${relativeFile} must not reference whatsapp`,
      );
      for (const key of keys) {
        assert.match(
          source,
          new RegExp(
            `templateKey[\\s\\S]{0,200}["']${key.replace(/\./g, "\\.")}["']`,
          ),
          `${relativeFile} must write templateKey ${key}`,
        );
      }
    }
  });

  it("serves sanitized dispute.updated template metadata through GET /notification", async () => {
    const client = await createClient({ email: "client-dispute-tpl@notifications.test" });
    await createNotification({
      userId: client.user.id,
      title: "Dispute updated",
      message: "Safe English fallback.",
      url: "/dashboard/disputes",
      category: "orders",
      metadata: {
        templateKey: "dispute.updated",
        templateParams: {
          orderRef: "ORD9",
          disputeRef: "DSP4",
          status: "in_review",
          nested: { leak: true },
        },
      },
    });

    const res = await request(app)
      .get("/api/notification")
      .query({ isRead: "all" })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const item = res.body.notifications.find(
      (row) => row.title === "Dispute updated",
    );
    assert.ok(item);
    assert.equal(item.templateKey, "dispute.updated");
    assert.deepEqual(item.params, {
      orderRef: "ORD9",
      disputeRef: "DSP4",
      status: "in_review",
    });
    assert.equal(item.link, "/dashboard/disputes");
  });
});
