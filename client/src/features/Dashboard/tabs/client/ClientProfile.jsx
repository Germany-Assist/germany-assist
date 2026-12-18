import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  Clock3,
  Compass,
  Info,
  Mail,
  MailWarning,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { uploadProfileImage } from "../../../../api/profile";
import {
  changePassword,
  requestPasswordSetupCode,
  resendVerificationEmail,
  setupPassword,
} from "../../../../api/authService";
import {
  fetchClientVerification,
  fetchOnboarding,
} from "../../../../api/clientUserApis";
import { useLanguage, useT } from "../../../../i18n/index.jsx";
import { reportProblemLink } from "../../../support/reportProblemLink";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  InlineNotice,
  Input,
  LinkButton,
  PageHeader,
  Skeleton,
  errorText,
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
import AccountDeletionSection from "../../../profile/AccountDeletionSection";
import OpenToWorkSection from "../../../profile/OpenToWorkSection";
import OpportunityRequestsSection from "../../../profile/OpportunityRequestsSection";

const VERIFICATION_STATUS = {
  approved: {
    tone: "green",
    Icon: ShieldCheck,
    labelKey: "client.verification.status.approved",
    helpKey: "client.verification.panel.approvedHelp",
  },
  pending: {
    tone: "amber",
    Icon: Clock3,
    labelKey: "client.verification.status.pending",
    helpKey: "client.verification.panel.pendingHelp",
  },
  rejected: {
    tone: "red",
    Icon: ShieldAlert,
    labelKey: "client.verification.status.rejected",
    helpKey: "client.verification.panel.rejectedHelp",
  },
  adminRequest: {
    tone: "indigo",
    Icon: ShieldAlert,
    labelKey: "client.verification.status.adminRequest",
    helpKey: "client.verification.panel.adminRequestHelp",
  },
  none: {
    tone: "slate",
    Icon: ShieldCheck,
    labelKey: "client.verification.status.notStarted",
    helpKey: "client.verification.panel.notStartedHelp",
  },
};

const ONBOARDING_FIELDS = [
  {
    key: "background",
    type: "background",
    labelKey: "client.onboarding.step.background",
  },
  {
    key: "objective",
    type: "objective",
    labelKey: "client.onboarding.step.objective",
  },
  {
    key: "readiness",
    type: "readiness",
    labelKey: "client.onboarding.step.readiness",
  },
  {
    key: "germanLevel",
    type: "level",
    labelKey: "client.onboarding.step.german",
  },
  {
    key: "englishLevel",
    type: "level",
    labelKey: "client.onboarding.step.english",
  },
  {
    key: "city",
    type: "text",
    labelKey: "client.onboarding.step.city",
  },
  {
    key: "nationality",
    type: "text",
    labelKey: "client.profile.nationality",
  },
  {
    key: "countryOfResidence",
    type: "text",
    labelKey: "client.profile.countryOfResidence",
  },
];

const BACKGROUND_KEYS = {
  student: "client.onboarding.background.student",
  job_seeker: "client.onboarding.background.jobSeeker",
  skilled_worker: "client.onboarding.background.skilledWorker",
  ausbildung: "client.onboarding.background.ausbildung",
  other: "client.onboarding.background.other",
};

const OBJECTIVE_KEYS = {
  study: "client.onboarding.objective.study",
  work: "client.onboarding.objective.work",
  ausbildung: "client.onboarding.objective.ausbildung",
  relocation: "client.onboarding.objective.relocation",
};

const READINESS_KEYS = {
  exploring: "client.onboarding.readiness.exploring",
  preparing: "client.onboarding.readiness.preparing",
  ready_to_apply: "client.onboarding.readiness.readyToApply",
  already_moving: "client.onboarding.readiness.alreadyMoving",
};

const LEVEL_KEYS = {
  none: "client.onboarding.level.none",
  native: "client.onboarding.level.native",
};

function onboardingLabel(field, value, t) {
  if (!value) return t("client.onboarding.notSet");
  if (field.type === "background") {
    return t(BACKGROUND_KEYS[value] || value);
  }
  if (field.type === "objective") {
    return t(OBJECTIVE_KEYS[value] || value);
  }
  if (field.type === "readiness") {
    return t(READINESS_KEYS[value] || value);
  }
  if (field.type === "level") {
    const key = LEVEL_KEYS[value];
    return key ? t(key) : String(value).toUpperCase();
  }
  return String(value);
}

