import test, { describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import sinon from "sinon";

import AssetRepository from "../../src/modules/assets/assets.repository.js";
import s3Utils from "../../src/configs/s3Configs.js";
import db from "../../src/database/index.js";

const sandbox = sinon.createSandbox();

afterEach(() => {
  sandbox.restore();
});

describe("profile image asset handling", () => {
  test("findProfileImageId scopes the lookup to the signed-in user", async () => {
    const findOne = sandbox.stub(db.User, "findOne").resolves({
      get: () => ({ profilePicture: [{ id: 11 }, { id: 12 }] }),
    });
    const transaction = { id: "tx" };

    const ids = await AssetRepository.findProfileImageId(42, transaction);

    assert.deepEqual(ids, [11, 12]);
    const query = findOne.firstCall.args[0];
    assert.deepEqual(query.where, { id: 42 });
    assert.equal(query.transaction, transaction);
  });

  test("findProfileImageId returns an empty list when the user has no image", async () => {
    sandbox.stub(db.User, "findOne").resolves({
      get: () => ({ profilePicture: [] }),
    });

    assert.deepEqual(await AssetRepository.findProfileImageId(42), []);
  });

  test("countUserAssets ignores replaced (unconfirmed) assets", async () => {
    const count = sandbox.stub(db.Asset, "count").resolves(1);

    await AssetRepository.countUserAssets(7, "userImage", { id: "tx" });

    assert.deepEqual(count.firstCall.args[0].where, {
      key: "userImage",
      confirmed: true,
    });
  });

  test("generateSignedUrls never serialises the file buffer", async () => {
    sandbox.stub(s3Utils, "generateDownloadUrl").resolves("https://signed");

    const [item] = await AssetRepository.generateSignedUrls([
      {
        key: "images/users/profile/a.webp",
        buffer: Buffer.from("binary"),
        type: "userImage",
        thumb: false,
      },
    ]);

    assert.equal(item.url, "https://signed");
    assert.equal(item.key, "images/users/profile/a.webp");
    assert.equal("buffer" in item, false);
  });
});
