import { releaseChecks } from "./release.mjs";
import { securityChecks } from "./security.mjs";
import { productChecks } from "./product.mjs";
import { qualityChecks } from "./quality.mjs";
import { designChecks } from "./design.mjs";
import { signupChecks } from "./signup.mjs";
import { authChecks } from "./auth.mjs";
import { accountDeletionChecks } from "./accountDeletion.mjs";
import { paymentsChecks } from "./payments.mjs";

export const checks = {
  ...releaseChecks,
  ...securityChecks,
  ...productChecks,
  ...qualityChecks,
  ...designChecks,
  ...signupChecks,
  ...authChecks,
  ...accountDeletionChecks,
  ...paymentsChecks,
};

export const checkIds = Object.keys(checks);
