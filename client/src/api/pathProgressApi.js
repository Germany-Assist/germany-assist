import { api } from "./client";

/**
 * Authenticated guided-path sync endpoints. These are not the super-admin
 * analytics reads: every signed-in role may read and write its own progress.
 */

const unwrap = (res) => res?.data?.data ?? null;

const basePath = "/analytics/paths/progress";

export const getProgress = () => api.get(basePath).then(unwrap);

export const saveProgress = (pathId, payload) =>
  api
    .put(`${basePath}/${encodeURIComponent(pathId)}`, payload)
    .then(unwrap);

export const resetProgress = (pathId) =>
  api.delete(`${basePath}/${encodeURIComponent(pathId)}`).then(unwrap);

export default {
  getProgress,
  saveProgress,
  resetProgress,
};
