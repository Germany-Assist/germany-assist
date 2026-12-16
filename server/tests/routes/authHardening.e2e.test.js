import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";
import { OAuth2Client } from "google-auth-library";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import totpUtil from "../../src/utils/totp.util.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import authServices from "../../src/modules/auth/auth.service.js";
import authRepository from "../../src/modules/auth/auth.repository.js";
import { AppError } from "../../src/utils/error.class.js";

const CLIENT_PASSWORD = "Client@2026";
const PROVIDER_PASSWORD = "Provider@2026";
const NEW_PASSWORD = "NewPass@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

function refreshCookieFrom(res) {
  const cookies = res.headers["set-cookie"] || [];
  const raw = cookies.find((cookie) => cookie.startsWith("refreshToken="));
  return raw ? raw.split(";")[0] : null;
}

async function createClient({
  email = "client-auth@hardening.test",
  password = CLIENT_PASSWORD,
  isVerified = true,
} = {}) {
  const user = await db.User.create(
    {
      firstName: "Cora",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(password),
      isVerified,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createProvider({
  email = "provider-auth@hardening.test",
  twoFactor = false,
} = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Hardening Provider",
    about: "A provider used by auth hardening tests.",
    description: "A provider used by auth hardening tests.",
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
  let secret = null;
  if (twoFactor) {
    secret = totpUtil.createSecret();
    await db.ProviderSetting.create({
      serviceProviderId: provider.id,
      twoFactorEnabled: true,
      twoFactorMethod: "authenticator",
      twoFactorSecret: secret,
      twoFactorRecoveryCodes: await totpUtil.hashRecoveryCodes([
        "AAAAA-BBBBB",
      ]),
    });
  }
  return {
    provider,
    user,
    secret,
    token: tokenFor(user, {
      role: "service_provider_root",
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

function lastEmailPayload(stub) {
  assert.ok(stub.callCount > 0, "expected an email to be queued");
  const call = stub.lastCall;
  return call.args[1] || call.args[0];
}

function tokenFromEmail(payload, pathPattern) {
  const match = String(payload?.html || "").match(pathPattern);
  assert.ok(match, `expected token link in email html: ${payload?.html}`);
  return decodeURIComponent(match[1]);
}

let emailStub;

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailQueue, "add").resolves();
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("SEC-02: Google sign-in transaction safety", () => {
  it("rejects malformed payloads with 4xx before opening a transaction", async () => {
    const transactionSpy = sinon.spy(sequelize, "transaction");

    const emptyBody = await request(app)
      .post("/api/auth/google/signin")
      .send({});
    assert.equal(emptyBody.status, 422);

    const nullPayload = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: null });
    assert.equal(nullPayload.status, 422);

    const emptyCredential = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "   " } });
    assert.equal(emptyCredential.status, 422);

    assert.equal(transactionSpy.callCount, 0);

    await assert.rejects(
      () => authServices.googleAuthSignin({}),
      (error) => error instanceof AppError && error.httpCode === 422,
    );
    await assert.rejects(
      () => authServices.googleAuthSignin(null),
      (error) => error instanceof AppError && error.httpCode === 422,
    );
    assert.equal(transactionSpy.callCount, 0);
  });
});

describe("SEC-05: Google sign-in 2FA and verified email", () => {
  it("returns a 2FA challenge for Google sign-in without tokens or cookies, then completes it", async () => {
    const provider = await createProvider({
      email: "google-2fa@hardening.test",
      twoFactor: true,
    });
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: provider.user.email,
          email_verified: true,
          sub: "google-sub-2fa",
          given_name: "Pia",
          family_name: "Provider",
          picture: "https://example.com/pia.png",
        }),
      });

    const first = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token", rememberMe: true } });

    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.requires2fa, true);
    assert.ok(first.body.challengeToken);
    assert.equal(first.body.email, provider.user.email);
    assert.equal(first.body.accessToken, undefined);
    assert.equal(first.headers["set-cookie"], undefined);

    const code = totpUtil.generateCode(provider.secret);
    const completed = await request(app)
      .post("/api/auth/login/2fa")
      .send({
        challengeToken: first.body.challengeToken,
        code,
        rememberMe: true,
      });

    assert.equal(completed.status, 200, JSON.stringify(completed.body));
    assert.ok(completed.body.accessToken);
    assert.equal(completed.body.user.email, provider.user.email);
    assert.ok(refreshCookieFrom(completed));
  });

  it("logs in a non-2FA Google user normally and rejects unverified Google emails", async () => {
    const client = await createClient({ email: "google-client@hardening.test" });
    const verifyStub = sinon.stub(OAuth2Client.prototype, "verifyIdToken");

    verifyStub.resolves({
      getPayload: () => ({
        email: client.user.email,
        email_verified: true,
        sub: "google-sub-client",
      }),
    });

    const normal = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(normal.status, 200, JSON.stringify(normal.body));
    assert.ok(normal.body.accessToken);
    assert.equal(normal.body.user.email, client.user.email);
    assert.ok(refreshCookieFrom(normal));

    verifyStub.resolves({
      getPayload: () => ({
        email: client.user.email,
        email_verified: false,
        sub: "google-sub-client",
      }),
    });

    const unverified = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(unverified.status, 401);
    assert.equal(unverified.headers["set-cookie"], undefined);

    const info = await request(app)
      .post("/api/auth/google/retrieveInfo")
      .send({ credential: "google-id-token" });
    assert.equal(info.status, 401);
  });
});

