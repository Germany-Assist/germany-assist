import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import dns from "node:dns";
import https from "node:https";
import sinon from "sinon";

import AssetService, { isBlockedIpAddress } from "../../src/services/assts.services.js";
import AssetRepository from "../../src/modules/assets/assets.repository.js";
import sharpUtil from "../../src/utils/sharp.util.js";
import {
  detectUploadFormat,
  detectUploadMediaKind,
  resolveUploadedFile,
} from "../../src/utils/uploadValidation.util.js";
import mediaController from "../../src/modules/media/media.controller.js";
import db from "../../src/database/index.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import { s3 } from "../../src/configs/s3Configs.js";
import {
  createAttachmentToken,
  createMediaToken,
} from "../../src/utils/mediaToken.util.js";
import {
  createRateLimitMiddleware,
  resetRateLimitMemoryStore,
} from "../../src/middlewares/rateLimit.js";
import { buildHelmetOptions } from "../../src/configs/securityHeaders.js";

const PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n");
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const MP4_BUFFER = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from("ftypisom"),
  Buffer.from([0x00, 0x00, 0x02, 0x00]),
]);
const WEBM_BUFFER = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);
const DOCUMENT_CONSTRAINTS = {
  key: "postAttachmentsDocuments",
  basekey: "documents/post/attachments",
  size: 3000000,
  limit: 3,
  mediaType: "document",
  ownerType: "post",
  thumb: false,
};

let sandbox;
beforeEach(() => {
  sandbox = sinon.createSandbox();
});
afterEach(() => {
  sandbox.restore();
});

