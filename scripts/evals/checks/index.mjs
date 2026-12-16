import { releaseChecks } from "./release.mjs";
import { securityChecks } from "./security.mjs";
import { productChecks } from "./product.mjs";
import { qualityChecks } from "./quality.mjs";
import { designChecks } from "./design.mjs";

export const checks = {
  ...releaseChecks,
  ...securityChecks,
  ...productChecks,
  ...qualityChecks,
  ...designChecks,
};

export const checkIds = Object.keys(checks);
