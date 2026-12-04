import * as pathsService from "./paths.service.js";

/**
 * Server mirror of guided-path progress. Authenticated users sync their
 * localStorage cache here so the funnel becomes measurable.
 */

export async function listProgressController(req, res, next) {
  try {
    const data = await pathsService.listProgress(req.auth?.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function saveProgressController(req, res, next) {
  try {
    const data = await pathsService.saveProgress(
      req.auth?.id,
      req.params?.pathId,
      req.body || {},
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function resetProgressController(req, res, next) {
  try {
    const data = await pathsService.resetProgress(
      req.auth?.id,
      req.params?.pathId,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export default {
  listProgressController,
  saveProgressController,
  resetProgressController,
};
