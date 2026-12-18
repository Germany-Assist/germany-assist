import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import s3Utils, { s3 } from "../../src/configs/s3Configs.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import { applyChatServiceMigrations } from "../../src/database/migrations/chatServiceMigrations.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "chat-provider@e2e.test", name = "Chat Provider" } = {}) {
  const provider = await db.ServiceProvider.create({
    name,
    about: "A provider used by the chat service thread tests.",
    description: "A provider used by the chat service thread tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });

  const user = await db.User.create(
    {
      firstName: "Pia",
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

async function createClient({ email = "chat-client@e2e.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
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

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function createService({
  provider,
  title = "Chat Service",
  status = "approved",
  isPaused = false,
  type = "oneTime",
} = {}) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title,
    description: "A service created by the chat service thread tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type,
    subcategoryId: subcategory.id,
    status,
    isPaused,
  });
  const option =
    type === "timeline"
      ? await db.Timeline.create({
          serviceId: service.id,
          price: 99,
          label: "Spring intake",
          maxParticipants: 12,
          deadlineDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        })
      : await db.Variant.create({
          serviceId: service.id,
          price: 25,
          deliveryTime: 3,
          label: "Standard",
        });
  return { service, option };
}

async function createOrder({
  provider,
  client,
  service,
  option,
  status = "active",
  amount = 2500,
}) {
  return db.Order.create({
    status,
    userId: client.user.id,
    relatedId: option.id,
    relatedType: service.type === "timeline" ? "timeline" : "oneTime",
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

describe("E2E: service-linked pre-sale enquiries", () => {
  it("applies the service_id migration to the real chats table", async () => {
    await applyChatServiceMigrations();
    const [columns] = await sequelize.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'chats' AND column_name = 'service_id'`,
    );
    assert.equal(columns.length, 1);
  });

  it("creates a service enquiry that both sides see with service context", async () => {
    const provider = await createProvider({ email: "enquiry-provider@e2e.test" });
    const client = await createClient({ email: "enquiry-client@e2e.test" });
    const outsider = await createClient({ email: "enquiry-outsider@e2e.test" });
    const { service } = await createService({
      provider,
      title: "Freelancer Visa Enquiry",
    });
    const serviceHash = hashIdUtil.hashIdEncode(service.id);

    const started = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${client.token}`);

    assert.equal(started.status, 201);
    assert.ok(started.body.id);
    assert.equal(started.body.context, "general");
    assert.equal(started.body.order, null);
    assert.equal(started.body.service.id, serviceHash);
    assert.equal(started.body.service.title, "Freelancer Visa Enquiry");
    assert.equal(started.body.service.provider.id, provider.provider.id);
    assert.equal(started.body.service.provider.name, provider.provider.name);
    assert.equal(started.body.participants[0].id, provider.user.id);

    // The provider sees the service context in the conversation list.
    const providerList = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerList.status, 200);
    const providerThread = providerList.body.data.find(
      (row) => row.id === started.body.id,
    );
    assert.ok(providerThread, "the provider must see the enquiry");
    assert.equal(providerThread.context, "general");
    assert.equal(providerThread.service.title, "Freelancer Visa Enquiry");
    assert.equal(providerThread.order, null);

    // Client writes, provider reads and answers.
    const sent = await request(app)
      .post(`/api/chat/conversations/${started.body.id}/messages`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ body: "Do you handle Blue Card applications?" });
    assert.equal(sent.status, 201);

    const providerView = await request(app)
      .get(`/api/chat/conversations/${started.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerView.status, 200);
    assert.equal(providerView.body.service.title, "Freelancer Visa Enquiry");
    assert.equal(providerView.body.conversation.length, 1);

    const reply = await request(app)
      .post(`/api/chat/conversations/${started.body.id}/messages`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ body: "Yes, tell me about your degree." });
    assert.equal(reply.status, 201);

    // A non-participant cannot read the enquiry.
    const outsiderView = await request(app)
      .get(`/api/chat/conversations/${started.body.id}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderView.status, 403);

    // Re-opening the same service returns the same thread (no duplicates).
    const again = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(again.status, 201);
    assert.equal(again.body.id, started.body.id);
  });

  it("keeps the service enquiry separate from the bare provider DM", async () => {
    const provider = await createProvider({ email: "split-provider@e2e.test" });
    const client = await createClient({ email: "split-client@e2e.test" });
    const { service } = await createService({
      provider,
      title: "Split Thread Service",
    });

    const providerDm = await request(app)
      .post(`/api/chat/conversations/provider/${provider.provider.id}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(providerDm.status, 201);

    const enquiry = await request(app)
      .post(`/api/chat/conversations/service/${hashIdUtil.hashIdEncode(service.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(enquiry.status, 201);
    assert.notEqual(enquiry.body.id, providerDm.body.id);
    assert.equal(enquiry.body.service.title, "Split Thread Service");
    assert.equal(providerDm.body.service, null);
  });

  it("refuses enquiries for paused or unpublished services", async () => {
    const provider = await createProvider({ email: "gated-provider@e2e.test" });
    const client = await createClient({ email: "gated-client@e2e.test" });
    const paused = await createService({
      provider,
      title: "Paused Service",
      isPaused: true,
    });
    const pending = await createService({
      provider,
      title: "Pending Service",
      status: "pending",
    });

    const pausedRes = await request(app)
      .post(`/api/chat/conversations/service/${hashIdUtil.hashIdEncode(paused.service.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pausedRes.status, 403);

    const pendingRes = await request(app)
      .post(`/api/chat/conversations/service/${hashIdUtil.hashIdEncode(pending.service.id)}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pendingRes.status, 403);
  });

  it("does not let providers open service enquiries", async () => {
    const provider = await createProvider({ email: "provider-start@e2e.test" });
    const otherProvider = await createProvider({
      email: "other-provider@e2e.test",
      name: "Other Provider",
    });
    const { service } = await createService({
      provider,
      title: "Provider Owned Service",
    });
    const serviceHash = hashIdUtil.hashIdEncode(service.id);

    const ownAttempt = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(ownAttempt.status, 403);

    const otherAttempt = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(otherAttempt.status, 403);
  });

  it("client<->provider threads still serialize contact data (the ADR 0015 strip is conditional on employer participation)", async () => {
    const provider = await createProvider({ email: "control-provider@e2e.test" });
    const client = await createClient({ email: "control-client@e2e.test" });

    const started = await request(app)
      .post("/api/chat/conversations")
      .set("Authorization", `Bearer ${client.token}`)
      .send({ userId: provider.user.id });
    assert.equal(started.status, 201);
    const conversationId = started.body.id;
    assert.ok(conversationId, "general client->provider thread opened");

    const got = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(got.status, 200);
    // Control: with no employer participant the payload is unchanged — the
    // candidate-facing contact strip must not leak into client<->provider chat.
    assert.equal(got.body.participants.length, 1);
    assert.equal(got.body.participants[0].name, "Pia Provider");
    assert.equal(got.body.participants[0].email, "control-provider@e2e.test");
  });

  it("surfaces an existing order to both sides and redirects to the order thread", async () => {
    const provider = await createProvider({ email: "order-surface@e2e.test" });
    const client = await createClient({ email: "order-surface-client@e2e.test" });
    const { service, option } = await createService({
      provider,
      title: "Order Surface Service",
    });
    const serviceHash = hashIdUtil.hashIdEncode(service.id);

    const enquiry = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(enquiry.status, 201);
    assert.equal(enquiry.body.order, null);

    const order = await createOrder({ provider, client, service, option });

    // Existing order wins: the client is moved to the order thread.
    const reopened = await request(app)
      .post(`/api/chat/conversations/service/${serviceHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(reopened.status, 201);
    assert.equal(reopened.body.context, "order");
    assert.notEqual(reopened.body.id, enquiry.body.id);
    assert.equal(
      reopened.body.order.orderId,
      hashIdUtil.hashIdEncode(order.id),
    );

    // The old pre-sale thread is still visible to the provider, but now with
    // the order context attached so it cannot be mistaken for a plain DM.
    const providerList = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${provider.token}`);
    const presale = providerList.body.data.find(
      (row) => row.id === enquiry.body.id,
    );
    assert.ok(presale);
    assert.equal(presale.service.title, "Order Surface Service");
    assert.equal(
      presale.order.orderId,
      hashIdUtil.hashIdEncode(order.id),
    );
  });
});

describe("E2E: purchase-gated order threads", () => {
  it("serves uploaded chat documents through signed attachment links and tracks seen state", async () => {
    const provider = await createProvider({ email: "file-provider@e2e.test" });
    const client = await createClient({ email: "file-client@e2e.test" });
    const { service, option } = await createService({
      provider,
      title: "One-time document service",
    });
    const order = await createOrder({ provider, client, service, option });
    const orderHash = hashIdUtil.hashIdEncode(order.id);

    const started = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(started.status, 201);

    const uploadStub = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const fixturePdf = "%PDF-1.4 fixture";
    const sendStub = sinon.stub(s3, "send").resolves({
      ContentType: "application/pdf",
      ContentLength: Buffer.byteLength(fixturePdf),
      AcceptRanges: "bytes",
      Body: {
        transformToByteArray: async () => Buffer.from(fixturePdf),
      },
    });
    try {
      const sent = await request(app)
        .post(`/api/chat/conversations/${started.body.id}/messages`)
        .set("Authorization", `Bearer ${client.token}`)
        .field("body", "Checklist attached")
        .attach("files", Buffer.from("%PDF-1.4 fixture"), {
          filename: "checklist.pdf",
          contentType: "application/pdf",
        });
      assert.equal(sent.status, 201, JSON.stringify(sent.body));
      assert.equal(sent.body.senderId, client.user.id);
      assert.equal(sent.body.attachments.length, 1);
      const attachment = sent.body.attachments[0];
      assert.equal(attachment.name, "checklist.pdf");
      assert.equal(attachment.mediaType, "document");
      assert.match(attachment.url, /^\/api\/media\/attachment\//);

      const providerView = await request(app)
        .get(`/api/chat/conversations/${started.body.id}`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(providerView.status, 200);
      const providerMessage = providerView.body.conversation.find(
        (message) => message.id === sent.body.id,
      );
      assert.ok(providerMessage);
      assert.equal(providerMessage.senderId, client.user.id);
      assert.equal(providerMessage.sender.name, "Cora Client");
      assert.equal(providerMessage.attachments[0].url, attachment.url);

      const download = await request(app).get(attachment.url);
      assert.equal(download.status, 200);
      assert.match(download.headers["content-type"], /application\/pdf/);
      assert.match(
        download.headers["content-disposition"],
        /attachment; filename="checklist\.pdf"/,
      );

      const invalidToken = await request(app).get(
        "/api/media/attachment/not-a-token",
      );
      assert.equal(invalidToken.status, 403);

      const reply = await request(app)
        .post(`/api/chat/conversations/${started.body.id}/messages`)
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ body: "Checklist received" });
      assert.equal(reply.status, 201);
      assert.equal(reply.body.senderId, provider.user.id);
      assert.equal(reply.body.seen, false);

      const seen = await request(app)
        .post(`/api/chat/conversations/${started.body.id}/seen`)
        .set("Authorization", `Bearer ${client.token}`);
      assert.equal(seen.status, 200);

      const providerAfter = await request(app)
        .get(`/api/chat/conversations/${started.body.id}`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(providerAfter.status, 200);
      const providerReply = providerAfter.body.conversation.find(
        (message) => message.id === reply.body.id,
      );
      assert.ok(providerReply);
      assert.equal(providerReply.seen, true);
    } finally {
      uploadStub.restore();
      sendStub.restore();
    }
  });

  it("returns chat order context in euros matching provider order detail for decimal amounts", async () => {
    const provider = await createProvider({ email: "order-parity-provider@e2e.test" });
    const client = await createClient({ email: "order-parity-client@e2e.test" });
    const { service, option } = await createService({
      provider,
      title: "Parity Visa Service",
    });
    const order = await createOrder({
      provider,
      client,
      service,
      option,
      amount: 32220,
    });
    const orderHash = hashIdUtil.hashIdEncode(order.id);

    const clientThread = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientThread.status, 201);

    const providerThread = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerThread.status, 201);
    assert.equal(providerThread.body.order.amount, 322.2);
    assert.equal(providerThread.body.order.optionPrice, 25);

    const detail = await request(app)
      .get(`/api/order/provider/${orderHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(detail.status, 200);
    const detailOrder = detail.body.order || detail.body.data || detail.body;
    assert.equal(detailOrder.amount, 322.2);
    assert.equal(clientThread.body.order.amount, detailOrder.amount);
    assert.equal(providerThread.body.order.amount, detailOrder.amount);
  });

  it("keeps order threads limited to the buyer and the selling provider", async () => {
    const provider = await createProvider({ email: "order-provider@e2e.test" });
    const otherProvider = await createProvider({
      email: "order-other-provider@e2e.test",
      name: "Other Provider",
    });
    const client = await createClient({ email: "order-client@e2e.test" });
    const outsider = await createClient({ email: "order-outsider@e2e.test" });
    const { service, option } = await createService({
      provider,
      title: "Purchased Service",
    });
    const order = await createOrder({ provider, client, service, option });
    const orderHash = hashIdUtil.hashIdEncode(order.id);

    const buyerThread = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(buyerThread.status, 201);
    assert.equal(buyerThread.body.context, "order");
    assert.equal(buyerThread.body.order.orderId, orderHash);
    // Chat order context uses the same euro units as order detail and finance.
    assert.equal(buyerThread.body.order.amount, 25);
    assert.equal(buyerThread.body.order.optionPrice, 25);
    assert.equal(buyerThread.body.order.currency, "eur");

    const providerThread = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerThread.status, 201);
    assert.equal(providerThread.body.id, buyerThread.body.id);

    const outsiderOpen = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderOpen.status, 403);

    const otherProviderOpen = await request(app)
      .post(`/api/chat/conversations/order/${orderHash}`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(otherProviderOpen.status, 403);

    const outsiderRead = await request(app)
      .get(`/api/chat/conversations/${buyerThread.body.id}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderRead.status, 403);

    const outsiderSend = await request(app)
      .post(`/api/chat/conversations/${buyerThread.body.id}/messages`)
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ body: "I should not be here" });
    assert.equal(outsiderSend.status, 403);
  });
});

describe("E2E: purchase-gated timeline threads", () => {
  it("keeps timeline cohort threads limited to enrolled members and providers", async () => {
    const provider = await createProvider({ email: "timeline-provider@e2e.test" });
    const member = await createClient({ email: "timeline-member@e2e.test" });
    const outsider = await createClient({ email: "timeline-outsider@e2e.test" });
    const { service, option } = await createService({
      provider,
      title: "Cohort Course",
      type: "timeline",
    });
    await createOrder({ provider, client: member, service, option });
    const timelineHash = hashIdUtil.hashIdEncode(option.id);

    const memberThread = await request(app)
      .post(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${member.token}`);
    assert.equal(memberThread.status, 201);
    assert.equal(memberThread.body.context, "timeline");

    const providerThread = await request(app)
      .post(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerThread.status, 201);
    assert.equal(providerThread.body.id, memberThread.body.id);

    const outsiderOpen = await request(app)
      .post(`/api/chat/conversations/timeline/${timelineHash}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderOpen.status, 403);

    const outsiderRead = await request(app)
      .get(`/api/chat/conversations/${memberThread.body.id}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    assert.equal(outsiderRead.status, 403);
  });
});
