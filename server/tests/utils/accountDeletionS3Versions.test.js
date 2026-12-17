import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import sinon from "sinon";
import {
  s3,
  S3_BUCKET_NAME,
  deleteFromS3WithVersions,
} from "../../src/configs/s3Configs.js";

afterEach(() => {
  sinon.restore();
});

const commandName = (command) => command?.constructor?.name || "";

describe("deleteFromS3WithVersions", () => {
  it("removes every object version and delete marker for the key", async () => {
    const calls = [];
    sinon.stub(s3, "send").callsFake(async (command) => {
      calls.push(command);
      if (commandName(command) === "ListObjectVersionsCommand") {
        return {
          IsTruncated: false,
          Versions: [
            { Key: "verification/doc.pdf", VersionId: "v1" },
            { Key: "verification/doc.pdf", VersionId: "v2" },
            { Key: "verification/doc.pdf.other", VersionId: "v9" },
          ],
          DeleteMarkers: [
            { Key: "verification/doc.pdf", VersionId: "m3" },
          ],
        };
      }
      if (commandName(command) === "DeleteObjectsCommand") {
        return { Errors: [] };
      }
      return {};
    });

    const result = await deleteFromS3WithVersions("verification/doc.pdf");

    assert.equal(result.key, "verification/doc.pdf");
    assert.equal(result.deleted, 3);
    assert.equal(calls.length, 2);
    assert.equal(commandName(calls[0]), "ListObjectVersionsCommand");
    assert.equal(calls[0].input.Bucket, S3_BUCKET_NAME);
    assert.equal(calls[0].input.Prefix, "verification/doc.pdf");
    assert.equal(commandName(calls[1]), "DeleteObjectsCommand");
    assert.deepEqual(
      calls[1].input.Delete.Objects.map((item) => item.VersionId).sort(),
      ["m3", "v1", "v2"],
    );
    assert.ok(
      calls[1].input.Delete.Objects.every(
        (item) => item.Key === "verification/doc.pdf",
      ),
    );
  });

  it("falls back to a plain delete for an unversioned object", async () => {
    const calls = [];
    sinon.stub(s3, "send").callsFake(async (command) => {
      calls.push(command);
      if (commandName(command) === "ListObjectVersionsCommand") {
        return {
          IsTruncated: false,
          Versions: [{ Key: "images/a.webp", VersionId: "null" }],
        };
      }
      return {};
    });

    const result = await deleteFromS3WithVersions("images/a.webp");

    assert.equal(result.deleted, 1);
    assert.deepEqual(
      calls.map((command) => commandName(command)),
      ["ListObjectVersionsCommand", "DeleteObjectCommand"],
    );
    assert.equal(calls[1].input.Key, "images/a.webp");
  });

  it("deletes a missing object idempotently when no versions exist", async () => {
    const calls = [];
    sinon.stub(s3, "send").callsFake(async (command) => {
      calls.push(command);
      if (commandName(command) === "ListObjectVersionsCommand") {
        return { IsTruncated: false, Versions: [], DeleteMarkers: [] };
      }
      return {};
    });

    const result = await deleteFromS3WithVersions("chat/missing.webp");
    assert.equal(result.deleted, 1);
    assert.deepEqual(
      calls.map((command) => commandName(command)),
      ["ListObjectVersionsCommand", "DeleteObjectCommand"],
    );
  });

  it("normalises media URLs back to the S3 object key before listing", async () => {
    const calls = [];
    sinon.stub(s3, "send").callsFake(async (command) => {
      calls.push(command);
      if (commandName(command) === "ListObjectVersionsCommand") {
        return { IsTruncated: false, Versions: [] };
      }
      return {};
    });

    await deleteFromS3WithVersions(
      `https://example.test/${S3_BUCKET_NAME}/chat/thread/file.pdf`,
    );
    assert.equal(calls[0].input.Prefix, "chat/thread/file.pdf");
  });

  it("throws when the batch delete reports per-object errors", async () => {
    sinon.stub(s3, "send").callsFake(async (command) => {
      if (commandName(command) === "ListObjectVersionsCommand") {
        return {
          IsTruncated: false,
          Versions: [
            { Key: "chat/a.pdf", VersionId: "v1" },
            { Key: "chat/a.pdf", VersionId: "v2" },
          ],
        };
      }
      return { Errors: [{ Key: "chat/a.pdf", Code: "AccessDenied" }] };
    });

    await assert.rejects(
      () => deleteFromS3WithVersions("chat/a.pdf"),
      /Failed to delete 1 S3 object version/,
    );
  });
});
