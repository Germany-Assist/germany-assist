import { describe, it } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import { validateExpress } from "../../src/middlewares/expressValidator.js";
import {
  createAdminValidators,
  createUserValidators,
} from "../../src/modules/user/user.validators.js";
import {
  createCompanyValidator,
  createFreelancerValidator,
} from "../../src/modules/serviceProvider/serviceProvider.validators.js";
import {
  SIGNUP_LEGAL_ERRORS,
  SIGNUP_LEGAL_VERSIONS,
  normalizeSignupLegalAcceptance,
  signupLegalValidators,
  validateSignupLegalAcceptance,
} from "../../src/modules/auth/signupLegal.js";
import { AppError } from "../../src/utils/error.class.js";
import User from "../../src/database/models/user.js";
import migration from "../../src/database/migrations/versions/0016_signup_legal_acceptance.js";

function validationApp(validators) {
  const app = express();
  app.use(express.json());
  app.post(
    "/validate",
    validators,
    validateExpress,
    (req, res) => res.status(200).json({ ok: true, body: req.body }),
  );
  app.use((err, req, res, next) => {
    res.status(err.httpCode || 500).json({
      success: false,
      message: err.publicMessage,
    });
  });
  return app;
}

const clientApp = validationApp(createUserValidators);
const adminApp = validationApp(createAdminValidators);
const freelancerApp = validationApp(createFreelancerValidator);
const companyApp = validationApp(createCompanyValidator);
const legalApp = validationApp(signupLegalValidators);

const legalDefaults = () => ({
  termsAccepted: true,
  ageConfirmed: true,
  termsVersion: SIGNUP_LEGAL_VERSIONS.termsVersion,
  privacyVersion: SIGNUP_LEGAL_VERSIONS.privacyVersion,
});

const clientPayload = (overrides = {}) => ({
  firstName: "Amina",
  lastName: "Client",
  phone: "+4915112345678",
  email: "client-legal@signup.test",
  password: "Strong@2026",
  nationality: "DE",
  countryOfResidence: "DE",
  ...legalDefaults(),
  ...overrides,
});

const freelancerPayload = (overrides = {}) => ({
  firstName: "Amina",
  lastName: "Freelance",
  phone: "+4915112345678",
  email: "freelancer-legal@signup.test",
  password: "Strong@2026",
  nationality: "DE",
  countryOfResidence: "DE",
  ...legalDefaults(),
  ...overrides,
});

const companyPayload = (overrides = {}) => ({
  firstName: "Amina",
  lastName: "Company",
  companyName: "Germany Assist GmbH",
  phone: "+4915112345678",
  email: "company-legal@signup.test",
  password: "Strong@2026",
  nationality: "DE",
  countryOfResidence: "DE",
  ...legalDefaults(),
  ...overrides,
});

function errorMessages(response) {
  return (response.body.message?.errors || []).map((error) => ({
    path: error.path,
    msg: error.msg,
  }));
}

function assertHasError(response, path, msg) {
  assert.ok(
    errorMessages(response).some(
      (error) => error.path === path && error.msg === msg,
    ),
    `expected ${path} error "${msg}", got ${JSON.stringify(errorMessages(response))}`,
  );
}

