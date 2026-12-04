import test from "node:test";
import assert from "node:assert";
import {
  cleanFileName,
  mediaTypeFor,
  validateAttachments,
  MAX_ATTACHMENT_BYTES,
} from "../../src/utils/attachment.util.js";

test.describe("attachment.util", () => {
  test("detects media types from mime type and extension", () => {
    assert.equal(mediaTypeFor("image/png", "photo.png"), "image");
    assert.equal(mediaTypeFor("video/mp4", "clip.mp4"), "video");
    assert.equal(mediaTypeFor("audio/ogg", "note.ogg"), "audio");
    assert.equal(mediaTypeFor("", "report.pdf"), "document");
    assert.equal(mediaTypeFor("application/pdf", "report.pdf"), "document");
  });

  test("sanitises file names", () => {
    assert.equal(cleanFileName("  proof / photo.png  "), "proof photo.png");
    assert.equal(cleanFileName(""), "attachment");
    assert.equal(cleanFileName("/".repeat(3)), "attachment");
  });

  test("accepts a valid attachment list", () => {
    assert.doesNotThrow(() =>
      validateAttachments([
        { originalname: "proof.png", buffer: Buffer.from("x") },
      ]),
    );
  });

  test("rejects too many attachments", () => {
    const files = Array.from({ length: 6 }, (_, index) => ({
      originalname: `file-${index}.png`,
      buffer: Buffer.from("x"),
    }));
    assert.throws(
      () => validateAttachments(files),
      /at most 5 files/,
    );
  });

  test("rejects empty and oversized attachments", () => {
    assert.throws(
      () => validateAttachments([{ originalname: "empty.png", buffer: Buffer.alloc(0) }]),
      /empty/,
    );
    assert.throws(
      () =>
        validateAttachments([
          {
            originalname: "large.png",
            buffer: Buffer.alloc(MAX_ATTACHMENT_BYTES + 1),
          },
        ]),
      /10 MB or smaller/,
    );
  });

  test("rejects executable extensions", () => {
    assert.throws(
      () => validateAttachments([{ originalname: "virus.exe", buffer: Buffer.from("x") }]),
      /not allowed/,
    );
  });
});
