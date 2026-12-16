import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  filterAllowlistedRecipients,
  parseEmailAllowlist,
} from "../../src/services/email/emailAllowlist.js";

describe("EMAIL_ALLOWLIST recipient filtering", () => {
  test("parses comma, semicolon and whitespace separated addresses", () => {
    assert.deepEqual(
      [...parseEmailAllowlist(" Owner@Example.com, tester@example.com;  other@example.com ")],
      ["owner@example.com", "tester@example.com", "other@example.com"],
    );
    assert.equal(parseEmailAllowlist("").size, 0);
    assert.equal(parseEmailAllowlist(" , ; ").size, 0);
  });

  test("leaves recipients unchanged when no allowlist is configured", () => {
    assert.deepEqual(
      filterAllowlistedRecipients(["One@Example.com", " two@example.com "], ""),
      ["One@Example.com", "two@example.com"],
    );
  });

  test("filters recipients case-insensitively when allowlist is configured", () => {
    assert.deepEqual(
      filterAllowlistedRecipients(
        ["Owner@Example.com", "demo@test.com", "second@example.com"],
        "owner@example.com, SECOND@example.com",
      ),
      ["Owner@Example.com", "second@example.com"],
    );
    assert.deepEqual(
      filterAllowlistedRecipients("demo@test.com", "owner@example.com"),
      [],
    );
    assert.deepEqual(
      filterAllowlistedRecipients(["demo@test.com"], "owner@example.com"),
      [],
    );
  });

  test("email service skips non-allowlisted recipients without sending", async () => {
    process.env.NODE_ENV = "test";
    process.env.ACCESS_TOKEN_SECRET ||= "test-access-token-secret";
    process.env.REFRESH_TOKEN_SECRET ||= "test-refresh-token-secret";
    process.env.HASH_ID_SALT ||= "test-hash-id-salt";
    process.env.SEND_EMAILS = "true";
    process.env.EMAIL_ALLOWLIST = "owner@example.com";
    const { default: emailService } = await import(
      "../../src/services/email/email.service.js"
    );
    const result = await emailService.sendEmail({
      to: "demo@test.com",
      subject: "Password Reset Email",
      html: "<p>reset</p>",
    });
    assert.equal(result.sent, false);
    assert.equal(result.skipped, true);
    assert.equal(result.reason, "not-allowlisted");
  });
});