describe("SEC-11: strong one-time tokens", () => {
  it("generates 128-bit verification and reset tokens from both flows", async () => {
    const first = await createClient({
      email: "verify-one@hardening.test",
      isVerified: false,
    });
    const second = await createClient({
      email: "verify-two@hardening.test",
      isVerified: false,
    });

    const resendOne = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: first.user.email });
    assert.equal(resendOne.status, 200);
    const tokenOne = tokenFromEmail(
      lastEmailPayload(emailStub),
      /verifyAccount\?token=([a-f0-9]+)/,
    );
    assert.match(tokenOne, /^[a-f0-9]{32}$/);
    assert.equal(Buffer.from(tokenOne, "hex").length, 16);

    const resendTwo = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: second.user.email });
    assert.equal(resendTwo.status, 200);
    const tokenTwo = tokenFromEmail(
      lastEmailPayload(emailStub),
      /verifyAccount\?token=([a-f0-9]+)/,
    );
    assert.match(tokenTwo, /^[a-f0-9]{32}$/);
    assert.notEqual(tokenOne, tokenTwo);

    const verified = await request(app)
      .post("/api/auth/verifyAccount")
      .send({ token: tokenOne, email: first.user.email });
    assert.equal(verified.status, 200, JSON.stringify(verified.body));
    await first.user.reload();
    assert.equal(first.user.isVerified, true);

    const resetRequest = await request(app)
      .post("/api/auth/password-reset")
      .send({ email: first.user.email });
    assert.equal(resetRequest.status, 200);
    const resetPayload = lastEmailPayload(emailStub);
    assert.match(
      String(resetPayload?.html || ""),
      /\/forgot-password\?token=[a-f0-9]{32}/,
      "reset email must link to the client forgot-password route",
    );
    const resetToken = tokenFromEmail(
      resetPayload,
      /\/forgot-password\?token=([a-f0-9]+)/,
    );
    assert.match(resetToken, /^[a-f0-9]{32}$/);
    assert.equal(Buffer.from(resetToken, "hex").length, 16);
  });

  it("rejects malformed tokens early and caps guesses per token", async () => {
    const retrieveSpy = sinon.spy(authRepository, "retrieveTokenByHash");
    // Route IP/account limits are tested separately; raise them here so the
    // service-level per-token attempt cap is what triggers the final 429.
    const previousLimit = process.env.AUTH_RL_VERIFY_RESET_CODE_LIMIT;
    process.env.AUTH_RL_VERIFY_RESET_CODE_LIMIT = "100";
    try {
      const malformed = await request(app)
        .post("/api/auth/verify-reset-code")
        .send({ code: "not-a-valid-token" });
      assert.equal(malformed.status, 403);
      assert.equal(retrieveSpy.callCount, 0);

      const randomToken = "a".repeat(32);
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        const res = await request(app)
          .post("/api/auth/verify-reset-code")
          .send({ code: randomToken });
        assert.equal(res.status, 403);
      }
      const capped = await request(app)
        .post("/api/auth/verify-reset-code")
        .send({ code: randomToken });
      assert.equal(capped.status, 429);
      assert.equal(capped.body.success, false);
      assert.ok(capped.headers["retry-after"]);
    } finally {
      if (previousLimit === undefined) {
        delete process.env.AUTH_RL_VERIFY_RESET_CODE_LIMIT;
      } else {
        process.env.AUTH_RL_VERIFY_RESET_CODE_LIMIT = previousLimit;
      }
    }
  });
});

