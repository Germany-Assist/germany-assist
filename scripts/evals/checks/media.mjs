import assert from "node:assert/strict";
import { importRepoModule, readText } from "../lib/checkUtils.mjs";

/**
 * Display pictures (profile photos, provider/service gallery images, event
 * thumbnails) must be served through the stable same-origin /media proxy.
 * Presigned S3 URLs expire after SIGN_URL_EXPIRATION (default 600s) while
 * clients keep the URLs they received for the whole session, and stripping
 * the signature query leaves a plain S3 URL that the private bucket answers
 * with 403 — both produced broken images after upload. Private media
 * (chat/dispute attachments, verification documents, recordings, videos)
 * must keep token-gated or signed URLs.
 */
export const mediaChecks = {
  async "stable-display-image-urls"(repoRoot) {
    // Pin a deterministic storage configuration before importing s3Configs,
    // which reads its configuration from process.env at import time.
    process.env.S3_BUCKET_NAME = "eval-media-bucket";
    process.env.APP_DOMAIN = "https://app.example.com";
    process.env.AWS_REGION = "eu-central-1";
    process.env.S3_ENDPOINT = "";
    process.env.S3_EXTERNAL_ENDPOINT = "";
    process.env.S3_LEGACY_BUCKET_NAMES = "eval-legacy-bucket";

    const {
      stableDisplayImageUrl,
      PUBLIC_MEDIA_PREFIXES,
      publicMediaUrl,
    } = await importRepoModule(repoRoot, "server/src/configs/s3Configs.js");

    assert.equal(typeof stableDisplayImageUrl, "function");
    assert.ok(Array.isArray(PUBLIC_MEDIA_PREFIXES));

    const stableBase = "https://app.example.com/media/eval-media-bucket";

    // Bare keys under the public display-picture prefixes resolve to the
    // stable /media URL.
    assert.equal(
      stableDisplayImageUrl("images/users/profile/abc.webp"),
      `${stableBase}/images/users/profile/abc.webp`,
    );

    // A stripped presigned URL (the shape older code stored in
    // service_providers.image) is healed instead of served as a 403.
    assert.equal(
      stableDisplayImageUrl(
        "https://eval-media-bucket.s3.eu-central-1.amazonaws.com/images/users/profile/abc.webp",
      ),
      `${stableBase}/images/users/profile/abc.webp`,
    );

    // A full presigned URL loses its expiring signature query.
    assert.equal(
      stableDisplayImageUrl(
        "https://eval-media-bucket.s3.eu-central-1.amazonaws.com/images/services/profile/gallery/x.webp?X-Amz-Expires=600&X-Amz-Signature=abc",
      ),
      `${stableBase}/images/services/profile/gallery/x.webp`,
    );

    // External image hosts and existing /media paths pass through unchanged.
    const external = "https://picsum.photos/seed/abc/400/400";
    assert.equal(stableDisplayImageUrl(external), external);
    const mediaPath = "/media/eval-media-bucket/images/users/profile/a.webp";
    assert.equal(stableDisplayImageUrl(mediaPath), mediaPath);

    // Private media must NOT get a public URL: callers keep token-gated or
    // signed endpoints for these.
    for (const privateKey of [
      "verification/documents/id.pdf",
      "images/post/attachments/cohort.webp",
      "images/comments/attachments/reply.webp",
      "videos/services/profile/gallery/clip.mp4",
      "chat/conversation/file.pdf",
      "disputes/case/evidence.png",
    ]) {
      assert.equal(
        stableDisplayImageUrl(privateKey),
        null,
        `private key ${privateKey} must not get a public /media URL`,
      );
    }
    assert.equal(stableDisplayImageUrl(null), null);
    assert.equal(stableDisplayImageUrl(""), null);

    // The public prefixes cover every display-picture upload basekey seeded
    // in assetTypes_seed.js and nothing private.
    for (const prefix of [
      "images/users/profile",
      "images/serviceProviders/profile",
      "images/services/profile",
      "images/events",
    ]) {
      assert.ok(
        PUBLIC_MEDIA_PREFIXES.some((p) => `${prefix}/`.startsWith(p)),
        `display-picture prefix ${prefix} must be publicly servable`,
      );
    }

    // Source contract: every serializer that emits display-picture URLs uses
    // the stable resolver, so a future refactor cannot silently reintroduce
    // expiring presigned URLs on these surfaces.
    const serializers = [
      "server/src/modules/user/user.mapper.js",
      "server/src/modules/service/service.mappers.js",
      "server/src/modules/chat/chat.services.js",
      "server/src/modules/employer/employer.services.js",
      "server/src/modules/serviceProvider/serviceProvider.services.js",
      "server/src/modules/serviceProvider/serviceProvider.controller.js",
      "server/src/modules/order/order.mapper.js",
      "server/src/modules/events/event.services.js",
      "server/src/modules/timeline/timeline.mappers.js",
      "server/src/modules/providerTeam/team.services.js",
      "server/src/app.js",
    ];
    for (const file of serializers) {
      const source = readText(repoRoot, file);
      assert.ok(
        source.includes("stableDisplayImageUrl"),
        `${file} must resolve display pictures through stableDisplayImageUrl`,
      );
    }

    // The known broken patterns must not come back: storing a presigned URL
    // with its signature query stripped, or shipping a raw asset key.
    const providerServices = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.services.js",
    );
    const providerController = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.controller.js",
    );
    // The provider photo write path must store the resolver output...
    assert.ok(
      /updateData\.image\s*=\s*stableDisplayImageUrl\(uploaded\.url\)/.test(
        providerServices,
      ),
      "serviceProvider.services.js must store stableDisplayImageUrl(uploaded.url) on photo upload",
    );
    // ...and no signature-query stripping may survive in either provider
    // module: a stripped presigned URL is answered 403 by the private bucket
    // forever, which is the exact production bug this contract guards.
    for (const [file, source] of [
      ["server/src/modules/serviceProvider/serviceProvider.services.js", providerServices],
      ["server/src/modules/serviceProvider/serviceProvider.controller.js", providerController],
    ]) {
      assert.ok(
        !source.includes('split("?")') && !source.includes("split('?')"),
        `${file} must not strip the signature query from a stored URL`,
      );
    }
    assert.ok(
      !providerController.includes("image: i.assets?.[0]?.url"),
      "serviceProvider.controller.js must not ship raw asset keys as image URLs",
    );

    // publicMediaUrl stays the absolute-URL builder the resolver delegates to.
    assert.equal(
      stableDisplayImageUrl("images/events/evt.webp"),
      publicMediaUrl("images/events/evt.webp"),
    );
  },
};
