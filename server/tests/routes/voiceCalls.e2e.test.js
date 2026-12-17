import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import request from "supertest";
import sinon from "sinon";
import { Server } from "socket.io";
import { io as ioClient } from "socket.io-client";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import s3Utils from "../../src/configs/s3Configs.js";
import { s3 } from "../../src/configs/s3Configs.js";
import callService from "../../src/modules/chat/chatCall.services.js";
import voiceCallNamespace from "../../src/sockets/voiceCall.js";

const tokenFor = (user, role, relatedType = null, relatedId = null) =>
  jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });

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

describe("voice calls", () => {
  let providerRow;
  let client;
  let provider;
  let outsider;
  let admin;
  let chat;
  let call;
  let clientToken;
  let providerToken;
  let outsiderToken;
  let adminToken;

  before(async () => {
    await initDatabase(false);

    providerRow = await db.ServiceProvider.create({
      name: "Voice Calls E2E Provider",
      about: "Provider used by the voice call end-to-end tests.",
      description: "Provider used by the voice call end-to-end tests.",
      phoneNumber: "+4915112345678",
      email: "voice-provider@e2e.test",
      type: "company",
      isVerified: true,
    });

    const createUser = (data, role) =>
      db.User.create(
        {
          ...data,
          isVerified: true,
          UserRole: role,
        },
        { include: [db.UserRole] },
      );

    client = await createUser(
      {
        firstName: "Cora",
        lastName: "Caller",
        email: "voice-client@e2e.test",
        password: "Client@2026",
      },
      { role: "client", relatedType: "client" },
    );
    provider = await createUser(
      {
        firstName: "Piet",
        lastName: "Provider",
        email: "voice-provider-user@e2e.test",
        password: "Provider@2026",
      },
      {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: providerRow.id,
      },
    );
    outsider = await createUser(
      {
        firstName: "Otto",
        lastName: "Outsider",
        email: "voice-outsider@e2e.test",
        password: "Client@2026",
      },
      { role: "client", relatedType: "client" },
    );
    admin = await createUser(
      {
        firstName: "Ada",
        lastName: "Admin",
        email: "voice-admin@e2e.test",
        password: "Admin@2026",
      },
      { role: "admin", relatedType: "admin" },
    );
    await permissionServices.initPermissions(admin.id, roleTemplates.admin);

    chat = await db.Chat.create({
      conversation: [],
      participants: {
        [client.id]: { lastFetch: "0", lastUpdated: "0" },
        [provider.id]: { lastFetch: "0", lastUpdated: "0" },
      },
    });

    clientToken = tokenFor(client, "client", "client");
    providerToken = tokenFor(
      provider,
      "service_provider_root",
      "ServiceProvider",
      providerRow.id,
    );
    outsiderToken = tokenFor(outsider, "client", "client");
    adminToken = tokenFor(admin, "admin", "admin");
  });

  after(async () => {
    await sequelize.close();
  });

  test("ring, accept, end and append the call to the conversation", async () => {
    const created = await callService.createCall(client.id, chat.id);
    const firstCall = created.call;
    assert.equal(firstCall.status, "ringing");
    assert.equal(firstCall.participants.length, 2);

    const accepted = await callService.acceptCall(firstCall.id, provider.id);
    assert.equal(accepted.status, "active");
    assert.equal(Number(accepted.answeredBy), provider.id);

    const ended = await callService.endCall(firstCall.id, client.id, "hangup");
    assert.equal(ended.call.status, "ended");

    const fresh = await db.Chat.findByPk(chat.id);
    const message = (fresh.conversation || []).find(
      (item) => item.callId === firstCall.id,
    );
    assert.ok(message, "call message is appended to the conversation");
    assert.equal(message.type, "call");
    assert.equal(message.callStatus, "ended");

    // Ringing and accepting never imply recording consent.
    const serializedFirst = await callService.serializeCall(ended.call);
    assert.equal(serializedFirst.recordingAllowed, false);
    assert.equal(serializedFirst.consent[client.id].recording, false);
    assert.equal(serializedFirst.consent[provider.id].recording, false);
    assert.equal(
      serializedFirst.consent[client.id].version,
      callService.CALL_RECORDING_CONSENT_VERSION,
    );
    await assert.rejects(
      () => callService.assertRecordingUploadAllowed(firstCall.id, client.id),
      (error) => error.httpCode === 403,
    );

    // Create a call where both participants explicitly opt in for the
    // recording tests below.
    const consented = await callService.createCall(client.id, chat.id, {}, {
      recordingConsent: true,
    });
    call = consented.call;
    const acceptedConsented = await callService.acceptCall(
      call.id,
      provider.id,
      { recordingConsent: true },
    );
    assert.equal(acceptedConsented.status, "active");
    const endedConsented = await callService.endCall(
      call.id,
      client.id,
      "hangup",
    );
    assert.equal(endedConsented.call.status, "ended");

    const serializedConsented = await callService.serializeCall(
      endedConsented.call,
    );
    assert.equal(serializedConsented.recordingAllowed, true);
    assert.equal(serializedConsented.consent[client.id].recording, true);
    assert.equal(serializedConsented.consent[provider.id].recording, true);

    const freshConsented = await db.Chat.findByPk(chat.id);
    assert.ok(
      (freshConsented.conversation || []).some(
        (item) => item.callId === call.id,
      ),
    );
  });

  test("recording consent is explicit, versioned and enforced by the API", async () => {
    const created = await callService.createCall(client.id, chat.id);
    const callId = created.call.id;
    try {
      const initial = await request(app)
        .get(`/api/chat/calls/${callId}`)
        .set("Authorization", `Bearer ${clientToken}`);
      assert.equal(initial.status, 200);
      assert.equal(initial.body.recordingAllowed, false);
      assert.equal(initial.body.consent[client.id].recording, false);
      assert.equal(
        initial.body.consent[client.id].version,
        callService.CALL_RECORDING_CONSENT_VERSION,
      );

      const clientOn = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ recording: true });
      assert.equal(clientOn.status, 200, JSON.stringify(clientOn.body));
      assert.equal(clientOn.body.recordingAllowed, false);
      assert.equal(clientOn.body.consent[client.id].recording, true);
      assert.equal(
        clientOn.body.consent[client.id].version,
        callService.CALL_RECORDING_CONSENT_VERSION,
      );
      assert.ok(clientOn.body.consent[client.id].at);

      const invalid = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ recording: "yes" });
      assert.equal(invalid.status, 422);

      const forbidden = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${outsiderToken}`)
        .send({ recording: true });
      assert.equal(forbidden.status, 403);

      const providerOn = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${providerToken}`)
        .send({ recording: true });
      assert.equal(providerOn.status, 200, JSON.stringify(providerOn.body));
      assert.equal(providerOn.body.recordingAllowed, true);
      assert.equal(providerOn.body.consent[provider.id].recording, true);

      const providerOff = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${providerToken}`)
        .send({ recording: false });
      assert.equal(providerOff.status, 200, JSON.stringify(providerOff.body));
      assert.equal(providerOff.body.recordingAllowed, false);

      await callService.endCall(callId, client.id, "hangup");
      const afterEnd = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ recording: true });
      assert.equal(afterEnd.status, 409);

      await assert.rejects(
        () => callService.assertRecordingUploadAllowed(callId, client.id),
        (error) => error.httpCode === 403,
      );

      // Legacy implicit timestamps/booleans never count as consent.
      const legacyTimestamp = new Date().toISOString();
      await db.Call.update(
        {
          consent: {
            [client.id]: legacyTimestamp,
            [provider.id]: legacyTimestamp,
          },
        },
        { where: { id: callId } },
      );
      const legacySerialized = await request(app)
        .get(`/api/chat/calls/${callId}`)
        .set("Authorization", `Bearer ${clientToken}`);
      assert.equal(legacySerialized.status, 200);
      assert.equal(legacySerialized.body.recordingAllowed, false);
      assert.equal(legacySerialized.body.consent[client.id].recording, false);
      assert.equal(legacySerialized.body.consent[client.id].version, null);

      await db.Call.update(
        {
          consent: { [client.id]: true, [provider.id]: true },
        },
        { where: { id: callId } },
      );
      await assert.rejects(
        () => callService.assertRecordingUploadAllowed(callId, client.id),
        (error) => error.httpCode === 403,
      );
    } finally {
      const current = await db.Call.findByPk(callId);
      if (current && !["ended", "declined", "missed", "cancelled", "failed"].includes(current.status)) {
        await callService.endCall(callId, client.id, "hangup");
      }
    }
  });

  test("accepting preserves a callee consent set while ringing", async () => {
    const created = await callService.createCall(client.id, chat.id, {}, {
      recordingConsent: true,
    });
    const callId = created.call.id;
    try {
      const setWhileRinging = await request(app)
        .post(`/api/chat/calls/${callId}/recording-consent`)
        .set("Authorization", `Bearer ${providerToken}`)
        .send({ recording: true });
      assert.equal(setWhileRinging.status, 200, JSON.stringify(setWhileRinging.body));
      assert.equal(setWhileRinging.body.recordingAllowed, true);

      // Accepting without a recordingConsent payload must not erase the
      // explicit choice already recorded while ringing.
      const accepted = await callService.acceptCall(callId, provider.id);
      const serialized = await callService.serializeCall(accepted);
      assert.equal(serialized.recordingAllowed, true);
      assert.equal(serialized.consent[provider.id].recording, true);
      await callService.endCall(callId, client.id, "hangup");
    } finally {
      const current = await db.Call.findByPk(callId);
      if (current && !["ended", "declined", "missed", "cancelled", "failed"].includes(current.status)) {
        await callService.endCall(callId, client.id, "hangup");
      }
    }
  });

  test("a user cannot be in two open calls at once", async () => {
    const first = await callService.createCall(client.id, chat.id);
    await assert.rejects(
      () => callService.createCall(client.id, chat.id),
      (error) => error.httpCode === 409,
    );
    await callService.cancelCall(first.call.id, client.id);
  });

  test("recordings are stored once per participant and scoped to the call", async () => {
    const upload = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const remove = sinon.stub(s3Utils, "deleteFromS3").resolves();
    try {
      const recording = await callService.saveRecording(
        call.id,
        client.id,
        {
          buffer: Buffer.from("audio-one"),
          size: 9,
          mimetype: "audio/webm",
        },
        1000,
      );
      assert.equal(recording.durationMs, 1000);

      const listed = await callService.getCallRecordings(call.id, {
        id: client.id,
        role: "client",
      });
      assert.equal(listed.length, 1);
      assert.equal(listed[0].userId, client.id);

      await callService.saveRecording(
        call.id,
        client.id,
        {
          buffer: Buffer.from("audio-two"),
          size: 9,
          mimetype: "audio/webm",
        },
        2200,
      );
      const replaced = await callService.getCallRecordings(call.id, {
        id: client.id,
        role: "client",
      });
      assert.equal(replaced.length, 1);
      assert.equal(replaced[0].durationMs, 2200);

      const adminList = await callService.listAdminCalls({
        hasRecording: true,
      });
      const row = adminList.data.find((item) => item.id === call.id);
      assert.ok(row);
      assert.equal(row.recordings.length, 1);

      await assert.rejects(
        () =>
          callService.getCallRecordings(call.id, {
            id: outsider.id,
            role: "client",
          }),
        (error) => error.httpCode === 403,
      );
    } finally {
      upload.restore();
      remove.restore();
    }
  });

  test("recording audio streams to participants and admins only", async () => {
    const send = sinon.stub(s3, "send").resolves({
      ContentType: "audio/webm",
      ContentLength: 10,
      AcceptRanges: "bytes",
      Body: {
        transformToByteArray: async () => Buffer.from("mock-audio"),
      },
    });
    try {
      const recording = await db.CallRecording.findOne({
        where: { callId: call.id, userId: client.id },
      });
      assert.ok(recording);

      const participant = await request(app)
        .get(`/api/chat/recordings/${recording.id}/audio`)
        .set("Authorization", `Bearer ${clientToken}`);
      assert.equal(participant.status, 200);
      assert.match(participant.headers["content-type"], /audio/);

      const admin = await request(app)
        .get(`/api/chat/recordings/${recording.id}/audio`)
        .set("Authorization", `Bearer ${adminToken}`);
      assert.equal(admin.status, 200);

      const outsiderResponse = await request(app)
        .get(`/api/chat/recordings/${recording.id}/audio`)
        .set("Authorization", `Bearer ${outsiderToken}`);
      assert.equal(outsiderResponse.status, 403);
    } finally {
      send.restore();
    }
  });

  test("admin list includes participants and stats", async () => {
    const result = await callService.listAdminCalls({});
    const row = result.data.find((item) => item.id === call.id);
    assert.ok(row);
    assert.equal(row.status, "ended");
    assert.equal(row.participants.length, 2);
    assert.ok(row.participants.some((participant) => participant.isProvider));
    assert.ok(result.stats.total >= 1);
  });

  test("conversation call list is available to participants", async () => {
    const response = await request(app)
      .get(`/api/chat/conversations/${chat.id}/calls`)
      .set("Authorization", `Bearer ${clientToken}`);
    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body));
    assert.ok(response.body.some((item) => item.id === call.id));
  });

  test("admin endpoints are restricted to admins", async () => {
    const forbidden = await request(app)
      .get("/api/chat/admin/calls")
      .set("Authorization", `Bearer ${clientToken}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .get("/api/chat/admin/calls")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.ok(Array.isArray(allowed.body.data));
  });

  test("ice configuration is authenticated and returned", async () => {
    const unauthorized = await request(app).get("/api/chat/calls/ice");
    assert.equal(unauthorized.status, 401);

    const ice = await request(app)
      .get("/api/chat/calls/ice")
      .set("Authorization", `Bearer ${clientToken}`);
    assert.equal(ice.status, 200);
    assert.ok(Array.isArray(ice.body.iceServers));
    assert.ok(ice.body.iceServers.length > 0);
  });

  test("socket namespace rings, accepts, relays signals and ends the call", async () => {
    const httpServer = createServer();
    const io = new Server(httpServer, { cors: { origin: "*" } });
    voiceCallNamespace(io);
    await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const { port } = httpServer.address();
    const url = `http://127.0.0.1:${port}/calls`;
    const caller = ioClient(url, {
      auth: { token: clientToken },
      transports: ["websocket"],
    });
    const callee = ioClient(url, {
      auth: { token: providerToken },
      transports: ["websocket"],
    });
    const outsiderSocket = ioClient(url, {
      auth: { token: outsiderToken },
      transports: ["websocket"],
    });

    try {
      await Promise.all([
        waitFor(caller, "connect"),
        waitFor(callee, "connect"),
        waitFor(outsiderSocket, "connect"),
      ]);

      const outsiderAck = await emitAck(outsiderSocket, "call:start", {
        conversationId: chat.id,
      });
      assert.equal(outsiderAck.success, false);

      const incomingPromise = waitFor(callee, "call:incoming");
      const started = await emitAck(caller, "call:start", {
        conversationId: chat.id,
      });
      assert.equal(started.success, true);
      assert.equal(started.call.status, "ringing");
      const incoming = await incomingPromise;
      assert.equal(incoming.call.id, started.call.id);

      const acceptedPromise = waitFor(caller, "call:accepted");
      const accepted = await emitAck(callee, "call:accept", {
        callId: started.call.id,
      });
      assert.equal(accepted.success, true);
      assert.equal(accepted.call.status, "active");
      await acceptedPromise;

      const signalPromise = waitFor(callee, "call:signal", {
        predicate: (payload) => payload?.data?.type === "offer",
      });
      const signalAck = await emitAck(caller, "call:signal", {
        callId: started.call.id,
        to: provider.id,
        data: { type: "offer", sdp: { type: "offer", sdp: "test" } },
      });
      assert.equal(signalAck.success, true);
      const signal = await signalPromise;
      assert.equal(signal.from, client.id);

      const endedPromise = waitFor(caller, "call:ended");
      const ended = await emitAck(caller, "call:end", {
        callId: started.call.id,
        reason: "hangup",
      });
      assert.equal(ended.success, true);
      const endedEvent = await endedPromise;
      assert.equal(endedEvent.call.status, "ended");

      // Socket create/accept payloads may carry explicit recording consent;
      // omitting it keeps recording off.
      const defaultStart = await emitAck(caller, "call:start", {
        conversationId: chat.id,
      });
      assert.equal(defaultStart.success, true);
      assert.equal(defaultStart.call.recordingAllowed, false);
      const defaultAccept = await emitAck(callee, "call:accept", {
        callId: defaultStart.call.id,
      });
      assert.equal(defaultAccept.success, true);
      assert.equal(defaultAccept.call.recordingAllowed, false);
      const defaultEndedPromise = waitFor(caller, "call:ended");
      const defaultEnded = await emitAck(caller, "call:end", {
        callId: defaultStart.call.id,
        reason: "hangup",
      });
      assert.equal(defaultEnded.success, true);
      await defaultEndedPromise;

      const consentStart = await emitAck(caller, "call:start", {
        conversationId: chat.id,
        recordingConsent: true,
      });
      assert.equal(consentStart.success, true);
      assert.equal(consentStart.call.recordingAllowed, false);
      const consentAccept = await emitAck(callee, "call:accept", {
        callId: consentStart.call.id,
        recordingConsent: true,
      });
      assert.equal(consentAccept.success, true);
      assert.equal(consentAccept.call.recordingAllowed, true);
      const consentEndedPromise = waitFor(caller, "call:ended");
      const consentEnded = await emitAck(caller, "call:end", {
        callId: consentStart.call.id,
        reason: "hangup",
      });
      assert.equal(consentEnded.success, true);
      const consentEndedEvent = await consentEndedPromise;
      assert.equal(consentEndedEvent.call.recordingAllowed, true);
    } finally {
      caller.disconnect();
      callee.disconnect();
      outsiderSocket.disconnect();
      await io.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });
});
