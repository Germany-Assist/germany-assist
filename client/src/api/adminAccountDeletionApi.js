import { api } from "./client";

/** Admin/super-admin: paginated account deletion requests with status counts. */
export const fetchAdminAccountDeletions = async (params = {}) => {
  const res = await api.get("/admin/account-deletions", { params });
  return res.data;
};

/** Admin/super-admin: one deletion request with blockers, audit history and related records. */
export const fetchAdminAccountDeletion = async (id) => {
  const res = await api.get(
    `/admin/account-deletions/${encodeURIComponent(id)}`,
  );
  return res.data;
};

/** Admin/super-admin: cancel a scheduled or blocked request with a required note. */
export const cancelAdminAccountDeletion = async (id, { note } = {}) => {
  const res = await api.post(
    `/admin/account-deletions/${encodeURIComponent(id)}/cancel`,
    { note },
  );
  return res.data;
};

/** Admin/super-admin: append an internal note to a deletion request. */
export const addAdminAccountDeletionNote = async (id, { note } = {}) => {
  const res = await api.post(
    `/admin/account-deletions/${encodeURIComponent(id)}/note`,
    { note },
  );
  return res.data;
};

export default {
  fetchAdminAccountDeletions,
  fetchAdminAccountDeletion,
  cancelAdminAccountDeletion,
  addAdminAccountDeletionNote,
};
