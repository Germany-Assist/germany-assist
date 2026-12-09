import { api } from "./client";

/**
 * Platform documentation is served by the API so the in-app page always
 * reflects the repository README. Only super admins can read it.
 */
export async function fetchPlatformReadme() {
  const res = await api.get("/docs/readme");
  return res.data;
}
