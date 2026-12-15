import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  CheckCircle2,
  Heart,
  Mail,
  MailWarning,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { uploadProfileImage } from "../../../../api/profile";
import { resendVerificationEmail } from "../../../../api/authService";
import { useT } from "../../../../i18n/index.jsx";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  InlineNotice,
  LinkButton,
  LoadingState,
  PageHeader,
  errorText,
  formatDate,
  roleLabel,
} from "../../clientUi";

export default function ClientProfile() {
  const t = useT();
  const { profile, loading, error, fetchProfile, setProfile } = useProfile();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [verificationState, setVerificationState] = useState({
    loading: false,
    message: "",
    tone: "success",
  });
  const fileInputRef = useRef(null);

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setUploadError("");

    if (!file.type.startsWith("image/")) {
      setUploadError(t("client.profile.imageTypeError"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError(t("client.profile.imageSizeError"));
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploading(true);
    try {
      const response = await uploadProfileImage(formData);
      const url = response?.publicUrls?.[0]?.url;
      if (!url) throw new Error(t("client.profile.uploadMissingUrl"));
      setProfile((current) => (current ? { ...current, image: url } : current));
      setVerificationState({
        loading: false,
        message: t("client.profile.uploadSuccess"),
        tone: "success",
      });
    } catch (err) {
      setUploadError(errorText(err, t("client.profile.uploadError"), t));
    } finally {
      setUploading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!profile?.email || verificationState.loading) return;
    setVerificationState({ loading: true, message: "", tone: "success" });
    try {
      await resendVerificationEmail(profile.email);
      setVerificationState({
        loading: false,
        message: t("client.profile.verificationSent", null, {
          email: profile.email,
        }),
        tone: "success",
      });
    } catch (err) {
      setVerificationState({
        loading: false,
        message: errorText(err, t("client.profile.verificationError"), t),
        tone: "error",
      });
    }
  };

  if (loading && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("client.profile.title")}
          description={t("client.profile.loadingDescription")}
        />
        <LoadingState label={t("client.profile.loading")} rows={3} />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title={t("client.profile.title")} />
        <ErrorState
          title={t("client.profile.unavailable")}
          message={errorText(error, t("client.profile.loadError"), t)}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-5">
        <PageHeader title={t("client.profile.title")} />
        <Card>
          <EmptyState
            icon={UserRound}
            title={t("client.profile.noDataTitle")}
            description={t("client.profile.noDataBody")}
            action={
              <Button
                variant="secondary"
                icon={RefreshCw}
                onClick={fetchProfile}
              >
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
    t("client.profile.yourAccount");
  const favorites = Array.isArray(profile.favorites) ? profile.favorites : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.profile.title")}
        description={t("client.profile.description")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={fetchProfile}
          >
            {t("client.common.refresh")}
          </Button>
        }
      />

      {error && (
        <InlineNotice tone="error">
          {errorText(error, t("client.profile.loadError"), t)}
        </InlineNotice>
      )}

      {verificationState.message && (
        <InlineNotice tone={verificationState.tone}>
          {verificationState.message}
        </InlineNotice>
      )}

      <Card>
        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <Avatar
              src={profile.image}
              name={fullName}
              size="lg"
              className="h-24 w-24 text-2xl"
            />
            <div>
              <input
                ref={fileInputRef}
                id="profile-photo"
                type="file"
                accept="image/*"
                disabled={uploading}
                className="peer sr-only"
                onChange={handleImageChange}
                aria-describedby={
                  uploadError ? "profile-photo-error" : "profile-photo-hint"
                }
              />
              <label
                htmlFor="profile-photo"
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-ink-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-ink-500 hover:text-ink-900 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-900 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                {uploading ? (
                  <RefreshCw
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Camera size={16} aria-hidden="true" />
                )}
                {uploading
                  ? t("client.profile.uploading")
                  : t("client.profile.changePhoto")}
              </label>
              <p
                id="profile-photo-hint"
                className="mt-1.5 text-center text-xs text-ink-500 sm:text-left"
              >
                {t("client.profile.photoHint")}
              </p>
              {uploadError && (
                <p
                  id="profile-photo-error"
                  role="alert"
                  className="mt-1.5 text-center text-xs text-rose-700 sm:text-left"
                >
                  {uploadError}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink-950">
              {fullName}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-500">
              <Mail size={15} aria-hidden="true" />
              {profile.email || t("client.profile.noEmail")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="slate">
                {profile.role
                  ? roleLabel(profile.role, t)
                  : t("client.sidebar.member")}
              </Badge>
              {profile.isVerified ? (
                <Badge tone="green">
                  <BadgeCheck size={13} aria-hidden="true" />
                  {t("client.profile.emailVerified")}
                </Badge>
              ) : (
                <Badge tone="amber">
                  <MailWarning size={13} aria-hidden="true" />
                  {t("client.profile.emailNotVerified")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {!profile.isVerified && (
          <div className="flex flex-col gap-3 border-t border-ink-100 bg-amber-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 text-sm text-amber-900">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p>{t("client.profile.verifyPrompt")}</p>
            </div>
            <Button
              variant="secondary"
              loading={verificationState.loading}
              onClick={handleResendVerification}
              disabled={!profile.email}
            >
              {t("client.profile.resend")}
            </Button>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t("client.profile.accountDetails")} />
          <dl className="grid gap-5 p-5 sm:grid-cols-2">
            <Detail label={t("common.firstName")} value={profile.firstName} />
            <Detail label={t("common.lastName")} value={profile.lastName} />
            <Detail label={t("common.email")} value={profile.email} />
            <Detail
              label={t("client.profile.dob")}
              value={profile.dob ? formatDate(profile.dob) : null}
              icon={CalendarDays}
            />
            <Detail
              label={t("client.profile.accountType")}
              value={
                profile.relatedType ? roleLabel(profile.relatedType, t) : null
              }
            />
            <Detail
              label={t("client.profile.emailVerification")}
              value={
                profile.isVerified
                  ? t("home.verified")
                  : t("client.profile.notVerified")
              }
            />
          </dl>
        </Card>

        <Card>
          <CardHeader
            title={t("client.profile.savedServicesCount", null, {
              count: favorites.length,
            })}
            actions={
              <Link
                to="/dashboard/favorite"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-ink-900 hover:text-ink-950"
              >
                {t("client.profile.manage")}
              </Link>
            }
          />
          {favorites.length === 0 ? (
            <EmptyState
              icon={Heart}
              title={t("client.profile.nothingSaved")}
              description={t("client.profile.nothingSavedBody")}
              action={
                <LinkButton to="/services" variant="secondary" icon={Sparkles}>
                  {t("home.browseServices")}
                </LinkButton>
              }
            />
          ) : (
            <ul className="divide-y divide-ink-100">
              {favorites.slice(0, 4).map((favorite) => (
                <li key={favorite.id || favorite.service?.id}>
                  <Link
                    to={
                      favorite.service?.id
                        ? `/service/${favorite.service.id}`
                        : "/services"
                    }
                    className="block px-5 py-3 transition hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900"
                  >
                    <span className="block truncate text-sm font-semibold text-ink-950">
                      {favorite.service?.title ||
                        t("client.favorites.savedService")}
                    </span>
                    {favorite.service?.description && (
                      <span className="mt-0.5 line-clamp-1 block text-sm text-ink-500">
                        {favorite.service.description}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t("client.profile.usefulLinks")}
          description={t("client.profile.usefulLinksDescription")}
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickLink
            to="/dashboard/orders"
            icon={ShoppingBag}
            label={t("client.orders.title")}
          />
          <QuickLink
            to="/dashboard/favorite"
            icon={Heart}
            label={t("home.savedServices")}
          />
          <QuickLink
            to="/dashboard/disputes"
            icon={ShieldCheck}
            label={t("client.common.disputeCentre")}
          />
          <QuickLink
            to="/services"
            icon={Sparkles}
            label={t("home.browseServices")}
          />
        </div>
      </Card>

      <div className="flex items-center gap-2 text-sm text-ink-500">
        <CheckCircle2 size={16} aria-hidden="true" />
        {t("client.profile.managedBySupport")}
      </div>
    </div>
  );
}

function Detail({ label, value, icon: Icon }) {
  const t = useT();
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
        {label}
      </dt>
      <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
        {Icon && <Icon size={15} className="text-ink-500" aria-hidden="true" />}
        {value || t("client.common.notProvided")}
      </dd>
    </div>
  );
}

function QuickLink({ to, icon, label }) {
  const Icon = icon;
  return (
    <Link
      to={to}
      className="flex min-h-12 items-center gap-3 rounded-xl border border-ink-200 px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-ink-300 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <Icon size={17} className="text-ink-900" aria-hidden="true" />
      {label}
    </Link>
  );
}
