import { describe, test } from "node:test";
import assert from "node:assert/strict";

// s3Configs reads its configuration from process.env at import time, so pin a
// deterministic environment before importing it. Each test file runs in its
// own process (see tests/index.js), so this cannot leak into other tests.
process.env.S3_BUCKET_NAME = "test-media-bucket";
process.env.APP_DOMAIN = "https://app.example.com";
process.env.AWS_REGION = "eu-central-1";
process.env.S3_ENDPOINT = "";
process.env.S3_EXTERNAL_ENDPOINT = "";
process.env.S3_LEGACY_BUCKET_NAMES = "legacy-media-bucket";

const { stableDisplayImageUrl, PUBLIC_MEDIA_PREFIXES, publicMediaUrl } =
  await import("../../src/configs/s3Configs.js");

const STABLE_BASE = "https://app.example.com/media/test-media-bucket";

describe("stableDisplayImageUrl", () => {
  test("public image prefixes cover every display-picture upload basekey", () => {
    // These are the basekeys seeded in assetTypes_seed.js for profile photos,
    // provider galleries, service galleries and event thumbnails.
    for (const prefix of [
      "images/users/profile",
      "images/serviceProviders/profile",
      "images/services/profile",
      "images/events",
    ]) {
      assert.ok(
        PUBLIC_MEDIA_PREFIXES.some((p) => `${prefix}/`.startsWith(p)),
        `expected ${prefix} to be served by the public /media proxy`,
      );
    }
    // Private media must stay behind token-gated endpoints.
    for (const prefix of [
      "images/post/attachments",
      "images/comments/attachments",
      "verification/documents",
      "documents/provider-type-requests",
      "chat",
      "disputes",
    ]) {
      assert.ok(
        !PUBLIC_MEDIA_PREFIXES.some((p) => `${prefix}/`.startsWith(p)),
        `expected ${prefix} to stay private`,
      );
    }
  });

  test("turns a bare S3 key into the stable /media URL", () => {
    assert.equal(
      stableDisplayImageUrl("images/users/profile/abc-123.webp"),
      `${STABLE_BASE}/images/users/profile/abc-123.webp`,
    );
  });

  test("heals a stripped presigned S3 URL (the production broken-photo bug)", () => {
    // updateServiceProviderWithImage used to store the presigned URL with the
    // signature query removed; the private bucket answers 403 for it forever.
    assert.equal(
      stableDisplayImageUrl(
        "https://test-media-bucket.s3.eu-central-1.amazonaws.com/images/users/profile/abc-123.webp",
      ),
      `${STABLE_BASE}/images/users/profile/abc-123.webp`,
    );
  });

  test("heals a full presigned S3 URL by dropping the expiring signature", () => {
    assert.equal(
      stableDisplayImageUrl(
        "https://test-media-bucket.s3.eu-central-1.amazonaws.com/images/services/profile/gallery/xyz.webp?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=600&X-Amz-Signature=abc",
      ),
      `${STABLE_BASE}/images/services/profile/gallery/xyz.webp`,
    );
  });

  test("heals path-style URLs that carry the bucket name", () => {
    assert.equal(
      stableDisplayImageUrl(
        "https://s3.eu-central-1.amazonaws.com/test-media-bucket/images/serviceProviders/profile/p.webp",
      ),
      `${STABLE_BASE}/images/serviceProviders/profile/p.webp`,
    );
  });

  test("heals objects that live under a legacy bucket name", () => {
    assert.equal(
      stableDisplayImageUrl(
        "https://legacy-media-bucket.s3.eu-central-1.amazonaws.com/images/users/profile/old.webp",
      ),
      `${STABLE_BASE}/images/users/profile/old.webp`,
    );
  });

  test("keeps external image URLs untouched", () => {
    const external = "https://picsum.photos/seed/abc/400/400";
    assert.equal(stableDisplayImageUrl(external), external);
    const google = "https://lh3.googleusercontent.com/a-/photo.jpg";
    assert.equal(stableDisplayImageUrl(google), google);
  });

  test("keeps existing /media paths untouched", () => {
    const path = "/media/test-media-bucket/images/users/profile/abc.webp";
    assert.equal(stableDisplayImageUrl(path), path);
  });

  test("returns null for private media so callers keep token-gated URLs", () => {
    assert.equal(
      stableDisplayImageUrl("verification/documents/id.pdf"),
      null,
    );
    assert.equal(
      stableDisplayImageUrl("images/post/attachments/cohort.webp"),
      null,
    );
    assert.equal(
      stableDisplayImageUrl("videos/services/profile/gallery/clip.mp4"),
      null,
    );
    assert.equal(
      stableDisplayImageUrl(
        "https://test-media-bucket.s3.eu-central-1.amazonaws.com/chat/msg/file.pdf",
      ),
      null,
    );
  });

  test("returns null for empty input", () => {
    assert.equal(stableDisplayImageUrl(null), null);
    assert.equal(stableDisplayImageUrl(undefined), null);
    assert.equal(stableDisplayImageUrl(""), null);
    assert.equal(stableDisplayImageUrl("   "), null);
  });

  test("publicMediaUrl agrees with the resolver output shape", () => {
    assert.equal(
      stableDisplayImageUrl("images/events/evt.webp"),
      publicMediaUrl("images/events/evt.webp"),
    );
  });
});
