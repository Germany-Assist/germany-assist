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
import verificationEmailTemplate from "../../src/services/email/templates/verificationEmailTemplate.js";
import { SIGNUP_LEGAL_VERSIONS } from "../../src/modules/auth/signupLegal.js";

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
  email: "client-unicode@signup.test",
  password: "Strong@2026",
  nationality: "DE",
  countryOfResidence: "DE",
  ...legalDefaults(),
  ...overrides,
});

const adminPayload = (overrides = {}) => ({
  firstName: "Amina",
  lastName: "Admin",
  email: "admin-unicode@signup.test",
  password: "Strong@2026",
  ...overrides,
});

const freelancerPayload = (overrides = {}) => ({
  firstName: "Amina",
  lastName: "Freelance",
  phone: "+4915112345678",
  email: "freelancer-unicode@signup.test",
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
  email: "company-unicode@signup.test",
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
  const errors = errorMessages(response);
  assert.ok(
    errors.some((error) => error.path === path && error.msg === msg),
    `expected ${path} error "${msg}", got ${JSON.stringify(errors)}`,
  );
}

describe("signup name validation parity (Unicode names)", () => {
  const unicodeNames = [
    ["Arabic", "أمينة", "عبد الرحمن"],
    ["German", "Jürgen", "Müller"],
    ["Polish", "Łukasz", "Żółć"],
  ];

  for (const [label, firstName, lastName] of unicodeNames) {
    it(`accepts ${label} first and last names for client, freelancer and company signup`, async () => {
      for (const [role, app, payload] of [
        ["client", clientApp, clientPayload],
        ["freelancer", freelancerApp, freelancerPayload],
        [
          "company",
          companyApp,
          (overrides) =>
            companyPayload({
              companyName: "Müller & Söhne GmbH",
              ...overrides,
            }),
        ],
      ]) {
        const response = await request(app)
          .post("/validate")
          .send(payload({ firstName, lastName }));
        assert.equal(
          response.status,
          200,
          `${role} rejected ${label} names: ${JSON.stringify(response.body)}`,
        );
        assert.equal(response.body.body.firstName, firstName);
        assert.equal(response.body.body.lastName, lastName);
      }

      const adminResponse = await request(adminApp)
        .post("/validate")
        .send(adminPayload({ firstName, lastName }));
      assert.equal(
        adminResponse.status,
        200,
        `admin rejected ${label} names: ${JSON.stringify(adminResponse.body)}`,
      );
    });
  }

  it("accepts single-character names (client minimum length is 1)", async () => {
    for (const app of [clientApp, freelancerApp, companyApp]) {
      const response = await request(app)
        .post("/validate")
        .send(
          app === clientApp
            ? clientPayload({ firstName: "李", lastName: "王" })
            : app === freelancerApp
              ? freelancerPayload({ firstName: "李", lastName: "王" })
              : companyPayload({ firstName: "李", lastName: "王" }),
        );
      assert.equal(response.status, 200, JSON.stringify(response.body));
    }
  });

  for (const [role, app, payload] of [
    ["client", clientApp, clientPayload],
    ["freelancer", freelancerApp, freelancerPayload],
    ["company", companyApp, companyPayload],
  ]) {
    it(`rejects invalid name characters for ${role} signup`, async () => {
      for (const badName of ["John123", "A_B", "A@B", "Anna 😀"]) {
        const firstResponse = await request(app)
          .post("/validate")
          .send(payload({ firstName: badName }));
        assert.equal(firstResponse.status, 422);
        assertHasError(
          firstResponse,
          "firstName",
          "First name can only contain letters, spaces, hyphens, apostrophes and periods",
        );

        const lastResponse = await request(app)
          .post("/validate")
          .send(payload({ lastName: badName }));
        assert.equal(lastResponse.status, 422);
        assertHasError(
          lastResponse,
          "lastName",
          "Last name can only contain letters, spaces, hyphens, apostrophes and periods",
        );
      }
    });

    it(`enforces the 50-character name limit for ${role} signup`, async () => {
      const fifty = "A".repeat(50);
      const accepted = await request(app)
        .post("/validate")
        .send(payload({ firstName: fifty, lastName: fifty }));
      assert.equal(accepted.status, 200, JSON.stringify(accepted.body));

      const tooLongFirst = await request(app)
        .post("/validate")
        .send(payload({ firstName: "A".repeat(51) }));
      assert.equal(tooLongFirst.status, 422);
      assertHasError(
        tooLongFirst,
        "firstName",
        "First name must be 50 characters or fewer",
      );

      const tooLongLast = await request(app)
        .post("/validate")
        .send(payload({ lastName: "A".repeat(51) }));
      assert.equal(tooLongLast.status, 422);
      assertHasError(
        tooLongLast,
        "lastName",
        "Last name must be 50 characters or fewer",
      );
    });
  }

  it("rejects empty first and last names with required messages", async () => {
    const response = await request(clientApp)
      .post("/validate")
      .send(clientPayload({ firstName: "   ", lastName: "" }));
    assert.equal(response.status, 422);
    assertHasError(response, "firstName", "First name is required");
    assertHasError(response, "lastName", "Last name is required");
  });

  it("requires valid company names and accepts non-empty names up to 100 characters", async () => {
    const singleChar = await request(companyApp)
      .post("/validate")
      .send(companyPayload({ companyName: "A" }));
    assert.equal(singleChar.status, 200, JSON.stringify(singleChar.body));

    const maxLength = await request(companyApp)
      .post("/validate")
      .send(companyPayload({ companyName: "A".repeat(100) }));
    assert.equal(maxLength.status, 200, JSON.stringify(maxLength.body));

    const tooLong = await request(companyApp)
      .post("/validate")
      .send(companyPayload({ companyName: "A".repeat(101) }));
    assert.equal(tooLong.status, 422);
    assertHasError(
      tooLong,
      "companyName",
      "Company name must be 100 characters or fewer",
    );

    const blank = await request(companyApp)
      .post("/validate")
      .send(companyPayload({ companyName: "   " }));
    assert.equal(blank.status, 422);
    assertHasError(blank, "companyName", "Company name is required");
  });

  it("accepts about text up to 600 characters and reports the 600-character limit", async () => {
    const maxLength = await request(freelancerApp)
      .post("/validate")
      .send(freelancerPayload({ about: "A".repeat(600) }));
    assert.equal(maxLength.status, 200, JSON.stringify(maxLength.body));

    const tooLong = await request(freelancerApp)
      .post("/validate")
      .send(freelancerPayload({ about: "A".repeat(601) }));
    assert.equal(tooLong.status, 422);
    assertHasError(
      tooLong,
      "about",
      "About must not exceed 600 characters",
    );
  });

  it("keeps required signup fields enforced", async () => {
    const company = await request(companyApp).post("/validate").send({
      firstName: "Amina",
      lastName: "Company",
    });
    assert.equal(company.status, 422);
    for (const [path, msg] of [
      ["companyName", "Company name is required"],
      ["email", "Email is required"],
      ["password", "Password is required"],
      ["nationality", "Nationality is required"],
      ["countryOfResidence", "Country of residence is required"],
    ]) {
      assertHasError(company, path, msg);
    }
  });

  it("allows Google signup without a password when a signup ticket is supplied", async () => {
    for (const [app, payload] of [
      [clientApp, clientPayload],
      [freelancerApp, freelancerPayload],
      [companyApp, companyPayload],
    ]) {
      const body = payload({ password: undefined, googleSignupTicket: "signed-ticket" });
      const response = await request(app).post("/validate").send(body);
      assert.equal(response.status, 200, JSON.stringify(response.body));
    }
  });
});

describe("verification email template", () => {
  const link =
    "https://staging.germany-assist.com/api/auth/verifyAccount?token=abc123";
  const token = "abc123";
  const html = verificationEmailTemplate(link, token);

  it("uses brand green styling with no legacy purple or undefined CSS variables", () => {
    assert.ok(html.includes("#166534"), "expected brand green #166534");
    assert.equal(html.includes("#2f2c57"), false, "legacy purple must be gone");
    assert.equal(html.includes("#9CA3AF"), false);
    assert.equal(html.includes("var(--"), false, "no undefined CSS variables");
    assert.equal(/escrow/i.test(html), false, "no escrow wording");
    assert.ok(html.includes("<table"), "expected table-based email layout");
    assert.equal(html.includes("<style"), false, "styles must be inline");
    assert.equal(html.includes("<script"), false);
  });

  it("shows a readable code label and value, clickable link, fallback link and 24-hour expiry", () => {
    assert.ok(html.includes("Or paste this code:"));
    assert.match(
      html,
      new RegExp(`<strong[^>]*font-size:16px[^>]*>${token}</strong>`),
    );
    assert.equal(html.includes("0.7rem"), false);
    assert.ok(html.includes(`href="${link}"`), "expected clickable button link");
    assert.ok(
      html.includes(`<a href="${link}" style="color:#166534;text-decoration:underline;">${link}</a>`),
      "expected fallback link",
    );
    assert.ok(html.includes("Verify email"));
    assert.match(html, /expire in 24 hours/i);
  });

  it("escapes the verification link and code", () => {
    const unsafeLink = `https://app.test/verify?next="><script>alert(1)</script>&x=1`;
    const unsafeToken = `<b>tok</b>`;
    const escaped = verificationEmailTemplate(unsafeLink, unsafeToken);
    assert.equal(escaped.includes("<script"), false);
    assert.ok(escaped.includes("&lt;b&gt;tok&lt;/b&gt;"));
    assert.ok(escaped.includes("&quot;&gt;&lt;script&gt;"));
  });
});
