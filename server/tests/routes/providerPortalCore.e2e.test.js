import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import AssetService from "../../src/services/assts.services.js";
import chatRealtimeService from "../../src/sockets/services/chatRealtimeService.js";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = `provider-${Date.now()}@portal-core.test`,
  role = "service_provider_root",
  firstName = "Petra",
  lastName = "Provider",
} = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Portal Core Provider",
    about: "A provider used by the provider portal core tests.",
    description: "A provider used by the provider portal core tests.",
    phoneNumber: "+4915112345678",
    email: `profile-${email}`,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: "Provider@2026",
      isVerified: true,
      UserRole: {
        role,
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
      role,
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createClient({
  email = `client-${Date.now()}@portal-core.test`,
  firstName = "Cora",
  lastName = "Client",
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: "Client@2026",
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return {
    user,
    token: tokenFor(user, { role: "client" }),
  };
}

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function createTimelineService(provider, { title = "Cohort Service" } = {}) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title,
    description: "A cohort service used by the provider portal core tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "timeline",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const timeline = await db.Timeline.create({
    serviceId: service.id,
    price: 99,
    label: "Spring cohort",
    maxParticipants: 12,
    deadlineDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  return { service, timeline };
}

async function createTimelineOrder(provider, client, service, timeline) {
  return db.Order.create({
    status: "active",
    userId: client.user.id,
    relatedId: timeline.id,
    relatedType: "timeline",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    amount: 99,
    currency: "eur",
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

describe("Provider portal core: verification centre", () => {
  it("serves the credential catalogue and category gates for provider roles", async () => {
    const provider = await createProvider({ email: "meta-root@portal-core.test" });
    const rep = await createProvider({
      email: "meta-rep@portal-core.test",
      role: "service_provider_rep",
    });
    const client = await createClient({ email: "meta-client@portal-core.test" });

    const res = await request(app)
      .get("/api/verification-requests/provider/meta")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    const credential = res.body.data.credentials.find(
      (item) => item.key === "teaching_certificate",
    );
    assert.ok(credential);
    const gate = res.body.data.categories.find(
      (item) => item.title === "german-language",
    );
    assert.ok(gate);
    assert.equal(gate.categoryId, hashIdUtil.hashIdEncode(3));
    assert.ok(gate.credentials.includes("teaching_certificate"));

    const repRes = await request(app)
      .get("/api/verification-requests/provider/meta")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repRes.status, 200);

    const clientRes = await request(app)
      .get("/api/verification-requests/provider/meta")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientRes.status, 403);
  });

  it("resubmits the exact admin-requested credential and never repurposes another", async () => {
    const provider = await createProvider({ email: "resubmit@portal-core.test" });
    sinon.stub(AssetService, "uploadAsset").resolves({});
    const categoryId = 3;
    const teaching = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: categoryId,
      credentialKey: "teaching_certificate",
      status: "adminRequest",
      adminNote: "Teaching certificate needs renewal.",
    });
    const examiner = await db.VerificationRequest.create({
      userId: provider.user.id,
      serviceProviderId: provider.provider.id,
      type: "category",
      relatedId: categoryId,
      credentialKey: "examiner_certification",
      status: "adminRequest",
      adminNote: "Examiner certificate is illegible.",
    });

    const res = await request(app)
      .put("/api/verification-requests/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field("type", "category")
      .field("relatedId", hashIdUtil.hashIdEncode(categoryId))
      .field("credentialKey", "examiner_certification")
      .attach("verificationDocument", Buffer.from("doc"), "examiner.pdf");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    await examiner.reload();
    await teaching.reload();
    assert.equal(examiner.status, "pending");
    assert.equal(examiner.credentialKey, "examiner_certification");
    assert.equal(teaching.status, "adminRequest");
    assert.equal(teaching.credentialKey, "teaching_certificate");

    const mismatch = await request(app)
      .put("/api/verification-requests/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field("type", "category")
      .field("relatedId", hashIdUtil.hashIdEncode(categoryId))
      .field("credentialKey", "germanistics_degree")
      .attach("verificationDocument", Buffer.from("doc"), "degree.pdf");
    assert.equal(mismatch.status, 409);
    await teaching.reload();
    assert.equal(teaching.status, "adminRequest");
    assert.equal(teaching.credentialKey, "teaching_certificate");
  });
});

describe("Provider portal core: cohort chat and sender attribution", () => {
  it("reads an existing cohort chat without creating one and serialises sender info", async () => {
    const provider = await createProvider({ email: "chat-provider@portal-core.test" });
    const clientOne = await createClient({
      email: "chat-one@portal-core.test",
      firstName: "Cora",
      lastName: "Client",
    });
    const clientTwo = await createClient({
      email: "chat-two@portal-core.test",
      firstName: "Omar",
      lastName: "Haddad",
    });
    const outsider = await createClient({ email: "chat-outsider@portal-core.test" });
    const { service, timeline } = await createTimelineService(provider);
    await createTimelineOrder(provider, clientOne, service, timeline);
    await createTimelineOrder(provider, clientTwo, service, timeline);
    const timelineHash = hashIdUtil.hashIdEncode(timeline.id);

    const before = await request(app)
      .get(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(before.status, 200);
    assert.equal(before.body.conversation, null);
    assert.equal(
      await db.Chat.count({ where: { context: "timeline", timelineId: timeline.id } }),
      0,
    );

    const outsiderRead = await request(app)
      .get(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderRead.status, 403);

    const started = await request(app)
      .post(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${clientOne.token}`);
    assert.equal(started.status, 201);
    const conversationId = started.body.id;
    assert.ok(conversationId);

    const existing = await request(app)
      .get(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(existing.status, 200);
    assert.equal(existing.body.conversation.id, conversationId);

    const emitMessage = sinon.stub(chatRealtimeService, "emitChatMessage");
    const emitSeen = sinon.stub(chatRealtimeService, "emitChatSeen");

    const first = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${clientOne.token}`)
      .send({ body: "Hello from Cora" });
    assert.equal(first.status, 201);
    assert.equal(first.body.sender.name, "Cora Client");
    assert.equal(emitMessage.callCount, 1);
    assert.equal(emitMessage.firstCall.args[1].id, first.body.id);
    assert.equal(emitMessage.firstCall.args[1].sender.name, "Cora Client");
    const chatArg = emitMessage.firstCall.args[0];
    assert.ok(chatArg.participants[clientOne.user.id]);
    assert.ok(chatArg.participants[clientTwo.user.id]);
    assert.equal(chatArg.participants[outsider.user.id], undefined);

    const second = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${clientTwo.token}`)
      .send({ body: "Hello from Omar" });
    assert.equal(second.status, 201);

    const providerList = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerList.status, 200);
    const listed = providerList.body.data.find(
      (row) => row.id === conversationId,
    );
    assert.ok(listed);
    assert.equal(listed.lastMessage.sender.name, "Omar Haddad");

    const providerView = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerView.status, 200);
    const fromCora = providerView.body.conversation.find(
      (message) => message.id === first.body.id,
    );
    const fromOmar = providerView.body.conversation.find(
      (message) => message.id === second.body.id,
    );
    assert.equal(fromCora.sender.name, "Cora Client");
    assert.equal(fromOmar.sender.name, "Omar Haddad");

    const outsiderView = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderView.status, 403);

    const seen = await request(app)
      .post(`/api/chat/conversations/${conversationId}/seen`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(seen.status, 200);
    assert.equal(emitSeen.callCount, 1);
    assert.equal(emitSeen.firstCall.args[0].id, conversationId);
    assert.equal(emitSeen.firstCall.args[1].userId, provider.user.id);

    const afterSeen = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set("Authorization", `Bearer ${clientOne.token}`);
    assert.equal(afterSeen.status, 200);
    assert.equal(
      afterSeen.body.conversation.find((message) => message.id === first.body.id)
        .seen,
      true,
    );
  });
});

describe("Provider portal core: timeline comment cascade", () => {
  it("removes nested replies and keeps sibling comments when deleting a parent", async () => {
    const provider = await createProvider({ email: "comment-provider@portal-core.test" });
    const client = await createClient({ email: "comment-client@portal-core.test" });
    const { service, timeline } = await createTimelineService(provider);
    await createTimelineOrder(provider, client, service, timeline);
    const post = await db.Post.create({
      timelineId: timeline.id,
      userId: provider.user.id,
      description: "A timeline update for comment cascade testing.",
    });

    const postHash = hashIdUtil.hashIdEncode(post.id);
    const create = (body, commentId) =>
      request(app)
        .post("/api/post/comment/")
        .set("Authorization", `Bearer ${client.token}`)
        .send({
          postId: postHash,
          commentBody: body,
          ...(commentId ? { commentId } : {}),
        });

    const parentRes = await create("Parent comment");
    assert.equal(parentRes.status, 201, JSON.stringify(parentRes.body));
    const childRes = await create("Child reply", parentRes.body.id);
    assert.equal(childRes.status, 201, JSON.stringify(childRes.body));
    const grandRes = await create("Grandchild reply", childRes.body.id);
    assert.equal(grandRes.status, 201, JSON.stringify(grandRes.body));
    const siblingRes = await create("Sibling comment");
    assert.equal(siblingRes.status, 201, JSON.stringify(siblingRes.body));

    const parent = await db.Comment.findOne({ where: { body: "Parent comment" } });
    const child = await db.Comment.findOne({ where: { body: "Child reply" } });
    const grand = await db.Comment.findOne({
      where: { body: "Grandchild reply" },
    });
    const sibling = await db.Comment.findOne({
      where: { body: "Sibling comment" },
    });
    assert.ok(parent && child && grand && sibling);

    const deleted = await request(app)
      .delete(`/api/post/comment/${hashIdUtil.hashIdEncode(parent.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(deleted.status, 200, JSON.stringify(deleted.body));

    const remaining = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(remaining.status, 200);
    assert.deepEqual(
      remaining.body.map((comment) => comment.id),
      [hashIdUtil.hashIdEncode(sibling.id)],
    );

    const softDeleted = await db.Comment.findAll({
      where: { id: [parent.id, child.id, grand.id] },
      paranoid: false,
      attributes: ["id", "deletedAt"],
    });
    assert.equal(softDeleted.length, 3);
    assert.ok(softDeleted.every((row) => row.deletedAt));
  });
});
