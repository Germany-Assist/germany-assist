import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { s3 } from "../../src/configs/s3Configs.js";

const sandbox = sinon.createSandbox();

afterEach(() => {
  sandbox.restore();
});

describe("HARD-01 security headers and public media prefixes", () => {
  it("serves hardened CSP and cross-origin headers", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);

    const csp = res.headers["content-security-policy"];
    assert.ok(csp);
    const scriptSrc = csp
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("script-src"));
    assert.ok(scriptSrc);
    assert.doesNotMatch(scriptSrc, /unsafe-inline/);
    assert.doesNotMatch(scriptSrc, /unsafe-eval/);
    assert.match(scriptSrc, /https:\/\/js\.stripe\.com/);
    assert.match(scriptSrc, /https:\/\/accounts\.google\.com/);
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(
      res.headers["cross-origin-resource-policy"],
      "same-origin",
    );
    assert.match(
      res.headers["cross-origin-opener-policy"],
      /^same-origin/,
    );
  });

  it("does not expose cohort-private or verification media prefixes", async () => {
    const send = sandbox.stub(s3, "send").resolves({});
    for (const path of [
      "/media/my-bucket/images/post/attachments/private.webp",
      "/media/my-bucket/images/comments/attachments/private.webp",
      "/media/my-bucket/verification/documents/passport.pdf",
      "/media/my-bucket/documents/post/attachments/secret.pdf",
    ]) {
      const res = await request(app).get(path);
      assert.equal(res.status, 404, path);
    }
    assert.equal(send.callCount, 0);
  });

  it("serves public image prefixes with safe content types", async () => {
    sandbox.stub(s3, "send").callsFake(async () => ({
      ContentType: "image/webp",
      ContentLength: 4,
      Body: Readable.from([Buffer.from("webp")]),
    }));
    const res = await request(app).get(
      "/media/my-bucket/images/services/profile/abc.webp",
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers["content-type"], "image/webp");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.match(res.headers["cache-control"], /public/);
  });

  it("downgrades a legacy active content type under a public prefix to a download", async () => {
    sandbox.stub(s3, "send").resolves({
      ContentType: "text/html",
      ContentLength: 8,
      Body: Readable.from([Buffer.from("<script>")]),
    });
    const res = await request(app).get(
      "/media/my-bucket/images/users/profile/legacy.webp",
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers["content-type"], "application/octet-stream");
    assert.match(res.headers["content-disposition"], /^attachment;/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });
});
