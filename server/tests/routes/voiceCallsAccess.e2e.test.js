import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import request from "supertest";
import sinon from "sinon";
import { Server } from "socket.io";
import { io as ioClient } from "socket.io-client";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import s3Utils, { s3 } from "../../src/configs/s3Configs.js";
import callService from "../../src/modules/chat/chatCall.services.js";
import voiceCallNamespace from "../../src/sockets/voiceCall.js";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

function waitFor(socket, event, { timeout = 5000, predicate = () => true } = {}) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`timeout waiting for ${event}`));
    }, timeout);
    const handler = (payload) => {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(payload);
    };
    socket.on(event, handler);
  });
}

const emitAck = (socket, event, payload) =>
  new Promise((resolve) => socket.emit(event, payload, resolve));

async function createProvider(email = "access-provider@e2e.test") {
  const provider = await db.ServiceProvider.create({
    name: "Access Control Provider",
    about: "Provider used by voice call access tests.",
    description: "Provider used by voice call access tests.",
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
      password: "Provider@2026",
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
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createTimelineService(provider) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title: "Access Control Cohort",
    description: "Timeline service used by voice call access tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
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
  return { service, timeline };
}

async function createTimelineOrder({ provider, client, service, timeline }) {
  return db.Order.create({
    status: "active",
    userId: client.user.id,
    relatedId: timeline.id,
    relatedType: "timeline",
    serviceId: service.id,
    serviceProviderId: provider.provider.id,
    stripePaymentIntentId: `pi_access_${randomUUID()}`,
    amount: 9900,
    currency: "eur",
  });
}

async function createTimelineChat(provider, timeline, members) {
  const now = Date.now().toString();
  return db.Chat.create({
    context: "timeline",
    timelineId: timeline.id,
    conversation: [],
    participants: Object.fromEntries(
      [provider.user.id, ...members.map((member) => member.user.id)].map(
        (id) => [id, { lastFetch: now, lastUpdated: now }],
      ),
    ),
  });
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("SEC-14: timeline call and recording access follows live membership", () => {
  test("denies revoked timeline members and keeps active members and providers", async () => {
    const provider = await createProvider();
    const revoked = await createClient("revoked-member@e2e.test", "Rita");
    const active = await createClient("active-member@e2e.test", "Adam");
    const { service, timeline } = await createTimelineService(provider);
    const revokedOrder = await createTimelineOrder({
      provider,
      client: revoked,
      service,
      timeline,
    });
    await createTimelineOrder({
      provider,
      client: active,
      service,
      timeline,
    });
    const chat = await createTimelineChat(provider, timeline, [revoked, active]);

    const { call } = await callService.createCall(revoked.user.id, chat.id);
    await callService.acceptCall(call.id, provider.user.id);
    const consentAt = new Date().toISOString();
    const consent = Object.fromEntries(
      callService
        .participantIds(call)
        .map((id) => [
          id,
          {
            recording: true,
            version: callService.CALL_RECORDING_CONSENT_VERSION,
            at: consentAt,
          },
        ]),
    );
    await db.Call.update({ consent }, { where: { id: call.id } });
    await callService.endCall(call.id, revoked.user.id, "hangup");

    const uploadStub = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const audioStub = sinon.stub(s3, "send").resolves({
      ContentType: "audio/webm",
      ContentLength: 10,
      AcceptRanges: "bytes",
      Body: {
        transformToByteArray: async () => Buffer.from("mock-audio"),
      },
    });

    try {
      const activeList = await request(app)
        .get(`/api/chat/conversations/${chat.id}/calls`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeList.status, 200);
      assert.ok(activeList.body.some((item) => item.id === call.id));

      const activeDetail = await request(app)
        .get(`/api/chat/calls/${call.id}`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeDetail.status, 200);
      assert.equal(activeDetail.body.id, call.id);

      const providerList = await request(app)
        .get(`/api/chat/conversations/${chat.id}/calls`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(providerList.status, 200);

      const activeEmptyRecordings = await request(app)
        .get(`/api/chat/calls/${call.id}/recordings`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeEmptyRecordings.status, 200);
      assert.deepEqual(activeEmptyRecordings.body, []);

      const uploaded = await request(app)
        .post(`/api/chat/calls/${call.id}/recordings`)
        .set("Authorization", `Bearer ${active.token}`)
        .field("durationMs", "1200")
        .attach("recording", Buffer.from("audio-bytes"), {
          filename: "call.webm",
          contentType: "audio/webm",
        });
      assert.equal(uploaded.status, 201, JSON.stringify(uploaded.body));
      assert.equal(uploaded.body.callId, call.id);
      const recordingId = uploaded.body.id;
      assert.ok(recordingId);

      const activeRecordings = await request(app)
        .get(`/api/chat/calls/${call.id}/recordings`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeRecordings.status, 200);
      assert.equal(activeRecordings.body.length, 1);

      const activeUrl = await request(app)
        .get(`/api/chat/recordings/${recordingId}/url`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeUrl.status, 200);

      const activeAudio = await request(app)
        .get(`/api/chat/recordings/${recordingId}/audio`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeAudio.status, 200);

      const providerAudio = await request(app)
        .get(`/api/chat/recordings/${recordingId}/audio`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(providerAudio.status, 200);

      await revokedOrder.update({ status: "cancelled" });

      const revokedEndpoints = [
        request(app)
          .get(`/api/chat/conversations/${chat.id}/calls`)
          .set("Authorization", `Bearer ${revoked.token}`),
        request(app)
          .get(`/api/chat/calls/${call.id}`)
          .set("Authorization", `Bearer ${revoked.token}`),
        request(app)
          .get(`/api/chat/calls/${call.id}/recordings`)
          .set("Authorization", `Bearer ${revoked.token}`),
        request(app)
          .get(`/api/chat/recordings/${recordingId}/url`)
          .set("Authorization", `Bearer ${revoked.token}`),
        request(app)
          .get(`/api/chat/recordings/${recordingId}/audio`)
          .set("Authorization", `Bearer ${revoked.token}`),
        request(app)
          .post(`/api/chat/calls/${call.id}/recordings`)
          .set("Authorization", `Bearer ${revoked.token}`)
          .field("durationMs", "1200")
          .attach("recording", Buffer.from("audio-bytes"), {
            filename: "retry.webm",
            contentType: "audio/webm",
          }),
      ];
      const revokedResponses = await Promise.all(revokedEndpoints);
      for (const response of revokedResponses) {
        assert.equal(response.status, 403, JSON.stringify(response.body));
      }

      await assert.rejects(
        () => callService.saveRecording(call.id, revoked.user.id, {
          buffer: Buffer.from("audio-bytes"),
          size: 11,
          mimetype: "audio/webm",
        }),
        (error) => error.httpCode === 403,
      );

      const activeAfterRevoke = await request(app)
        .get(`/api/chat/conversations/${chat.id}/calls`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeAfterRevoke.status, 200);

      const activeDetailAfterRevoke = await request(app)
        .get(`/api/chat/calls/${call.id}`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeDetailAfterRevoke.status, 200);

      const activeAudioAfterRevoke = await request(app)
        .get(`/api/chat/recordings/${recordingId}/audio`)
        .set("Authorization", `Bearer ${active.token}`);
      assert.equal(activeAudioAfterRevoke.status, 200);

      await revokedOrder.update({ status: "refunded" });
      const refundedList = await request(app)
        .get(`/api/chat/conversations/${chat.id}/calls`)
        .set("Authorization", `Bearer ${revoked.token}`);
      assert.equal(refundedList.status, 403);
    } finally {
      uploadStub.restore();
      audioStub.restore();
    }
  });

  test("denies revoked members on socket call events and allows active members", async () => {
    const provider = await createProvider("socket-access-provider@e2e.test");
    const revoked = await createClient("socket-revoked@e2e.test", "Rita");
    const active = await createClient("socket-active@e2e.test", "Adam");
    const { service, timeline } = await createTimelineService(provider);
    const revokedOrder = await createTimelineOrder({
      provider,
      client: revoked,
      service,
      timeline,
    });
    await createTimelineOrder({
      provider,
      client: active,
      service,
      timeline,
    });
    const chat = await createTimelineChat(provider, timeline, [revoked, active]);

    const { call: historicalCall } = await callService.createCall(
      revoked.user.id,
      chat.id,
    );
    await callService.cancelCall(historicalCall.id, revoked.user.id);

    const httpServer = createServer();
    const io = new Server(httpServer, { cors: { origin: "*" } });
    voiceCallNamespace(io);
    await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const { port } = httpServer.address();
    const url = `http://127.0.0.1:${port}/calls`;
    const revokedSocket = ioClient(url, {
      auth: { token: revoked.token },
      transports: ["websocket"],
    });
    const activeSocket = ioClient(url, {
      auth: { token: active.token },
      transports: ["websocket"],
    });
    const providerSocket = ioClient(url, {
      auth: { token: provider.token },
      transports: ["websocket"],
    });

    try {
      await Promise.all([
        waitFor(revokedSocket, "connect"),
        waitFor(activeSocket, "connect"),
        waitFor(providerSocket, "connect"),
      ]);

      await revokedOrder.update({ status: "cancelled" });

      const revokedStart = await emitAck(revokedSocket, "call:start", {
        conversationId: chat.id,
      });
      assert.equal(revokedStart.success, false);

      const revokedAccept = await emitAck(revokedSocket, "call:accept", {
        callId: historicalCall.id,
      });
      assert.equal(revokedAccept.success, false);

      const revokedSignal = await emitAck(revokedSocket, "call:signal", {
        callId: historicalCall.id,
        to: provider.user.id,
        data: { type: "offer", sdp: { type: "offer", sdp: "test" } },
      });
      assert.equal(revokedSignal.success, false);

      const revokedEnd = await emitAck(revokedSocket, "call:end", {
        callId: historicalCall.id,
        reason: "hangup",
      });
      assert.equal(revokedEnd.success, false);

      const incomingPromise = waitFor(providerSocket, "call:incoming");
      const activeStart = await emitAck(activeSocket, "call:start", {
        conversationId: chat.id,
      });
      assert.equal(activeStart.success, true);
      assert.equal(activeStart.call.status, "ringing");
      const incoming = await incomingPromise;
      assert.equal(incoming.call.id, activeStart.call.id);

      const acceptedPromise = waitFor(activeSocket, "call:accepted");
      const accepted = await emitAck(providerSocket, "call:accept", {
        callId: activeStart.call.id,
      });
      assert.equal(accepted.success, true);
      await acceptedPromise;

      const endedPromise = waitFor(providerSocket, "call:ended");
      const ended = await emitAck(activeSocket, "call:end", {
        callId: activeStart.call.id,
        reason: "hangup",
      });
      assert.equal(ended.success, true);
      await endedPromise;
    } finally {
      revokedSocket.disconnect();
      activeSocket.disconnect();
      providerSocket.disconnect();
      await io.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });
});
