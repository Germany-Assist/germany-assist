import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  assertFilesExist,
  importRepoModule,
  readText,
  runNode,
} from "../lib/checkUtils.mjs";

export const securityChecks = {
  async "secret-scan-clean"(repoRoot) {
    assertFilesExist(
      repoRoot,
      ["scripts/security/secret-scan.mjs"],
      "secret scan script",
    );
    const result = runNode(repoRoot, "scripts/security/secret-scan.mjs");
    assert.equal(
      result.status,
      0,
      `secret scan failed:\n${result.stderr || result.stdout}`.trim(),
    );
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /node scripts\/security\/secret-scan\.mjs/);
    const hook = readText(repoRoot, ".githooks/pre-push");
    assert.match(hook, /scripts\/security\/secret-scan\.mjs/);
  },

  async "log-redaction"(repoRoot) {
    const { sanitizeText, redactRequestUrl, scrubSensitiveData, sanitizeErrorMessage, pickSafeMetadata } =
      await importRepoModule(repoRoot, "server/src/utils/logSanitizer.js");

    const bearer = ["Bearer", "s".repeat(24)].join(" ");
    const jwt = [
      `eyJ${"a".repeat(10)}`,
      "b".repeat(12),
      "c".repeat(12),
    ].join(".");
    const passwordValue = "hunter2secret";
    const tokenValue = "t".repeat(14);
    const sanitized = sanitizeText(
      `Authorization: ${bearer} password=${passwordValue} token=${tokenValue}`,
    );
    assert.ok(!sanitized.includes("s".repeat(24)), "bearer token leaked");
    assert.ok(!sanitized.includes(passwordValue), "password leaked");
    assert.ok(!sanitized.includes(tokenValue), "token leaked");
    assert.match(sanitized, /\[redacted\]/);
    const jwtSanitized = sanitizeText(`token ${jwt}`);
    assert.ok(!jwtSanitized.includes(jwt), "JWT leaked");

    assert.equal(
      redactRequestUrl("/api/media/attachment/secret-token?token=abc#frag"),
      "/api/media/attachment/[redacted]",
    );
    assert.equal(
      redactRequestUrl("/api/team/join/invite-token?x=1"),
      "/api/team/join/[redacted]",
    );

    const scrubbed = scrubSensitiveData({
      password: passwordValue,
      authorization: bearer,
      token: tokenValue,
      ok: "keep",
      nested: { apiKey: "secret-key-value", value: 1 },
    });
    assert.equal(scrubbed.password, "[redacted]");
    assert.equal(scrubbed.authorization, "[redacted]");
    assert.equal(scrubbed.token, "[redacted]");
    assert.equal(scrubbed.ok, "keep");
    assert.equal(scrubbed.nested.apiKey, "[redacted]");
    assert.ok(!JSON.stringify(scrubbed).includes(passwordValue));

    const error = sanitizeErrorMessage(
      JSON.stringify([
        { value: "sensitive-input", path: "password", msg: "Invalid" },
      ]),
    );
    assert.ok(!error.includes("sensitive-input"), "validation value leaked");

    const metadata = pickSafeMetadata({
      requestId: "req-1",
      email: "person@example.test",
      arbitrary: "drop",
      errorName: "TypeError",
    });
    assert.deepEqual(metadata, {
      requestId: "req-1",
      errorName: "TypeError",
    });

    const sentryUtil = readText(repoRoot, "server/src/utils/sentry.util.js");
    assert.match(sentryUtil, /scrubSentryEvent|scrubSensitiveData/);
  },

  async "safe-redirects"(repoRoot) {
    const { safeInternalPath, safeReturnTo } = await importRepoModule(
      repoRoot,
      "client/src/utils/safeUrl.js",
    );
    const options = { origin: "https://app.example" };
    assert.equal(
      safeInternalPath("/dashboard/orders?filter=open#top", options),
      "/dashboard/orders?filter=open#top",
    );
    for (const bad of [
      "//evil.example/path",
      "https://evil.example/path",
      "/\\evil.example",
      "/dashboard\nX-Injected: 1",
      "javascript:alert(1)",
      "",
    ]) {
      assert.equal(
        safeInternalPath(bad, options),
        null,
        `unsafe path accepted: ${JSON.stringify(bad)}`,
      );
    }
    assert.equal(safeReturnTo("/dashboard/orders", options), "/dashboard/orders");
    for (const loop of ["/signin", "/signup", "/forgot-password", "/logout"]) {
      assert.equal(
        safeReturnTo(loop, options),
        null,
        `auth loop redirect accepted: ${loop}`,
      );
    }
    assertFilesExist(
      repoRoot,
      ["client/tests/safeUrl.test.js"],
      "safe redirect unit tests",
    );
  },

  async "security-headers"(repoRoot) {
    const { buildHelmetOptions, COOP_POLICY } = await importRepoModule(
      repoRoot,
      "server/src/configs/securityHeaders.js",
    );
    const production = buildHelmetOptions("production");
    const staging = buildHelmetOptions("staging");
    const test = buildHelmetOptions("test");
    const csp = production.contentSecurityPolicy.directives;
    assert.ok(
      !csp.scriptSrc.includes("'unsafe-inline'") &&
        !csp.scriptSrc.includes("'unsafe-eval'"),
      "script-src must not allow unsafe-inline/unsafe-eval",
    );
    assert.deepEqual(csp.objectSrc, ["'none'"]);
    assert.deepEqual(csp.frameAncestors, ["'self'"]);
    assert.deepEqual(csp.baseUri, ["'self'"]);
    assert.deepEqual(csp.formAction, ["'self'"]);
    assert.equal(production.crossOriginOpenerPolicy.policy, "same-origin-allow-popups");
    assert.equal(COOP_POLICY, "same-origin-allow-popups");
    assert.equal(production.crossOriginResourcePolicy.policy, "same-origin");
    assert.equal(production.strictTransportSecurity, false);
    assert.deepEqual(csp["upgrade-insecure-requests"], []);
    assert.deepEqual(
      staging.contentSecurityPolicy.directives["upgrade-insecure-requests"],
      [],
    );
    assert.notDeepEqual(
      test.contentSecurityPolicy.directives["upgrade-insecure-requests"],
      [],
    );
    const deploymentDocs = readText(repoRoot, "docs/deployment.md");
    assert.match(deploymentDocs, /HSTS/i);
    assert.match(deploymentDocs, /nginx/i);
  },

  async "upload-validation"(repoRoot) {
    const uploads = await importRepoModule(
      repoRoot,
      "server/src/utils/uploadValidation.util.js",
    );
    const pdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "utf8");
    assert.equal(uploads.detectUploadFormat(pdf), "pdf");
    const resolvedPdf = uploads.resolveUploadedFile(
      {
        buffer: pdf,
        originalname: "invoice.pdf",
        mimetype: "application/pdf",
      },
      "document",
    );
    assert.equal(resolvedPdf.contentType, "application/pdf");
    assert.equal(resolvedPdf.extension, ".pdf");

    assert.throws(
      () =>
        uploads.resolveUploadedFile(
          {
            buffer: Buffer.from("<html><script>alert(1)</script></html>"),
            originalname: "invoice.pdf",
            mimetype: "application/pdf",
          },
          "document",
        ),
      /Only PDF, JPG and PNG documents are allowed/,
    );

    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("rest-of-png"),
    ]);
    assert.equal(uploads.detectUploadFormat(png), "png");
    assert.equal(
      uploads.resolveUploadedFile(
        { buffer: png, originalname: "photo.png", mimetype: "image/png" },
        "document",
      ).extension,
      ".png",
    );
    assert.throws(
      () =>
        uploads.resolveUploadedFile(
          { buffer: png, originalname: "photo.svg", mimetype: "image/svg+xml" },
          "document",
        ),
      /extension does not match/i,
    );
    assert.throws(
      () =>
        uploads.resolveUploadedFile(
          { buffer: png, originalname: "photo.png", mimetype: "image/png" },
          "video",
        ),
      /Only MP4 and WebM videos are allowed/,
    );
    assert.equal(uploads.detectUploadFormat(Buffer.from("not a file")), null);
    assert.equal(
      uploads.detectUploadMediaKind({
        buffer: png,
        originalname: "timeline.png",
        mimetype: "image/png",
      }),
      "image",
    );

    const mp4 = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x18]),
      Buffer.from("ftypisom"),
      Buffer.from("rest"),
    ]);
    assert.equal(uploads.detectUploadFormat(mp4), "mp4");
    const mov = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x18]),
      Buffer.from("ftypqt  "),
      Buffer.from("rest"),
    ]);
    assert.equal(uploads.detectUploadFormat(mov), null);

    const multer = readText(repoRoot, "server/src/configs/multer.config.js");
    assert.match(multer, /const MB = 1024 \* 1024/);
    assert.match(multer, /maxFileSize: 5 \* MB/);
    assert.match(multer, /Each document must be 5 MB or smaller/);
  },

  async "contact-masking"(repoRoot) {
    const { maskContactInfo } = await importRepoModule(
      repoRoot,
      "server/src/utils/contactMask.util.js",
    );
    const cases = [
      ["Mail me at seller@example.com please", "[email hidden]"],
      ["Write foo (at) bar (dot) com", "[email hidden]"],
      ["Visit https://example.com/foo", "[link removed]"],
      ["Ping @myhandle here", "[handle hidden]"],
      ["Call +49 30 12345678 now", "[phone hidden]"],
    ];
    for (const [input, expected] of cases) {
      const result = maskContactInfo(input);
      assert.equal(result.masked, true, `not masked: ${input}`);
      assert.ok(
        result.text.includes(expected),
        `expected ${expected} for ${input}, got ${result.text}`,
      );
      assert.ok(!result.text.includes("example.com"));
      assert.ok(!result.text.includes("@myhandle"));
    }
    const untouched = maskContactInfo("Price 1.200,00 € on 2026-12-09");
    assert.equal(untouched.masked, false);
    assert.equal(untouched.text, "Price 1.200,00 € on 2026-12-09");
  },

  async "versioned-migrations"(repoRoot) {
    const startup = readText(repoRoot, "server/src/bootstrap/startup.js");
    assert.match(startup, /export function shouldAlterSchema/);
    assert.match(
      startup,
      /if \(nodeEnv !== "dev" && nodeEnv !== "test"\) return false;/,
    );
    assert.match(startup, /DB_SYNC_ALTER/);
    const syncMatch = /\n\s*await sequelize\.sync\(\{ alter: true \}\);/.exec(startup);
    assert.ok(syncMatch, "expected dev/test sync override");
    const beforeSync = startup.slice(
      Math.max(0, syncMatch.index - 520),
      syncMatch.index,
    );
    assert.ok(
      /if \(shouldAlterSchema\(\)\)\s*\{/.test(beforeSync),
      "sync({ alter }) must be guarded by shouldAlterSchema()",
    );

    const migrate = readText(
      repoRoot,
      "server/src/database/migrations/migrate.js",
    );
    assert.match(migrate, /schema_migrations/);
    assert.match(migrate, /VERSIONS_DIR/);
    const versionsDir = path.join(
      repoRoot,
      "server/src/database/migrations/versions",
    );
    const versions = fs
      .readdirSync(versionsDir)
      .filter((name) => name.endsWith(".js"));
    assert.ok(versions.length >= 12, "expected at least 12 versioned migrations");
    for (const name of versions) {
      assert.match(name, /^\d{4}_.+\.js$/, `bad migration filename: ${name}`);
    }
    for (const composeFile of [
      "docker-compose.staging.yml",
      "docker-compose.prod.yml",
    ]) {
      const compose = readText(repoRoot, composeFile);
      assert.match(compose, /migrations\/migrate\.js/);
      assert.ok(
        !/sequelize\.sync/.test(compose),
        `${composeFile} must not run sequelize.sync`,
      );
    }
  },

  async "migration-immutability"(repoRoot) {
    const manifestRel =
      "server/src/database/migrations/versions.checksums.json";
    const versionsRel = "server/src/database/migrations/versions";
    const repairRel =
      "server/src/database/migrations/versions/0017_service_provider_anonymization_flag.js";
    assertFilesExist(
      repoRoot,
      [
        manifestRel,
        repairRel,
        "server/src/database/migrations/versionChecksums.js",
        "server/src/database/migrations/migrate.js",
        "scripts/db/seal-migrations.mjs",
        "server/tests/migrations/runner.test.js",
        "docs/deployment.md",
      ],
      "migration immutability files",
    );

    const manifest = JSON.parse(readText(repoRoot, manifestRel));
    assert.equal(manifest.schemaVersion, 1);
    assert.ok(
      manifest.migrations && typeof manifest.migrations === "object",
      "checksum manifest needs a migrations map",
    );
    const versionsDir = path.join(repoRoot, versionsRel);
    const files = fs
      .readdirSync(versionsDir)
      .filter((name) => name.endsWith(".js"))
      .sort();
    assert.ok(files.length >= 17, "expected at least 17 versioned migrations");
    assert.deepEqual(
      Object.keys(manifest.migrations).sort(),
      files,
      "versioned migrations and versions.checksums.json must list the same files (run npm run db:seal-migrations for new files)",
    );
    for (const file of files) {
      const expected = crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(versionsDir, file)))
        .digest("hex");
      assert.equal(
        manifest.migrations[file],
        expected,
        `${file} changed after sealing; applied migrations are immutable and fixes need a new numbered migration`,
      );
    }

    // Schema helpers imported by versioned migrations (for example
    // specMigrations.js) are sealed exactly like the versioned files: once the
    // importing migration has been applied on an environment, editing a helper
    // only changes what fresh databases receive and drift appears silently.
    const { listMigrationHelperFiles } = await importRepoModule(
      repoRoot,
      "server/src/database/migrations/versionChecksums.js",
    );
    const migrationsDir = path.join(
      repoRoot,
      "server/src/database/migrations",
    );
    const helperFiles = listMigrationHelperFiles(migrationsDir);
    assert.ok(
      helperFiles.length >= 9,
      "expected at least 9 migration helpers imported by versioned migrations",
    );
    assert.ok(
      manifest.helpers &&
        typeof manifest.helpers === "object" &&
        !Array.isArray(manifest.helpers),
      "checksum manifest needs a helpers map (run npm run db:seal-migrations)",
    );
    assert.deepEqual(
      Object.keys(manifest.helpers).sort(),
      helperFiles,
      "migration helpers and versions.checksums.json helpers must list the same files (run npm run db:seal-migrations for new helpers)",
    );
    for (const file of helperFiles) {
      const expected = crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(migrationsDir, file)))
        .digest("hex");
      assert.equal(
        manifest.helpers[file],
        expected,
        `${file} changed after sealing; helpers of applied migrations are immutable and fixes need a new numbered migration`,
      );
    }

    const repair = readText(repoRoot, repairRel);
    assert.match(repair, /ALTER TABLE IF EXISTS service_providers/);
    assert.match(repair, /ADD COLUMN IF NOT EXISTS is_anonymized/);

    const migrate = readText(
      repoRoot,
      "server/src/database/migrations/migrate.js",
    );
    for (const pattern of [
      /migrationChecksum/,
      /checksum VARCHAR\(64\)/,
      /ADD COLUMN IF NOT EXISTS checksum/,
      /assertAppliedMigrationsUnchanged/,
      /assertSealedHelpersUnchanged/,
      /assertRecordedHelpersUnchanged/,
      /schema_migration_helpers/,
      /listMigrationHelperFiles/,
      /checksum mismatch/i,
      /INSERT INTO \$\{MIGRATIONS_TABLE\} \(id, name, applied_at, checksum\)/,
    ]) {
      assert.match(
        migrate,
        pattern,
        `migrate.js must keep the migration checksum contract (${pattern})`,
      );
    }

    const seal = readText(repoRoot, "scripts/db/seal-migrations.mjs");
    assert.match(seal, /Refusing to reseal modified migration/);
    assert.match(seal, /Refusing to drop sealed migration/);
    assert.match(seal, /Refusing to reseal modified migration helper/);
    assert.match(seal, /Refusing to drop sealed migration helper/);
    assert.match(seal, /listMigrationHelperFiles/);

    const pkg = JSON.parse(readText(repoRoot, "package.json"));
    assert.equal(
      pkg.scripts?.["db:seal-migrations"],
      "node scripts/db/seal-migrations.mjs",
    );
    const docs = readText(repoRoot, "docs/deployment.md");
    assert.match(docs, /versions\.checksums\.json/);
    assert.match(docs, /npm run db:seal-migrations/);
    assert.match(docs, /applied\s+migrations\s+are\s+immutable/i);

    const { tmpdir } = await import("node:os");
    const fixtureRoot = fs.mkdtempSync(
      path.join(tmpdir(), "ga-migration-seal-"),
    );
    try {
      const fixtureVersions = path.join(
        fixtureRoot,
        "server/src/database/migrations/versions",
      );
      const fixtureManifest = path.join(
        fixtureRoot,
        "server/src/database/migrations/versions.checksums.json",
      );
      fs.mkdirSync(fixtureVersions, { recursive: true });
      fs.mkdirSync(path.join(fixtureRoot, "scripts/db"), { recursive: true });
      fs.copyFileSync(
        path.join(repoRoot, "scripts/db/seal-migrations.mjs"),
        path.join(fixtureRoot, "scripts/db/seal-migrations.mjs"),
      );
      fs.copyFileSync(
        path.join(repoRoot, "server/src/database/migrations/versionChecksums.js"),
        path.join(
          fixtureRoot,
          "server/src/database/migrations/versionChecksums.js",
        ),
      );

      const fixtureFile = path.join(fixtureVersions, "0001_fixture.js");
      const fixtureHelper = path.join(
        fixtureRoot,
        "server/src/database/migrations/helperFixture.js",
      );
      const fixtureHelperSource = "// helper v1\n";
      fs.writeFileSync(fixtureHelper, fixtureHelperSource, "utf8");
      const fixtureHelperHash = crypto
        .createHash("sha256")
        .update(fixtureHelperSource)
        .digest("hex");
      const fixtureSource =
        'import "../helperFixture.js";\nexport default { id: "0001_fixture" };\n';
      fs.writeFileSync(fixtureFile, fixtureSource, "utf8");
      const fixtureHash = crypto
        .createHash("sha256")
        .update(fixtureSource)
        .digest("hex");
      fs.writeFileSync(
        fixtureManifest,
        `${JSON.stringify(
          {
            schemaVersion: 1,
            migrations: { "0001_fixture.js": fixtureHash },
            helpers: { "helperFixture.js": fixtureHelperHash },
          },
          null,
          2,
        )}\n`,
        "utf8",
      );
      const sealedManifest = fs.readFileSync(fixtureManifest, "utf8");
      const runSeal = () =>
        runNode(fixtureRoot, "scripts/db/seal-migrations.mjs");

      const unchanged = runSeal();
      assert.equal(
        unchanged.status,
        0,
        `seal script failed on an unchanged tree:\n${
          unchanged.stderr || unchanged.stdout
        }`.trim(),
      );
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);

      fs.appendFileSync(fixtureFile, "// edited\n");
      const modified = runSeal();
      assert.notEqual(
        modified.status,
        0,
        "seal script must reject modified migrations",
      );
      assert.match(modified.stderr, /Refusing to reseal modified migration/);
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);
      fs.writeFileSync(fixtureFile, fixtureSource, "utf8");

      fs.rmSync(fixtureFile);
      const removed = runSeal();
      assert.notEqual(
        removed.status,
        0,
        "seal script must reject removed migrations",
      );
      assert.match(removed.stderr, /Refusing to drop sealed migration/);
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);
      fs.writeFileSync(fixtureFile, fixtureSource, "utf8");

      fs.appendFileSync(fixtureHelper, "// edited\n");
      const modifiedHelper = runSeal();
      assert.notEqual(
        modifiedHelper.status,
        0,
        "seal script must reject modified migration helpers",
      );
      assert.match(
        modifiedHelper.stderr,
        /Refusing to reseal modified migration helper/,
      );
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);
      fs.writeFileSync(fixtureHelper, fixtureHelperSource, "utf8");

      fs.rmSync(fixtureHelper);
      const removedHelper = runSeal();
      assert.notEqual(
        removedHelper.status,
        0,
        "seal script must reject migration helpers missing from disk",
      );
      assert.match(removedHelper.stderr, /missing migration helper/);
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);
      fs.writeFileSync(fixtureHelper, fixtureHelperSource, "utf8");

      fs.writeFileSync(
        fixtureFile,
        'export default { id: "0001_fixture" };\n',
        "utf8",
      );
      const unimportedHelper = runSeal();
      assert.notEqual(
        unimportedHelper.status,
        0,
        "seal script must reject sealed helpers that are no longer imported",
      );
      assert.match(
        unimportedHelper.stderr,
        /Refusing to drop sealed migration helper/,
      );
      assert.equal(fs.readFileSync(fixtureManifest, "utf8"), sealedManifest);
      fs.writeFileSync(fixtureFile, fixtureSource, "utf8");

      const addedSource = 'export default { id: "0002_fixture" };\n';
      fs.writeFileSync(
        path.join(fixtureVersions, "0002_fixture.js"),
        addedSource,
        "utf8",
      );
      const added = runSeal();
      assert.equal(
        added.status,
        0,
        `seal script failed to append a new migration:\n${
          added.stderr || added.stdout
        }`.trim(),
      );
      const updatedManifest = JSON.parse(
        fs.readFileSync(fixtureManifest, "utf8"),
      );
      assert.deepEqual(
        Object.keys(updatedManifest.migrations),
        ["0001_fixture.js", "0002_fixture.js"],
      );
      assert.equal(updatedManifest.migrations["0001_fixture.js"], fixtureHash);
      assert.equal(
        updatedManifest.migrations["0002_fixture.js"],
        crypto.createHash("sha256").update(addedSource).digest("hex"),
      );
      assert.equal(
        updatedManifest.helpers["helperFixture.js"],
        fixtureHelperHash,
        "sealing a new migration must keep the sealed helpers intact",
      );

      fs.rmSync(fixtureManifest);
      const missingManifest = runSeal();
      assert.notEqual(
        missingManifest.status,
        0,
        "seal script must refuse to recreate a missing manifest",
      );
      assert.equal(
        fs.existsSync(fixtureManifest),
        false,
        "seal script must not write a manifest when it is missing",
      );
    } finally {
      fs.rmSync(fixtureRoot, { recursive: true, force: true });
    }
  },

  async "migration-id-filename-binding"(repoRoot) {
    // ADR-0012: migration ids are immutable identifiers, not ordering
    // guarantees. The runner records the exported id in schema_migrations and
    // applies the pending set, so the id must stay bound to its filename;
    // numeric order across files is never treated as a deploy-order contract.
    const versionsDir = path.join(
      repoRoot,
      "server/src/database/migrations/versions",
    );
    const files = fs
      .readdirSync(versionsDir)
      .filter((name) => name.endsWith(".js"))
      .sort();
    assert.ok(files.length >= 17, "expected at least 17 versioned migrations");

    const seenIds = new Map();
    for (const file of files) {
      const source = readText(
        repoRoot,
        `server/src/database/migrations/versions/${file}`,
      );
      const exported = source.match(
        /export\s+default\s*\{\s*id\s*:\s*"([^"]+)"/,
      );
      assert.ok(
        exported,
        `${file} must default-export { id, name, up } with the id as the first property`,
      );
      const id = exported[1];
      const expectedId = file.replace(/\.js$/, "");
      assert.equal(
        id,
        expectedId,
        `${file} exports id "${id}" but its filename is "${expectedId}". Migration ids are immutable identifiers bound to their filenames: rename file and id together in one change, and never renumber a migration that has been applied anywhere (applied files are checksum-sealed in versions.checksums.json).`,
      );
      assert.ok(
        !seenIds.has(id),
        `duplicate migration id "${id}" exported by ${seenIds.get(id)} and ${file}`,
      );
      seenIds.set(id, file);
    }
  },

  async "auth-hardening"(repoRoot) {
    const authRoutes = readText(
      repoRoot,
      "server/src/modules/auth/auth.routes.js",
    );
    const routeGuards = [
      ['"/login"', "loginRateLimit"],
      ['"/login/2fa"', "twoFactorRateLimit"],
      ['"/verifyAccount"', "verifyAccountRateLimit"],
      ['"/resendVerificationEmail"', "resendVerificationRateLimit"],
      ['"/refresh-token"', "refreshTokenRateLimit"],
      ['"/password-reset"', "passwordResetRateLimit"],
      ['"/password-reset/confirm"', "passwordResetConfirmRateLimit"],
      ['"/verify-reset-code"', "verifyResetCodeRateLimit"],
      ['"/google/signin"', "googleSigninRateLimit"],
      ['"/check-email"', "checkEmailRateLimit"],
      ['"/admin/2fa/status"', "authenticateJwt"],
      ['"/admin/2fa/setup"', "authenticateJwt"],
      ['"/admin/2fa/enable"', "authenticateJwt"],
      ['"/admin/2fa/disable"', "authenticateJwt"],
    ];
    for (const [route, guard] of routeGuards) {
      const pattern = new RegExp(
        `${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]{0,160}?${guard}`,
      );
      assert.match(authRoutes, pattern, `${route} must use ${guard}`);
    }
    const userRoutes = readText(repoRoot, "server/src/modules/user/user.routes.js");
    assert.match(userRoutes, /signupRateLimit/);
    const middleware = readText(
      repoRoot,
      "server/src/middlewares/authRateLimit.js",
    );
    for (const limiter of [
      "loginRateLimit",
      "twoFactorRateLimit",
      "passwordResetRateLimit",
      "verifyAccountRateLimit",
      "googleSigninRateLimit",
      "signupRateLimit",
    ]) {
      assert.match(middleware, new RegExp(limiter));
    }
    const rateLimit = readText(repoRoot, "server/src/middlewares/rateLimit.js");
    assert.match(rateLimit, /hashRateLimitValue/);
    assert.match(rateLimit, /rl:\$\{action\}:\$\{scope\}/);

    assertFilesExist(
      repoRoot,
      [
        "server/src/middlewares/authRateLimit.js",
        "server/src/modules/auth/adminTwoFactor.service.js",
        "server/src/utils/totp.util.js",
        "server/tests/routes/authHardening.e2e.test.js",
        "server/tests/routes/authRateLimit.routes.test.js",
        "server/tests/routes/adminTwoFactor.e2e.test.js",
        "client/e2e/admin-2fa.spec.js",
      ],
      "auth hardening files",
    );
  },

  async "admin-two-factor"(repoRoot) {
    const authService = readText(repoRoot, "server/src/modules/auth/auth.service.js");
    assert.match(authService, /ADMIN_ROLES\.includes\(role\)/);
    assert.match(authService, /adminTwoFactorService\.requiresTwoFactor\(user\)/);
    assert.match(authService, /if \(await requiresTwoFactor\(user\)\)/);
    assert.match(authService, /requires2fa: true/);
    assert.match(authService, /generateTwoFactorChallengeToken\(user\)/);
    assert.match(authService, /loginWith2fa/);
    assert.match(authService, /TWO_FACTOR_MAX_ATTEMPTS/);

    const jwt = readText(repoRoot, "server/src/middlewares/jwt.middleware.js");
    assert.match(jwt, /rejectTwoFactorChallenge/);
    assert.match(jwt, /req\.auth\?\.type === "2fa"/);
    assert.match(jwt, /expiresIn: "5m"/);
    assert.match(jwt, /verifyTwoFactorChallengeToken/);

    const twoFactor = readText(
      repoRoot,
      "server/src/modules/auth/adminTwoFactor.service.js",
    );
    assert.match(twoFactor, /totpUtil\.verifyCode/);
    assert.match(twoFactor, /generateRecoveryCodes/);
    assert.match(twoFactor, /hashRecoveryCodes/);
    assert.match(twoFactor, /twoFactorEnabled/);

    const authRoutes = readText(repoRoot, "server/src/modules/auth/auth.routes.js");
    assert.match(authRoutes, /\/admin\/2fa\/setup/);
    assert.match(authRoutes, /\/admin\/2fa\/enable/);
    assert.match(authRoutes, /\/admin\/2fa\/disable/);
  },

  async "privacy-by-design-gate"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "docs/privacy-by-design.md",
        "scripts/evals/checks/security.mjs",
      ],
      "privacy-by-design gate",
    );
    const checklist = readText(repoRoot, "docs/privacy-by-design.md");
    for (const clause of [
      /personal data/i,
      /legal basis/i,
      /special categories/i,
      /privacy notice/i,
      /consent/i,
      /withdrawal/i,
      /processors? and transfers/i,
      /retention/i,
      /erasure/i,
      /DPIA screening/i,
      /automated decision/i,
      /ROPA/i,
    ]) {
      assert.match(
        checklist,
        clause,
        `privacy-by-design checklist is missing clause ${clause}`,
      );
    }
    const agents = readText(repoRoot, "AGENTS.md");
    assert.match(agents, /docs\/privacy-by-design\.md/);
    assert.match(agents, /Privacy-by-design gate/i);
    const prePush = readText(repoRoot, ".githooks/pre-push");
    assert.match(prePush, /scripts\/evals\/standards\.eval\.mjs/);
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /npm run eval:standards/);
  },

  async "provider-team-access"(repoRoot) {
    // The legacy client-referral flow was fully removed (ADR 0014, owner
    // confirmed 2026-12-18): the /api/clients router is unmounted and the
    // retired 410 responder file is deleted, so old endpoints answer 404.
    // The e2e suite (providerTeam/coreFlows/portalReview) asserts the 404s.
    assert.ok(
      !fs.existsSync(
        path.join(repoRoot, "server/src/modules/clients/client.routes.js"),
      ),
      "retired client.routes.js must stay deleted",
    );
    const routesIndex = readText(repoRoot, "server/src/routes/index.routes.js");
    assert.match(routesIndex, /\.use\("\/team", teamRouter\)/);
    assert.ok(
      !/\.use\("\/clients", clientRouter\)/.test(routesIndex),
      "the retired /api/clients router must stay unmounted",
    );

    const access = readText(
      repoRoot,
      "server/src/modules/providerTeam/team.access.js",
    );
    assert.match(
      access,
      /canInviteTeam:\s*roleIsActive && isOwner && isOrganization/,
    );
    const services = readText(
      repoRoot,
      "server/src/modules/providerTeam/team.services.js",
    );
    assert.match(services, /INVITE_TTL_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
    assert.match(services, /operations_finance/);

    const payout = readText(
      repoRoot,
      "server/src/modules/payouts/payout.controller.js",
    );
    const withdrawalBlocks = payout.match(
      /export async function (?:requestWithdrawal|cancelWithdrawal)[\s\S]*?\n}/g,
    );
    assert.ok(withdrawalBlocks?.length === 2, "withdrawal handlers missing");
    for (const block of withdrawalBlocks) {
      assert.match(block, /\[\s*"service_provider_root"\s*,?\s*\]/);
    }

    assertFilesExist(
      repoRoot,
      [
        "server/src/modules/providerTeam/team.routes.js",
        "server/tests/routes/providerTeam.e2e.test.js",
        "client/e2e/provider-team.spec.js",
      ],
      "provider team files",
    );
  },
};
