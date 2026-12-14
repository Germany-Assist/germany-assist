import { api } from "./client";

export const fetchChangelog = async () => {
  const res = await api.get("/changelog/");
  return (
    res.data?.data || {
      entries: [],
      repoUrl: "https://github.com/Germany-Assist/germany-assist",
      deployed: { commit: null, deployedAt: null },
    }
  );
};
