import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../",
);

describe("privacy defaults / self-hosted assets", () => {
  it("support report recipients default to [] and read SUPPORT_REPORT_EMAILS", async () => {
    const original = process.env.SUPPORT_REPORT_EMAILS;
    try {
      delete process.env.SUPPORT_REPORT_EMAILS;
      const emptyModule = await import(
        "../../src/configs/support.config.js?case=empty"
      );
      assert.deepEqual(emptyModule.SUPPORT_REPORT_RECIPIENTS, []);

      process.env.SUPPORT_REPORT_EMAILS = " ops@example.com , ,admin@example.com ";
      const configuredModule = await import(
        "../../src/configs/support.config.js?case=configured"
      );
      assert.deepEqual(configuredModule.SUPPORT_REPORT_RECIPIENTS, [
        "ops@example.com",
        "admin@example.com",
      ]);
    } finally {
      if (original === undefined) delete process.env.SUPPORT_REPORT_EMAILS;
      else process.env.SUPPORT_REPORT_EMAILS = original;
    }
  });

  it("analytics daily recipients default to [] and read ANALYTICS_DIGEST_RECIPIENTS", async () => {
    const analyticsCronModule = await import(
      "../../src/cron/analytics.cron.js"
    );
    const { getConfiguredDailyRecipients } = analyticsCronModule;
    analyticsCronModule.default.stop();
    const original = process.env.ANALYTICS_DIGEST_RECIPIENTS;
    try {
      delete process.env.ANALYTICS_DIGEST_RECIPIENTS;
      assert.deepEqual(getConfiguredDailyRecipients(), []);

      process.env.ANALYTICS_DIGEST_RECIPIENTS =
        " Digest@Example.com, ops@example.com, not-an-email ";
      assert.deepEqual(getConfiguredDailyRecipients(), [
        "digest@example.com",
        "ops@example.com",
      ]);
    } finally {
      if (original === undefined) delete process.env.ANALYTICS_DIGEST_RECIPIENTS;
      else process.env.ANALYTICS_DIGEST_RECIPIENTS = original;
    }
  });

  it("serves fonts locally with swap and no Google Fonts or GSI script in index.html", () => {
    const fontsCss = fs.readFileSync(
      path.join(repoRoot, "client/src/fonts.css"),
      "utf8",
    );
    assert.ok(fontsCss.includes("font-display: swap"));
    assert.ok(!/https?:\/\//.test(fontsCss), "fonts.css must not use remote URLs");

    const fontUrls = [...fontsCss.matchAll(/url\("([^"]+)"\)/g)].map(
      (match) => match[1],
    );
    assert.ok(fontUrls.length > 0);
    for (const url of fontUrls) {
      assert.match(url, /^\/fonts\//);
      const filePath = path.join(repoRoot, "client/public", url);
      assert.ok(fs.existsSync(filePath), `missing font file ${url}`);
      assert.ok(fs.statSync(filePath).size > 0, `empty font file ${url}`);
    }

    const indexHtml = fs.readFileSync(
      path.join(repoRoot, "client/index.html"),
      "utf8",
    );
    assert.ok(!indexHtml.includes("fonts.googleapis.com"));
    assert.ok(!indexHtml.includes("fonts.gstatic.com"));
    assert.ok(!indexHtml.includes("accounts.google.com/gsi/client"));

    const serviceProfile = fs.readFileSync(
      path.join(
        repoRoot,
        "client/src/features/service/serviceProfile/ServiceProfileAdmin.jsx",
      ),
      "utf8",
    );
    assert.ok(!serviceProfile.includes("via.placeholder.com"));
  });
});
