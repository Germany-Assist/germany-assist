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

  async "password-setup-reauth-contract"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/modules/auth/auth.service.js",
        "server/src/modules/auth/passwordSetup.service.js",
        "server/src/modules/auth/auth.routes.js",
        "server/src/middlewares/error.middleware.js",
        "server/src/database/models/tokens.js",
        "server/src/database/migrations/versions/0020_password_setup_token.js",
        "server/src/services/email/templates/passwordSetupEmailTemplate.js",
        "server/tests/routes/authHardening.e2e.test.js",
        "client/src/api/client.js",
        "client/src/features/Dashboard/tabs/client/ClientProfile.jsx",
        "client/src/features/updatedDashboard/pages/Settings.jsx",
        "client/e2e/password-setup.spec.js",
      ],
      "password setup re-authentication files",
    );

    const routes = readText(
      repoRoot,
      "server/src/modules/auth/auth.routes.js",
    );
    for (const [route, guard] of [
      ['"/password-setup/code"', "passwordSetupCodeRateLimit"],
      ['"/password-setup"', "passwordSetupSubmitRateLimit"],
    ]) {
      const routePattern = new RegExp(
        `${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]{0,220}?authenticateJwt[\\s\\S]{0,220}?${guard}`,
      );
      assert.match(
        routes,
        routePattern,
        `${route} must require a session and its dedicated rate limit`,
      );
    }

    const service = [
      "server/src/modules/auth/auth.service.js",
      "server/src/modules/auth/passwordSetup.service.js",
    ]
      .map((file) => readText(repoRoot, file))
      .join("\n");
    for (const pattern of [
      /TOKENS_CONSTANTS\.PASSWORD_SETUP/,
      /crypto\.randomInt/,
      /INVALID_CURRENT_PASSWORD/,
      /PASSWORD_SETUP_REQUIRED/,
      /INVALID_PASSWORD_SETUP_CODE/,
      /EXPIRED_PASSWORD_SETUP_CODE/,
      /lock:\s*(?:t|transaction)\.LOCK\.UPDATE/,
      /tokenVersion/,
      /db\.User\.count\(/,
    ]) {
      assert.match(service, pattern, `password setup service missing ${pattern}`);
    }
    const setupService = readText(
      repoRoot,
      "server/src/modules/auth/passwordSetup.service.js",
    );
    for (const pattern of [
      /UniqueConstraintError/,
      /PASSWORD_SETUP_MAX_GENERATION_ATTEMPTS/,
      /consumeFixedWindow\(/,
      /retry:\s*\{\s*max:\s*0\s*\}/,
    ]) {
      assert.match(
        setupService,
        pattern,
        `password setup hardening missing ${pattern}`,
      );
    }
    const setupEmail = readText(
      repoRoot,
      "server/src/services/email/templates/passwordSetupEmailTemplate.js",
    );
    assert.match(setupEmail, /lang:\s*resolvedLocale/);
    assert.match(setupEmail, /dir:\s*resolvedLocale\s*===\s*"ar"/);
    const baseEmailLayout = readText(
      repoRoot,
      "server/src/services/email/templates/baseEmailLayout.js",
    );
    assert.match(baseEmailLayout, /langAttr/);
    assert.match(baseEmailLayout, /dirAttr/);

    const tokenModel = readText(
      repoRoot,
      "server/src/database/models/tokens.js",
    );
    assert.match(tokenModel, /"passwordSetup"/);
    const migration = readText(
      repoRoot,
      "server/src/database/migrations/versions/0020_password_setup_token.js",
    );
    assert.match(migration, /ADD VALUE IF NOT EXISTS/);
    assert.match(migration, /passwordSetup/);

    const errorMiddleware = readText(
      repoRoot,
      "server/src/middlewares/error.middleware.js",
    );
    assert.match(
      errorMiddleware,
      /code:\s*err\.code|\.\.\.\([^\n]*err\.code/,
      "AppError responses must preserve stable error codes",
    );

    const apiClient = readText(repoRoot, "client/src/api/client.js");
    assert.match(
      apiClient,
      /INVALID_CURRENT_PASSWORD/,
      "the response interceptor must recognize the credential-specific 401",
    );
    for (const file of [
      "client/src/features/Dashboard/tabs/client/ClientProfile.jsx",
      "client/src/features/updatedDashboard/pages/Settings.jsx",
    ]) {
      const form = readText(repoRoot, file);
      assert.match(form, /hasPassword/, `${file} must choose setup vs change`);
      assert.match(
        form,
        /INVALID_CURRENT_PASSWORD/,
        `${file} must map the stable wrong-current-password code`,
      );
    }
    const providerSettings = readText(
      repoRoot,
      "client/src/features/updatedDashboard/pages/Settings.jsx",
    );
    assert.ok(
      !providerSettings.includes("/old|current/i"),
      "provider password errors must not be assigned by English message regexes",
    );
    assert.match(
      providerSettings,
      /serverValidationErrors[\s\S]{0,240}message\?\.errors/,
      "provider server validation errors must map inline by field path",
    );

    const serverTest = readText(
      repoRoot,
      "server/tests/routes/authHardening.e2e.test.js",
    );
    assert.match(serverTest, /password-setup/);
    assert.match(serverTest, /INVALID_CURRENT_PASSWORD/);
    const browserTest = readText(
      repoRoot,
      "client/e2e/password-setup.spec.js",
    );
    assert.match(browserTest, /hasPassword/);
    assert.match(browserTest, /refresh-token/);
    assert.match(browserTest, /INVALID_CURRENT_PASSWORD/);
  },

  async "login-email-normalization"(repoRoot) {
    const authService = readText(
      repoRoot,
      "server/src/modules/auth/auth.service.js",
    );
    assert.match(
      authService,
      /export const loginUser[\s\S]{0,240}?String\(body\?\.email \|\| ""\)\.trim\(\)\.toLowerCase\(\)/,
      "password login must trim and lowercase the email before user lookup",
    );

    const signinPanel = readText(
      repoRoot,
      "client/src/features/auth/components/SigninRightPanel.jsx",
    );
    assert.match(
      signinPanel,
      /id="signin-email"[\s\S]{0,320}?autoCapitalize="none"/,
      "the sign-in email input must disable mobile autocapitalization",
    );

    const serverTest = readText(
      repoRoot,
      "server/tests/routes/authHardening.e2e.test.js",
    );
    assert.match(serverTest, /Login email normalization/);
    assert.match(serverTest, /Case-Login@Hardening\.Test/);

    const clientTest = readText(repoRoot, "client/e2e/auth.spec.js");
    assert.match(clientTest, /disables mobile autocapitalization/);
    assert.match(clientTest, /"autocapitalize",\s*"none"/);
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

  async "email-verification-gate"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/modules/auth/auth.service.js",
        "server/src/middlewares/jwt.middleware.js",
        "server/src/modules/user/user.services.js",
        "server/src/modules/serviceProvider/serviceProvider.services.js",
        "server/src/modules/retention/retention.sensitive.js",
        "client/src/contexts/AuthContext.jsx",
        "client/src/components/auth/RequireAuth.jsx",
        "client/src/features/auth/components/SigninRightPanel.jsx",
        "server/tests/routes/authHardening.e2e.test.js",
        "server/tests/utils/retention.test.js",
      ],
      "email verification gate files",
    );

    // ADR 0016 D1: every session-issuance point rejects unverified accounts
    // with the stable EMAIL_NOT_VERIFIED code.
    const authService = readText(
      repoRoot,
      "server/src/modules/auth/auth.service.js",
    );
    assert.match(
      authService,
      /function assertEmailVerified[\s\S]*?"EMAIL_NOT_VERIFIED"/,
      "auth.service.js must define the coded EMAIL_NOT_VERIFIED rejection",
    );
    assert.match(
      authService,
      /export const loginUser =[\s\S]*?assertEmailVerified\(user\)/,
      "loginUser must reject unverified accounts after the credential check",
    );
    assert.match(
      authService,
      /export async function refreshUserToken[\s\S]*?assertEmailVerified\(user\)/,
      "refreshUserToken must reject unverified accounts",
    );
    assert.match(
      authService,
      /export async function loginWith2fa[\s\S]*?assertEmailVerified\(user\)/,
      "loginWith2fa must reject unverified accounts",
    );

    // ADR 0016 D1: a central guard in both JWT middleware chains so no route
    // can accidentally stay open to unverified users, with an explicit
    // allowlist for the profile read the pending screen needs.
    const jwtMiddleware = readText(
      repoRoot,
      "server/src/middlewares/jwt.middleware.js",
    );
    assert.match(
      jwtMiddleware,
      /VERIFIED_USER_ALLOWLIST[\s\S]*?GET \/api\/auth\/profile/,
      "the verified-user guard must allowlist the profile read",
    );
    assert.match(
      jwtMiddleware,
      /const authenticateJwt = \[[\s\S]*?requireVerifiedUser/,
      "authenticateJwt must include the requireVerifiedUser guard",
    );
    assert.match(
      jwtMiddleware,
      /const optionalAuthenticateJwt = \[[\s\S]*?requireVerifiedUser/,
      "optionalAuthenticateJwt must include the requireVerifiedUser guard",
    );

    // ADR 0016 D2: password signups return no session before verification;
    // Google signups (verified at creation) keep theirs.
    const userServices = readText(
      repoRoot,
      "server/src/modules/user/user.services.js",
    );
    assert.match(
      userServices,
      /const tokens = googleIdentity \? jwtUtils\.generateTokens\(user\) : null/,
      "registerClient must only mint tokens for Google signups",
    );
    const providerServices = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.services.js",
    );
    assert.match(
      providerServices,
      /const tokens = googleIdentity \? jwtUtils\.generateTokens\(user\) : null/,
      "provider signups must only mint tokens for Google signups",
    );

    // ADR 0016 D3: the client gates on the coded error and on isVerified.
    const authContext = readText(
      repoRoot,
      "client/src/contexts/AuthContext.jsx",
    );
    assert.match(
      authContext,
      /EMAIL_NOT_VERIFIED/,
      "AuthContext.login must handle the EMAIL_NOT_VERIFIED code",
    );
    assert.match(
      authContext,
      /requiresVerification/,
      "AuthContext.login must surface a requiresVerification result",
    );
    const requireAuth = readText(
      repoRoot,
      "client/src/components/auth/RequireAuth.jsx",
    );
    assert.match(
      requireAuth,
      /isVerified === false/,
      "RequireAuth must redirect authenticated-but-unverified users",
    );
    const signinPanel = readText(
      repoRoot,
      "client/src/features/auth/components/SigninRightPanel.jsx",
    );
    assert.match(
      signinPanel,
      /requiresVerification/,
      "the sign-in panel must render the verification-pending state",
    );
    assert.match(
      signinPanel,
      /resendVerificationEmail/,
      "the sign-in panel must offer a resend action",
    );

    // ADR 0016 D4: stale unverified accounts have a retention purge path.
    const retentionSensitive = readText(
      repoRoot,
      "server/src/modules/retention/retention.sensitive.js",
    );
    assert.match(
      retentionSensitive,
      /unverified_accounts/,
      "the retention module must include the unverified_accounts category",
    );

    // Regression coverage must exist.
    const authHardening = readText(
      repoRoot,
      "server/tests/routes/authHardening.e2e.test.js",
    );
    assert.match(
      authHardening,
      /ADR 0016: email verification gates session issuance/,
      "authHardening.e2e.test.js must cover the verification gate",
    );
  },
};
