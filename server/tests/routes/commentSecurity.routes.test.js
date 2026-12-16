import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";

function tokenFor(user, role, relatedType = null, relatedId = null) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider() {
  const provider = await db.ServiceProvider.create({
    name: "Comment Security Provider",
    about: "Provider used by comment security tests.",
    description: "Provider used by comment security tests.",
    phoneNumber: "+4915112345678",
    email: `comment-security-provider-${randomUUID()}@e2e.test`,
    type: "company",
    isVerified: true,
  });
  return provider;
}

async function createProviderUser({
  provider,
  role = "service_provider_root",
  isVerified = true,
  email,
  firstName = "Pia",
  lastName = "Provider",
}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: "Provider@2026",
      isVerified,
      UserRole: {
        role,
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, role, "ServiceProvider", provider.id) };
}

async function createClient(email, firstName = "Cora") {
  const user = await db.User.create(
    {
      firstName,
      lastName: "Client",
      email,
      password: "Client@2026",
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, "client") };
}

async function createTimelineWithPost(provider, providerUser) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title: "Comment Security Cohort",
    description: "Timeline service used by comment security tests.",
    userId: providerUser.id,
    serviceProviderId: provider.id,
    type: "timeline",
    subcategoryId: subcategory.id,
    status: "approved",
  });
  const timeline = await db.Timeline.create({
    serviceId: service.id,
    price: 99,
    label: "Spring intake",
    maxParticipants: 12,
    deadlineDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  const post = await db.Post.create({
    timelineId: timeline.id,
    description: "A timeline post used by comment security tests.",
  });
  return { service, timeline, post };
}

async function createTimelineOrder({ provider, client, service, timeline }) {
  return db.Order.create({
    status: "active",
    userId: client.user.id,
    relatedId: timeline.id,
    relatedType: "timeline",
    serviceId: service.id,
    serviceProviderId: provider.id,
    stripePaymentIntentId: `pi_comment_${randomUUID()}`,
    amount: 9900,
    currency: "eur",
  });
}

const commentUserKeys = ["firstName", "id", "lastName", "role"];

function assertSanitizedCommentUser(comment) {
  assert.deepEqual(Object.keys(comment.user).sort(), commentUserKeys);
  assert.equal(Object.hasOwn(comment.user, "email"), false);
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("SEC-15/SEC-19: comment API sanitization and role verification", () => {
  it("omits commenter emails from comment responses for clients and providers", async () => {
    const provider = await createProvider();
    const providerRoot = await createProviderUser({
      provider,
      role: "service_provider_root",
      email: "root@comment-security.test",
      firstName: "Root",
    });
    const providerRep = await createProviderUser({
      provider,
      role: "service_provider_rep",
      email: "rep@comment-security.test",
      firstName: "Rep",
    });
    const clientA = await createClient("client-a@comment-security.test", "Alice");
    const clientB = await createClient("client-b@comment-security.test", "Bob");
    const { service, timeline, post } = await createTimelineWithPost(
      provider,
      providerRoot.user,
    );
    await createTimelineOrder({
      provider,
      client: clientA,
      service,
      timeline,
    });
    await createTimelineOrder({
      provider,
      client: clientB,
      service,
      timeline,
    });
    const postHash = hashIdUtil.hashIdEncode(post.id);

    const providerComment = await request(app)
      .post("/api/post/comment/")
      .set("Authorization", `Bearer ${providerRoot.token}`)
      .send({ postId: postHash, commentBody: "Welcome to the cohort." });
    assert.equal(providerComment.status, 201, JSON.stringify(providerComment.body));
    assertSanitizedCommentUser(providerComment.body);
    assert.equal(providerComment.body.user.role, "service_provider_root");
    assert.equal(providerComment.body.user.firstName, "Root");

    const repComment = await request(app)
      .post("/api/post/comment/")
      .set("Authorization", `Bearer ${providerRep.token}`)
      .send({ postId: postHash, commentBody: "Office hours are on Friday." });
    assert.equal(repComment.status, 201, JSON.stringify(repComment.body));
    assertSanitizedCommentUser(repComment.body);
    assert.equal(repComment.body.user.role, "service_provider_rep");

    const clientComment = await request(app)
      .post("/api/post/comment/")
      .set("Authorization", `Bearer ${clientA.token}`)
      .send({ postId: postHash, commentBody: "Thanks, see you there." });
    assert.equal(clientComment.status, 201, JSON.stringify(clientComment.body));
    assertSanitizedCommentUser(clientComment.body);
    assert.equal(clientComment.body.user.role, "client");

    const forbiddenEmails = [
      "root@comment-security.test",
      "rep@comment-security.test",
      "client-a@comment-security.test",
      "client-b@comment-security.test",
    ];

    for (const [label, token] of [
      ["client A", clientA.token],
      ["client B", clientB.token],
      ["provider root", providerRoot.token],
      ["provider rep", providerRep.token],
    ]) {
      const response = await request(app)
        .get(`/api/post/comment/getPostComments/${postHash}`)
        .set("Authorization", `Bearer ${token}`);
      assert.equal(response.status, 200, `${label}: ${JSON.stringify(response.body)}`);
      assert.equal(response.body.length, 3, label);
      response.body.forEach(assertSanitizedCommentUser);
      const serialized = JSON.stringify(response.body);
      for (const email of forbiddenEmails) {
        assert.equal(
          serialized.includes(email),
          false,
          `${label} response leaked ${email}`,
        );
      }
    }

    const outsider = await createClient("outsider@comment-security.test", "Otto");
    const outsiderRead = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderRead.status, 403);
  });

  it("denies unverified provider representatives on comment create and read", async () => {
    const provider = await createProvider();
    const providerRoot = await createProviderUser({
      provider,
      role: "service_provider_root",
      email: "root-unverified-test@comment-security.test",
      firstName: "Root",
    });
    const unverifiedRep = await createProviderUser({
      provider,
      role: "service_provider_rep",
      isVerified: false,
      email: "unverified-rep@comment-security.test",
      firstName: "Unverified",
    });
    const client = await createClient("client-unverified-test@comment-security.test");
    const { service, timeline, post } = await createTimelineWithPost(
      provider,
      providerRoot.user,
    );
    await createTimelineOrder({ provider, client, service, timeline });
    const postHash = hashIdUtil.hashIdEncode(post.id);

    const createDenied = await request(app)
      .post("/api/post/comment/")
      .set("Authorization", `Bearer ${unverifiedRep.token}`)
      .send({ postId: postHash, commentBody: "I should not be able to post." });
    assert.equal(createDenied.status, 403, JSON.stringify(createDenied.body));
    const stored = await db.Comment.count({ where: { postId: post.id } });
    assert.equal(stored, 0);

    const readDenied = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${unverifiedRep.token}`);
    assert.equal(readDenied.status, 403, JSON.stringify(readDenied.body));

    const verifiedCreate = await request(app)
      .post("/api/post/comment/")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ postId: postHash, commentBody: "Verified clients can comment." });
    assert.equal(verifiedCreate.status, 201, JSON.stringify(verifiedCreate.body));

    const verifiedRead = await request(app)
      .get(`/api/post/comment/getPostComments/${postHash}`)
      .set("Authorization", `Bearer ${providerRoot.token}`);
    assert.equal(verifiedRead.status, 200);
    assert.equal(verifiedRead.body.length, 1);
  });
});