describe("SEC-01 upload content validation", () => {
  it("accepts a valid PDF and rejects x.pdf declared as text/html", () => {
    const resolved = resolveUploadedFile(
      {
        buffer: PDF_BUFFER,
        originalname: "invoice.pdf",
        mimetype: "application/pdf",
      },
      "document",
    );
    assert.equal(resolved.contentType, "application/pdf");
    assert.equal(resolved.extension, ".pdf");

    assert.throws(
      () =>
        resolveUploadedFile(
          {
            buffer: PDF_BUFFER,
            originalname: "invoice.pdf",
            mimetype: "text/html",
          },
          "document",
        ),
      (error) => error.httpCode === 422,
    );
  });

  it("rejects SVG and HTML payloads and extension mismatches", () => {
    assert.equal(detectUploadFormat(Buffer.from("<html><script>alert(1)</script>")), null);
    assert.throws(
      () =>
        resolveUploadedFile(
          {
            buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"),
            originalname: "logo.svg",
            mimetype: "image/svg+xml",
          },
          "image",
        ),
      (error) => error.httpCode === 422,
    );
    assert.throws(
      () =>
        resolveUploadedFile(
          {
            buffer: PNG_BUFFER,
            originalname: "avatar.pdf",
            mimetype: "application/pdf",
          },
          "document",
        ),
      (error) => error.httpCode === 422,
    );
    assert.equal(detectUploadFormat(PNG_BUFFER), "png");
  });

  it("classifies timeline files by magic bytes instead of the declared MIME", () => {
    assert.equal(
      detectUploadMediaKind({
        buffer: PDF_BUFFER,
        originalname: "report.pdf",
        mimetype: "text/html",
      }),
      "document",
    );
    assert.equal(
      detectUploadMediaKind({
        buffer: MP4_BUFFER,
        originalname: "clip.mp4",
        mimetype: "video/mp4",
      }),
      "video",
    );
    assert.equal(
      detectUploadMediaKind({
        buffer: PNG_BUFFER,
        originalname: "photo.png",
        mimetype: "image/png",
      }),
      "image",
    );
  });

  it("stores canonical MIME types for documents and videos", () => {
    const docs = AssetService.formatDocuments(
      [
        {
          buffer: PDF_BUFFER,
          originalname: "contract.pdf",
          mimetype: "application/pdf",
        },
        {
          buffer: PNG_BUFFER,
          originalname: "scan.png",
          mimetype: "image/png",
        },
      ],
      "postAttachmentsDocuments",
      { basekey: "documents/post/attachments" },
    );
    assert.equal(docs[0].contentType, "application/pdf");
    assert.equal(docs[1].contentType, "image/png");

    const videos = AssetService.formatVideos(
      [
        {
          buffer: MP4_BUFFER,
          originalname: "tour.mp4",
          mimetype: "video/mp4",
        },
        {
          buffer: WEBM_BUFFER,
          originalname: "tour.webm",
          mimetype: "video/webm",
        },
      ],
      "postAttachmentsVideo",
      { basekey: "videos/post/attachments" },
    );
    assert.deepEqual(
      videos.map((video) => video.contentType),
      ["video/mp4", "video/webm"],
    );
    assert.ok(videos[0].key.endsWith(".mp4"));
    assert.ok(videos[1].key.endsWith(".webm"));
  });

  it("rejects fake videos, QuickTime MOV and mismatched video MIME", () => {
    assert.throws(
      () =>
        AssetService.formatVideos(
          [
            {
              buffer: Buffer.from("not a video"),
              originalname: "clip.mp4",
              mimetype: "video/mp4",
            },
          ],
          "postAttachmentsVideo",
          { basekey: "videos/post/attachments" },
        ),
      (error) => error.httpCode === 422,
    );
    const movBuffer = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x14]),
      Buffer.from("ftypqt  "),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
    ]);
    assert.throws(
      () =>
        AssetService.formatVideos(
          [
            {
              buffer: movBuffer,
              originalname: "clip.mov",
              mimetype: "video/quicktime",
            },
          ],
          "postAttachmentsVideo",
          { basekey: "videos/post/attachments" },
        ),
      (error) => error.httpCode === 422,
    );
    assert.throws(
      () =>
        AssetService.formatVideos(
          [
            {
              buffer: MP4_BUFFER,
              originalname: "clip.mp4",
              mimetype: "video/webm",
            },
          ],
          "postAttachmentsVideo",
          { basekey: "videos/post/attachments" },
        ),
      (error) => error.httpCode === 422,
    );
  });

  it("rejects an upload before any S3 write when the PDF is served as HTML", async () => {
    sandbox.stub(AssetRepository, "extractConstrains").resolves(DOCUMENT_CONSTRAINTS);
    const uploadToS3 = sandbox.stub(AssetRepository, "uploadToS3").resolves();
    sandbox.stub(AssetRepository, "countPostAssets").resolves(0);
    sandbox.stub(AssetRepository, "addToPost").resolves();
    sandbox.stub(AssetRepository, "saveAssets").resolves([]);
    sandbox.stub(AssetRepository, "generateSignedUrls").resolves([]);

    await assert.rejects(
      () =>
        AssetService.uploadAsset({
          files: [
            {
              buffer: PDF_BUFFER,
              originalname: "invoice.pdf",
              mimetype: "text/html",
            },
          ],
          ownerId: 10,
          typeKey: "postAttachmentsDocuments",
          userId: 5,
          transaction: { id: "tx" },
        }),
      (error) => error.httpCode === 422,
    );
    assert.equal(uploadToS3.callCount, 0);
  });

  it("validates image magic bytes but still re-encodes to webp", async () => {
    sandbox.stub(sharpUtil, "imageResizeS3").resolves(Buffer.from("webp"));
    const images = await AssetService.formatImages(
      [
        {
          buffer: PNG_BUFFER,
          originalname: "photo.png",
          mimetype: "image/png",
        },
      ],
      "userImage",
      { basekey: "images/users/profile", thumb: false },
    );
    assert.equal(images.length, 1);
    assert.equal(images[0].contentType, "image/webp");

    await assert.rejects(
      () =>
        AssetService.formatImages(
          [
            {
              buffer: Buffer.from("<svg></svg>"),
              originalname: "photo.svg",
              mimetype: "image/svg+xml",
            },
          ],
          "userImage",
          { basekey: "images/users/profile", thumb: false },
        ),
      (error) => error.httpCode === 422,
    );
  });
});

