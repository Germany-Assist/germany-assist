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
} from "../../clientUi";

export default function ClientProfile() {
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
    if (!file) return;
    setUploadError("");

    if (!file.type.startsWith("image/")) {
      setUploadError("Choose an image file (JPEG, PNG or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("The image must be 5 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploading(true);
    try {
      const response = await uploadProfileImage(formData);
      const url = response?.publicUrls?.[0]?.url;
      if (!url) throw new Error("The upload did not return an image URL.");
      setProfile((current) => (current ? { ...current, image: url } : current));
      setVerificationState({
        loading: false,
        message: "Your profile photo was updated.",
        tone: "success",
      });
    } catch (err) {
      setUploadError(errorText(err, "The photo could not be uploaded. Try again."));
    } finally {
      setUploading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!profile?.email) return;
    setVerificationState({ loading: true, message: "", tone: "success" });
    try {
      await resendVerificationEmail(profile.email);
      setVerificationState({
        loading: false,
        message: `Verification email sent to ${profile.email}.`,
        tone: "success",
      });
    } catch (err) {
      setVerificationState({
        loading: false,
        message: errorText(err, "The verification email could not be sent."),
        tone: "error",
      });
    }
  };

  if (loading && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title="Your profile" description="Loading your account details…" />
        <LoadingState label="Loading profile" rows={3} />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title="Your profile" />
        <ErrorState
          title="Profile unavailable"
          message={errorText(error, "Could not load your profile.")}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-5">
        <PageHeader title="Your profile" />
        <Card>
          <EmptyState
            icon={UserRound}
            title="No profile data"
            description="We could not find your account details. Refresh the page or sign in again."
            action={
              <Button variant="secondary" icon={RefreshCw} onClick={fetchProfile}>
                Try again
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const fullName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Your account";
  const favorites = Array.isArray(profile.favorites) ? profile.favorites : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Your profile"
        description="These are the account details Germany Assist uses for your orders and messages."
      />

      {verificationState.message && (
        <InlineNotice tone={verificationState.tone}>
          {verificationState.message}
        </InlineNotice>
      )}

      <Card>
        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <Avatar src={profile.image} name={fullName} size="lg" className="h-24 w-24 text-2xl" />
            <div>
              <input
                ref={fileInputRef}
                id="profile-photo"
                type="file"
                accept="image/*"
                className="peer sr-only"
                onChange={handleImageChange}
                aria-describedby={uploadError ? "profile-photo-error" : "profile-photo-hint"}
              />
              <label
                htmlFor="profile-photo"
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-700 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                {uploading ? (
                  <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Camera size={16} aria-hidden="true" />
                )}
                {uploading ? "Uploading…" : "Change photo"}
              </label>
              <p id="profile-photo-hint" className="mt-1.5 text-center text-xs text-slate-500 sm:text-left">
                JPEG, PNG or WebP, up to 5 MB.
              </p>
              {uploadError && (
                <p id="profile-photo-error" role="alert" className="mt-1.5 text-center text-xs text-rose-700 sm:text-left">
                  {uploadError}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {fullName}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
              <Mail size={15} aria-hidden="true" />
              {profile.email || "No email on file"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="slate">{profile.role ? profile.role.replaceAll("_", " ") : "Member"}</Badge>
              {profile.isVerified ? (
                <Badge tone="green">
                  <BadgeCheck size={13} aria-hidden="true" />
                  Email verified
                </Badge>
              ) : (
                <Badge tone="amber">
                  <MailWarning size={13} aria-hidden="true" />
                  Email not verified
                </Badge>
              )}
            </div>
          </div>
        </div>

        {!profile.isVerified && (
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-amber-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 text-sm text-amber-900">
              <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Verify your email address so we can send order and dispute updates.
              </p>
            </div>
            <Button
              variant="secondary"
              loading={verificationState.loading}
              onClick={handleResendVerification}
              disabled={!profile.email}
            >
              Resend verification email
            </Button>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Account details" />
          <dl className="grid gap-5 p-5 sm:grid-cols-2">
            <Detail label="First name" value={profile.firstName} />
            <Detail label="Last name" value={profile.lastName} />
            <Detail label="Email" value={profile.email} />
            <Detail
              label="Date of birth"
              value={profile.dob ? formatDate(profile.dob) : null}
              icon={CalendarDays}
            />
            <Detail
              label="Account type"
              value={profile.relatedType ? String(profile.relatedType).replaceAll("_", " ") : null}
            />
            <Detail
              label="Email verification"
              value={profile.isVerified ? "Verified" : "Not verified"}
            />
          </dl>
        </Card>

        <Card>
          <CardHeader
            title={`Saved services (${favorites.length})`}
            actions={
              <Link
                to="/dashboard/favorite"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-sky-700 hover:text-sky-800"
              >
                Manage
              </Link>
            }
          />
          {favorites.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Nothing saved yet"
              description="Save a service from its page to find it here later."
              action={
                <LinkButton to="/services" variant="secondary" icon={Sparkles}>
                  Browse services
                </LinkButton>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {favorites.slice(0, 4).map((favorite) => (
                <li key={favorite.id || favorite.service?.id}>
                  <Link
                    to={favorite.service?.id ? `/service/${favorite.service.id}` : "/services"}
                    className="block px-5 py-3 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700"
                  >
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {favorite.service?.title || "Saved service"}
                    </span>
                    {favorite.service?.description && (
                      <span className="mt-0.5 line-clamp-1 block text-sm text-slate-500">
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
          title="Useful links"
          description="Everything else in your client account."
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickLink to="/dashboard/orders" icon={ShoppingBag} label="Your orders" />
          <QuickLink to="/dashboard/favorite" icon={Heart} label="Saved services" />
          <QuickLink to="/dashboard/disputes" icon={ShieldCheck} label="Dispute centre" />
          <QuickLink to="/services" icon={Sparkles} label="Browse services" />
        </div>
      </Card>

      <div className="flex items-center gap-2 text-sm text-slate-500">
        <CheckCircle2 size={16} aria-hidden="true" />
        Profile details are managed by Germany Assist support. Contact support if
        something is incorrect.
      </div>
    </div>
  );
}

function Detail({ label, value, icon: Icon }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800">
        {Icon && <Icon size={15} className="text-slate-400" aria-hidden="true" />}
        {value || "Not provided"}
      </dd>
    </div>
  );
}

function QuickLink({ to, icon, label }) {
  const Icon = icon;
  return (
    <Link
      to={to}
      className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
    >
      <Icon size={17} className="text-sky-700" aria-hidden="true" />
      {label}
    </Link>
  );
}
