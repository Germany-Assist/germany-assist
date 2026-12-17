import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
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
import AssetService from "../../src/services/assts.services.js";
import s3Utils from "../../src/configs/s3Configs.js";
import { CALL_RECORDING_CONSENT_VERSION } from "../../src/configs/constants.js";
import { UPLOAD_TEMP_DIR } from "../../src/configs/multer.config.js";

const PROVIDER_PASSWORD = "Provider@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "service-security@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Service Security Provider",
    about: "A provider used by the service security tests.",
    description: "A provider used by the service security tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Sam",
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

async function createClient({ email }) {
  return db.User.create(
    {
      firstName: "Caller",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
}

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function approveCategory(provider, subcategory) {
  return db.VerificationRequest.create({
    serviceProviderId: provider.provider.id,
    userId: provider.user.id,
    type: "category",
    relatedId: subcategory.categoryId,
    status: "approved",
  });
}

function servicePayload(provider, subcategory, overrides = {}) {
  return {
    title: "Security test listing",
    description: "A listing used to verify service security rules.",
    type: "oneTime",
    subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
    status: "draft",
    deliveryMode: "online",
    variants: JSON.stringify([
      { label: "Starter", price: 25, deliveryTime: 3 },
    ]),
    timelines: JSON.stringify([]),
    ...overrides,
  };
}

async function createServiceViaApi(provider, subcategory, overrides = {}) {
  const res = await request(app)
    .post("/api/service/provider")
    .set("Authorization", `Bearer ${provider.token}`)
    .send(servicePayload(provider, subcategory, overrides));
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return hashIdUtil.hashIdDecode(res.body.data.id);
}

async function createTimelineForProvider(provider, subcategory) {
  const serviceId = await createServiceViaApi(provider, subcategory, {
    title: "Timeline security listing",
    type: "timeline",
    variants: JSON.stringify([]),
    timelines: JSON.stringify([
      {
        label: "Spring security cohort",
        price: 120,
        maxParticipants: 10,
        deadlineDate: "2027-01-01T00:00:00.000Z",
        startDate: "2027-02-01T00:00:00.000Z",
        endDate: "2027-03-01T00:00:00.000Z",
        sessions: [],
      },
    ]),
  });
  const timeline = await db.Timeline.findOne({ where: { serviceId } });
  assert.ok(timeline);
  return timeline;
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("SEC-01 service asset typeKey allowlist", () => {
  it("rejects unknown service media type keys before uploading", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = sinon.stub(AssetService, "uploadAsset").resolves({});
    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(provider, subcategory))
        .field("imageKeys[0]", "verificationDocument")
        .attach("images", Buffer.from("fake"), "doc.pdf");

      assert.equal(res.status, 422, JSON.stringify(res.body));
      assert.equal(upload.callCount, 0);
      assert.equal(
        await db.Service.count({ where: { title: "Security test listing" } }),
        0,
      );
    } finally {
      upload.restore();
    }
  });

  it("rejects a timeline PDF declared as text/html before uploading to S3", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const timeline = await createTimelineForProvider(provider, subcategory);
    const upload = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    try {
      const res = await request(app)
        .post("/api/post/createNewPost")
        .set("Authorization", `Bearer ${provider.token}`)
        .field("timelineId", hashIdUtil.hashIdEncode(timeline.id))
        .field("description", "Attachment upload security check")
        .attach("attachments", Buffer.from("%PDF-1.4\nfixture"), {
          filename: "invoice.pdf",
          contentType: "text/html",
        });

      assert.equal(res.status, 422, JSON.stringify(res.body));
      assert.equal(upload.callCount, 0);
    } finally {
      upload.restore();
    }
  });

  it("stores a valid PDF attachment with canonical application/pdf content type", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const timeline = await createTimelineForProvider(provider, subcategory);
    const upload = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const signed = sinon
      .stub(s3Utils, "generateDownloadUrl")
      .resolves("https://cdn.example/signed");
    try {
      const res = await request(app)
        .post("/api/post/createNewPost")
        .set("Authorization", `Bearer ${provider.token}`)
        .field("timelineId", hashIdUtil.hashIdEncode(timeline.id))
        .field("description", "Valid PDF attachment check")
        .attach("attachments", Buffer.from("%PDF-1.4\nfixture"), {
          filename: "invoice.pdf",
          contentType: "application/pdf",
        });

      assert.equal(res.status, 201, JSON.stringify(res.body));
      assert.equal(upload.callCount, 1);
      const [uploaded] = upload.firstCall.args[0];
      assert.equal(uploaded.contentType, "application/pdf");
      assert.match(uploaded.key, /^documents\/post\/attachments\/.+\.pdf$/);
      const asset = await db.Asset.findOne({
        where: { key: "postAttachmentsDocuments" },
      });
      assert.ok(asset);
      assert.equal(asset.mediaType, "document");
    } finally {
      upload.restore();
      signed.restore();
    }
  });

  it("accepts an allowlisted service media key", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = sinon
      .stub(AssetService, "uploadAsset")
      .resolves({ assets: [{ name: "asset-1", thumb: false }] });
    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(provider, subcategory))
        .field("imageKeys[0]", "serviceProfileGalleryImage")
        .attach("images", Buffer.from("fake"), "cover.png");

      assert.equal(res.status, 201, JSON.stringify(res.body));
      assert.equal(upload.callCount, 1);
      assert.equal(
        upload.firstCall.args[0].typeKey,
        "serviceProfileGalleryImage",
      );
    } finally {
      upload.restore();
    }
  });
});

