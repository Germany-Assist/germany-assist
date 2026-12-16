import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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

const PROVIDER_PASSWORD = "Provider@2026";
const ADMIN_PASSWORD = "Admin@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@approval-gate.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Approval Gate Provider",
    about: "A provider used by the approval gate tests.",
    description: "A provider used by the approval gate tests.",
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
  return { provider, user };
}

async function createAdmin({ email = "admin@approval-gate.test" } = {}) {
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

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function seedService(
  provider,
  { withCover = false, overrides = {} } = {},
) {
  const subcategory = await firstSubcategory();
  const service = await db.Service.create({
    title: "Visa consultation for students",
    description:
      "A focused consultation covering documents, appointments and next steps for your student visa application.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "pending",
    ...overrides,
  });
  if (withCover) {
    const asset = await db.Asset.create({
      name: randomUUID(),
      mediaType: "image",
      userId: provider.user.id,
      isLocal: false,
      key: "serviceProfileImage",
      confirmed: true,
      size: 1024,
      url: "https://example.com/approval-gate-cover.webp",
      thumb: false,
    });
    await db.ServiceAsset.create({
      serviceId: service.id,
      assetId: asset.id,
    });
  }
  return service;
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: service approval quality gate", () => {
  it("rejects approving a listing without a cover image and leaves it pending", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const service = await seedService(provider);

    const res = await request(app)
      .put(
        `/api/service/admin/services/status/${hashIdUtil.hashIdEncode(service.id)}`,
      )
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });

    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.match(res.body.message, /cover image is required/i);
    await service.reload();
    assert.equal(service.status, "pending");
  });

  it("rejects approving placeholder or repeated content even with a cover", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const gibberish = await seedService(provider, {
      withCover: true,
      overrides: { description: "SDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSD" },
    });
    const placeholder = await seedService(provider, {
      withCover: true,
      overrides: { title: "Test" },
    });

    for (const service of [gibberish, placeholder]) {
      const res = await request(app)
        .put(
          `/api/service/admin/services/status/${hashIdUtil.hashIdEncode(service.id)}`,
        )
        .set("Authorization", `Bearer ${admin.token}`)
        .send({ status: "approved" });
      assert.equal(res.status, 422, JSON.stringify(res.body));
      assert.match(res.body.message, /placeholder or repeated text/i);
      await service.reload();
      assert.equal(service.status, "pending");
    }
  });

  it("approves a complete listing with a cover and clear content", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const service = await seedService(provider, { withCover: true });

    const res = await request(app)
      .put(
        `/api/service/admin/services/status/${hashIdUtil.hashIdEncode(service.id)}`,
      )
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved" });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    await service.reload();
    assert.equal(service.status, "approved");

    const profile = await request(app).get(
      `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
    );
    assert.equal(profile.status, 200);
    assert.equal(profile.body.assets.length, 1);
  });

  it("keeps existing approved listings pausable, resumable and rejectable without re-validating", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const legacy = await seedService(provider, {
      withCover: false,
      overrides: { status: "approved" },
    });
    const id = hashIdUtil.hashIdEncode(legacy.id);

    const pause = await request(app)
      .put(`/api/service/admin/services/status/${id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isPaused: true });
    assert.equal(pause.status, 200, JSON.stringify(pause.body));

    const resume = await request(app)
      .put(`/api/service/admin/services/status/${id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isPaused: false });
    assert.equal(resume.status, 200, JSON.stringify(resume.body));

    const rejectWithoutCover = await seedService(provider);
    const reject = await request(app)
      .put(
        `/api/service/admin/services/status/${hashIdUtil.hashIdEncode(rejectWithoutCover.id)}`,
      )
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "rejected", rejectionReason: "Cover image missing" });
    assert.equal(reject.status, 200, JSON.stringify(reject.body));
  });

  it("applies the same gate when restoring archived or rejected listings", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();
    const archived = await seedService(provider, {
      overrides: { status: "archived" },
    });
    const id = hashIdUtil.hashIdEncode(archived.id);

    const blocked = await request(app)
      .post(`/api/service/admin/services/${id}/restore`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(blocked.status, 422, JSON.stringify(blocked.body));
    assert.match(blocked.body.message, /cover image is required/i);
    await archived.reload();
    assert.equal(archived.status, "archived");

    const restorable = await seedService(provider, {
      withCover: true,
      overrides: { status: "archived" },
    });
    const restored = await request(app)
      .post(
        `/api/service/admin/services/${hashIdUtil.hashIdEncode(restorable.id)}/restore`,
      )
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(restored.status, 200, JSON.stringify(restored.body));
    await restorable.reload();
    assert.equal(restorable.status, "approved");
  });
});
