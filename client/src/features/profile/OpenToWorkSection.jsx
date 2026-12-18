import React, { useState } from "react";
import { Briefcase } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import { useProfile } from "../../contexts/ProfileContext";
import { setOpenToWork } from "../../api/employerPortalApi";
import { Button, InlineNotice, errorText } from "../Dashboard/clientUi";
import { ProfileSection } from "./profileUi";

/**
 * "Open to work" opt-in (ADR 0015 §3.4.1). Default off — explicit, granular,
 * revocable consent is the lawful basis for exposing the profile to verified
 * employers in candidate search. Email and phone are never shared. Rendered in
 * the client profile alongside the other account sections.
 */
export default function OpenToWorkSection() {
  const t = useT();
  const { profile, fetchProfile } = useProfile();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const enabled = Boolean(profile?.openToWork);

  const toggle = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await setOpenToWork(!enabled);
      await fetchProfile?.();
      setNotice({
        tone: "success",
        text: t(enabled ? "employer.openToWork.disabled" : "employer.openToWork.enabled"),
      });
    } catch (err) {
      setNotice({ tone: "error", text: errorText(err, t("employer.join.errorGeneric"), t) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfileSection
      title={t("employer.openToWork.title")}
      description={t("employer.openToWork.description")}
      actions={
        <Button
          variant={enabled ? "secondary" : "primary"}
          icon={Briefcase}
          onClick={toggle}
          loading={saving}
          aria-pressed={enabled}
        >
          {enabled ? t("employer.openToWork.enabled") : t("employer.openToWork.disabled")}
        </Button>
      }
    >
      <div className="px-5 py-4 sm:px-6">
        {notice && <InlineNotice tone={notice.tone}>{notice.text}</InlineNotice>}
        <p className="mt-1 text-[13px] leading-5 text-ink-500" role="status">
          {enabled
            ? t("employer.openToWork.enabled")
            : t("employer.openToWork.disabled")}
        </p>
      </div>
    </ProfileSection>
  );
}