function ClientProfileSkeleton({ t }) {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t("client.profile.loading")}</span>
      <PageHeader
        title={t("client.profile.title")}
        description={t("client.profile.description")}
      />
      <Card>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <Skeleton className="h-[88px] w-[88px] rounded-full" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="h-4 w-64 max-w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-11 w-32 rounded-full" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <div className="space-y-4 p-5 sm:p-6">
              <Skeleton className="h-5 w-40" />
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-32 max-w-full" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
          <Card>
            <div className="space-y-4 p-5 sm:p-6">
              <Skeleton className="h-5 w-36" />
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-36 max-w-full" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <div className="space-y-3 p-5 sm:p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-28 rounded-full" />
              <Skeleton className="h-11 w-44 rounded-full" />
            </div>
          </Card>
          <Card>
            <div className="space-y-4 p-5 sm:p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ClientProfile() {
  const t = useT();
  const { language } = useLanguage();
  const { profile, loading, error, fetchProfile, setProfile } = useProfile();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [verificationState, setVerificationState] = useState({
    loading: false,
    message: "",
    tone: "success",
  });
  const [onboarding, setOnboarding] = useState({
    status: "loading",
    data: null,
  });
  const [identity, setIdentity] = useState({
    status: "loading",
    latest: null,
  });
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(null);
  const [setupForm, setSetupForm] = useState({
    code: "",
    next: "",
    confirm: "",
    totp: "",
  });
  const [setupErrors, setSetupErrors] = useState({});
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupCode, setSetupCode] = useState({
    sending: false,
    sent: false,
    requiresTotp: false,
  });

  const loadOnboarding = useCallback(async () => {
    setOnboarding({ status: "loading", data: null });
    try {
      const response = await fetchOnboarding();
      const answers =
        response && typeof response.answers === "object" && response.answers
          ? response.answers
          : {};
      setOnboarding({
        status: "ready",
        data: {
          completed: Boolean(response?.completed),
          completedAt: response?.completedAt || null,
          answers,
        },
      });
    } catch {
      setOnboarding({ status: "error", data: null });
    }
  }, []);

  const loadIdentityVerification = useCallback(async () => {
    setIdentity({ status: "loading", latest: null });
    try {
      const response = await fetchClientVerification();
      const requests = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];
      const latest =
        requests
          .filter((request) => request?.type === "identity")
          .sort((left, right) => {
            const leftDate = new Date(
              left.updatedAt || left.createdAt || 0,
            ).getTime();
            const rightDate = new Date(
              right.updatedAt || right.createdAt || 0,
            ).getTime();
            return rightDate - leftDate;
          })[0] || null;
      setIdentity({ status: "ready", latest });
    } catch {
      setIdentity({ status: "error", latest: null });
    }
  }, []);

  useEffect(() => {
    loadOnboarding();
    loadIdentityVerification();
  }, [loadOnboarding, loadIdentityVerification]);

  const handleImageChange = async (file) => {
    if (!file || uploading) return;
    setUploadError("");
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

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (passwordSaving) return;
    const errors = {};
    if (!passwordForm.current) {
      errors.current = t("client.profile.currentPasswordRequired");
    }
    if (!passwordForm.next) {
      errors.next = t("client.profile.newPasswordRequired");
    } else if (
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(
        passwordForm.next,
      )
    ) {
      errors.next = t("client.profile.passwordPolicyError");
    }
    if (!passwordForm.confirm) {
      errors.confirm = t("client.profile.confirmPasswordRequired");
    } else if (passwordForm.next !== passwordForm.confirm) {
      errors.confirm = t("client.profile.passwordMismatch");
    }
    setPasswordErrors(errors);
    setPasswordNotice(null);
    if (Object.keys(errors).length > 0) return;

    setPasswordSaving(true);
    try {
      await changePassword({
        password: passwordForm.current,
        newPassword: passwordForm.next,
      });
      setPasswordForm({ current: "", next: "", confirm: "" });
      setPasswordErrors({});
      setPasswordNotice({
        tone: "success",
        message: t("client.profile.passwordUpdated"),
      });
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === "INVALID_CURRENT_PASSWORD") {
        // Inline beneath the current-password field — never the confirm
        // field and never a form-level session notice.
        setPasswordErrors((current) => ({
          ...current,
          current: t("client.profile.currentPasswordWrong"),
        }));
      } else if (code === "PASSWORD_SETUP_REQUIRED") {
        setProfile((current) =>
          current ? { ...current, hasPassword: false } : current,
        );
        setPasswordNotice({
          tone: "error",
          message: t("auth.passwordSetup.required"),
        });
      } else {
        setPasswordNotice({
          tone: "error",
          message: errorText(err, t("client.profile.passwordError"), t),
        });
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSendSetupCode = async () => {
    if (setupCode.sending || !profile?.email) return;
    setSetupCode((current) => ({ ...current, sending: true }));
    setPasswordNotice(null);
    try {
      const result = await requestPasswordSetupCode({ locale: language });
      setSetupCode({
        sending: false,
        sent: true,
        requiresTotp: Boolean(result?.requiresTotp),
      });
      setPasswordNotice({
        tone: "success",
        message: t("auth.passwordSetup.codeSent", { email: profile.email }),
      });
    } catch (err) {
      setSetupCode((current) => ({ ...current, sending: false }));
      setPasswordNotice({
        tone: "error",
        message: errorText(err, t("auth.passwordSetup.codeSendError"), t),
      });
    }
  };

  const handlePasswordSetup = async (event) => {
    event.preventDefault();
    if (setupSaving) return;
    const errors = {};
    if (!setupForm.code.trim()) {
      errors.code = t("auth.passwordSetup.codeRequired");
    }
    if (!setupForm.next) {
      errors.next = t("client.profile.newPasswordRequired");
    } else if (
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(
        setupForm.next,
      )
    ) {
      errors.next = t("client.profile.passwordPolicyError");
    }
    if (!setupForm.confirm) {
      errors.confirm = t("client.profile.confirmPasswordRequired");
    } else if (setupForm.next !== setupForm.confirm) {
      errors.confirm = t("client.profile.passwordMismatch");
    }
    if (setupCode.requiresTotp && !setupForm.totp.trim()) {
      errors.totp = t("auth.passwordSetup.totpRequired");
    }
    setSetupErrors(errors);
    setPasswordNotice(null);
    if (Object.keys(errors).length > 0) return;

    setSetupSaving(true);
    try {
      await setupPassword({
        code: setupForm.code.trim(),
        newPassword: setupForm.next,
        ...(setupCode.requiresTotp
          ? { totpCode: setupForm.totp.trim() }
          : {}),
      });
      setSetupForm({ code: "", next: "", confirm: "", totp: "" });
      setSetupErrors({});
      setSetupCode({ sending: false, sent: false, requiresTotp: false });
      setProfile((current) =>
        current ? { ...current, hasPassword: true } : current,
      );
      setPasswordNotice({
        tone: "success",
        message: t("auth.passwordSetup.success"),
      });
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === "INVALID_PASSWORD_SETUP_CODE") {
        setSetupErrors({ code: t("auth.passwordSetup.codeInvalid") });
      } else if (code === "EXPIRED_PASSWORD_SETUP_CODE") {
        setSetupErrors({ code: t("auth.passwordSetup.codeExpired") });
      } else if (code === "TOTP_CODE_REQUIRED") {
        setSetupCode((current) => ({ ...current, requiresTotp: true }));
        setSetupErrors({ totp: t("auth.passwordSetup.totpRequired") });
      } else if (code === "INVALID_TOTP_CODE") {
        setSetupErrors({ totp: t("auth.passwordSetup.totpInvalid") });
      } else if (code === "PASSWORD_ALREADY_SET") {
        setProfile((current) =>
          current ? { ...current, hasPassword: true } : current,
        );
        setPasswordNotice({
          tone: "error",
          message: t("auth.passwordSetup.alreadySet"),
        });
      } else {
        setPasswordNotice({
          tone: "error",
          message: errorText(err, t("auth.passwordSetup.error"), t),
        });
      }
    } finally {
      setSetupSaving(false);
    }
  };

  if (loading && !profile) {
    return <ClientProfileSkeleton t={t} />;
  }

  if (error && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("client.profile.title")}
          description={t("client.profile.description")}
        />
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
        <PageHeader
          title={t("client.profile.title")}
          description={t("client.profile.description")}
        />
        <Card>
          <EmptyState
            icon={Compass}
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
  // Only an explicit hasPassword === false switches to the first-time setup
  // form; undefined/true keeps the change form.
  const passwordSetupMode = profile.hasPassword === false;
  const verificationStatus = identity.latest?.status || "none";
  const verificationConfig =
    VERIFICATION_STATUS[verificationStatus] || VERIFICATION_STATUS.none;
  const VerificationIcon = verificationConfig.Icon;
  const answers = onboarding.data?.answers || {};
  const hasOnboardingAnswers = Object.values(answers).some(Boolean);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.profile.title")}
        description={t("client.profile.description")}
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

      <ProfileIdentityCard
        avatar={
          <Avatar
            src={profile.image}
            name={fullName}
            size="lg"
            className="h-[88px] w-[88px] text-2xl"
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
          </>
        }
        actions={
          <ProfilePhotoButton
            id="profile-photo"
            onFile={handleImageChange}
            onError={setUploadError}
            uploading={uploading}
            label={t("client.profile.changePhoto")}
            uploadingLabel={t("client.profile.uploading")}
            hint={t("client.profile.photoHint")}
            error={uploadError}
            typeError={t("client.profile.imageTypeError")}
            sizeError={t("client.profile.imageSizeError")}
            className="sm:items-end"
          />
        }
        footer={
          !profile.isVerified ? (
            <div className="flex flex-col gap-3 border-t border-amber-200 bg-amber-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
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
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 space-y-4">
          <ProfileSection
            title={t("client.profile.relocationProfile")}
            description={t("client.profile.relocationDescription")}
            actions={
              hasOnboardingAnswers ? (
                <LinkButton
                  to="/onboarding"
                  variant="secondary"
                  icon={Pencil}
                >
                  {t("client.profile.editAnswers")}
                </LinkButton>
              ) : null
            }
          >
            {onboarding.status === "loading" ? (
              <div
                className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
                role="status"
                aria-live="polite"
              >
                <span className="sr-only">
                  {t("client.onboarding.loading")}
                </span>
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-32 max-w-full" />
                  </div>
                ))}
              </div>
            ) : onboarding.status === "error" ? (
              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <p className="text-sm text-ink-600">
                  {t("client.profile.relocationLoadError")}
                </p>
                <Button
                  variant="secondary"
                  icon={RefreshCw}
                  onClick={loadOnboarding}
                >
                  {t("common.retry")}
                </Button>
              </div>
            ) : !hasOnboardingAnswers ? (
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <p className="max-w-xl text-sm leading-6 text-ink-600">
                  {t("client.profile.relocationEmpty")}
                </p>
                <LinkButton to="/onboarding" variant="primary">
                  {t("client.onboarding.promptAction")}
                </LinkButton>
              </div>
            ) : (
              <ProfileFieldList className="sm:grid-cols-2">
                {ONBOARDING_FIELDS.map((field) => {
                  const value = answers[field.key];
                  if (
                    !value &&
                    (field.key === "nationality" ||
                      field.key === "countryOfResidence")
                  ) {
                    return null;
                  }
                  return (
                    <ProfileField
                      key={field.key}
                      label={t(field.labelKey)}
                      value={onboardingLabel(field, value, t)}
                    />
                  );
                })}
              </ProfileFieldList>
            )}
          </ProfileSection>

          <ProfileSection title={t("client.profile.accountDetails")}>
            <ProfileFieldList>
              <ProfileField
                label={t("common.firstName")}
                value={profile.firstName}
                fallback={t("client.common.notProvided")}
              />
              <ProfileField
                label={t("common.lastName")}
                value={profile.lastName}
                fallback={t("client.common.notProvided")}
              />
              <ProfileField
                label={t("common.email")}
                value={profile.email}
                fallback={t("client.common.notProvided")}
                icon={Mail}
                className="sm:col-span-2"
              />
              <ProfileField
                label={t("client.profile.dob")}
                value={
                  profile.dob
                    ? formatDate(profile.dob, t("client.common.notProvided"))
                    : ""
                }
                fallback={t("client.common.notProvided")}
                icon={CalendarDays}
              />
              <ProfileField
                label={t("client.profile.memberSince")}
                value={
                  profile.createdAt
                    ? formatDate(
                        profile.createdAt,
                        t("client.common.notProvided"),
                      )
                    : ""
                }
                fallback={t("client.common.notProvided")}
              />
              {profile.phoneNumber && (
                <ProfileField
                  label={t("client.profile.phone")}
                  value={profile.phoneNumber}
                  fallback={t("client.common.notProvided")}
                />
              )}
            </ProfileFieldList>
            <div className="flex items-start gap-2.5 border-t border-paper-line bg-paper-subtle px-5 py-4 text-[13px] leading-5 text-ink-600 sm:px-6">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                {t("client.profile.legalDetailsNote")}{" "}
                <Link
                  to={reportProblemLink({
                    from: "/dashboard/profile",
                    category: "account",
                  })}
                  className="inline-flex min-h-11 items-center font-medium text-brand-800 underline underline-offset-4 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("client.profile.contactSupport")}
                </Link>
              </p>
            </div>
          </ProfileSection>
        </div>

        <div className="min-w-0 space-y-4">
          <ProfileSection title={t("client.verification.title")}>
            <div className="space-y-4 p-5 sm:p-6">
              {identity.status === "loading" ? (
                <div
                  className="space-y-3"
                  role="status"
                  aria-live="polite"
                >
                  <span className="sr-only">
                    {t("client.verification.loading")}
                  </span>
                  <Skeleton className="h-6 w-32 rounded-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-11 w-44 rounded-full" />
                </div>
              ) : identity.status === "error" ? (
                <div className="space-y-3">
                  <p className="text-sm text-ink-600">
                    {t("client.profile.verificationUnavailable")}
                  </p>
                  <Button
                    variant="secondary"
                    icon={RefreshCw}
                    onClick={loadIdentityVerification}
                  >
                    {t("common.retry")}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-paper-line bg-paper-subtle text-ink-700">
                      <VerificationIcon size={19} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <Badge tone={verificationConfig.tone}>
                        {t(verificationConfig.labelKey)}
                      </Badge>
                      <p className="mt-2 text-sm leading-6 text-ink-600">
                        {t(verificationConfig.helpKey)}
                      </p>
                    </div>
                  </div>
                  <LinkButton
                    to="/dashboard/verification"
                    variant="secondary"
                    className="w-full"
                  >
                    {t("client.profile.openVerification")}
                  </LinkButton>
                </>
              )}
            </div>
          </ProfileSection>

          <ProfileSection title={t("client.profile.accountSecurity")}>
            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <p className="text-[12px] font-medium text-ink-500">
                  {t("client.profile.loginEmail")}
                </p>
                <p className="mt-1 break-all text-sm font-medium text-ink-900">
                  {profile.email || t("client.profile.noEmail")}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {profile.isVerified ? (
                    <Badge tone="green">
                      <BadgeCheck size={13} aria-hidden="true" />
                      {t("client.profile.emailVerified")}
                    </Badge>
                  ) : (
                    <>
                      <Badge tone="amber">
                        <MailWarning size={13} aria-hidden="true" />
                        {t("client.profile.emailNotVerified")}
                      </Badge>
                      <Button
                        variant="secondary"
                        loading={verificationState.loading}
                        onClick={handleResendVerification}
                        disabled={!profile.email}
                      >
                        {t("client.profile.resend")}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {passwordNotice && (
                <InlineNotice tone={passwordNotice.tone}>
                  {passwordNotice.message}
                </InlineNotice>
              )}

              {passwordSetupMode ? (
                <form
                  className="space-y-4 border-t border-paper-line pt-5"
                  onSubmit={handlePasswordSetup}
                  noValidate
                >
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink-950">
                      {t("auth.passwordSetup.title")}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-ink-500">
                      {t("auth.passwordSetup.intro", {
                        email: profile.email || t("client.profile.noEmail"),
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button
                      type="button"
                      variant="secondary"
                      loading={setupCode.sending}
                      onClick={handleSendSetupCode}
                      disabled={!profile.email}
                    >
                      {setupCode.sent
                        ? t("auth.passwordSetup.resendCode")
                        : t("auth.passwordSetup.sendCode")}
                    </Button>
                    <p className="min-w-0 flex-1 text-xs leading-5 text-ink-500">
                      {t("auth.passwordSetup.codeHint")}
                    </p>
                  </div>

                  <Field
                    label={t("auth.passwordSetup.codeLabel")}
                    required
                    error={setupErrors.code}
                  >
                    <Input
                      type="text"
                      name="setup-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={setupForm.code}
                      onChange={(event) => {
                        setSetupForm({
                          ...setupForm,
                          code: event.target.value,
                        });
                        if (setupErrors.code) {
                          setSetupErrors({ ...setupErrors, code: "" });
                        }
                      }}
                    />
                  </Field>
                  <Field
                    label={t("client.profile.newPassword")}
                    required
                    error={setupErrors.next}
                  >
                    <Input
                      type="password"
                      name="setup-new-password"
                      autoComplete="new-password"
                      value={setupForm.next}
                      onChange={(event) => {
                        setSetupForm({
                          ...setupForm,
                          next: event.target.value,
                        });
                        if (setupErrors.next) {
                          setSetupErrors({ ...setupErrors, next: "" });
                        }
                      }}
                    />
                  </Field>
                  <Field
                    label={t("client.profile.confirmPassword")}
                    required
                    error={setupErrors.confirm}
                  >
                    <Input
                      type="password"
                      name="setup-confirm-password"
                      autoComplete="new-password"
                      value={setupForm.confirm}
                      onChange={(event) => {
                        setSetupForm({
                          ...setupForm,
                          confirm: event.target.value,
                        });
                        if (setupErrors.confirm) {
                          setSetupErrors({ ...setupErrors, confirm: "" });
                        }
                      }}
                    />
                  </Field>
                  {setupCode.requiresTotp && (
                    <Field
                      label={t("auth.passwordSetup.totpLabel")}
                      required
                      hint={t("auth.passwordSetup.totpHint")}
                      error={setupErrors.totp}
                    >
                      <Input
                        type="text"
                        name="setup-totp"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={setupForm.totp}
                        onChange={(event) => {
                          setSetupForm({
                            ...setupForm,
                            totp: event.target.value,
                          });
                          if (setupErrors.totp) {
                            setSetupErrors({ ...setupErrors, totp: "" });
                          }
                        }}
                      />
                    </Field>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    loading={setupSaving}
                    className="w-full"
                  >
                    {setupSaving
                      ? t("auth.passwordSetup.saving")
                      : t("auth.passwordSetup.submit")}
                  </Button>
                </form>
              ) : (
                <form
                  className="space-y-4 border-t border-paper-line pt-5"
                  onSubmit={handlePasswordChange}
                  noValidate
                >
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink-950">
                      {t("client.profile.changePassword")}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-ink-500">
                      {t("client.profile.passwordHint")}
                    </p>
                  </div>

                  <Field
                    label={t("client.profile.currentPassword")}
                    required
                    error={passwordErrors.current}
                  >
                    <Input
                      type="password"
                      name="current-password"
                      autoComplete="current-password"
                      value={passwordForm.current}
                      onChange={(event) => {
                        setPasswordForm({
                          ...passwordForm,
                          current: event.target.value,
                        });
                        if (passwordErrors.current) {
                          setPasswordErrors({
                            ...passwordErrors,
                            current: "",
                          });
                        }
                      }}
                    />
                  </Field>
                  <Field
                    label={t("client.profile.newPassword")}
                    required
                    error={passwordErrors.next}
                  >
                    <Input
                      type="password"
                      name="new-password"
                      autoComplete="new-password"
                      value={passwordForm.next}
                      onChange={(event) => {
                        setPasswordForm({
                          ...passwordForm,
                          next: event.target.value,
                        });
                        if (passwordErrors.next) {
                          setPasswordErrors({
                            ...passwordErrors,
                            next: "",
                          });
                        }
                      }}
                    />
                  </Field>
                  <Field
                    label={t("client.profile.confirmPassword")}
                    required
                    error={passwordErrors.confirm}
                  >
                    <Input
                      type="password"
                      name="confirm-password"
                      autoComplete="new-password"
                      value={passwordForm.confirm}
                      onChange={(event) => {
                        setPasswordForm({
                          ...passwordForm,
                          confirm: event.target.value,
                        });
                        if (passwordErrors.confirm) {
                          setPasswordErrors({
                            ...passwordErrors,
                            confirm: "",
                          });
                        }
                      }}
                    />
                  </Field>
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={passwordSaving}
                    className="w-full"
                  >
                    {passwordSaving
                      ? t("client.profile.passwordSaving")
                      : t("client.profile.updatePassword")}
                  </Button>
                </form>
              )}
            </div>
          </ProfileSection>
        </div>
      </div>

      <OpenToWorkSection />
      <OpportunityRequestsSection />
      <AccountDeletionSection role={profile.role || "client"} />
    </div>
  );
}