describe("SEC-12: auth abuse controls and async bcrypt", () => {
  it("throttles repeated login attempts per IP with 429", async () => {
    for (let i = 0; i < 30; i += 1) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({
          email: `missing-${i}@hardening.test`,
          password: "Wrong@2026",
        });
      assert.equal(res.status, 401);
    }
    const blockedIp = await request(app)
      .post("/api/auth/login")
      .send({ email: "missing-final@hardening.test", password: "Wrong@2026" });
    assert.equal(blockedIp.status, 429);
    assert.equal(blockedIp.body.success, false);
    assert.ok(blockedIp.headers["retry-after"]);
  });

  it("throttles repeated login attempts for one account with 429", async () => {
    const accountEmail = "account-limit@hardening.test";
    for (let i = 0; i < 10; i += 1) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: accountEmail, password: "Wrong@2026" });
      assert.equal(res.status, 401);
    }
    const blockedAccount = await request(app)
      .post("/api/auth/login")
      .send({ email: accountEmail, password: "Wrong@2026" });
    assert.equal(blockedAccount.status, 429);
    assert.ok(blockedAccount.headers["retry-after"]);
  });

  it("invalidates a 2FA challenge after repeated wrong codes", async () => {
    const provider = await createProvider({
      email: "two-factor-cap@hardening.test",
      twoFactor: true,
    });
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: provider.user.email, password: PROVIDER_PASSWORD });
    assert.equal(login.status, 200);
    assert.equal(login.body.requires2fa, true);
    const challengeToken = login.body.challengeToken;

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const wrong = await request(app)
        .post("/api/auth/login/2fa")
        .send({ challengeToken, code: "000000" });
      assert.equal(wrong.status, 401);
    }
    const capped = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken, code: "000000" });
    assert.equal(capped.status, 429);

    const validCode = totpUtil.generateCode(provider.secret);
    const afterCap = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken, code: validCode });
    assert.equal(afterCap.status, 429);
    assert.equal(afterCap.body.accessToken, undefined);
    assert.equal(afterCap.headers["set-cookie"], undefined);
  });

  it("runs bcrypt hashing and comparison asynchronously", async () => {
    let timerFired = false;
    const hashing = bcryptUtil.hashPasswordAsync("Async@2026");
    await new Promise((resolve) =>
      setTimeout(() => {
        timerFired = true;
        resolve();
      }, 0),
    );
    const hash = await hashing;
    assert.equal(timerFired, true);
    assert.equal(await bcryptUtil.hashCompareAsync("Async@2026", hash), true);
    assert.equal(await bcryptUtil.hashCompareAsync("Wrong@2026", hash), false);
  });
});

