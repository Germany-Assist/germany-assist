import { describe, it, before, after, beforeEach } from "node:test";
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
import totpUtil from "../../src/utils/totp.util.js";
import { resetRateLimitMemoryStore } from "../../src/middlewares/rateLimit.js";

const STAFF_PASSWORD = "Staff@2026";

async function createAccount({ email, role = "admin" }) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Staff",
      email,
      password: bcryptUtil.hashPassword(STAFF_PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType: role, relatedId: null },
    },
    { include: [db.UserRole] },
  );
  if (role === "admin") {
    await permissionServices.initPermissions(user.id, roleTemplates.admin);
  }
  const token = jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType: role, relatedId: null },
  });
  return { user, token };
}

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

describe("E2E: admin and super_admin TOTP two-factor authentication", () => {
  before(async () => {
    await initDatabase(false);
  });

  beforeEach(() => {
    resetRateLimitMemoryStore();
  });

  after(async () => {
    await sequelize.close();
  });

  it("rejects 2FA enrollment for non-admin accounts", async () => {
    const client = await createAccount({
      email: "twofa-client@test.local",
      role: "client",
    });
    const res = await request(app)
      .post("/api/auth/admin/2fa/setup")
      .set(authHeader(client.token));
    assert.equal(res.status, 403);

    const status = await request(app)
      .get("/api/auth/admin/2fa/status")
      .set(authHeader(client.token));
    assert.equal(status.status, 403);
  });

  it("enrolls, enforces, verifies and disables TOTP for an admin account", async () => {
    const admin = await createAccount({ email: "twofa-admin@test.local" });
    const ip = "203.0.113.50";

    // Login is unchanged until 2FA is enabled.
    const beforeEnable = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: admin.user.email, password: STAFF_PASSWORD });
    assert.equal(beforeEnable.status, 200);
    assert.ok(beforeEnable.body.accessToken);
    assert.equal(beforeEnable.body.requires2fa, undefined);

    const statusBefore = await request(app)
      .get("/api/auth/admin/2fa/status")
      .set(authHeader(admin.token));
    assert.equal(statusBefore.status, 200);
    assert.deepEqual(statusBefore.body, { enabled: false, method: "none" });

    const setup = await request(app)
      .post("/api/auth/admin/2fa/setup")
      .set(authHeader(admin.token));
    assert.equal(setup.status, 200);
    assert.ok(setup.body.secret);
    assert.match(setup.body.otpauthUrl, /^otpauth:\/\/totp\//);
    assert.match(setup.body.otpauthUrl, /issuer=Germany%20Assist/);

    let setting = await db.UserTwoFactorSetting.findOne({
      where: { userId: admin.user.id },
    });
    assert.ok(setting);
    assert.equal(setting.twoFactorEnabled, false);
    assert.equal(setting.twoFactorSecret, setup.body.secret);

    const badEnable = await request(app)
      .post("/api/auth/admin/2fa/enable")
      .set(authHeader(admin.token))
      .send({ code: "000000" });
    assert.equal(badEnable.status, 422);

    const enableCode = totpUtil.generateCode(setup.body.secret);
    const enable = await request(app)
      .post("/api/auth/admin/2fa/enable")
      .set(authHeader(admin.token))
      .send({ code: enableCode });
    assert.equal(enable.status, 200);
    assert.equal(enable.body.success, true);
    assert.equal(enable.body.recoveryCodes.length, 8);

    setting = await db.UserTwoFactorSetting.findOne({
      where: { userId: admin.user.id },
    });
    assert.equal(setting.twoFactorEnabled, true);
    assert.equal(setting.twoFactorMethod, "authenticator");
    assert.ok(Array.isArray(setting.twoFactorRecoveryCodes));
    assert.equal(setting.twoFactorRecoveryCodes.length, 8);
    assert.ok(
      !setting.twoFactorRecoveryCodes.includes(enable.body.recoveryCodes[0]),
      "recovery codes must be stored hashed",
    );

    const statusEnabled = await request(app)
      .get("/api/auth/admin/2fa/status")
      .set(authHeader(admin.token));
    assert.equal(statusEnabled.status, 200);
    assert.deepEqual(statusEnabled.body, {
      enabled: true,
      method: "authenticator",
    });

    // Login now requires the second factor and must not set a refresh cookie.
    const firstFactor = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: admin.user.email, password: STAFF_PASSWORD });
    assert.equal(firstFactor.status, 200);
    assert.equal(firstFactor.body.requires2fa, true);
    assert.ok(firstFactor.body.challengeToken);
    assert.equal(firstFactor.body.email, admin.user.email);
    assert.equal(firstFactor.body.accessToken, undefined);
    assert.equal(firstFactor.headers["set-cookie"], undefined);

    // The challenge token is not accepted as a normal bearer token.
    const profileWithChallenge = await request(app)
      .get("/api/auth/profile")
      .set(authHeader(firstFactor.body.challengeToken));
    assert.equal(profileWithChallenge.status, 401);

    const validCode = totpUtil.generateCode(setting.twoFactorSecret);
    const wrongCode = validCode === "000000" ? "111111" : "000000";
    const badSecondFactor = await request(app)
      .post("/api/auth/login/2fa")
      .set("X-Forwarded-For", ip)
      .send({
        challengeToken: firstFactor.body.challengeToken,
        code: wrongCode,
      });
    assert.equal(badSecondFactor.status, 401);

    const secondFactor = await request(app)
      .post("/api/auth/login/2fa")
      .set("X-Forwarded-For", ip)
      .send({
        challengeToken: firstFactor.body.challengeToken,
        code: validCode,
      });
    assert.equal(secondFactor.status, 200);
    assert.ok(secondFactor.body.accessToken);
    assert.equal(secondFactor.body.user.email, admin.user.email);

    // General profile/login APIs must never expose secret material.
    const serialized = JSON.stringify(secondFactor.body);
    assert.ok(!serialized.includes(setup.body.secret));
    assert.ok(!serialized.includes(enable.body.recoveryCodes[0]));
    assert.equal(secondFactor.body.user.twoFactorSecret, undefined);
    assert.equal(secondFactor.body.user.twoFactorRecoveryCodes, undefined);

    const profile = await request(app)
      .get("/api/auth/profile")
      .set(authHeader(secondFactor.body.accessToken));
    assert.equal(profile.status, 200);
    const profileJson = JSON.stringify(profile.body);
    assert.ok(!profileJson.includes(setup.body.secret));
    assert.ok(!profileJson.includes("twoFactorSecret"));
    assert.ok(!profileJson.includes("twoFactorRecoveryCodes"));

    // Recovery codes work once.
    const recoveryCode = enable.body.recoveryCodes[0];
    const recoveryChallenge = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: admin.user.email, password: STAFF_PASSWORD });
    assert.equal(recoveryChallenge.status, 200);
    const recoveryLogin = await request(app)
      .post("/api/auth/login/2fa")
      .set("X-Forwarded-For", ip)
      .send({
        challengeToken: recoveryChallenge.body.challengeToken,
        code: recoveryCode,
      });
    assert.equal(recoveryLogin.status, 200);
    assert.ok(recoveryLogin.body.accessToken);

    const reuseChallenge = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: admin.user.email, password: STAFF_PASSWORD });
    assert.equal(reuseChallenge.status, 200);
    const reused = await request(app)
      .post("/api/auth/login/2fa")
      .set("X-Forwarded-For", ip)
      .send({
        challengeToken: reuseChallenge.body.challengeToken,
        code: recoveryCode,
      });
    assert.equal(reused.status, 401);

    const updatedSetting = await db.UserTwoFactorSetting.findOne({
      where: { userId: admin.user.id },
    });
    assert.equal(updatedSetting.twoFactorRecoveryCodes.length, 7);

    const badDisable = await request(app)
      .post("/api/auth/admin/2fa/disable")
      .set(authHeader(admin.token))
      .send({ code: wrongCode });
    assert.equal(badDisable.status, 422);

    const disableCode = totpUtil.generateCode(updatedSetting.twoFactorSecret);
    const disable = await request(app)
      .post("/api/auth/admin/2fa/disable")
      .set(authHeader(admin.token))
      .send({ code: disableCode });
    assert.equal(disable.status, 200);
    assert.equal(disable.body.success, true);

    const cleared = await db.UserTwoFactorSetting.findOne({
      where: { userId: admin.user.id },
    });
    assert.equal(cleared.twoFactorEnabled, false);
    assert.equal(cleared.twoFactorMethod, "none");
    assert.equal(cleared.twoFactorSecret, null);
    assert.equal(cleared.twoFactorRecoveryCodes, null);

    const statusAfter = await request(app)
      .get("/api/auth/admin/2fa/status")
      .set(authHeader(admin.token));
    assert.equal(statusAfter.status, 200);
    assert.deepEqual(statusAfter.body, { enabled: false, method: "none" });

    const normalLogin = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: admin.user.email, password: STAFF_PASSWORD });
    assert.equal(normalLogin.status, 200);
    assert.ok(normalLogin.body.accessToken);
    assert.equal(normalLogin.body.requires2fa, undefined);
  });

  it("enforces TOTP for super_admin accounts too", async () => {
    const superAdmin = await createAccount({
      email: "twofa-super-admin@test.local",
      role: "super_admin",
    });
    const ip = "203.0.113.51";

    const setup = await request(app)
      .post("/api/auth/admin/2fa/setup")
      .set(authHeader(superAdmin.token));
    assert.equal(setup.status, 200);
    assert.ok(setup.body.secret);

    const enableCode = totpUtil.generateCode(setup.body.secret);
    const enable = await request(app)
      .post("/api/auth/admin/2fa/enable")
      .set(authHeader(superAdmin.token))
      .send({ code: enableCode });
    assert.equal(enable.status, 200);
    assert.equal(enable.body.success, true);

    const firstFactor = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", ip)
      .send({ email: superAdmin.user.email, password: STAFF_PASSWORD });
    assert.equal(firstFactor.status, 200);
    assert.equal(firstFactor.body.requires2fa, true);

    const setting = await db.UserTwoFactorSetting.findOne({
      where: { userId: superAdmin.user.id },
    });
    const secondFactor = await request(app)
      .post("/api/auth/login/2fa")
      .set("X-Forwarded-For", ip)
      .send({
        challengeToken: firstFactor.body.challengeToken,
        code: totpUtil.generateCode(setting.twoFactorSecret),
      });
    assert.equal(secondFactor.status, 200);
    assert.ok(secondFactor.body.accessToken);
    assert.equal(secondFactor.body.user.email, superAdmin.user.email);

    const disable = await request(app)
      .post("/api/auth/admin/2fa/disable")
      .set(authHeader(superAdmin.token))
      .send({ code: totpUtil.generateCode(setting.twoFactorSecret) });
    assert.equal(disable.status, 200);
  });
});
