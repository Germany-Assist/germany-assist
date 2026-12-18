import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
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
import passwordSetupService from "../../src/modules/auth/passwordSetup.service.js";
import authRepository from "../../src/modules/auth/auth.repository.js";
import { SIGNUP_LEGAL_VERSIONS } from "../../src/modules/auth/signupLegal.js";
import { AppError } from "../../src/utils/error.class.js";
import { TOKENS_CONSTANTS } from "../../src/configs/constants.js";
import AssetService from "../../src/services/assts.services.js";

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

describe("Google signup role selection and account linking", () => {
  it("returns a signed signup ticket without a session or account until a role is chosen", async () => {
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: "google-new@hardening.test",
          email_verified: true,
          sub: "google-sub-new",
          given_name: "Greta",
          family_name: "Google",
          picture: "https://example.com/greta.png",
        }),
      });

    const start = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token", rememberMe: true } });

    assert.equal(start.status, 200, JSON.stringify(start.body));
    assert.equal(start.body.needsSignup, true);
    assert.ok(start.body.signupTicket);
    assert.equal(start.body.accessToken, undefined);
    assert.equal(refreshCookieFrom(start), null);
    assert.equal(start.body.profile.email, "google-new@hardening.test");

    const createdEarly = await db.User.findOne({
      where: { email: "google-new@hardening.test" },
    });
    assert.equal(createdEarly, null);

    const ticketAsBearer = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${start.body.signupTicket}`);
    assert.equal(ticketAsBearer.status, 401);
    assert.match(ticketAsBearer.body.message, /role|Google sign/i);

    const signup = await request(app)
      .post("/api/user/")
      .field("firstName", "Greta")
      .field("lastName", "Google")
      .field("email", "google-new@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", start.body.signupTicket);

    assert.equal(signup.status, 201, JSON.stringify(signup.body));
    assert.equal(signup.body.user.role, "client");
    assert.equal(signup.body.user.isVerified, true);
    assert.ok(signup.body.accessToken);
    assert.ok(refreshCookieFrom(signup));
    assert.equal(emailStub.callCount, 0);

    const user = await db.User.findOne({
      where: { email: "google-new@hardening.test" },
      include: [db.UserRole, db.UserProfile],
    });
    assert.equal(user.googleId, "google-sub-new");
    assert.equal(user.password, null);
    assert.equal(user.isVerified, true);
    assert.equal(user.UserRole.role, "client");
    assert.ok(user.termsAcceptedAt, "Google signup must record Terms acceptance");
    assert.ok(user.ageConfirmedAt, "Google signup must record 18+ confirmation");
    assert.equal(user.termsVersion, SIGNUP_LEGAL_VERSIONS.termsVersion);
    assert.equal(user.privacyVersion, SIGNUP_LEGAL_VERSIONS.privacyVersion);
  });

  it("creates a provider with the explicit chosen role and a verified Google email", async () => {
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-freelancer",
      email: "google-freelancer@hardening.test",
      firstName: "Greta",
      lastName: "Freelance",
      picture: null,
    });

    const signup = await request(app)
      .post("/api/serviceProvider/freelancer/signup")
      .field("firstName", "Greta")
      .field("lastName", "Freelance")
      .field("email", "google-freelancer@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 201, JSON.stringify(signup.body));
    assert.equal(signup.body.user.role, "service_provider_root");
    assert.equal(signup.body.user.isVerified, true);
    assert.equal(emailStub.callCount, 0);

    const user = await db.User.findOne({
      where: { email: "google-freelancer@hardening.test" },
      include: [db.UserRole],
    });
    assert.equal(user.googleId, "google-sub-freelancer");
    assert.equal(user.password, null);
    assert.equal(user.isVerified, true);
    assert.equal(user.UserRole.role, "service_provider_root");
    assert.ok(user.UserRole.relatedId);
  });

  it("creates a company Google signup without downloading a profile image", async () => {
    const fetchStub = sinon
      .stub(AssetService, "createAssetFromUrl")
      .rejects(new Error("Google signup must not fetch a profile image"));
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-company",
      email: "google-company@hardening.test",
      firstName: "Greta",
      lastName: "Company",
      picture: "https://example.com/greta.png",
    });

    const signup = await request(app)
      .post("/api/serviceProvider/company/signup")
      .field("firstName", "Greta")
      .field("lastName", "Company")
      .field("companyName", "Greta GmbH")
      .field("email", "google-company@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("profileImageUrl", "https://example.com/greta.png")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 201, JSON.stringify(signup.body));
    assert.equal(signup.body.user.role, "service_provider_root");
    assert.equal(signup.body.user.isVerified, true);
    assert.ok(signup.body.accessToken);
    assert.ok(refreshCookieFrom(signup));
    assert.equal(emailStub.callCount, 0);
    assert.equal(fetchStub.callCount, 0);

    const user = await db.User.findOne({
      where: { email: "google-company@hardening.test" },
      include: [db.UserRole],
    });
    assert.equal(user.googleId, "google-sub-company");
    assert.equal(user.password, null);
    assert.equal(user.isVerified, true);
    assert.equal(user.UserRole.role, "service_provider_root");
    assert.ok(user.UserRole.relatedId);
  });

  it("creates a client Google signup without downloading a profile image", async () => {
    const fetchStub = sinon
      .stub(AssetService, "createAssetFromUrl")
      .rejects(new Error("Google signup must not fetch a profile image"));
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-client-image",
      email: "google-client-image@hardening.test",
      firstName: "Greta",
      lastName: "Client",
      picture: "https://example.com/greta.png",
    });

    const signup = await request(app)
      .post("/api/user/")
      .field("firstName", "Greta")
      .field("lastName", "Client")
      .field("email", "google-client-image@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("profileImageUrl", "https://example.com/greta.png")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 201, JSON.stringify(signup.body));
    assert.equal(signup.body.user.role, "client");
    assert.equal(signup.body.user.isVerified, true);
    assert.ok(signup.body.accessToken);
    assert.ok(refreshCookieFrom(signup));
    assert.equal(emailStub.callCount, 0);
    assert.equal(fetchStub.callCount, 0);

    const user = await db.User.findOne({
      where: { email: "google-client-image@hardening.test" },
      include: [db.UserRole],
    });
    assert.equal(user.googleId, "google-sub-client-image");
    assert.equal(user.password, null);
    assert.equal(user.isVerified, true);
    assert.equal(user.UserRole.role, "client");
  });

  it("rejects missing or invalid Google signup tickets and still requires passwords otherwise", async () => {
    const fields = {
      firstName: "Greta",
      lastName: "Google",
      email: "google-invalid@hardening.test",
      phone: "+4915112345678",
      nationality: "Germany",
      countryOfResidence: "Germany",
      termsAccepted: "true",
      ageConfirmed: "true",
      termsVersion: SIGNUP_LEGAL_VERSIONS.termsVersion,
      privacyVersion: SIGNUP_LEGAL_VERSIONS.privacyVersion,
    };
    const requestBuilder = () => {
      const req = request(app).post("/api/user/");
      Object.entries(fields).forEach(([key, value]) => req.field(key, value));
      return req;
    };

    const missingPassword = await requestBuilder();
    assert.equal(missingPassword.status, 422);

    const badTicket = await requestBuilder().field(
      "googleSignupTicket",
      "not-a-valid-ticket",
    );
    assert.equal(badTicket.status, 401);
    assert.equal(
      await db.User.findOne({
        where: { email: "google-invalid@hardening.test" },
      }),
      null,
    );
  });

  it("rejects a Google signup ticket that would duplicate an existing email", async () => {
    const existing = await createClient({
      email: "google-duplicate@hardening.test",
    });
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-duplicate",
      email: existing.user.email,
      firstName: "Greta",
      lastName: "Google",
      picture: null,
    });

    const signup = await request(app)
      .post("/api/user/")
      .field("firstName", "Greta")
      .field("lastName", "Google")
      .field("email", existing.user.email)
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 409, JSON.stringify(signup.body));
    assert.equal(emailStub.callCount, 0);
  });

  it("rejects a client Google signup ticket whose subject is already bound to another account", async () => {
    const owner = await createClient({
      email: "google-sub-owner@hardening.test",
    });
    await owner.user.update({ googleId: "google-sub-bound-client" });
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-bound-client",
      email: "google-bound-client-new@hardening.test",
      firstName: "Greta",
      lastName: "Google",
      picture: null,
    });

    const signup = await request(app)
      .post("/api/user/")
      .field("firstName", "Greta")
      .field("lastName", "Google")
      .field("email", "google-bound-client-new@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 409, JSON.stringify(signup.body));
    assert.equal(
      await db.User.findOne({
        where: { email: "google-bound-client-new@hardening.test" },
      }),
      null,
    );
    assert.equal(emailStub.callCount, 0);
  });

  it("rejects a provider Google signup ticket whose subject is already bound to another account", async () => {
    const owner = await createClient({
      email: "google-sub-provider-owner@hardening.test",
    });
    await owner.user.update({ googleId: "google-sub-bound-provider" });
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-bound-provider",
      email: "google-bound-provider-new@hardening.test",
      firstName: "Greta",
      lastName: "Freelance",
      picture: null,
    });

    const signup = await request(app)
      .post("/api/serviceProvider/freelancer/signup")
      .field("firstName", "Greta")
      .field("lastName", "Freelance")
      .field("email", "google-bound-provider-new@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 409, JSON.stringify(signup.body));
    assert.equal(
      await db.User.findOne({
        where: { email: "google-bound-provider-new@hardening.test" },
      }),
      null,
    );
    assert.equal(
      await db.ServiceProvider.findOne({
        where: { email: "google-bound-provider-new@hardening.test" },
      }),
      null,
    );
    assert.equal(emailStub.callCount, 0);
  });

  it("rejects a company Google signup ticket whose subject is already bound to another account", async () => {
    const owner = await createClient({
      email: "google-sub-company-owner@hardening.test",
    });
    await owner.user.update({ googleId: "google-sub-bound-company" });
    const ticket = jwtUtils.generateGoogleSignupTicket({
      sub: "google-sub-bound-company",
      email: "google-bound-company-new@hardening.test",
      firstName: "Greta",
      lastName: "Company",
      picture: null,
    });

    const signup = await request(app)
      .post("/api/serviceProvider/company/signup")
      .field("firstName", "Greta")
      .field("lastName", "Company")
      .field("companyName", "Greta GmbH")
      .field("email", "google-bound-company-new@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", ticket);

    assert.equal(signup.status, 409, JSON.stringify(signup.body));
    assert.equal(
      await db.User.findOne({
        where: { email: "google-bound-company-new@hardening.test" },
      }),
      null,
    );
    assert.equal(
      await db.ServiceProvider.findOne({
        where: { email: "google-bound-company-new@hardening.test" },
      }),
      null,
    );
    assert.equal(emailStub.callCount, 0);
  });

  it("rejects an access token supplied as a Google signup ticket", async () => {
    const client = await createClient({
      email: "google-ticket-type@hardening.test",
    });
    const accessToken = jwtUtils.generateAccessToken({
      id: client.user.id,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    });

    const signup = await request(app)
      .post("/api/user/")
      .field("firstName", "Greta")
      .field("lastName", "Google")
      .field("email", "google-type-new@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion)
      .field("googleSignupTicket", accessToken);

    assert.equal(signup.status, 401, JSON.stringify(signup.body));
    assert.equal(
      await db.User.findOne({
        where: { email: "google-type-new@hardening.test" },
      }),
      null,
    );
  });

  it("links Google to an existing unverified account, verifies it and clears the unproven password", async () => {
    const client = await createClient({
      email: "google-link@hardening.test",
      isVerified: false,
    });
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: client.user.email,
          email_verified: true,
          sub: "google-sub-link",
        }),
      });

    const login = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(login.body.accessToken);
    assert.equal(login.body.user.isVerified, true);

    await client.user.reload();
    assert.equal(client.user.googleId, "google-sub-link");
    assert.equal(client.user.isVerified, true);
    assert.equal(client.user.password, null);
    assert.equal(Number(client.user.tokenVersion), 1);

    const passwordLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(passwordLogin.status, 401);
  });

  it("binds Google to an existing verified account without clearing its password", async () => {
    const client = await createClient({
      email: "google-verified-link@hardening.test",
    });
    const passwordHash = client.user.password;
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: client.user.email,
          email_verified: true,
          sub: "google-sub-verified-link",
        }),
      });

    const login = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(login.body.accessToken);

    await client.user.reload();
    assert.equal(client.user.googleId, "google-sub-verified-link");
    assert.equal(client.user.isVerified, true);
    assert.equal(client.user.password, passwordHash);
    assert.equal(Number(client.user.tokenVersion ?? 0), 0);
  });

  it("rejects a Google account whose subject conflicts with an existing binding", async () => {
    const client = await createClient({ email: "google-conflict@hardening.test" });
    await client.user.update({ googleId: "google-sub-original" });
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: client.user.email,
          email_verified: true,
          sub: "google-sub-different",
        }),
      });

    const res = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(res.status, 409);
    await client.user.reload();
    assert.equal(client.user.googleId, "google-sub-original");
  });

  it("rejects Google sign-in when the subject is already bound to a different account", async () => {
    const target = await createClient({
      email: "google-bound-target@hardening.test",
      isVerified: false,
    });
    const targetPasswordHash = target.user.password;
    const owner = await createClient({
      email: "google-bound-owner@hardening.test",
    });
    await owner.user.update({ googleId: "google-sub-bound-elsewhere" });
    sinon
      .stub(OAuth2Client.prototype, "verifyIdToken")
      .resolves({
        getPayload: () => ({
          email: target.user.email,
          email_verified: true,
          sub: "google-sub-bound-elsewhere",
        }),
      });

    const res = await request(app)
      .post("/api/auth/google/signin")
      .send({ payload: { credential: "google-id-token" } });
    assert.equal(res.status, 409, JSON.stringify(res.body));
    assert.equal(res.headers["set-cookie"], undefined);
    assert.equal(res.body.accessToken, undefined);

    await target.user.reload();
    assert.equal(target.user.googleId, null);
    assert.equal(target.user.isVerified, false);
    assert.equal(target.user.password, targetPasswordHash);
    assert.equal(Number(target.user.tokenVersion ?? 0), 0);

    await owner.user.reload();
    assert.equal(owner.user.googleId, "google-sub-bound-elsewhere");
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

describe("Login email normalization", () => {
  it("accepts a mixed-case email with the correct password", async () => {
    const client = await createClient({ email: "case-login@hardening.test" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "  Case-Login@Hardening.Test  ", password: CLIENT_PASSWORD });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.ok(res.body.accessToken);
    assert.equal(res.body.user.email, client.user.email);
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

describe("Password setup for passwordless (Google-only) accounts", () => {
  async function createPasswordlessClient({
    email = "google-only@hardening.test",
    isDeactivated = false,
  } = {}) {
    const user = await db.User.create(
      {
        firstName: "Gina",
        lastName: "Google",
        email,
        password: null,
        googleId: `google-sub-${email}`,
        isVerified: true,
        isDeactivated,
        UserRole: { role: "client", relatedType: "client", relatedId: null },
      },
      { include: [db.UserRole] },
    );
    return { user, token: tokenFor(user, { role: "client" }) };
  }

  async function createPasswordlessProvider({ email, twoFactor = true }) {
    const provider = await db.ServiceProvider.create({
      name: "Setup Provider",
      about: "A provider used by password setup tests.",
      description: "A provider used by password setup tests.",
      phoneNumber: "+4915112345678",
      email,
      type: "company",
      isVerified: true,
    });
    const user = await db.User.create(
      {
        firstName: "Paul",
        lastName: "Provider",
        email,
        password: null,
        googleId: `google-sub-${email}`,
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

  function setupCodeFromEmail(payload) {
    const match = String(payload?.html || "").match(
      /font-weight:700;">\s*(\d{6})\s*</,
    );
    assert.ok(match, "expected a six-digit setup code in the email html");
    return match[1];
  }

  const bearer = (token) => ({ Authorization: `Bearer ${token}` });

  const requestCode = (token, body = {}) =>
    request(app)
      .post("/api/auth/password-setup/code")
      .set(bearer(token))
      .send(body);

  const submitSetup = (token, body) =>
    request(app)
      .put("/api/auth/password-setup")
      .set(bearer(token))
      .send(body);

  it("profile exposes a derived hasPassword boolean without leaking secrets", async () => {
    const passwordless = await createPasswordlessClient({
      email: "profile-passwordless@hardening.test",
    });
    const withPassword = await createClient({
      email: "profile-password@hardening.test",
    });

    const resPasswordless = await request(app)
      .get("/api/auth/profile")
      .set(bearer(passwordless.token));
    assert.equal(resPasswordless.status, 200);
    assert.equal(resPasswordless.body.hasPassword, false);
    assert.ok(!("password" in resPasswordless.body));
    assert.ok(!("googleId" in resPasswordless.body));
    const serialized = JSON.stringify(resPasswordless.body);
    assert.ok(!serialized.includes("$2"), "no bcrypt hash may leak");
    assert.ok(!serialized.includes(passwordless.user.googleId));

    const resWithPassword = await request(app)
      .get("/api/auth/profile")
      .set(bearer(withPassword.token));
    assert.equal(resWithPassword.status, 200);
    assert.equal(resWithPassword.body.hasPassword, true);
    assert.ok(!("password" in resWithPassword.body));
    assert.ok(!("googleId" in resWithPassword.body));
  });

  it("changePassword distinguishes passwordless accounts from a wrong current password", async () => {
    const passwordless = await createPasswordlessClient({
      email: "change-passwordless@hardening.test",
    });
    const setupRequired = await request(app)
      .put("/api/auth/changePassword")
      .set(bearer(passwordless.token))
      .send({ password: "Whatever@2026", newPassword: NEW_PASSWORD });
    assert.equal(setupRequired.status, 409);
    assert.equal(setupRequired.body.success, false);
    assert.equal(setupRequired.body.code, "PASSWORD_SETUP_REQUIRED");

    const withPassword = await createClient({
      email: "change-wrong@hardening.test",
    });
    const wrongCurrent = await request(app)
      .put("/api/auth/changePassword")
      .set(bearer(withPassword.token))
      .send({ password: "WrongPass@2026", newPassword: NEW_PASSWORD });
    assert.equal(wrongCurrent.status, 401);
    assert.equal(wrongCurrent.body.code, "INVALID_CURRENT_PASSWORD");
    assert.match(wrongCurrent.body.message, /current password/i);
    assert.notEqual(wrongCurrent.body.code, setupRequired.body.code);

    // The existing current-password-only flow still works.
    const changed = await request(app)
      .put("/api/auth/changePassword")
      .set(bearer(withPassword.token))
      .send({ password: CLIENT_PASSWORD, newPassword: NEW_PASSWORD });
    assert.equal(changed.status, 200);
  });

  it("requests a code, stores only its SHA-256 hash and emails the six-digit code", async () => {
    const { user, token } = await createPasswordlessClient({
      email: "setup-hash-only@hardening.test",
    });

    const res = await requestCode(token);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body, { success: true, requiresTotp: false });
    assert.equal(emailStub.callCount, 1);

    const payload = lastEmailPayload(emailStub);
    assert.equal(payload.to, user.email);
    const code = setupCodeFromEmail(payload);
    assert.match(code, /^\d{6}$/);
    assert.ok(!JSON.stringify(res.body).includes(code));

    const stored = await db.Token.findOne({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.ok(stored, "expected a passwordSetup token row");
    // The token column is CHAR(255), so the driver returns space-padded values.
    const storedHash = stored.token.trim();
    assert.notEqual(storedHash, code, "raw code must never be stored");
    assert.equal(
      storedHash,
      crypto.createHash("sha256").update(code).digest("hex"),
    );
    assert.equal(stored.isValid, true);
    assert.equal(stored.oneTime, true);
    const ttlMs = new Date(stored.expiresAt).getTime() - Date.now();
    assert.ok(ttlMs > 9 * 60 * 1000, "ttl should be close to 10 minutes");
    assert.ok(ttlMs <= 10 * 60 * 1000);
  });

  it("rejects code requests for accounts that already have a password", async () => {
    const withPassword = await createClient({
      email: "setup-already-set@hardening.test",
    });
    const res = await requestCode(withPassword.token);
    assert.equal(res.status, 409);
    assert.equal(res.body.code, "PASSWORD_ALREADY_SET");
    assert.equal(emailStub.callCount, 0);
  });

  it("invalidates earlier codes when a newer code is requested", async () => {
    const randomIntStub = sinon.stub(crypto, "randomInt");
    randomIntStub.onFirstCall().returns(123456);
    randomIntStub.onSecondCall().returns(654321);

    const { user, token } = await createPasswordlessClient({
      email: "setup-resend@hardening.test",
    });

    const first = await requestCode(token);
    assert.equal(first.status, 200);
    const firstCode = setupCodeFromEmail(lastEmailPayload(emailStub));
    assert.equal(firstCode, "123456");

    const second = await requestCode(token);
    assert.equal(second.status, 200);
    const secondCode = setupCodeFromEmail(lastEmailPayload(emailStub));
    assert.equal(secondCode, "654321");

    const rows = await db.Token.findAll({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
      order: [["createdAt", "ASC"]],
    });
    assert.equal(rows.length, 2);
    assert.equal(rows[0].isValid, false, "older code must be invalidated");
    assert.equal(rows[1].isValid, true);

    const oldAttempt = await submitSetup(token, {
      code: firstCode,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(oldAttempt.status, 403);
    assert.equal(oldAttempt.body.code, "INVALID_PASSWORD_SETUP_CODE");

    const latestAttempt = await submitSetup(token, {
      code: secondCode,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(latestAttempt.status, 200, JSON.stringify(latestAttempt.body));
    assert.deepEqual(latestAttempt.body, { success: true });
  });

  it("rejects invalid, malformed and expired codes with stable errors", async () => {
    const { user, token } = await createPasswordlessClient({
      email: "setup-invalid@hardening.test",
    });
    await requestCode(token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));
    const wrongCode = code === "000000" ? "000001" : "000000";

    const wrong = await submitSetup(token, {
      code: wrongCode,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(wrong.status, 403);
    assert.equal(wrong.body.code, "INVALID_PASSWORD_SETUP_CODE");

    const malformed = await submitSetup(token, {
      code: "not-a-code",
      newPassword: NEW_PASSWORD,
    });
    assert.equal(malformed.status, 403);
    assert.equal(malformed.body.code, "INVALID_PASSWORD_SETUP_CODE");

    await db.Token.update(
      { expiresAt: new Date(Date.now() - 1000) },
      { where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP } },
    );
    const expired = await submitSetup(token, {
      code,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(expired.status, 403);
    assert.equal(expired.body.code, "EXPIRED_PASSWORD_SETUP_CODE");

    await user.reload();
    assert.equal(user.password, null, "failed attempts must not set a password");
  });

  it("sets the first password, revokes sessions and consumes all setup codes", async () => {
    const { user, token } = await createPasswordlessClient({
      email: "setup-success@hardening.test",
    });
    const refreshToken = jwtUtils.generateRefreshToken(user);

    const beforeSetup = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", `refreshToken=${refreshToken}`);
    assert.equal(beforeSetup.status, 200);

    await requestCode(token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));

    // Outstanding reset/change tokens must be revoked by a successful setup.
    const hashOf = (value) =>
      crypto.createHash("sha256").update(value).digest("hex");
    await db.Token.create({
      token: hashOf("outstanding-reset-token"),
      userId: user.id,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.PASSWORD_RESET,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    await db.Token.create({
      token: hashOf("outstanding-change-token"),
      userId: user.id,
      oneTime: true,
      isValid: true,
      type: TOKENS_CONSTANTS.PASSWORD_CHANGE,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const res = await submitSetup(token, { code, newPassword: NEW_PASSWORD });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body, { success: true });

    await user.reload();
    assert.ok(user.password, "password hash must be stored");
    assert.equal(
      await bcryptUtil.hashCompareAsync(NEW_PASSWORD, user.password),
      true,
    );
    assert.equal(Number(user.tokenVersion), 1);

    // The pre-setup refresh token is revoked by the tokenVersion increment.
    const afterSetup = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", `refreshToken=${refreshToken}`);
    assert.equal(afterSetup.status, 401);

    // The new password works for login.
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: NEW_PASSWORD });
    assert.equal(login.status, 200);

    // Every setup code is consumed on success.
    const rows = await db.Token.findAll({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.ok(rows.length > 0);
    assert.ok(rows.every((row) => row.isValid === false));

    // Outstanding password-reset and password-change tokens are revoked too.
    const resetRow = await db.Token.findOne({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_RESET },
    });
    const changeRow = await db.Token.findOne({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_CHANGE },
    });
    assert.ok(resetRow && changeRow, "expected the seeded reset/change rows");
    assert.equal(resetRow.isValid, false);
    assert.equal(changeRow.isValid, false);

    // Reusing the consumed code now that a password exists is a conflict.
    const reuse = await submitSetup(token, {
      code,
      newPassword: "AnotherPass@2026",
    });
    assert.equal(reuse.status, 409);
    assert.equal(reuse.body.code, "PASSWORD_ALREADY_SET");
  });

  it("allows exactly one winner when the same code is submitted concurrently", async () => {
    const { user, token } = await createPasswordlessClient({
      email: "setup-concurrent@hardening.test",
    });
    await requestCode(token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));

    const results = await Promise.all([
      submitSetup(token, { code, newPassword: NEW_PASSWORD }),
      submitSetup(token, { code, newPassword: NEW_PASSWORD }),
    ]);
    const statuses = results.map((res) => res.status).sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);
    const conflict = results.find((res) => res.status === 409);
    assert.equal(conflict.body.code, "PASSWORD_ALREADY_SET");

    await user.reload();
    assert.equal(Number(user.tokenVersion), 1, "exactly one increment");
    assert.equal(
      await bcryptUtil.hashCompareAsync(NEW_PASSWORD, user.password),
      true,
    );
  });

  it("caps wrong submissions at five attempts per 15 minutes per user", async () => {
    const { token } = await createPasswordlessClient({
      email: "setup-attempt-cap@hardening.test",
    });
    await requestCode(token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));
    const wrongCode = code === "000000" ? "000001" : "000000";

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await submitSetup(token, {
        code: wrongCode,
        newPassword: NEW_PASSWORD,
      });
      assert.equal(res.status, 403);
      assert.equal(res.body.code, "INVALID_PASSWORD_SETUP_CODE");
    }

    const capped = await submitSetup(token, {
      code: wrongCode,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(capped.status, 429);
    assert.ok(capped.headers["retry-after"]);

    // Even the correct code is rejected while the cap is active.
    const correctWhileCapped = await submitSetup(token, {
      code,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(correctWhileCapped.status, 429);
  });

  it("applies the dedicated per-user rate limit to code requests", async () => {
    const { token } = await createPasswordlessClient({
      email: "setup-code-rate-limit@hardening.test",
    });
    for (let i = 0; i < 5; i += 1) {
      const res = await requestCode(token);
      assert.equal(res.status, 200);
    }
    const blocked = await requestCode(token);
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers["retry-after"]);
  });

  it("requires TOTP where enrolled and accepts a valid authenticator code", async () => {
    const provider = await createPasswordlessProvider({
      email: "setup-totp@hardening.test",
      twoFactor: true,
    });

    const codeRes = await requestCode(provider.token);
    assert.equal(codeRes.status, 200);
    assert.deepEqual(codeRes.body, { success: true, requiresTotp: true });
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));

    const missingTotp = await submitSetup(provider.token, {
      code,
      newPassword: NEW_PASSWORD,
    });
    assert.equal(missingTotp.status, 422);
    assert.equal(missingTotp.body.code, "TOTP_CODE_REQUIRED");

    const validTotp = totpUtil.generateCode(provider.secret);
    const wrongTotp = validTotp === "000000" ? "000001" : "000000";
    const wrong = await submitSetup(provider.token, {
      code,
      newPassword: NEW_PASSWORD,
      totpCode: wrongTotp,
    });
    assert.equal(wrong.status, 403);
    assert.equal(wrong.body.code, "INVALID_TOTP_CODE");

    const success = await submitSetup(provider.token, {
      code,
      newPassword: NEW_PASSWORD,
      totpCode: validTotp,
    });
    assert.equal(success.status, 200, JSON.stringify(success.body));
    assert.deepEqual(success.body, { success: true });

    await provider.user.reload();
    assert.ok(provider.user.password);
    assert.equal(
      await bcryptUtil.hashCompareAsync(NEW_PASSWORD, provider.user.password),
      true,
    );
  });

  it("consumes a recovery code in the same transaction as the setup", async () => {
    const provider = await createPasswordlessProvider({
      email: "setup-recovery@hardening.test",
      twoFactor: true,
    });

    await requestCode(provider.token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));

    const res = await submitSetup(provider.token, {
      code,
      newPassword: NEW_PASSWORD,
      totpCode: "AAAAA-BBBBB",
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.equal(
      setting.twoFactorRecoveryCodes.length,
      0,
      "the used recovery code must be consumed",
    );

    await provider.user.reload();
    assert.ok(provider.user.password);
  });

  it("keeps deactivated accounts blocked by the existing mutation guard", async () => {
    const { token } = await createPasswordlessClient({
      email: "setup-deactivated@hardening.test",
      isDeactivated: true,
    });

    const codeRes = await requestCode(token);
    assert.equal(codeRes.status, 403);

    const submitRes = await submitSetup(token, {
      code: "123456",
      newPassword: NEW_PASSWORD,
    });
    assert.equal(submitRes.status, 403);
    assert.equal(emailStub.callCount, 0);
  });

  it("rejects removed provider memberships on both setup paths", async () => {
    const provider = await createPasswordlessProvider({
      email: "setup-inactive-member@hardening.test",
      twoFactor: false,
    });
    await db.UserRole.update(
      { isActive: false },
      { where: { userId: provider.user.id } },
    );

    // Service-level guard (defense in depth behind the JWT membership guard).
    await assert.rejects(
      () =>
        passwordSetupService.requestPasswordSetupCode({
          userId: provider.user.id,
        }),
      (error) =>
        error instanceof AppError &&
        error.httpCode === 403 &&
        /removed/i.test(String(error.publicMessage)),
    );
    await assert.rejects(
      () =>
        passwordSetupService.setupPassword({
          userId: provider.user.id,
          code: "123456",
          newPassword: NEW_PASSWORD,
        }),
      (error) =>
        error instanceof AppError &&
        error.httpCode === 403 &&
        /removed/i.test(String(error.publicMessage)),
    );

    // The HTTP surface is blocked as well, and no email is sent.
    const codeRes = await requestCode(provider.token);
    assert.equal(codeRes.status, 403);
    const submitRes = await submitSetup(provider.token, {
      code: "123456",
      newPassword: NEW_PASSWORD,
    });
    assert.equal(submitRes.status, 403);
    assert.equal(emailStub.callCount, 0);

    await provider.user.reload();
    assert.equal(provider.user.password, null);
  });

  it("fails truthfully and invalidates the code when the email queue rejects", async () => {
    const { user, token } = await createPasswordlessClient({
      email: "setup-email-failure@hardening.test",
    });
    emailStub.rejects(new Error("queue unavailable"));

    const res = await requestCode(token);
    assert.equal(res.status, 503, JSON.stringify(res.body));
    assert.equal(res.body.success, false);
    assert.equal(res.body.code, "PASSWORD_SETUP_EMAIL_FAILED");
    assert.match(res.body.message, /try again/i);

    // No usable code may remain when the email was never queued.
    const rows = await db.Token.findAll({
      where: { userId: user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.ok(rows.length > 0, "expected the attempted code row");
    assert.ok(
      rows.every((row) => row.isValid === false),
      "undelivered codes must be invalidated",
    );

    await user.reload();
    assert.equal(user.password, null);
  });

  it("requires authentication for both setup endpoints", async () => {
    const codeRes = await request(app)
      .post("/api/auth/password-setup/code")
      .send({});
    assert.equal(codeRes.status, 401);

    const submitRes = await request(app)
      .put("/api/auth/password-setup")
      .send({ code: "123456", newPassword: NEW_PASSWORD });
    assert.equal(submitRes.status, 401);
  });

  it("sends localized EN/DE/AR email and rejects unsupported locales", async () => {
    const { token } = await createPasswordlessClient({
      email: "setup-locale@hardening.test",
    });

    const german = await requestCode(token, { locale: "de" });
    assert.equal(german.status, 200);
    const germanPayload = lastEmailPayload(emailStub);
    assert.match(germanPayload.subject, /Passwort/);
    assert.match(germanPayload.html, /<html lang="de" dir="ltr">/);

    const arabic = await requestCode(token, { locale: "ar" });
    assert.equal(arabic.status, 200);
    const arabicPayload = lastEmailPayload(emailStub);
    assert.match(arabicPayload.subject, /رمز/);
    assert.match(arabicPayload.html, /<html lang="ar" dir="rtl">/);

    const english = await requestCode(token, { locale: "en" });
    assert.equal(english.status, 200);
    const englishPayload = lastEmailPayload(emailStub);
    assert.match(englishPayload.subject, /password setup code/i);
    assert.match(englishPayload.html, /<html lang="en" dir="ltr">/);

    const unsupported = await requestCode(token, { locale: "fr" });
    assert.equal(unsupported.status, 422);
  });

  it("regenerates on a cross-user hash collision and emails only the final code", async () => {
    const randomIntStub = sinon.stub(crypto, "randomInt");
    randomIntStub.onFirstCall().returns(111111); // user A's code
    randomIntStub.onSecondCall().returns(111111); // user B's first generation collides
    randomIntStub.onThirdCall().returns(222222); // user B's regenerated code

    const userA = await createPasswordlessClient({
      email: "setup-collision-a@hardening.test",
    });
    const userB = await createPasswordlessClient({
      email: "setup-collision-b@hardening.test",
    });

    const resA = await requestCode(userA.token);
    assert.equal(resA.status, 200);
    assert.equal(setupCodeFromEmail(lastEmailPayload(emailStub)), "111111");

    const resB = await requestCode(userB.token);
    assert.equal(resB.status, 200, JSON.stringify(resB.body));
    assert.deepEqual(resB.body, { success: true, requiresTotp: false });
    const payloadB = lastEmailPayload(emailStub);
    assert.equal(payloadB.to, userB.user.email);
    assert.equal(
      setupCodeFromEmail(payloadB),
      "222222",
      "only the final successfully created code is emailed",
    );
    assert.equal(emailStub.callCount, 2);

    const tokenA = await db.Token.findOne({
      where: { userId: userA.user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    const tokenB = await db.Token.findOne({
      where: { userId: userB.user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.equal(tokenA.isValid, true, "the other user's code stays valid");
    assert.equal(
      tokenA.token.trim(),
      crypto.createHash("sha256").update("111111").digest("hex"),
    );
    assert.equal(tokenB.isValid, true);
    assert.equal(
      tokenB.token.trim(),
      crypto.createHash("sha256").update("222222").digest("hex"),
    );
    assert.equal(
      randomIntStub.callCount,
      3,
      "one colliding generation plus the successful retry",
    );
  });

  it("preserves prior codes and returns a coded 503 when generation keeps colliding", async () => {
    const randomIntStub = sinon.stub(crypto, "randomInt");
    randomIntStub.onFirstCall().returns(111111); // user A occupies this hash
    randomIntStub.onSecondCall().returns(333333); // user B's prior valid code
    randomIntStub.returns(111111); // every later generation collides with A

    const userA = await createPasswordlessClient({
      email: "setup-exhaust-a@hardening.test",
    });
    const userB = await createPasswordlessClient({
      email: "setup-exhaust-b@hardening.test",
    });

    assert.equal((await requestCode(userA.token)).status, 200);
    assert.equal((await requestCode(userB.token)).status, 200);
    assert.equal(emailStub.callCount, 2);

    const res = await requestCode(userB.token);
    assert.equal(res.status, 503, JSON.stringify(res.body));
    assert.equal(res.body.success, false);
    assert.equal(res.body.code, "PASSWORD_SETUP_CODE_GENERATION_FAILED");
    assert.match(res.body.message, /try again/i);
    assert.equal(emailStub.callCount, 2, "no email for the failed request");

    // Every failed attempt rolled back, so B's prior code is still valid.
    const rowsB = await db.Token.findAll({
      where: { userId: userB.user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.equal(rowsB.length, 1);
    assert.equal(rowsB[0].isValid, true);
    assert.equal(
      rowsB[0].token.trim(),
      crypto.createHash("sha256").update("333333").digest("hex"),
    );

    const tokenA = await db.Token.findOne({
      where: { userId: userA.user.id, type: TOKENS_CONSTANTS.PASSWORD_SETUP },
    });
    assert.equal(tokenA.isValid, true);
    assert.equal(
      randomIntStub.callCount,
      7,
      "1 + 1 + 5 bounded generation attempts",
    );
  });

  it("atomically caps six concurrent submissions at five attempts", async () => {
    const { token } = await createPasswordlessClient({
      email: "setup-concurrent-cap@hardening.test",
    });
    await requestCode(token);
    const code = setupCodeFromEmail(lastEmailPayload(emailStub));
    const wrongCode = code === "000000" ? "000001" : "000000";

    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        submitSetup(token, { code: wrongCode, newPassword: NEW_PASSWORD }),
      ),
    );
    const statuses = results.map((res) => res.status).sort((a, b) => a - b);
    assert.deepEqual(statuses, [403, 403, 403, 403, 403, 429]);
    const capped = results.find((res) => res.status === 429);
    assert.ok(capped.headers["retry-after"]);
    assert.match(capped.body.message, /too many password setup attempts/i);
  });
});

describe("ADR 0016: email verification gates session issuance", () => {
  it("password signup creates the account without a session", async () => {
    const res = await request(app)
      .post("/api/user/")
      .field("firstName", "Uma")
      .field("lastName", "Unverified")
      .field("email", "uma-signup@hardening.test")
      .field("phone", "+4915112345678")
      .field("nationality", "Germany")
      .field("countryOfResidence", "Germany")
      .field("password", CLIENT_PASSWORD)
      .field("termsAccepted", "true")
      .field("ageConfirmed", "true")
      .field("termsVersion", SIGNUP_LEGAL_VERSIONS.termsVersion)
      .field("privacyVersion", SIGNUP_LEGAL_VERSIONS.privacyVersion);

    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.user.isVerified, false);
    assert.equal(res.body.accessToken, undefined, "no access token before verification");
    assert.equal(refreshCookieFrom(res), null, "no refresh cookie before verification");
    // The verification email is still sent.
    assert.equal(emailStub.callCount, 1);
  });

  it("login rejects an unverified account with a coded 403 and no session", async () => {
    const client = await createClient({
      email: "login-unverified@hardening.test",
      isVerified: false,
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(res.status, 403, JSON.stringify(res.body));
    assert.equal(res.body.code, "EMAIL_NOT_VERIFIED");
    assert.equal(res.body.accessToken, undefined);
    assert.equal(refreshCookieFrom(res), null);

    // A wrong password still answers 401 — verification status is only
    // revealed after the credential check succeeds.
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: "WrongPass@2026" });
    assert.equal(wrongPassword.status, 401);
    assert.equal(wrongPassword.body.code, undefined);
  });

  it("refresh tokens held by unverified accounts stop working", async () => {
    const client = await createClient({
      email: "refresh-unverified@hardening.test",
      isVerified: false,
    });
    const refreshToken = jwtUtils.generateRefreshToken(client.user);

    const res = await request(app)
      .post("/api/auth/refresh-token")
      .set("Cookie", [`refreshToken=${refreshToken}`]);
    assert.equal(res.status, 403, JSON.stringify(res.body));
    assert.equal(res.body.code, "EMAIL_NOT_VERIFIED");
    assert.equal(res.body.accessToken, undefined);
  });

  it("2FA login never completes a session for an unverified account", async () => {
    const provider = await createProvider({
      email: "2fa-unverified@hardening.test",
      twoFactor: true,
    });
    await provider.user.update({ isVerified: false });
    const challengeToken = jwtUtils.generateTwoFactorChallengeToken(provider.user);

    const res = await request(app)
      .post("/api/auth/login/2fa")
      .send({ challengeToken, code: "000000" });
    assert.equal(res.status, 403, JSON.stringify(res.body));
    assert.equal(res.body.code, "EMAIL_NOT_VERIFIED");
    assert.equal(res.body.accessToken, undefined);
  });

  it("the central guard blocks unverified sessions on JWT-only routes but allows profile read", async () => {
    const client = await createClient({
      email: "guard-unverified@hardening.test",
      isVerified: false,
    });

    // Chat routes only use authenticateJwt — no per-route permission check.
    const chat = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(chat.status, 403, JSON.stringify(chat.body));
    assert.equal(chat.body.code, "EMAIL_NOT_VERIFIED");

    // Profile read stays allowlisted for the verification-pending screen.
    const profile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(profile.status, 200, JSON.stringify(profile.body));
    assert.equal(profile.body.isVerified, false);

    // The guard reads the database per request: once verified, the same
    // token works again without re-login.
    await client.user.update({ isVerified: true });
    const chatAfter = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(chatAfter.status, 200, JSON.stringify(chatAfter.body));
  });

  it("verifying the email unblocks login", async () => {
    const client = await createClient({
      email: "verify-unblocks@hardening.test",
      isVerified: false,
    });

    const resend = await request(app)
      .post("/api/auth/resendVerificationEmail")
      .send({ email: client.user.email });
    assert.equal(resend.status, 200);
    const token = tokenFromEmail(
      lastEmailPayload(emailStub),
      /verifyAccount\?token=([a-f0-9]+)/,
    );

    const blocked = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.code, "EMAIL_NOT_VERIFIED");

    const verified = await request(app)
      .post("/api/auth/verifyAccount")
      .send({ token, email: client.user.email });
    assert.equal(verified.status, 200, JSON.stringify(verified.body));

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: client.user.email, password: CLIENT_PASSWORD });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(login.body.accessToken);
    assert.ok(refreshCookieFrom(login));
  });
});