describe("signup legal acceptance validation", () => {
  it("accepts valid acceptance fields on client, freelancer and company signup", async () => {
    for (const [role, app, payload] of [
      ["client", clientApp, clientPayload],
      ["freelancer", freelancerApp, freelancerPayload],
      ["company", companyApp, companyPayload],
    ]) {
      const response = await request(app)
        .post("/validate")
        .send(payload());
      assert.equal(
        response.status,
        200,
        `${role} rejected valid legal acceptance: ${JSON.stringify(response.body)}`,
      );
    }
  });

  it("accepts multipart-style string booleans and omitted version fields", async () => {
    const response = await request(legalApp).post("/validate").send({
      termsAccepted: "true",
      ageConfirmed: "true",
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
  });

  it("rejects missing or false terms and age acceptance for every signup role", async () => {
    for (const [role, app, payload] of [
      ["client", clientApp, clientPayload],
      ["freelancer", freelancerApp, freelancerPayload],
      ["company", companyApp, companyPayload],
    ]) {
      for (const overrides of [
        { termsAccepted: false, ageConfirmed: false },
        { termsAccepted: undefined, ageConfirmed: undefined },
        { termsAccepted: "false", ageConfirmed: "false" },
      ]) {
        const response = await request(app)
          .post("/validate")
          .send(payload(overrides));
        assert.equal(response.status, 422, role);
        assertHasError(
          response,
          "termsAccepted",
          SIGNUP_LEGAL_ERRORS.termsRequired,
        );
        assertHasError(response, "ageConfirmed", SIGNUP_LEGAL_ERRORS.ageRequired);
      }
    }
  });

  it("rejects stale or malformed terms and privacy versions", async () => {
    const stale = await request(legalApp).post("/validate").send({
      termsAccepted: true,
      ageConfirmed: true,
      termsVersion: "2020-01-01",
      privacyVersion: 123,
    });
    assert.equal(stale.status, 422);
    assertHasError(stale, "termsVersion", SIGNUP_LEGAL_ERRORS.termsVersionInvalid);
    assertHasError(
      stale,
      "privacyVersion",
      SIGNUP_LEGAL_ERRORS.privacyVersionInvalid,
    );
  });

  it("does not require legal acceptance from admin account creation", async () => {
    const response = await request(adminApp).post("/validate").send({
      firstName: "Amina",
      lastName: "Admin",
      email: "admin-legal@signup.test",
      password: "Strong@2026",
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
  });
});

describe("signup legal acceptance helper", () => {
  const now = new Date("2026-12-17T10:00:00.000Z");

  it("returns normalized acceptance evidence with shared timestamps", () => {
    const result = validateSignupLegalAcceptance(
      {
        termsAccepted: true,
        ageConfirmed: "true",
        termsVersion: SIGNUP_LEGAL_VERSIONS.termsVersion,
        privacyVersion: SIGNUP_LEGAL_VERSIONS.privacyVersion,
      },
      now,
    );
    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, []);
    assert.equal(result.acceptance.termsAcceptedAt, now);
    assert.equal(result.acceptance.privacyAcceptedAt, now);
    assert.equal(result.acceptance.ageConfirmedAt, now);
    assert.equal(
      result.acceptance.termsVersion,
      SIGNUP_LEGAL_VERSIONS.termsVersion,
    );
    assert.equal(
      result.acceptance.privacyVersion,
      SIGNUP_LEGAL_VERSIONS.privacyVersion,
    );
  });

  it("defaults omitted version fields to the current versions", () => {
    const result = validateSignupLegalAcceptance(
      { termsAccepted: true, ageConfirmed: true },
      now,
    );
    assert.equal(result.valid, true);
    assert.equal(
      result.acceptance.termsVersion,
      SIGNUP_LEGAL_VERSIONS.termsVersion,
    );
    assert.equal(
      result.acceptance.privacyVersion,
      SIGNUP_LEGAL_VERSIONS.privacyVersion,
    );
  });

  it("reports missing and false flags separately from version errors", () => {
    const result = validateSignupLegalAcceptance(
      {
        termsAccepted: false,
        ageConfirmed: undefined,
        termsVersion: "old",
        privacyVersion: "old",
      },
      now,
    );
    assert.equal(result.valid, false);
    assert.equal(result.acceptance, null);
    assert.deepEqual(
      result.errors.map((error) => error.path).sort(),
      ["ageConfirmed", "privacyVersion", "termsAccepted", "termsVersion"],
    );
  });

  it("throws a 422 AppError with validator-shaped errors from the service guard", () => {
    assert.throws(
      () => normalizeSignupLegalAcceptance({ termsAccepted: true }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.httpCode, 422);
        assert.deepEqual(error.publicMessage.errors, [
          {
            type: "field",
            msg: SIGNUP_LEGAL_ERRORS.ageRequired,
            path: "ageConfirmed",
            location: "body",
          },
        ]);
        return true;
      },
    );
  });
});

describe("signup legal persistence schema", () => {
  it("adds legal acceptance columns to the User model", () => {
    for (const attribute of [
      "termsAcceptedAt",
      "termsVersion",
      "privacyAcceptedAt",
      "privacyVersion",
      "ageConfirmedAt",
    ]) {
      assert.ok(
        User.rawAttributes[attribute],
        `expected User.rawAttributes.${attribute}`,
      );
    }
  });

  it("ships an idempotent 0016 migration for the legal acceptance columns", () => {
    assert.equal(migration.id, "0016_signup_legal_acceptance");
    assert.equal(typeof migration.up, "function");
  });
});
