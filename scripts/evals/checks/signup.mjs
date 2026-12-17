import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  assertFilesExist,
  fileExists,
  readText,
  walkSourceFiles,
} from "../lib/checkUtils.mjs";

const BANNED_SIGNUP_COPY =
  /escrow|treuhand|الضمان|reach thousands|higher you rank|Independent professional|Badge verification|Location & documents|account is ready|unverified until you upload|Yes, create my account|Almost there|Perfect match|Sign up with Google|Internal Communication Only|Service Provider\s*[-–]/i;

const DEAD_SIGNUP_FILES = [
  "client/src/features/auth/components/AdditionalInfo.jsx",
  "client/src/features/auth/components/FileUpload.jsx",
  "client/src/features/auth/components/GuideModal.jsx",
  "client/src/features/auth/components/ProfileImageUpload.jsx",
  "client/src/features/auth/components/QuickQuestions.jsx",
  "client/src/features/auth/components/RoleSelection.jsx",
  "client/src/features/auth/components/SectionHeader.jsx",
  "client/src/features/auth/components/SkipPage.jsx",
  "client/src/features/auth/pages/IndividualSignupPage.jsx",
  "client/src/features/auth/pages/ProviderSignupPage.jsx",
];

export const signupChecks = {
  async "signup-journey-contract"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "client/src/features/auth/signupRoles.js",
        "client/src/features/auth/utils/signupDraft.js",
        "client/src/features/auth/utils/validation.js",
        "client/src/features/auth/components/SignupRoleChooser.jsx",
        "client/src/features/auth/components/SignupStepHeader.jsx",
        "client/src/features/auth/components/BasicInfoForm.jsx",
        "client/src/features/auth/components/EmailVerification.jsx",
        "client/src/features/auth/components/SignupLayout.jsx",
        "client/src/features/auth/pages/SignupRolePage.jsx",
        "client/src/features/auth/pages/SignupPage.jsx",
        "client/src/utils/sessionHint.js",
        "client/e2e/signup.spec.js",
        "server/src/services/email/templates/verificationEmailTemplate.js",
        "server/tests/routes/signupValidation.e2e.test.js",
        "server/tests/routes/signupModelValidation.e2e.test.js",
      ],
      "signup journey files",
    );

    for (const dead of DEAD_SIGNUP_FILES) {
      assert.equal(
        fileExists(repoRoot, dead),
        false,
        `dead signup file must stay removed: ${dead}`,
      );
    }

    const routes = readText(repoRoot, "client/src/config/routesConfig.js");
    for (const route of [
      "/signup",
      "/signup/client",
      "/signup/individual",
      "/signup/freelancer",
      "/signup/company",
      "/signup/provider",
    ]) {
      assert.ok(
        routes.includes(`path: "${route}"`),
        `routesConfig must keep the ${route} signup route`,
      );
    }

    for (const locale of ["en", "de", "ar"]) {
      const authCatalog = readText(
        repoRoot,
        `client/src/i18n/locales/${locale}/auth.js`,
      );
      assert.ok(
        !BANNED_SIGNUP_COPY.test(authCatalog),
        `${locale} signup/auth catalogue contains banned copy`,
      );
    }

    const authDir = path.join(repoRoot, "client/src/features/auth");
    for (const file of walkSourceFiles(authDir)) {
      const source = fs.readFileSync(file, "utf8");
      assert.ok(
        !BANNED_SIGNUP_COPY.test(source),
        `${path.relative(repoRoot, file)} contains banned signup copy`,
      );
    }

    const roleChooser = readText(
      repoRoot,
      "client/src/features/auth/components/SignupRoleChooser.jsx",
    );
    assert.match(roleChooser, /SIGNUP_ROLES/);
    assert.match(roleChooser, /role\.path/);
    assert.match(roleChooser, /auth\.signup\.google/);
    assert.match(roleChooser, /googleSignupIntent/);

    const account = readText(
      repoRoot,
      "client/src/features/auth/components/BasicInfoForm.jsx",
    );
    assert.ok(
      !/confirmPassword/.test(account),
      "signup account form must not ask for a duplicate confirm-password field",
    );
    assert.match(account, /beforeunload/);
    assert.match(account, /googleSignupTicket/);
    assert.match(account, /googleSignupIntent/);

    const googleSignupIntent = readText(
      repoRoot,
      "client/src/features/auth/utils/googleSignup.js",
    );
    assert.match(googleSignupIntent, /signupTicket/);
    assert.match(googleSignupIntent, /sessionStorage/);

    const googleService = readText(
      repoRoot,
      "server/src/modules/auth/auth.service.js",
    );
    assert.match(googleService, /needsSignup/);
    assert.match(googleService, /generateGoogleSignupTicket/);
    assert.match(googleService, /resolveGoogleSignupIdentity/);

    const userServices = readText(
      repoRoot,
      "server/src/modules/user/user.services.js",
    );
    assert.match(userServices, /resolveGoogleSignupIdentity/);
    assert.match(userServices, /isVerified: Boolean\(googleIdentity\)/);

    const jwtMiddleware = readText(
      repoRoot,
      "server/src/middlewares/jwt.middleware.js",
    );
    assert.match(jwtMiddleware, /google_signup/);
    assert.match(jwtMiddleware, /User role is required/);

    const draft = readText(
      repoRoot,
      "client/src/features/auth/utils/signupDraft.js",
    );
    assert.match(draft, /token=/);
    assert.ok(
      !/password\s*:/.test(draft),
      "signup draft storage must never add password fields",
    );

    const verification = readText(
      repoRoot,
      "client/src/features/auth/components/EmailVerification.jsx",
    );
    assert.match(verification, /extractVerificationToken/);
    assert.match(verification, /wrongEmail/);

    const authContext = readText(repoRoot, "client/src/contexts/AuthContext.jsx");
    assert.match(authContext, /adoptSession/);
    const bootstrapSkip = readText(repoRoot, "client/src/main.jsx");
    assert.match(bootstrapSkip, /GUEST_AUTH_ROUTE/);

    const clientValidation = readText(
      repoRoot,
      "client/src/features/auth/utils/validation.js",
    );
    const userValidators = readText(
      repoRoot,
      "server/src/modules/user/user.validators.js",
    );
    const providerValidators = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.validators.js",
    );
    const userModel = readText(repoRoot, "server/src/database/models/user.js");
    for (const [label, source] of [
      ["client validation", clientValidation],
      ["user validators", userValidators],
      ["provider validators", providerValidators],
      ["user model", userModel],
    ]) {
      assert.match(
        source,
        /\\p\{L\}/,
        `${label} must keep Unicode-aware name validation`,
      );
    }

    const template = readText(
      repoRoot,
      "server/src/services/email/templates/verificationEmailTemplate.js",
    );
    assert.match(template, /#166534/);
    assert.match(template, /Or paste this code:/);
    assert.match(template, /24 hours/);
    assert.ok(!/#2f2c57|var\(--blue\)/.test(template));

    const providerGuide = readText(
      repoRoot,
      "client/src/i18n/locales/en/provider.js",
    );
    assert.match(providerGuide, /gettingStarted\.s1Text/);
    assert.match(providerGuide, /verification link/i);
  },
};
