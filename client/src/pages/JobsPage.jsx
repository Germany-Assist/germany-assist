import React from "react";
import MaintenancePage from "./MaintenancePage";
import { useT } from "../i18n";

function JobsPage() {
  const t = useT();
  return (
    <MaintenancePage
      eyebrow={t("nav.jobs")}
      title={t("public.jobs.title", "Jobs are coming soon")}
      description={t(
        "public.jobs.description",
        "We're building a verified job board for people moving to Germany. Until it launches, you can find visa, housing, and career support in the service catalogue, or join a free live session.",
      )}
    />
  );
}

export default JobsPage;
