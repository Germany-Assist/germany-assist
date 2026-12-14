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

async function createAccount({ role, email, permissions = false }) {
  const user = await db.User.create(
    {
      firstName: "Changelog",
      lastName: role,
      email,
      password: bcryptUtil.hashPassword("Changelog@2026"),
      isVerified: true,
      UserRole: { role, relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  if (permissions) {
    await permissionServices.initPermissions(user.id, roleTemplates[role] || roleTemplates.admin);
  }
  const token = jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType: "admin", relatedId: null },
  });
  return { user, token };
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: platform changelog", () => {
  it("rejects guests and clients", async () => {
    const guest = await request(app).get("/api/changelog/");
    assert.equal(guest.status, 401);

    const client = await createAccount({
      role: "client",
      email: "changelog-client@platform.test",
    });
    const res = await request(app)
      .get("/api/changelog/")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 403);
  });

  it("returns the sorted changelog to admins and super admins", async () => {
    const admin = await createAccount({
      role: "admin",
      email: "changelog-admin@platform.test",
      permissions: true,
    });
    const superAdmin = await createAccount({
      role: "super_admin",
      email: "changelog-super@platform.test",
    });

    for (const account of [admin, superAdmin]) {
      const res = await request(app)
        .get("/api/changelog/")
        .set("Authorization", `Bearer ${account.token}`);

      assert.equal(res.status, 200);
      assert.equal(res.headers["cache-control"], "no-store");
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.entries));
      assert.ok(res.body.data.entries.length > 0);
      assert.match(res.body.data.repoUrl, /^https:\/\/github\.com\//);

      const dates = res.body.data.entries.map((entry) => entry.date);
      assert.deepEqual(dates, [...dates].sort((a, b) => b.localeCompare(a)));

      const entry = res.body.data.entries[0];
      assert.ok(entry.id);
      assert.ok(entry.title);
      assert.ok(Array.isArray(entry.where) && entry.where.length > 0);
      assert.ok(Array.isArray(entry.actors) && entry.actors.length > 0);
      assert.ok("deployed" in res.body.data);
    }
  });
});
