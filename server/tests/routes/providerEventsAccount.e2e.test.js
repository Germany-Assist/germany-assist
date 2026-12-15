import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import hashIdUtil from "../../src/utils/hashId.util.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

const eventDescription =
  "A complete walkthrough of the process, required documents and the most common questions answered live for attendees.";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = "provider-events@e2e.test",
  name = "Event Provider",
  role = "service_provider_root",
  relatedTo = null,
} = {}) {
  let provider = relatedTo;

  if (!provider) {
    provider = await db.ServiceProvider.create({
      name,
      about: "A provider used by the event account tests.",
      description: "A provider used by the event account tests.",
      phoneNumber: "+4915112345678",
      email,
      type: "company",
      isVerified: true,
    });
  }

  const user = await db.User.create(
    {
      firstName: role === "service_provider_rep" ? "Rita" : "Eva",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: {
        role,
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );

  if (role === "service_provider_root") {
    await permissionServices.initPermissions(
      user.id,
      roleTemplates.service_provider_root,
    );
  }

  return {
    provider,
    user,
    token: tokenFor(user, {
      role,
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createClient({ email = "client-events@e2e.test" } = {}) {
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

async function createAdmin({ email = "admin-events@e2e.test" } = {}) {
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

const validEvent = {
  title: "How to apply for a German student visa",
  description: eventDescription,
  eventDate: "2027-01-20",
  startTime: "18:00",
  registrationDeadline: "2027-01-18",
  eventLink: "https://meet.google.com/abc-defg-hij",
  capacity: 100,
  timezone: "Europe/Berlin",
};

async function createProviderEvent(provider, overrides = {}) {
  const res = await request(app)
    .post("/api/events/provider")
    .set("Authorization", `Bearer ${provider.token}`)
    .send({ ...validEvent, ...overrides });
  assert.equal(res.status, 201);
  return res.body;
}

async function createAdminEvent(admin, overrides = {}) {
  const res = await request(app)
    .post("/api/events/admin")
    .set("Authorization", `Bearer ${admin.token}`)
    .send({ ...validEvent, ...overrides });
  assert.equal(res.status, 201);
  return res.body;
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: event status transition rules", () => {
  it("lets providers complete, cancel and archive but never reactivate", async () => {
    const provider = await createProvider();

    const completedEvent = await createProviderEvent(provider, {
      title: "Provider completed event",
    });

    // Active events cannot jump straight to archived.
    const archiveActive = await request(app)
      .patch(`/api/events/provider/${completedEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "archive" });
    assert.equal(archiveActive.status, 409);

    const complete = await request(app)
      .patch(`/api/events/provider/${completedEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "complete" });
    assert.equal(complete.status, 200);
    assert.equal(complete.body.status, "completed");

    const activateCompleted = await request(app)
      .patch(`/api/events/provider/${completedEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "activate" });
    assert.equal(activateCompleted.status, 409);

    const archiveCompleted = await request(app)
      .patch(`/api/events/provider/${completedEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "archive" });
    assert.equal(archiveCompleted.status, 200);
    assert.equal(archiveCompleted.body.status, "archived");

    const activateArchived = await request(app)
      .patch(`/api/events/provider/${completedEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "activate" });
    assert.equal(activateArchived.status, 409);
    assert.match(activateArchived.body.message, /cannot activate/i);

    const storedArchived = await db.ProviderEvent.findOne({
      where: { title: "Provider completed event" },
    });
    assert.equal(storedArchived.status, "archived");

    const cancelledEvent = await createProviderEvent(provider, {
      title: "Provider cancelled event",
    });
    const cancel = await request(app)
      .patch(`/api/events/provider/${cancelledEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "cancel" });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.status, "cancelled");

    const activateCancelled = await request(app)
      .patch(`/api/events/provider/${cancelledEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "activate" });
    assert.equal(activateCancelled.status, 409);

    const completeCancelled = await request(app)
      .patch(`/api/events/provider/${cancelledEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "complete" });
    assert.equal(completeCancelled.status, 409);

    const archiveCancelled = await request(app)
      .patch(`/api/events/provider/${cancelledEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "archive" });
    assert.equal(archiveCancelled.status, 200);
    assert.equal(archiveCancelled.body.status, "archived");

    const archiveAgain = await request(app)
      .patch(`/api/events/provider/${cancelledEvent.id}/status`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "archive" });
    assert.equal(archiveAgain.status, 409);

    const storedCancelled = await db.ProviderEvent.findOne({
      where: { title: "Provider cancelled event" },
    });
    assert.equal(storedCancelled.status, "archived");
  });

  it("gives admins the intended archive and reactivate transitions", async () => {
    const admin = await createAdmin();

    const event = await createAdminEvent(admin, {
      title: "Admin transition event",
    });

    const complete = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "complete" });
    assert.equal(complete.status, 200);
    assert.equal(complete.body.status, "completed");

    const activateCompleted = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "activate" });
    assert.equal(activateCompleted.status, 409);

    const archive = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "archive" });
    assert.equal(archive.status, 200);
    assert.equal(archive.body.status, "archived");

    const archiveArchived = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "archive" });
    assert.equal(archiveArchived.status, 409);

    const activate = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "activate" });
    assert.equal(activate.status, 200);
    assert.equal(activate.body.status, "active");

    const cancel = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "cancel" });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.status, "cancelled");

    const reactivateCancelled = await request(app)
      .patch(`/api/events/admin/${event.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "activate" });
    assert.equal(reactivateCancelled.status, 200);
    assert.equal(reactivateCancelled.body.status, "active");
  });
});

describe("E2E: event comment moderation", () => {
  it("lets owning providers delete any comment on their event, and blocks other providers", async () => {
    const provider = await createProvider({
      email: "event-owner@e2e.test",
      name: "Event Owner Provider",
    });
    const rep = await createProvider({
      email: "event-rep@e2e.test",
      role: "service_provider_rep",
      relatedTo: provider.provider,
    });
    const otherProvider = await createProvider({
      email: "other-provider@e2e.test",
      name: "Other Provider",
    });
    const clientOne = await createClient({ email: "commenter-one@e2e.test" });
    const clientTwo = await createClient({ email: "commenter-two@e2e.test" });
    const admin = await createAdmin({ email: "comment-admin@e2e.test" });

    const event = await createProviderEvent(provider, {
      title: "Moderated provider event",
    });

    async function addComment(eventId, author, text) {
      const res = await request(app)
        .post(`/api/events/${eventId}/comments`)
        .set("Authorization", `Bearer ${author.token}`)
        .send({ commentBody: text });
      assert.equal(res.status, 201);
      return res.body.data.id;
    }

    // A different provider cannot moderate this event.
    const otherTarget = await addComment(event.id, clientOne, "Waiting for moderation");
    const otherAttempt = await request(app)
      .delete(`/api/events/${event.id}/comments/${otherTarget}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(otherAttempt.status, 403);
    assert.ok(
      await db.Comment.findByPk(hashIdUtil.hashIdDecode(otherTarget)),
      "the blocked comment must still exist",
    );

    // Owner root can delete another user's comment.
    const rootTarget = await addComment(event.id, clientOne, "Root will remove this");
    const rootDelete = await request(app)
      .delete(`/api/events/${event.id}/comments/${rootTarget}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(rootDelete.status, 200);
    assert.equal(rootDelete.body.success, true);

    // Owner representative can delete another user's comment too.
    const repTarget = await addComment(event.id, clientTwo, "Rep will remove this");
    const repDelete = await request(app)
      .delete(`/api/events/${event.id}/comments/${repTarget}`)
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repDelete.status, 200);
    assert.equal(repDelete.body.success, true);

    // Authors keep control of their own comments.
    const ownTarget = await addComment(event.id, clientTwo, "I can delete my own");
    const ownDelete = await request(app)
      .delete(`/api/events/${event.id}/comments/${ownTarget}`)
      .set("Authorization", `Bearer ${clientTwo.token}`);
    assert.equal(ownDelete.status, 200);

    // Admins can moderate any event comment.
    const adminTarget = await addComment(event.id, clientOne, "Admin will remove this");
    const adminDelete = await request(app)
      .delete(`/api/events/${event.id}/comments/${adminTarget}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminDelete.status, 200);

    // Platform events have no provider owner, so providers cannot moderate them.
    const platformEvent = await createAdminEvent(admin, {
      title: "Platform moderation event",
    });
    const platformComment = await addComment(
      platformEvent.id,
      clientOne,
      "Platform comment",
    );
    const providerOnPlatform = await request(app)
      .delete(`/api/events/${platformEvent.id}/comments/${platformComment}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerOnPlatform.status, 403);
  });
});

describe("E2E: provider event stats scopes", () => {
  it("separates own-event stats from platform-event stats", async () => {
    const provider = await createProvider({ email: "stats-provider@e2e.test" });
    const admin = await createAdmin({ email: "stats-admin@e2e.test" });

    const baseEvent = {
      description: eventDescription,
      eventDate: "2027-05-20",
      startTime: "18:00",
      timezone: "Europe/Berlin",
      registrationDeadline: "2027-05-18",
      eventLink: "https://meet.example.com/stats",
      capacity: 50,
      isRecorded: true,
    };

    await db.ProviderEvent.create({
      ...baseEvent,
      serviceProviderId: provider.provider.id,
      createdByUserId: provider.user.id,
      title: "Own active event",
      status: "active",
      registeredCount: 5,
    });
    await db.ProviderEvent.create({
      ...baseEvent,
      serviceProviderId: provider.provider.id,
      createdByUserId: provider.user.id,
      title: "Own completed event",
      status: "completed",
      registeredCount: 3,
    });
    await db.ProviderEvent.create({
      ...baseEvent,
      serviceProviderId: null,
      createdByUserId: admin.user.id,
      title: "Platform active event",
      status: "active",
      registeredCount: 7,
    });
    await db.ProviderEvent.create({
      ...baseEvent,
      serviceProviderId: null,
      createdByUserId: admin.user.id,
      title: "Platform cancelled event",
      status: "cancelled",
      registeredCount: 2,
    });

    const res = await request(app)
      .get("/api/events/provider/mine")
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 4);

    // Combined backwards-compatible totals stay intact.
    assert.equal(res.body.stats.active, 2);
    assert.equal(res.body.stats.completed, 1);
    assert.equal(res.body.stats.totalRegistrations, 17);

    // The new breakdown tells the portal what belongs to the provider.
    assert.equal(res.body.stats.own.total, 2);
    assert.equal(res.body.stats.own.active, 1);
    assert.equal(res.body.stats.own.completed, 1);
    assert.equal(res.body.stats.own.cancelled, 0);
    assert.equal(res.body.stats.own.archived, 0);
    assert.equal(res.body.stats.own.totalRegistrations, 8);

    assert.equal(res.body.stats.platform.total, 2);
    assert.equal(res.body.stats.platform.active, 1);
    assert.equal(res.body.stats.platform.completed, 0);
    assert.equal(res.body.stats.platform.cancelled, 1);
    assert.equal(res.body.stats.platform.archived, 0);
    assert.equal(res.body.stats.platform.totalRegistrations, 9);

    assert.equal(res.body.meta.counts.all, 4);
    assert.equal(res.body.meta.counts.active, 2);
    assert.equal(res.body.meta.counts.completed, 1);
    assert.equal(res.body.meta.counts.cancelled, 1);
  });
});
