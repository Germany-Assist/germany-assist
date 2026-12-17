import { describe, it } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import helmet from "helmet";
import request from "supertest";
import { buildHelmetOptions } from "../../src/configs/securityHeaders.js";

async function cspFor(nodeEnv) {
  const app = express();
  app.use(helmet(buildHelmetOptions(nodeEnv)));
  app.get("/", (req, res) => res.status(200).send("ok"));
  const response = await request(app).get("/");
  return {
    csp: response.headers["content-security-policy"] || "",
    headers: response.headers,
  };
}

describe("security headers / CSP", () => {
  for (const nodeEnv of ["production", "staging"]) {
    it(`removes unsafe-eval, keeps Stripe/Google and upgrades insecure requests in ${nodeEnv}`, async () => {
      const { csp, headers } = await cspFor(nodeEnv);

      assert.ok(!csp.includes("unsafe-eval"), "unsafe-eval must not be allowed");
      assert.match(csp, /upgrade-insecure-requests/);
      for (const source of [
        "https://js.stripe.com",
        "https://accounts.google.com",
        "https://apis.google.com",
        "https://hooks.stripe.com",
        "https://api.stripe.com",
      ]) {
        assert.ok(csp.includes(source), `CSP should keep ${source}`);
      }
      for (const removed of [
        "https://restcountries.com",
        "https://fonts.googleapis.com",
        "https://fonts.gstatic.com",
      ]) {
        assert.ok(
          !csp.includes(removed),
          `CSP must no longer allow ${removed}`,
        );
      }
      assert.match(csp, /script-src[^;]*'self'/);
      assert.match(csp, /style-src[^;]*https:\/\/accounts\.google\.com/);
      assert.match(csp, /font-src[^;]*'self'/);
      assert.match(csp, /font-src[^;]*data:/);
      // HSTS is owned by nginx; Helmet must not emit a second policy.
      assert.equal(headers["strict-transport-security"], undefined);
    });
  }

  for (const nodeEnv of ["development", "test"]) {
    it(`does not force HTTPS upgrades in ${nodeEnv}`, async () => {
      const { csp, headers } = await cspFor(nodeEnv);

      assert.ok(!csp.includes("unsafe-eval"));
      assert.ok(!csp.includes("upgrade-insecure-requests"));
      assert.ok(csp.includes("https://js.stripe.com"));
      assert.ok(csp.includes("https://accounts.google.com"));
      assert.equal(headers["strict-transport-security"], undefined);
    });
  }
});