describe("SEC-13: generic auth responses", () => {
  it("returns the same generic response for known and unknown password resets", async () => {
    const client = await createClient({ email: "reset-known@hardening.test" });
    const known = await request(app)
      .post("/api/auth/password-reset")
      .send({ email: client.user.email });
    const unknown = await request(app)
      .post("/api/auth/password-reset")
      .send({ email: "reset-unknown@hardening.test" });

    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.deepEqual(known.body, unknown.body);
    assert.equal(known.body.success, true);
    assert.equal(emailStub.callCount, 1);
  });

  it("returns the same generic response for resend verification states", async () => {
    const unverified = await createClient({
      email: "resend-unverified@hardening.test",
      isVerified: false,
    });
    const verified = await createClient({
      email: "resend-verified@hardening.test",
      isVerified: true,
    });

    const first = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: unverified.user.email });
    const cooldown = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: unverified.user.email });
    const alreadyVerified = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: verified.user.email });
    const missing = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: "resend-missing@hardening.test" });

    for (const res of [first, cooldown, alreadyVerified, missing]) {
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { success: true, message: "Email sent" });
    }
    assert.equal(emailStub.callCount, 1);
  });

  it("does not expose account existence through check-email", async () => {
    const client = await createClient({ email: "checked@hardening.test" });
    const known = await request(app)
      .post("/api/auth/check-email")
      .send({ email: client.user.email });
    const unknown = await request(app)
      .post("/api/auth/check-email")
      .send({ email: "not-checked@hardening.test" });
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.deepEqual(known.body, { exists: false });
    assert.deepEqual(unknown.body, { exists: false });
  });

  it("uses a dummy bcrypt comparison for unknown login emails", async () => {
    const client = await createClient({ email: "timing@hardening.test" });
    const compareSpy = sinon.spy(bcryptUtil, "hashCompareAsync");

    const unknown = await request(app)
      .post("/api/auth/login")
      .send({ email: "timing-missing@hardening.test", password: "Wrong@2026" });
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: "Wrong@2026" });

    assert.equal(unknown.status, 401);
    assert.equal(wrongPassword.status, 401);
    assert.deepEqual(unknown.body, wrongPassword.body);
    assert.equal(compareSpy.callCount, 2);
  });
});

describe("SEC-17: refresh token revocation", () => {
  it("revokes refresh tokens on password change, password reset and logout", async () => {
    const client = await createClient({ email: "revoke@hardening.test" });

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(login.status, 200);
    const oldCookie = refreshCookieFrom(login);
    assert.ok(oldCookie);

    const beforeChange = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", oldCookie);
    assert.equal(beforeChange.status, 200);
    assert.ok(beforeChange.body.accessToken);

    const changed = await request(app)
      .put("/api/auth/changePassword")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({ password: CLIENT_PASSWORD, newPassword: NEW_PASSWORD });
    assert.equal(changed.status, 200, JSON.stringify(changed.body));

    const afterChange = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", oldCookie);
    assert.equal(afterChange.status, 401);

    const oldPasswordLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(oldPasswordLogin.status, 401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: NEW_PASSWORD });
    assert.equal(newLogin.status, 200);
    const newCookie = refreshCookieFrom(newLogin);
    assert.ok(newCookie);

    const loggedOut = await request(app)
      .get("/api/auth/logout")
      .set("Cookie", newCookie);
    assert.equal(loggedOut.status, 200);

    const afterLogout = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", newCookie);
    assert.equal(afterLogout.status, 401);

    const loginBeforeReset = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: NEW_PASSWORD });
    assert.equal(loginBeforeReset.status, 200);
    const cookieBeforeReset = refreshCookieFrom(loginBeforeReset);
    assert.ok(cookieBeforeReset);

    const resetRequest = await request(app)
      .post("/api/auth/password-reset")
      .send({ email: client.user.email });
    assert.equal(resetRequest.status, 200);
    const resetToken = tokenFromEmail(
      lastEmailPayload(emailStub),
      /\/forgot-password\?token=([a-f0-9]+)/,
    );
    const directConfirm = await request(app)
      .post("/api/auth/password-reset/confirm")
      .send({ token: resetToken, password: "DirectReset@2026" });
    assert.equal(directConfirm.status, 403);
    const verifiedCode = await request(app)
      .post("/api/auth/verify-reset-code")
      .send({ code: resetToken });
    assert.equal(verifiedCode.status, 200);
    assert.match(verifiedCode.body.newToken, /^[a-f0-9]{32}$/);
    const confirmed = await request(app)
      .post("/api/auth/password-reset/confirm")
      .send({
        token: verifiedCode.body.newToken,
        password: "ResetPass@2026",
      });
    assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body));

    const afterReset = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", cookieBeforeReset);
    assert.equal(afterReset.status, 401);
  });
});
