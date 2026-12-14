import { readFile } from "node:fs/promises";
import authUtil from "../../utils/authorize.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { AppError } from "../../utils/error.class.js";

const CHANGELOG_PATH = new URL("./changelog.json", import.meta.url);
export const CHANGELOG_REPO_URL =
  "https://github.com/Germany-Assist/germany-assist";

function sortedEntries(entries) {
  // Array.prototype.sort is stable, so entries on the same day keep the
  // order the author wrote them in (newest first).
  return entries
    .filter((entry) => entry && typeof entry === "object")
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export async function getChangelog(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["admin", "super_admin"]);

    let parsed;
    try {
      parsed = JSON.parse(await readFile(CHANGELOG_PATH, "utf8"));
    } catch (error) {
      errorLogger(error, "Failed to read platform changelog");
      throw new AppError(
        500,
        "Platform changelog is unavailable",
        true,
        "Platform changelog is unavailable",
      );
    }

    const entries = Array.isArray(parsed?.entries)
      ? sortedEntries(parsed.entries)
      : [];

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: {
        entries,
        repoUrl: CHANGELOG_REPO_URL,
        deployed: {
          commit: process.env.APP_COMMIT_SHA || null,
          deployedAt: process.env.APP_BUILD_TIME || null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

const changelogController = { getChangelog };
export default changelogController;
