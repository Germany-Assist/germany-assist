import { describe, it, beforeEach, after } from "node:test";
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
import AssetService from "../../src/services/assts.services.js";

const PROVIDER_PASSWORD = "Provider@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "service-upload@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Service Upload Provider",
    about: "A provider used by the service upload tests.",
    description: "A provider used by the service upload tests.",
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

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

/* Providers can only list in categories approved by the verification centre. */
async function approveCategory(provider, subcategory) {
  return db.VerificationRequest.create({
    serviceProviderId: provider.provider.id,
    userId: provider.user.id,
    type: "category",
    relatedId: subcategory.categoryId,
    status: "approved",
  });
}

function servicePayload(subcategory, overrides = {}) {
  return {
    title: "Gallery upload listing",
    description: "A listing used to verify multipart media uploads.",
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

function stubUpload(name) {
  return sinon.stub(AssetService, "uploadAsset").callsFake(async ({ typeKey }) => ({
    assets: [{ name, thumb: false, key: typeKey }],
  }));
}

const fieldErrors = (res) => {
  const errors = res.body?.message?.errors;
  return Array.isArray(errors) ? errors : [];
};

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: service media upload", () => {
  it("creates a listing with a single image sent as imageKeys[0]", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = stubUpload("cover-asset");

    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("imageKeys[0]", "serviceProfileGalleryImage")
        .field("mediaOrder", JSON.stringify(["new:0"]))
        .attach("images", Buffer.from("cover"), "cover.png");

      assert.equal(res.status, 201, JSON.stringify(res.body));
      assert.ok(res.body.data.id);

      const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
      const service = await db.Service.findByPk(serviceId);
      assert.deepEqual(service.mediaOrder, ["cover-asset"]);
      assert.equal(upload.callCount, 1);
      assert.equal(
        upload.firstCall.args[0].typeKey,
        "serviceProfileGalleryImage",
      );
    } finally {
      upload.restore();
    }
  });

  it("accepts a single unindexed imageKeys field", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = stubUpload("single-key-asset");

    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("imageKeys", "serviceProfileImage")
        .attach("images", Buffer.from("cover"), "cover.png");

      assert.equal(res.status, 201, JSON.stringify(res.body));
      assert.equal(upload.callCount, 1);
      assert.equal(upload.firstCall.args[0].typeKey, "serviceProfileImage");

      const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
      const service = await db.Service.findByPk(serviceId);
      assert.deepEqual(service.mediaOrder, ["single-key-asset"]);
    } finally {
      upload.restore();
    }
  });

  it("uploads a single gallery video through its own media key", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = stubUpload("video-asset");

    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("imageKeys[0]", "serviceProfileGalleryVideo")
        .field("mediaOrder", JSON.stringify(["new:0"]))
        .attach("images", Buffer.from("video"), "tour.mp4");

      assert.equal(res.status, 201, JSON.stringify(res.body));
      assert.equal(
        upload.firstCall.args[0].typeKey,
        "serviceProfileGalleryVideo",
      );

      const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
      const service = await db.Service.findByPk(serviceId);
      assert.deepEqual(service.mediaOrder, ["video-asset"]);
    } finally {
      upload.restore();
    }
  });

  it("answers a files/keys mismatch with a specific 422 instead of a 500", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = stubUpload("unused-asset");

    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("imageKeys[0]", "serviceProfileGalleryImage")
        .attach("images", Buffer.from("cover"), "cover.png")
        .attach("images", Buffer.from("second"), "second.png");

      assert.equal(res.status, 422, JSON.stringify(res.body));
      const errors = fieldErrors(res);
      assert.ok(
        errors.some(
          (error) =>
            error.path === "imageKeys" && /upload|file|media/i.test(error.msg),
        ),
        JSON.stringify(errors),
      );
      assert.equal(upload.callCount, 0, "nothing must be uploaded on mismatch");

      const stored = await db.Service.findOne({
        where: { title: "Gallery upload listing" },
      });
      assert.equal(stored, null, "the transaction must roll back");
    } finally {
      upload.restore();
    }
  });

  it("normalizes deletedAssets and mediaOrder while updating a listing", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const createStub = stubUpload("cover-asset");
    let serviceId;

    try {
      const created = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("imageKeys[0]", "serviceProfileGalleryImage")
        .attach("images", Buffer.from("cover"), "cover.png");
      assert.equal(created.status, 201, JSON.stringify(created.body));
      serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    } finally {
      createStub.restore();
    }

    const updateStub = stubUpload("updated-asset");
    try {
      const res = await request(app)
        .put(
          `/api/service/provider/services/update/${hashIdUtil.hashIdEncode(
            serviceId,
          )}`,
        )
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .field("deletedAssets", JSON.stringify([]))
        .field("imageKeys[0]", "serviceProfileGalleryImage")
        .field("mediaOrder", JSON.stringify(["new:0"]))
        .attach("images", Buffer.from("updated"), "updated.png");

      assert.equal(res.status, 200, JSON.stringify(res.body));

      const service = await db.Service.findByPk(serviceId);
      assert.deepEqual(service.mediaOrder, ["updated-asset"]);
      assert.equal(updateStub.callCount, 1);
    } finally {
      updateStub.restore();
    }
  });

  it("reports an invalid media key instead of silently uploading", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);
    const upload = stubUpload("no-key-asset");

    try {
      const res = await request(app)
        .post("/api/service/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .field(servicePayload(subcategory))
        .attach("images", Buffer.from("cover"), "cover.png");

      assert.equal(res.status, 422, JSON.stringify(res.body));
      const errors = fieldErrors(res);
      assert.ok(errors.some((error) => error.path === "imageKeys"));
      assert.equal(upload.callCount, 0);
    } finally {
      upload.restore();
    }
  });
});
