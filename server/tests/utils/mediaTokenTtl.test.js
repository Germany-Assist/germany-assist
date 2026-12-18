import { describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import {
  createMediaToken,
  createAttachmentToken,
} from "../../src/utils/mediaToken.util.js";
import { ACCESS_TOKEN_SECRET } from "../../src/configs/serverConfig.js";

const DAY_SECONDS = 24 * 60 * 60;

function ttlSeconds(token) {
  const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
  return payload.exp - payload.iat;
}

describe("media token TTL", () => {
  test("media tokens live 24h so session-cached image URLs do not break", () => {
    // Clients keep /api/media URLs for the whole session; a 1h token broke
    // pictures and attachments mid-session.
    assert.equal(ttlSeconds(createMediaToken(42)), DAY_SECONDS);
  });

  test("attachment tokens live 24h for the same reason", () => {
    const token = createAttachmentToken({
      key: "chat/conversation/file.pdf",
      name: "file.pdf",
      mimeType: "application/pdf",
      mediaType: "document",
    });
    assert.equal(ttlSeconds(token), DAY_SECONDS);
  });
});
