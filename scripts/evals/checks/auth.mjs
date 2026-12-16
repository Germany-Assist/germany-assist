import assert from "node:assert/strict";
import {
  assertFilesExist,
  importRepoModule,
  readText,
} from "../lib/checkUtils.mjs";

function configuredRoutePaths(repoRoot) {
  const routes = readText(repoRoot, "client/src/config/routesConfig.js");
  return new Set(
    [...routes.matchAll(/path:\s*["']([^"']+)["']/g)].map((match) => match[1]),
  );
}

export const authChecks = {
  async "reset-password-contract"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "client/src/features/auth/pages/ForgotPasswordPage.jsx",
        "client/src/api/authService.js",
        "client/e2e/auth.spec.js",
        "server/src/modules/auth/auth.service.js",
        "server/src/services/email/templates/passwordResetTemplate.js",
        "server/tests/routes/authHardening.e2e.test.js",
      ],
      "password reset files",
    );

    const authService = readText(
      repoRoot,
      "server/src/modules/auth/auth.service.js",
    );
    assert.ok(
      !/\/auth\/reset-password/.test(authService),
      "password reset email must not link to the nonexistent /auth/reset-password route",
    );

    const resetLinkMatch = authService.match(
      /`\$\{[A-Za-z0-9_]+\}\/([a-z0-9/_-]+)\?token=\$\{encodeURIComponent\(\s*token,?\s*\)\}`/,
    );
    assert.ok(
      resetLinkMatch,
      "password reset service must build a tokenized /forgot-password link",
    );
    const resetPath = resetLinkMatch[1];
    assert.equal(
      resetPath,
      "forgot-password",
      `password reset link must target /forgot-password, got /${resetPath}`,
    );

    const routes = configuredRoutePaths(repoRoot);
    assert.ok(
      routes.has("/forgot-password"),
      "routesConfig must register /forgot-password",
    );
    const routesConfig = readText(repoRoot, "client/src/config/routesConfig.js");
    assert.match(
      routesConfig,
      /path:\s*"\/forgot-password"[\s\S]{0,120}ForgotPasswordPage/,
      "the /forgot-password route must render ForgotPasswordPage",
    );

    assert.match(
      authService,
      /type:\s*TOKENS_CONSTANTS\.PASSWORD_RESET/,
      "password reset requests must issue a PASSWORD_RESET token",
    );
    assert.match(
      authService,
      /type:\s*TOKENS_CONSTANTS\.PASSWORD_CHANGE/,
      "verify-reset-code must exchange the link code for a PASSWORD_CHANGE token",
    );
    assert.match(
      authService,
      /dbToken\.type\s*!==\s*TOKENS_CONSTANTS\.PASSWORD_CHANGE/,
      "password-reset/confirm must only accept exchanged PASSWORD_CHANGE tokens",
    );

    const template = readText(
      repoRoot,
      "server/src/services/email/templates/passwordResetTemplate.js",
    );
    assert.match(template, /resetLink/);
    assert.match(template, /safeLink/);
    assert.match(template, /safeToken/);

    const forgotPage = readText(
      repoRoot,
      "client/src/features/auth/pages/ForgotPasswordPage.jsx",
    );
    assert.match(
      forgotPage,
      /useSearchParams/,
      "ForgotPasswordPage must read the token query parameter from the email link",
    );
    assert.match(
      forgotPage,
      /searchParams\.get\(["']token["']\)/,
      "ForgotPasswordPage must read ?token= from the reset link",
    );
    assert.match(
      forgotPage,
      /await\s+verifyResetCode\(token\)/,
      "ForgotPasswordPage must exchange the email link token with verify-reset-code",
    );
    assert.match(
      forgotPage,
      /result\?\.newToken|result\.newToken/,
      "ForgotPasswordPage must use the exchanged newToken",
    );
    assert.match(
      forgotPage,
      /resetPassword\(\{\s*token:\s*resetToken,\s*password\s*\}\)/,
      "ForgotPasswordPage must confirm the new password with the exchanged resetToken",
    );
    assert.match(
      forgotPage,
      /navigate\(["']\/forgot-password["'],\s*\{\s*replace:\s*true\s*\}\)/,
      "ForgotPasswordPage must strip the token from the URL once handled",
    );

    const clientAuthService = readText(
      repoRoot,
      "client/src/api/authService.js",
    );
    assert.match(clientAuthService, /\/auth\/verify-reset-code/);
    assert.match(clientAuthService, /\/auth\/password-reset\/confirm/);

    const clientSpec = readText(repoRoot, "client/e2e/auth.spec.js");
    assert.match(
      clientSpec,
      /password reset email link/i,
      "client auth E2E must cover opening a reset link",
    );
    assert.match(clientSpec, /forgot-password\?token=/);
    assert.match(clientSpec, /verifyResetCodeLog/);
    assert.match(clientSpec, /resetPasswordConfirmLog/);

    const serverTest = readText(
      repoRoot,
      "server/tests/routes/authHardening.e2e.test.js",
    );
    assert.match(
      serverTest,
      /forgot-password\\\?token=/,
      "server auth E2E must assert the reset email links to /forgot-password?token=",
    );
    assert.match(
      serverTest,
      /verify-reset-code/,
      "server auth E2E must cover exchanging the reset code",
    );
    assert.match(
      serverTest,
      /password-reset\/confirm/,
      "server auth E2E must cover confirming the new password",
    );
  },

  async "email-delivery-allowlist"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/services/email/emailAllowlist.js",
        "server/src/services/email/email.service.js",
        "server/src/configs/email.config.js",
        "server/tests/utils/emailAllowlist.test.js",
      ],
      "email allowlist files",
    );

    const { filterAllowlistedRecipients, parseEmailAllowlist } =
      await importRepoModule(repoRoot, "server/src/services/email/emailAllowlist.js");
    assert.deepEqual(
      [...parseEmailAllowlist(" Owner@Example.com, second@example.com; ")],
      ["owner@example.com", "second@example.com"],
    );
    assert.deepEqual(
      filterAllowlistedRecipients(
        ["Owner@Example.com", "demo@test.com"],
        "owner@example.com",
      ),
      ["Owner@Example.com"],
    );
    assert.deepEqual(
      filterAllowlistedRecipients(["Owner@Example.com"], ""),
      ["Owner@Example.com"],
    );
    assert.deepEqual(
      filterAllowlistedRecipients(["demo@test.com"], "owner@example.com"),
      [],
    );

    const emailConfig = readText(
      repoRoot,
      "server/src/configs/email.config.js",
    );
    assert.match(emailConfig, /EMAIL_ALLOWLIST/);

    const emailService = readText(
      repoRoot,
      "server/src/services/email/email.service.js",
    );
    assert.match(emailService, /filterAllowlistedRecipients/);
    assert.match(emailService, /reason:\s*["']not-allowlisted["']/);

    for (const composeFile of [
      "docker-compose.staging.yml",
      "docker-compose.prod.yml",
    ]) {
      const compose = readText(repoRoot, composeFile);
      assert.match(
        compose,
        /EMAIL_ALLOWLIST:\s*"\$\{EMAIL_ALLOWLIST:-\}"/,
        `${composeFile} must pass EMAIL_ALLOWLIST to the app`,
      );
    }

    const deployScript = readText(repoRoot, "scripts/ops/deploy-stack.sh");
    assert.match(deployScript, /EMAIL_ALLOWLIST/);

    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(
      workflow,
      /SEND_EMAILS:\s*\$\{\{\s*vars\.SEND_EMAILS \|\| 'false'\s*\}\}/,
      "staging SEND_EMAILS must default to false until explicitly enabled",
    );
    assert.match(workflow, /EMAIL_ALLOWLIST:\s*\$\{\{\s*vars\.EMAIL_ALLOWLIST \|\| ''\s*\}\}/);
    assert.match(workflow, /envs: "DEPLOY_ENV,[^"]*EMAIL_ALLOWLIST/);

    const readme = readText(repoRoot, "readme.md");
    assert.match(readme, /EMAIL_ALLOWLIST/);
    const runbook = readText(repoRoot, "docs/deployment.md");
    assert.match(runbook, /EMAIL_ALLOWLIST/);
  },
};
