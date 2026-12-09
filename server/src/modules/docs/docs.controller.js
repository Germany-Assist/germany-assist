import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import authUtil from "../../utils/authorize.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { AppError } from "../../utils/error.class.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const CANDIDATES = [
  process.env.README_PATH,
  // Docker image: /app/readme.md
  path.resolve(process.cwd(), "readme.md"),
  // Local: npm --prefix server runs with cwd=server
  path.resolve(process.cwd(), "../readme.md"),
  // Fallback from src/modules/docs to the repository root
  path.resolve(here, "../../../../readme.md"),
].filter(Boolean);

async function findReadme() {
  for (const candidate of CANDIDATES) {
    try {
      const info = await stat(candidate);
      if (info.isFile()) return { path: candidate, info };
    } catch {
      // try the next candidate
    }
  }
  return null;
}

export async function getReadme(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["super_admin"]);
    const found = await findReadme();
    if (!found) {
      throw new AppError(
        404,
        "Documentation is not available on this host",
        true,
        "README not found",
      );
    }
    const content = await readFile(found.path, "utf8");
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      content,
      updatedAt: found.info.mtime.toISOString(),
      filename: path.basename(found.path),
    });
  } catch (error) {
    errorLogger("Failed to read platform README:", error);
    next(error);
  }
}

const docsController = { getReadme };
export default docsController;
