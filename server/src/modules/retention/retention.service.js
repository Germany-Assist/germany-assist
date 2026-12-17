import db from "../../database/index.js";
import { errorLogger } from "../../utils/loggers.js";
import {
  getRetentionConfig,
  SENSITIVE_CATEGORY_NAMES,
} from "./retention.config.js";
import { OPERATIONAL_CATEGORIES, OPERATIONAL_PURGES } from "./retention.operational.js";
import { SENSITIVE_CATEGORIES, SENSITIVE_PURGES } from "./retention.sensitive.js";

export const RETENTION_CATEGORIES = Object.freeze([
  ...OPERATIONAL_CATEGORIES,
  ...SENSITIVE_CATEGORIES,
]);

let s3ConfigPromise = null;

async function defaultDeleteObject(key) {
  if (!key) return;
  if (!s3ConfigPromise) {
    s3ConfigPromise = import("../../configs/s3Configs.js");
  }
  const { deleteFromS3WithVersions, objectKeyFromUrl } = await s3ConfigPromise;
  const objectKey = objectKeyFromUrl(key);
  if (objectKey) await deleteFromS3WithVersions(objectKey);
}

function emptyCounts(dryRun) {
  return {
    found: 0,
    deleted: 0,
    anonymized: 0,
    skipped: 0,
    dryRun: Boolean(dryRun),
  };
}

function normalizeCounts(counts, dryRun) {
  return {
    found: Number(counts?.found) || 0,
    deleted: Number(counts?.deleted) || 0,
    anonymized: Number(counts?.anonymized) || 0,
    skipped: Number(counts?.skipped) || 0,
    dryRun: Boolean(dryRun),
  };
}

/**
 * Run one retention sweep.
 *
 * Operational categories delete/anonymise by default. Legal-sensitive
 * categories are only destructive when `config.sensitiveEnabled` is true; until
 * then they still execute in dry-run mode so operators see pending counts.
 * Each category is isolated: an error is logged without stopping the others.
 */
export async function runRetentionSweep({
  now = new Date(),
  dryRun = false,
  categories,
  models = db,
  config,
  deleteObject = defaultDeleteObject,
} = {}) {
  const resolvedConfig = { ...getRetentionConfig(), ...(config || {}) };
  const selectedList =
    typeof categories === "string"
      ? [categories]
      : Array.isArray(categories) && categories.length
        ? categories
        : RETENTION_CATEGORIES;
  const selected = selectedList;
  const results = {};
  let failedCategories = 0;

  for (const name of selected) {
    const purge = OPERATIONAL_PURGES[name] || SENSITIVE_PURGES[name];
    if (!purge) {
      results[name] = emptyCounts(dryRun);
      continue;
    }
    const sensitive = SENSITIVE_CATEGORY_NAMES.includes(name);
    const effectiveDryRun =
      Boolean(dryRun) || (sensitive && !resolvedConfig.sensitiveEnabled);
    try {
      const counts = await purge({
        models,
        config: resolvedConfig,
        now,
        dryRun: effectiveDryRun,
        deleteObject,
      });
      results[name] = normalizeCounts(counts, effectiveDryRun);
    } catch (error) {
      failedCategories += 1;
      errorLogger(`retention sweep (${name}) failed`, error);
      results[name] = emptyCounts(effectiveDryRun);
    }
  }

  if (failedCategories > 0) {
    errorLogger(
      `retention sweep finished with ${failedCategories} failed category(ies)`,
    );
  }
  return results;
}

export default { runRetentionSweep, RETENTION_CATEGORIES };