describe("SEC-08 service options authorization and patch validation", () => {
  it("coerces nested serviceId to the caller's own service on full update", async () => {
    const victim = await createProvider({ email: "victim@e2e.test" });
    const attacker = await createProvider({ email: "attacker@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(victim, subcategory);
    await approveCategory(attacker, subcategory);

    const victimServiceId = await createServiceViaApi(victim, subcategory, {
      title: "Victim listing",
      variants: JSON.stringify([
        { label: "Victim package", price: 400, deliveryTime: 5 },
      ]),
    });
    const attackerServiceId = await createServiceViaApi(
      attacker,
      subcategory,
      { title: "Attacker listing" },
    );
    const victimVariantBefore = await db.Variant.findOne({
      where: { serviceId: victimServiceId },
    });

    const res = await request(app)
      .put(
        `/api/service/provider/services/update/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        title: "Attacker listing updated",
        description: "A listing used to verify service security rules.",
        type: "oneTime",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        variants: [
          {
            label: "Hijacked package",
            price: 1,
            deliveryTime: 1,
            serviceId: hashIdUtil.hashIdEncode(victimServiceId),
          },
        ],
      });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    const attackerVariants = await db.Variant.findAll({
      where: { serviceId: attackerServiceId },
    });
    assert.equal(attackerVariants.length, 1);
    assert.equal(attackerVariants[0].serviceId, attackerServiceId);
    assert.equal(attackerVariants[0].label, "Hijacked package");

    const victimVariantAfter = await db.Variant.findOne({
      where: { serviceId: victimServiceId },
    });
    assert.equal(victimVariantAfter.id, victimVariantBefore.id);
    assert.equal(victimVariantAfter.label, "Victim package");
    assert.equal(Number(victimVariantAfter.price), 400);
  });

  it("rejects a foreign option id on full update and patch routes", async () => {
    const victim = await createProvider({ email: "victim-id@e2e.test" });
    const attacker = await createProvider({ email: "attacker-id@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(victim, subcategory);
    await approveCategory(attacker, subcategory);

    const victimServiceId = await createServiceViaApi(victim, subcategory, {
      title: "Victim listing",
    });
    const victimVariant = await db.Variant.findOne({
      where: { serviceId: victimServiceId },
    });
    const attackerServiceId = await createServiceViaApi(
      attacker,
      subcategory,
      { title: "Attacker listing" },
    );

    const fullUpdate = await request(app)
      .put(
        `/api/service/provider/services/update/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        title: "Attacker listing updated",
        description: "A listing used to verify service security rules.",
        type: "oneTime",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        variants: [
          {
            id: hashIdUtil.hashIdEncode(victimVariant.id),
            label: "Stolen package",
            price: 1,
            deliveryTime: 1,
          },
        ],
      });
    assert.equal(fullUpdate.status, 422, JSON.stringify(fullUpdate.body));

    const patch = await request(app)
      .put(
        `/api/service/provider/services/patch/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(attackerServiceId),
        type: "oneTime",
        title: "Patched attacker listing",
        variants: [
          {
            id: hashIdUtil.hashIdEncode(victimVariant.id),
            label: "Stolen package",
            price: 1,
            deliveryTime: 1,
          },
        ],
      });
    assert.equal(patch.status, 422, JSON.stringify(patch.body));

    const victimAfter = await db.Variant.findByPk(victimVariant.id);
    assert.equal(victimAfter.label, "Starter");
    assert.equal(Number(victimAfter.price), 25);
  });

  it("coerces nested serviceId and rejects foreign ids for timeline options", async () => {
    const victim = await createProvider({ email: "timeline-victim@e2e.test" });
    const attacker = await createProvider({
      email: "timeline-attacker@e2e.test",
    });
    const subcategory = await firstSubcategory();
    await approveCategory(victim, subcategory);
    await approveCategory(attacker, subcategory);

    const victimTimeline = await createTimelineForProvider(victim, subcategory);
    const attackerTimeline = await createTimelineForProvider(
      attacker,
      subcategory,
    );
    const attackerServiceId = attackerTimeline.serviceId;
    const victimServiceId = victimTimeline.serviceId;

    const updated = await request(app)
      .put(
        `/api/service/provider/services/update/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        title: "Timeline security listing",
        description: "A listing used to verify service security rules.",
        type: "timeline",
        subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
        timelines: [
          {
            label: "Hijacked cohort",
            price: 1,
            maxParticipants: 2,
            deadlineDate: "2027-01-01T00:00:00.000Z",
            startDate: "2027-02-01T00:00:00.000Z",
            endDate: "2027-03-01T00:00:00.000Z",
            sessions: [],
            serviceId: hashIdUtil.hashIdEncode(victimServiceId),
          },
        ],
      });
    assert.equal(updated.status, 200, JSON.stringify(updated.body));

    const attackerOptions = await db.Timeline.findAll({
      where: { serviceId: attackerServiceId },
    });
    assert.equal(attackerOptions.length, 1);
    assert.equal(attackerOptions[0].serviceId, attackerServiceId);
    assert.equal(attackerOptions[0].label, "Hijacked cohort");

    const victimAfter = await db.Timeline.findByPk(victimTimeline.id);
    assert.equal(victimAfter.label, "Spring security cohort");
    assert.equal(Number(victimAfter.price), 120);

    const foreignId = await request(app)
      .put(
        `/api/service/provider/services/patch/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(attackerServiceId),
        type: "timeline",
        timelines: [
          {
            id: hashIdUtil.hashIdEncode(victimTimeline.id),
            label: "Stolen cohort",
            price: 1,
            maxParticipants: 2,
            deadlineDate: "2027-01-01T00:00:00.000Z",
            startDate: "2027-02-01T00:00:00.000Z",
            endDate: "2027-03-01T00:00:00.000Z",
            sessions: [],
          },
        ],
      });
    assert.equal(foreignId.status, 422, JSON.stringify(foreignId.body));
    const victimStill = await db.Timeline.findByPk(victimTimeline.id);
    assert.equal(victimStill.label, "Spring security cohort");
  });

  it("rejects extra serviceId body fields and coerces option serviceId on patch", async () => {
    const victim = await createProvider({ email: "victim-patch@e2e.test" });
    const attacker = await createProvider({ email: "attacker-patch@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(victim, subcategory);
    await approveCategory(attacker, subcategory);

    const victimServiceId = await createServiceViaApi(victim, subcategory, {
      title: "Victim patch listing",
    });
    const attackerServiceId = await createServiceViaApi(
      attacker,
      subcategory,
      { title: "Attacker patch listing" },
    );

    const extraField = await request(app)
      .put(
        `/api/service/provider/services/patch/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(attackerServiceId),
        serviceId: hashIdUtil.hashIdEncode(victimServiceId),
        title: "Should not apply",
      });
    assert.equal(extraField.status, 422, JSON.stringify(extraField.body));

    const patched = await request(app)
      .put(
        `/api/service/provider/services/patch/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(attackerServiceId),
        type: "oneTime",
        title: "Patched attacker listing",
        variants: [
          {
            label: "Patched package",
            price: 12,
            deliveryTime: 2,
            serviceId: hashIdUtil.hashIdEncode(victimServiceId),
          },
        ],
      });
    assert.equal(patched.status, 200, JSON.stringify(patched.body));

    let attackerVariants = await db.Variant.findAll({
      where: { serviceId: attackerServiceId },
    });
    assert.equal(attackerVariants.length, 1);
    assert.equal(attackerVariants[0].serviceId, attackerServiceId);
    assert.equal(attackerVariants[0].label, "Patched package");
    assert.equal(
      await db.Variant.count({ where: { serviceId: victimServiceId } }),
      1,
    );

    const titleOnly = await request(app)
      .put(
        `/api/service/provider/services/patch/${hashIdUtil.hashIdEncode(attackerServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .send({
        id: hashIdUtil.hashIdEncode(attackerServiceId),
        title: "Title only update",
      });
    assert.equal(titleOnly.status, 200, JSON.stringify(titleOnly.body));
    const service = await db.Service.findByPk(attackerServiceId);
    assert.equal(service.title, "Title only update");
    assert.equal(service.subcategoryId, subcategory.id);
    attackerVariants = await db.Variant.findAll({
      where: { serviceId: attackerServiceId },
    });
    assert.equal(attackerVariants.length, 1);
    assert.equal(attackerVariants[0].label, "Patched package");
  });
});

describe("SEC-04 upload route ordering and recording cleanup", () => {
  it("rejects unauthenticated service uploads before multer and enforces ownership", async () => {
    const victim = await createProvider({ email: "owner@e2e.test" });
    const attacker = await createProvider({ email: "other@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(victim, subcategory);
    const victimServiceId = await createServiceViaApi(victim, subcategory, {
      title: "Owned listing",
    });

    const unauth = await request(app)
      .post("/api/service/provider")
      .field(servicePayload(victim, subcategory))
      .attach("images", Buffer.from("cover"), "cover.png");
    assert.equal(unauth.status, 401);

    const notOwner = await request(app)
      .put(
        `/api/service/provider/services/update/${hashIdUtil.hashIdEncode(victimServiceId)}`,
      )
      .set("Authorization", `Bearer ${attacker.token}`)
      .field(servicePayload(attacker, subcategory))
      .attach("images", Buffer.from("cover"), "cover.png");
    assert.equal(notOwner.status, 400);
    assert.equal(notOwner.body.message, "Service not found");
  });

  it("enforces the per-route service upload file ceiling before storing", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = sinon.stub(AssetService, "uploadAsset").resolves({});
    try {
      const payload = servicePayload(provider, subcategory);
      let req = request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`);
      for (const [key, value] of Object.entries(payload)) {
        req = req.field(key, value);
      }
      for (let index = 0; index < 8; index += 1) {
        req = req
          .field(`imageKeys[${index}]`, "serviceProfileGalleryImage")
          .attach("images", Buffer.from(`file-${index}`), `file-${index}.png`);
      }
      const res = await req;
      assert.equal(res.status, 422, JSON.stringify(res.body));
      assert.match(res.body.message, /at most 7 files/i);
      assert.equal(upload.callCount, 0);
    } finally {
      upload.restore();
    }
  });

  it("authorizes recording uploads before multer and cleans temp files", async () => {
    const client = await createClient({ email: "caller@e2e.test" });
    const partner = await createClient({ email: "partner@e2e.test" });
    const outsider = await createClient({ email: "outsider@e2e.test" });
    const clientToken = tokenFor(client, { role: "client", relatedType: "client" });
    const outsiderToken = tokenFor(outsider, {
      role: "client",
      relatedType: "client",
    });

    const chat = await db.Chat.create({
      conversation: [],
      participants: {
        [client.id]: { lastFetch: "0", lastUpdated: "0" },
        [partner.id]: { lastFetch: "0", lastUpdated: "0" },
      },
    });
    const now = new Date().toISOString();
    const explicitConsent = {
      recording: true,
      version: CALL_RECORDING_CONSENT_VERSION,
      at: now,
    };
    const endedCall = await db.Call.create({
      chatId: chat.id,
      initiatedBy: client.id,
      participants: [client.id, partner.id],
      status: "ended",
      startedAt: new Date(),
      endedAt: new Date(),
      consent: { [client.id]: explicitConsent, [partner.id]: explicitConsent },
    });
    const activeCall = await db.Call.create({
      chatId: chat.id,
      initiatedBy: client.id,
      participants: [client.id, partner.id],
      status: "active",
      startedAt: new Date(),
      consent: { [client.id]: explicitConsent, [partner.id]: explicitConsent },
    });
    const noConsentCall = await db.Call.create({
      chatId: chat.id,
      initiatedBy: client.id,
      participants: [client.id, partner.id],
      status: "ended",
      startedAt: new Date(),
      endedAt: new Date(),
      consent: { [client.id]: explicitConsent },
    });

    const unauth = await request(app)
      .post(`/api/chat/calls/${endedCall.id}/recordings`)
      .attach("bogus", Buffer.from("audio"), "call.webm");
    assert.equal(unauth.status, 401);

    const outsiderRes = await request(app)
      .post(`/api/chat/calls/${endedCall.id}/recordings`)
      .set("Authorization", `Bearer ${outsiderToken}`)
      .attach("bogus", Buffer.from("audio"), "call.webm");
    assert.equal(outsiderRes.status, 403);

    const activeRes = await request(app)
      .post(`/api/chat/calls/${activeCall.id}/recordings`)
      .set("Authorization", `Bearer ${clientToken}`)
      .attach("bogus", Buffer.from("audio"), "call.webm");
    assert.equal(activeRes.status, 409);

    const noConsentRes = await request(app)
      .post(`/api/chat/calls/${noConsentCall.id}/recordings`)
      .set("Authorization", `Bearer ${clientToken}`)
      .attach("bogus", Buffer.from("audio"), "call.webm");
    assert.equal(noConsentRes.status, 403);

    const upload = sinon.stub(s3Utils, "uploadFilesToS3").resolves();
    const before = new Set(
      fs.existsSync(UPLOAD_TEMP_DIR) ? fs.readdirSync(UPLOAD_TEMP_DIR) : [],
    );
    try {
      const ok = await request(app)
        .post(`/api/chat/calls/${endedCall.id}/recordings`)
        .set("Authorization", `Bearer ${clientToken}`)
        .field("durationMs", "1200")
        .attach("recording", Buffer.from("audio-bytes"), {
          filename: "call.webm",
          contentType: "audio/webm",
        });
      assert.equal(ok.status, 201, JSON.stringify(ok.body));
      assert.equal(upload.callCount, 1);
      const uploadedFile = upload.firstCall.args[0][0];
      assert.equal(Buffer.isBuffer(uploadedFile.buffer), false);
      assert.ok(uploadedFile.path);
      const after = fs.existsSync(UPLOAD_TEMP_DIR)
        ? fs.readdirSync(UPLOAD_TEMP_DIR).filter((name) => !before.has(name))
        : [];
      assert.deepEqual(after, [], "temporary recording file must be removed");

      upload.rejects(new Error("s3 unavailable"));
      const failing = await request(app)
        .post(`/api/chat/calls/${endedCall.id}/recordings`)
        .set("Authorization", `Bearer ${clientToken}`)
        .attach("recording", Buffer.from("audio-bytes"), {
          filename: "call2.webm",
          contentType: "audio/webm",
        });
      assert.equal(failing.status, 500);
      const afterFailure = fs.existsSync(UPLOAD_TEMP_DIR)
        ? fs.readdirSync(UPLOAD_TEMP_DIR).filter((name) => !before.has(name))
        : [];
      assert.deepEqual(
        afterFailure,
        [],
        "temporary recording file must be removed when upload fails",
      );
    } finally {
      upload.restore();
    }
  });
});