describe("SEC-01 media response headers", () => {
  function mockResponse() {
    const headers = {};
    return {
      headers,
      statusCode: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      setHeader(name, value) {
        headers[String(name).toLowerCase()] = value;
      },
      send(body) {
        this.body = body;
        return this;
      },
    };
  }

  it("forces legacy document objects to an octet-stream attachment with nosniff", async () => {
    sandbox.stub(db.Asset, "findByPk").resolves({
      id: 7,
      url: "documents/post/attachments/legacy.pdf",
      mediaType: "document",
      name: "legacy",
    });
    sandbox.stub(s3, "send").resolves({
      ContentType: "text/html",
      ContentLength: 20,
      AcceptRanges: "bytes",
      Body: {
        transformToByteArray: async () => Buffer.from("<script>x</script>"),
      },
    });
    const req = {
      params: { assetId: hashIdUtil.hashIdEncode(7) },
      query: { token: createMediaToken(7) },
      headers: {},
    };
    const res = mockResponse();
    const next = sandbox.stub();

    await mediaController.getMedia(req, res, next);

    assert.equal(next.callCount, 0);
    assert.equal(res.headers["content-type"], "application/octet-stream");
    assert.match(res.headers["content-disposition"], /^attachment;/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.match(res.headers["content-security-policy"], /default-src 'none'/);
    assert.match(res.headers["content-security-policy"], /sandbox/);
  });

  it("serves verified PDF documents as attachment with safe PDF content type", async () => {
    sandbox.stub(db.Asset, "findByPk").resolves({
      id: 8,
      url: "documents/post/attachments/report.pdf",
      mediaType: "document",
      name: "report",
    });
    sandbox.stub(s3, "send").resolves({
      ContentType: "application/pdf",
      ContentLength: 10,
      AcceptRanges: "bytes",
      Body: {
        transformToByteArray: async () => PDF_BUFFER,
      },
    });
    const req = {
      params: { assetId: hashIdUtil.hashIdEncode(8) },
      query: { token: createMediaToken(8) },
      headers: {},
    };
    const res = mockResponse();
    const next = sandbox.stub();

    await mediaController.getMedia(req, res, next);

    assert.equal(next.callCount, 0);
    assert.equal(res.headers["content-type"], "application/pdf");
    assert.match(res.headers["content-disposition"], /^attachment;/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });

  it("forces chat/dispute attachments to safe types and headers", async () => {
    sandbox.stub(s3, "send").resolves({
      ContentType: "text/html",
      ContentLength: 6,
      Body: {
        transformToByteArray: async () => Buffer.from("<html>"),
      },
    });
    const req = {
      params: {
        token: createAttachmentToken({
          key: "chat/1/upload.pdf",
          name: "upload.pdf",
          mimeType: "text/html",
          mediaType: "document",
        }),
      },
      headers: {},
    };
    const res = mockResponse();
    const next = sandbox.stub();

    await mediaController.getAttachment(req, res, next);

    assert.equal(next.callCount, 0);
    assert.equal(res.headers["content-type"], "application/octet-stream");
    assert.match(res.headers["content-disposition"], /^attachment;/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.match(res.headers["content-security-policy"], /default-src 'none'/);
  });

  it("keeps verified raster image attachments inline", async () => {
    sandbox.stub(s3, "send").resolves({
      ContentType: "image/png",
      ContentLength: 12,
      Body: {
        transformToByteArray: async () => PNG_BUFFER,
      },
    });
    const req = {
      params: {
        token: createAttachmentToken({
          key: "chat/1/photo.png",
          name: "photo.png",
          mimeType: "image/png",
          mediaType: "image",
        }),
      },
      headers: {},
    };
    const res = mockResponse();
    const next = sandbox.stub();

    await mediaController.getAttachment(req, res, next);

    assert.equal(next.callCount, 0);
    assert.equal(res.headers["content-type"], "image/png");
    assert.match(res.headers["content-disposition"], /^inline;/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });
});

describe("HARD-03 SSRF DNS pinning and streaming cap", () => {
  it("blocks private, loopback, link-local, CGNAT and mapped IPs", () => {
    for (const address of [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "::1",
      "::",
      "fe80::1",
      "fc00::1",
      "fd12:3456::1",
      "ff02::1",
      "2001:db8::1",
      "::ffff:127.0.0.1",
      "0:0:0:0:0:ffff:7f00:1",
    ]) {
      assert.equal(isBlockedIpAddress(address), true, address);
    }
    assert.equal(isBlockedIpAddress("93.184.216.34"), false);
    assert.equal(isBlockedIpAddress("2606:4700:4700::1111"), false);
  });

  it("rejects literal private URLs and non-https URLs", () => {
    for (const url of [
      "https://127.0.0.1/a.png",
      "https://169.254.169.254/latest/meta-data",
      "https://[::1]/a.png",
      "https://[::ffff:127.0.0.1]/a.png",
      "http://example.com/a.png",
      "https://user:pass@example.com/a.png",
      "https://metadata.google.internal/a.png",
    ]) {
      assert.throws(
        () => AssetService.assertSafeExternalUrl(url),
        (error) => error.httpCode === 422,
        url,
      );
    }
    assert.ok(
      AssetService.assertSafeExternalUrl("https://cdn.example.com/a.png"),
    );
  });

  it("rejects private or mixed DNS answers before any HTTP request", async () => {
    const lookup = sandbox.stub(dns.promises, "lookup");
    const request = sandbox.stub(https, "request");

    lookup.resolves([{ address: "10.0.0.8", family: 4 }]);
    await assert.rejects(
      () => AssetService.resolveSafeExternalUrl("https://rebind.example/a.png"),
      (error) => error.httpCode === 422,
    );

    lookup.resolves([
      { address: "93.184.216.34", family: 4 },
      { address: "192.168.0.10", family: 4 },
    ]);
    await assert.rejects(
      () => AssetService.resolveSafeExternalUrl("https://rebind.example/a.png"),
      (error) => error.httpCode === 422,
    );

    lookup.resolves([{ address: "::ffff:7f00:1", family: 6 }]);
    await assert.rejects(
      () => AssetService.resolveSafeExternalUrl("https://rebind.example/a.png"),
      (error) => error.httpCode === 422,
    );

    lookup.resolves([{ address: "93.184.216.34", family: 4 }]);
    const safe = await AssetService.resolveSafeExternalUrl(
      "https://cdn.example/a.png",
    );
    assert.deepEqual(safe.addresses, [{ address: "93.184.216.34", family: 4 }]);
    assert.equal(lookup.firstCall.args[1].all, true);
    assert.equal(lookup.firstCall.args[1].verbatim, true);

    lookup.resetHistory();
    lookup.resolves([{ address: "127.0.0.1", family: 4 }]);
    await assert.rejects(
      () =>
        AssetService.createAssetFromUrl({
          url: "https://rebind.example/a.png",
          ownerId: 1,
          typeKey: "userImage",
          userId: 1,
          transaction: { id: "tx" },
        }),
      (error) => error.httpCode === 422,
    );
    assert.equal(request.callCount, 0);
  });

  function stubHttpsRequest({ statusCode = 200, headers = {}, chunks = [], timeout = false, error = false }) {
    const request = new EventEmitter();
    request.end = sinon.stub();
    request.destroy = sinon.stub();
    let captured = null;
    const stub = sandbox.stub(https, "request").callsFake((url, options, callback) => {
      captured = { url, options, callback };
      setImmediate(() => {
        if (timeout) {
          request.emit("timeout");
          return;
        }
        if (error) {
          request.emit("error", new Error("socket hang up"));
          return;
        }
        const response = new EventEmitter();
        response.statusCode = statusCode;
        response.headers = headers;
        response.resume = sinon.stub();
        response.destroy = sinon.stub();
        callback(response);
        for (const chunk of chunks) response.emit("data", chunk);
        response.emit("end");
      });
      return request;
    });
    return { stub, request, getCaptured: () => captured };
  }

  it("pins the validated IP via the lookup callback and streams the body", async () => {
    const harness = stubHttpsRequest({
      statusCode: 200,
      headers: { "content-type": "image/png", "content-length": "12" },
      chunks: [PNG_BUFFER],
    });
    const url = new URL("https://cdn.example/avatar.png");
    const result = await AssetService.downloadExternalImage({
      url,
      addresses: [{ address: "93.184.216.34", family: 4 }],
      maxBytes: 1024,
    });
    assert.equal(result.contentType, "image/png");
    assert.equal(result.buffer.length, PNG_BUFFER.length);
    const captured = harness.getCaptured();
    assert.equal(captured.url.hostname, "cdn.example");
    assert.equal(captured.options.method, "GET");
    let pinned = null;
    captured.options.lookup("cdn.example", {}, (...args) => {
      pinned = args;
    });
    assert.equal(pinned[0], null);
    assert.equal(pinned[1], "93.184.216.34");
    assert.equal(pinned[2], 4);
    assert.equal(harness.stub.callCount, 1);
  });

  it("rejects redirects, non-image responses and oversized streams", async () => {
    let harness = stubHttpsRequest({
      statusCode: 302,
      headers: { location: "https://internal.example/secret" },
    });
    await assert.rejects(
      () =>
        AssetService.downloadExternalImage({
          url: new URL("https://cdn.example/a.png"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
        }),
      (error) => error.httpCode === 400,
    );

    harness.stub.restore();
    harness = stubHttpsRequest({
      statusCode: 200,
      headers: { "content-type": "text/html" },
      chunks: [Buffer.from("<html>")],
    });
    await assert.rejects(
      () =>
        AssetService.downloadExternalImage({
          url: new URL("https://cdn.example/a.png"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
        }),
      (error) => error.httpCode === 422,
    );

    harness.stub.restore();
    harness = stubHttpsRequest({
      statusCode: 200,
      headers: { "content-type": "image/png" },
      chunks: [Buffer.alloc(20, 1), Buffer.alloc(20, 2)],
    });
    await assert.rejects(
      () =>
        AssetService.downloadExternalImage({
          url: new URL("https://cdn.example/a.png"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
          maxBytes: 25,
        }),
      (error) => error.httpCode === 413,
    );

    harness.stub.restore();
    harness = stubHttpsRequest({
      statusCode: 200,
      headers: { "content-type": "image/png", "content-length": "1000" },
    });
    await assert.rejects(
      () =>
        AssetService.downloadExternalImage({
          url: new URL("https://cdn.example/a.png"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
          maxBytes: 100,
        }),
      (error) => error.httpCode === 413,
    );

    harness.stub.restore();
    stubHttpsRequest({ timeout: true });
    await assert.rejects(
      () =>
        AssetService.downloadExternalImage({
          url: new URL("https://cdn.example/a.png"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
        }),
      (error) => error.httpCode === 422,
    );
  });
});

describe("SEC-04 helper controls and HARD-01 header config", () => {
  it("rate limits repeated requests with 429 and Retry-After", async () => {
    resetRateLimitMemoryStore();
    const limiter = createRateLimitMiddleware({
      action: "unit-test",
      rules: [{ scope: "ip", limit: 2, windowMs: 60_000 }],
      forceMemory: true,
    });
    const headers = {};
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        headers[name] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    const req = { ip: "203.0.113.5", headers: {} };
    let calls = 0;
    for (let i = 0; i < 3; i += 1) {
      res.statusCode = 200;
      await limiter(req, res, () => {
        calls += 1;
      });
    }
    assert.equal(calls, 2);
    assert.equal(res.statusCode, 429);
    assert.ok(Number(headers["Retry-After"]) >= 1);
    resetRateLimitMemoryStore();
  });

  it("builds strict production CSP headers without breaking third parties", () => {
    const prod = buildHelmetOptions("production");
    const scriptSrc = prod.contentSecurityPolicy.directives.scriptSrc;
    assert.ok(!scriptSrc.includes("'unsafe-inline'"));
    assert.ok(!scriptSrc.includes("'unsafe-eval'"));
    assert.ok(scriptSrc.includes("https://js.stripe.com"));
    assert.ok(scriptSrc.includes("https://accounts.google.com"));
    // nginx owns HSTS in staging/production; Helmet must not emit a duplicate.
    assert.equal(prod.strictTransportSecurity, false);
    assert.deepEqual(
      prod.contentSecurityPolicy.directives["upgrade-insecure-requests"],
      [],
    );
    assert.equal(prod.crossOriginResourcePolicy.policy, "same-origin");
    assert.match(prod.crossOriginOpenerPolicy.policy, /same-origin/);

    const staging = buildHelmetOptions("staging");
    assert.deepEqual(
      staging.contentSecurityPolicy.directives["upgrade-insecure-requests"],
      [],
    );

    const testEnv = buildHelmetOptions("test");
    assert.equal(testEnv.strictTransportSecurity, false);
    assert.equal(
      testEnv.contentSecurityPolicy.directives["upgrade-insecure-requests"],
      null,
    );
  });
});
