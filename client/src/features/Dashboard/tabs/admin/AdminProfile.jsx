import React, { useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Info,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { uploadProfileImage } from "../../../../api/profile";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  formatDate,
  roleLabel,
} from "../../clientUi";
import {
  ProfileField,
  ProfileFieldList,
  ProfileIdentityCard,
  ProfilePhotoButton,
  ProfileSection,
} from "../../../profile/profileUi";
import AdminTwoFactorCard from "./AdminTwoFactorCard";
import AccountDeletionSection from "../../../profile/AccountDeletionSection";

const AdminProfile = () => {
  const t = useT();
  const { profile, loading, error, fetchProfile, setProfile } =
    useProfile() || {};
  const [notice, setNotice] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleImageChange = async (file) => {
    if (!file) return;
    setNotice(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await uploadProfileImage(formData);
      const url = res?.publicUrls?.[0]?.url || res?.publicUrls?.[0];
      if (!url) {
        throw new Error(t("admin.profile.imageUploadError"));
      }
      setProfile((current) =>
        current ? { ...current, image: String(url) } : current,
      );
      setNotice({ tone: "success", message: t("admin.profile.imageUpdated") });
    } catch (err) {
      setNotice({
        tone: "error",
        message: getErrorMessage(err, t("admin.profile.imageUploadError")),
      });
    } finally {
      setUploading(false);
    }
  };

  const profileError = error;

  if (loading && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("admin.profile.title")}
          description={t("admin.profile.description")}
        />
        <LoadingState label={t("admin.profile.loading")} rows={2} />
      </div>
    );
  }

  if (profileError && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("admin.profile.title")}
          description={t("admin.profile.description")}
        />
        <ErrorState
          title={t("admin.profile.loadErrorTitle", "Profile unavailable")}
          message={getErrorMessage(
            profileError,
            t("admin.profile.loadError"),
          )}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("admin.profile.title")}
          description={t("admin.profile.description")}
        />
        <Card>
          <EmptyState
            icon={UserRound}
            title={t("admin.profile.noDataTitle", "No profile data")}
            description={t("admin.profile.noDataBody")}
            action={
              <Button variant="secondary" onClick={fetchProfile}>
                {t("common.retry")}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const fullName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    profile.email ||
    t("admin.profile.title");
  const notProvided = t("admin.profile.notProvided");

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("admin.profile.title")}
        description={t("admin.profile.description")}
      />

      {profileError && (
        <InlineNotice tone="error">
          {getErrorMessage(profileError, t("admin.profile.loadError"))}
        </InlineNotice>
      )}

      <ProfileIdentityCard
        avatar={
          <Avatar
            src={profile.image}
            name={fullName}
            alt={t("admin.profile.avatarAltNamed", null, { name: fullName })}
            size="lg"
            className="h-24 w-24 text-2xl"
          />
        }
        name={fullName}
        meta={
          <p className="flex min-w-0 items-center gap-2 text-sm text-ink-500">
            <Mail size={15} className="shrink-0" aria-hidden="true" />
            <span className="break-all">
              {profile.email || t("client.profile.noEmail")}
            </span>
          </p>
        }
        badges={
          <>
            <Badge tone="slate">{roleLabel(profile.role, t)}</Badge>
            {profile.isVerified ? (
              <Badge tone="green">
                <BadgeCheck size={13} aria-hidden="true" />
                {t("home.verified")}
              </Badge>
            ) : (
              <Badge tone="amber">{t("admin.status.notVerified")}</Badge>
            )}
            {profile.identityVerified && (
              <Badge tone="green">
                <ShieldCheck size={13} aria-hidden="true" />
                {t("admin.profile.identityVerifiedBadge")}
              </Badge>
            )}
          </>
        }
        actions={
          <ProfilePhotoButton
            id="admin-profile-photo"
            onFile={handleImageChange}
            onError={(message) =>
              setNotice(message ? { tone: "error", message } : null)
            }
            uploading={uploading}
            label={t("admin.profile.changeAvatar")}
            uploadingLabel={t("client.profile.uploading")}
            hint={t("admin.profile.photoHint")}
            error={notice?.tone === "error" ? notice.message : ""}
            typeError={t("admin.profile.imageTypeError")}
            sizeError={t("admin.profile.imageSizeError")}
          />
        }
      >
        {notice?.tone === "success" && (
          <div className="mt-4">
            <InlineNotice tone="success">{notice.message}</InlineNotice>
          </div>
        )}
      </ProfileIdentityCard>

      <ProfileSection title={t("admin.profile.details")}>
        <ProfileFieldList>
          <ProfileField
            label={t("common.firstName")}
            value={profile.firstName}
            fallback={notProvided}
          />
          <ProfileField
            label={t("common.lastName")}
            value={profile.lastName}
            fallback={notProvided}
          />
          <ProfileField
            label={t("common.email")}
            value={profile.email}
            fallback={notProvided}
            icon={Mail}
            className="sm:col-span-2"
          />
          <ProfileField
            label={t("admin.profile.dob")}
            value={profile.dob ? formatDate(profile.dob, notProvided) : ""}
            fallback={notProvided}
            icon={CalendarDays}
          />
          <ProfileField
            label={t("admin.profile.roleLabel")}
            value={roleLabel(profile.role, t)}
          />
          <ProfileField label={t("admin.profile.accountStatus")}>
            {profile.isVerified ? (
              <Badge tone="green">
                <BadgeCheck size={13} aria-hidden="true" />
                {t("home.verified")}
              </Badge>
            ) : (
              <Badge tone="amber">{t("admin.status.notVerified")}</Badge>
            )}
          </ProfileField>
          <ProfileField
            label={t("admin.profile.memberSince")}
            value={
              profile.createdAt ? formatDate(profile.createdAt, notProvided) : ""
            }
            fallback={notProvided}
          />
        </ProfileFieldList>
        <div className="flex items-start gap-2.5 border-t border-paper-line bg-paper-subtle px-5 py-4 text-[13px] leading-5 text-ink-600 sm:px-6">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>{t("admin.profile.managedNote")}</p>
        </div>
      </ProfileSection>

      <AdminTwoFactorCard />

      <AccountDeletionSection role={profile.role || "admin"} />
    </div>
  );
};

export default AdminProfile;
