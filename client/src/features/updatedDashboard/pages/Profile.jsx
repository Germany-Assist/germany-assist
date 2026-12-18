import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe2,
  Info,
  MapPin,
  Pencil,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useMeta } from "../../../contexts/MetadataContext";
import { useT } from "../../../i18n";
import {
  getMyBadges,
  getMyProviderProfile,
  getProviderSettings,
  getVerificationProfile,
} from "../../../api/providerPortalApi";
import { getAllServices } from "../../../api/serviceProviderApis";
import { localizeProviderBadge } from "../../badges/providerBadgeCopy";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  LinkButton,
  PageHeader,
  Skeleton,
  errorText,
  formatDate,
  cx,
} from "../../Dashboard/clientUi";
import {
  ProfileField,
  ProfileFieldList,
  ProfileIdentityCard,
  ProfileSection,
  initialsOf,
} from "../../profile/profileUi";
import ProviderEditModal from "../../profile/ProviderEditModal";
import CompanyUpgradeRequestModal from "../../profile/CompanyUpgradeRequestModal";
import AccountDeletionSection from "../../profile/AccountDeletionSection";
import { useSnack } from "../ui";
import useProviderOnboarding from "../useProviderOnboarding";

function providerTypeLabel(type, t) {
  if (type === "company") {
    return t("provider.profile.registeredCompany", "Company");
  }
  if (type === "school") {
    return t("provider.profile.school", "School");
  }
  return t("provider.profile.freelancer", "Freelancer");
}

function badgeIcon(badge) {
  if (badge?.kind === "performance") return BadgeCheck;
  if (badge?.kind === "qualification") return Award;
  return ShieldCheck;
}

function ProfileSkeleton({ t }) {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t("provider.profile.loading")}</span>
      <PageHeader
        title={t("provider.profile.title")}
        description={t("provider.profile.subtitle")}
      />
      <Card>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
          <Skeleton className="h-[72px] w-[72px] rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-6 w-56 max-w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-32 rounded-full" />
            </div>
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-12 w-full max-w-md rounded-xl" />
          </div>
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <Card key={index}>
              <div className="space-y-4 p-5 sm:p-6">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-40" />
                </div>
              </div>
            </Card>
          ))}
        </div>
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <Card key={index}>
              <div className="space-y-4 p-5 sm:p-6">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-4 w-40 max-w-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const t = useT();
  const { profile, setProfile } = useProfile();
  const { categories } = useMeta();
  const { snack, showSnack } = useSnack();
  const [provider, setProvider] = useState(null);
  const [badges, setBadges] = useState([]);
  const [badgesError, setBadgesError] = useState("");
  const [verification, setVerification] = useState([]);
  const [verificationError, setVerificationError] = useState("");
  const [serviceStats, setServiceStats] = useState(null);
  const [servicesError, setServicesError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [typeRequestOpen, setTypeRequestOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const loadRequestRef = useRef(0);
  const canManageProfile = profile?.role === "service_provider_root";
  const editRequested = searchParams.get("edit") === "1";
  const {
    state: onboardingState,
    loading: onboardingLoading,
    error: onboardingError,
  } = useProviderOnboarding();

  const load = useCallback(async () => {
    if (!profile?.relatedId) {
      setLoading(false);
      return;
    }
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    try {
      const [
        providerResult,
        settingsResult,
        serviceResult,
        badgeResult,
        verificationResult,
      ] = await Promise.allSettled([
        getMyProviderProfile(),
        getProviderSettings(),
        getAllServices({ limit: 1, page: 1 }),
        getMyBadges(),
        getVerificationProfile(),
      ]);
      if (requestId !== loadRequestRef.current) return;
      if (providerResult.status !== "fulfilled") {
        throw providerResult.reason;
      }
      const providerData = providerResult.value;
      const sharedTimezone =
        (settingsResult.status === "fulfilled" &&
          settingsResult.value?.timezone) ||
        providerData.timezone ||
        "";
      setProvider({ ...providerData, timezone: sharedTimezone });

      if (badgeResult.status === "fulfilled") {
        setBadges(badgeResult.value?.data || []);
        setBadgesError("");
      } else {
        setBadges([]);
        setBadgesError(
          errorText(
            badgeResult.reason,
            t("provider.profile.badgesLoadError"),
            t,
          ),
        );
      }

      if (verificationResult.status === "fulfilled") {
        setVerification(verificationResult.value?.data || []);
        setVerificationError("");
      } else {
        setVerification([]);
        setVerificationError(
          errorText(
            verificationResult.reason,
            t("provider.profile.verificationLoadError"),
            t,
          ),
        );
      }

      if (serviceResult.status === "fulfilled") {
        const value = serviceResult.value || {};
        const counts = value.counts;
        const rows = Array.isArray(value.data) ? value.data : [];
        const total =
          counts?.all ?? value.total ?? (rows.length > 0 ? rows.length : null);
        const live = counts
          ? Number(counts.approved) || 0
          : rows.filter(
              (service) =>
                service.status === "approved" && !service.isPaused,
            ).length;
        setServiceStats({
          live,
          total: total === null || total === undefined ? null : Number(total),
        });
        setServicesError("");
      } else {
        setServiceStats(null);
        setServicesError(
          errorText(
            serviceResult.reason,
            t("provider.profile.servicesLoadError"),
            t,
          ),
        );
      }
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      setError(errorText(err, t("provider.profile.loadError"), t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [profile?.relatedId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const categoryRows = useMemo(() => {
    const seen = new Set();
    return verification
      .filter(
        (request) =>
          request.type === "category" && request.status === "approved",
      )
      .map((request) => {
        const match = (categories || []).find(
          (category) => category.id === request.relatedId,
        );
        const label =
          request.categoryLabel ||
          match?.label ||
          match?.title ||
          "";
        return { ...request, label };
      })
      .filter((request) => {
        if (!request.label) return false;
        const key = String(request.label).toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [verification, categories]);

  const hasApprovedVerification = useMemo(
    () =>
      verification.some(
        (request) => String(request?.status || "") === "approved",
      ),
    [verification],
  );

  useEffect(() => {
    if (editRequested && canManageProfile && provider) setEditOpen(true);
  }, [editRequested, canManageProfile, provider]);

  const closeEdit = () => {
    setEditOpen(false);
    if (editRequested) {
      const next = new URLSearchParams(searchParams);
      next.delete("edit");
      setSearchParams(next, { replace: true });
    }
  };

  const handleSaved = async (updated) => {
    closeEdit();
    if (updated?.image) {
      setProfile((current) =>
        current ? { ...current, image: updated.image } : current,
      );
    }
    await load();
    showSnack(t("provider.profile.updated"));
  };

  // Freelancer → company/school changes go through the verified request
  // flow. The two dialogs never stack: the editor closes while the request
  // dialog is open and reopens when it closes.
  const openTypeRequest = () => {
    closeEdit();
    setTypeRequestOpen(true);
  };

  const closeTypeRequest = async () => {
    setTypeRequestOpen(false);
    setEditOpen(true);
    await load();
  };

  const publicPath =
    profile?.relatedId != null
      ? `/service-provider/${profile.relatedId}`
      : "";
  const publicUrl = publicPath
    ? `${window.location.origin}${publicPath}`
    : "";

  const copyPublicLink = async () => {
    if (!publicUrl) {
      showSnack(t("provider.profile.linkUnavailable"), "error");
      return;
    }
    try {
      await navigator.clipboard.writeText(publicUrl);
      showSnack(t("provider.profile.linkCopied"));
    } catch {
      showSnack(t("provider.profile.copyFailed"), "error");
    }
  };

  const share = async () => {
    if (!publicUrl) {
      showSnack(t("provider.profile.linkUnavailable"), "error");
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({
          title: provider?.name || t("provider.profile.yourBusiness"),
          url: publicUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(publicUrl);
      showSnack(t("provider.profile.linkCopied"));
    } catch (error) {
      if (error?.name === "AbortError") return;
      showSnack(t("provider.profile.copyFailed"), "error");
    }
  };

  if (loading && !provider) {
    return <ProfileSkeleton t={t} />;
  }

  if (!provider && error) {
    return (
      <div className="space-y-5">
        {snack}
        <PageHeader
          title={t("provider.profile.title")}
          description={t("provider.profile.subtitle")}
        />
        <ErrorState
          title={t("provider.profile.loadErrorTitle", "Profile unavailable")}
          message={error}
          onRetry={load}
        />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="space-y-5">
        {snack}
        <PageHeader
          title={t("provider.profile.title")}
          description={t("provider.profile.subtitle")}
        />
        <Card>
          <EmptyState
            icon={Info}
            title={t("provider.profile.loadErrorTitle", "Profile unavailable")}
            description={t("provider.profile.noProviderBody")}
            action={
              <Button variant="secondary" icon={RefreshCw} onClick={load}>
                {t("common.retry")}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const initials = initialsOf(provider.name || "GA");
  const locationLine = [provider.city, provider.country]
    .filter(Boolean)
    .join(", ");
  const reviewCount = Number(provider.totalReviews) || 0;
  const rating = Number(provider.rating) || 0;
  const hasReviews = reviewCount > 0 || rating > 0;
  const liveCount = serviceStats ? serviceStats.live : null;
  const totalListings = serviceStats ? serviceStats.total : null;

  return (
    <div className="ga-page-enter space-y-5">
      {snack}
      <PageHeader
        title={t("provider.profile.title")}
        description={t("provider.profile.subtitle")}
        actions={
          <>
            {publicPath && (
              <LinkButton
                to={publicPath}
                variant="secondary"
                icon={ExternalLink}
              >
                {t("provider.profile.viewPublic", "View public profile")}
              </LinkButton>
            )}
            <Button variant="secondary" icon={Share2} onClick={share}>
              {t("provider.profile.share")}
            </Button>
            {canManageProfile && (
              <Button icon={Pencil} onClick={() => setEditOpen(true)}>
                {t("provider.profile.edit")}
              </Button>
            )}
          </>
        }
      />

      <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-600">
        <p className="flex items-start gap-2">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{t("provider.profile.businessProfileNote")}</span>
        </p>
        <Link
          to="/dashboard/settings"
          className="inline-flex min-h-11 items-center gap-1 font-medium text-brand-800 underline underline-offset-4 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {t("provider.profile.accountSecurityLink")}
          <ArrowRight
            size={14}
            className="rtl:rotate-180"
            aria-hidden="true"
          />
        </Link>
      </div>

      {!canManageProfile && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-paper-line bg-paper-subtle px-4 py-3 text-[13px] leading-5 text-ink-700"
        >
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>{t("provider.profile.readOnlyRep")}</p>
        </div>
      )}

      {error && <InlineNotice tone="error">{error}</InlineNotice>}
      {servicesError && (
        <InlineNotice tone="error">{servicesError}</InlineNotice>
      )}

      <ProfileIdentityCard
        nameTag="p"
        className="ga-card !rounded-2xl !bg-white"
        avatar={
          <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-solid text-xl font-semibold text-white">
            {provider.image ? (
              <img
                src={provider.image}
                alt={provider.name || t("provider.profile.yourBusiness")}
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{initials}</span>
            )}
          </span>
        }
        name={provider.name || t("provider.profile.yourBusiness")}
        meta={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink-600">
            {locationLine && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="shrink-0" aria-hidden="true" />
                {locationLine}
              </span>
            )}
            {provider.timezone && (
              <span className="inline-flex items-center gap-1.5">
                <Globe2 size={14} className="shrink-0" aria-hidden="true" />
                {provider.timezone}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Star
                size={14}
                className="shrink-0 text-amber-500"
                aria-hidden="true"
              />
              {hasReviews
                ? `${rating.toFixed(1)} (${t("provider.profile.reviews", {
                    count: reviewCount,
                  })})`
                : t("provider.profile.noReviews")}
            </span>
            <Link
              to="/dashboard/services"
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <span>{t("provider.profile.liveServices")}</span>
              <span className="font-semibold text-ink-950">
                {liveCount === null ? "—" : liveCount}
              </span>
              {totalListings !== null && (
                <span className="text-xs font-normal text-ink-500">
                  {t("provider.profile.ofTotalListings", null, {
                    total: totalListings,
                  })}
                </span>
              )}
            </Link>
          </div>
        }
        badges={
          <>
            <Link
              to="/dashboard/verification"
              className={cx(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                provider.isVerified
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-300",
              )}
            >
              {provider.isVerified ? (
                <BadgeCheck size={14} aria-hidden="true" />
              ) : (
                <ShieldCheck size={14} aria-hidden="true" />
              )}
              {provider.isVerified
                ? t("home.verified")
                : t("provider.profile.completeVerification")}
            </Link>
            <Badge tone="slate">{providerTypeLabel(provider.type, t)}</Badge>
            <Badge tone="slate">
              {canManageProfile
                ? t("provider.profile.ownerChip")
                : t("provider.profile.repChip")}
            </Badge>
          </>
        }
      >
        {publicPath && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-paper-line bg-paper-subtle px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-ink-500">
                {t("provider.profile.publicUrlLabel")}
              </p>
              <p className="mt-0.5 break-all font-mono text-[12px] text-ink-700">
                {publicPath}
              </p>
            </div>
            <Button
              variant="ghost"
              icon={Copy}
              onClick={copyPublicLink}
              aria-label={t("provider.profile.copyPublicLink")}
              className="shrink-0 self-start sm:self-center"
            >
              {t("provider.profile.copyLink")}
            </Button>
          </div>
        )}
      </ProfileIdentityCard>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:items-start">
        <div className="min-w-0 space-y-4">
          <ProfileSection
            title={t("provider.profile.aboutTitle")}
            description={t("provider.profile.aboutHint")}
            className="ga-card !rounded-2xl !bg-white"
          >
            <div className="p-5 sm:p-6">
              {provider.about ? (
                <p className="whitespace-pre-line text-[14px] leading-6 text-ink-700">
                  {provider.about}
                </p>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-xl text-sm leading-6 text-ink-500">
                    {t("provider.profile.bioPlaceholder")}
                  </p>
                  {canManageProfile && (
                    <Button
                      variant="secondary"
                      icon={Pencil}
                      onClick={() => setEditOpen(true)}
                    >
                      {t("provider.profile.addBio")}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </ProfileSection>

          <ProfileSection
            title={t("provider.profile.privateDetails")}
            className="ga-card !rounded-2xl !bg-white"
          >
            <ProfileFieldList>
              <ProfileField
                label={t("provider.profile.businessEmail", "Business email")}
                value={provider.email}
                fallback={t("provider.common.notProvided")}
              />
              <ProfileField
                label={t("provider.profile.phone")}
                value={provider.phoneNumber}
                fallback={t("provider.common.notProvided")}
              />
              <ProfileField
                label={t(
                  "provider.profile.legalName",
                  "Registered legal name",
                )}
                value={provider.legalName}
                fallback={t("provider.common.notProvided")}
              />
              <ProfileField
                label={t(
                  "provider.profile.registrationNumber",
                  "Registration number",
                )}
                value={provider.registrationNumber}
                fallback={t("provider.common.notProvided")}
              />
              <ProfileField
                label={t("provider.profile.vatId", "VAT ID")}
                value={provider.vatId}
                fallback={t("provider.common.notProvided")}
              />
              <ProfileField
                label={t(
                  "provider.profile.legalAddress",
                  "Registered address",
                )}
                value={provider.legalAddress}
                fallback={t("provider.common.notProvided")}
                className="sm:col-span-2"
              />
            </ProfileFieldList>
          </ProfileSection>
        </div>

        <div className="min-w-0 space-y-4">
          <ProfileSection
            title={t("provider.profile.verificationBadgesTitle")}
            className="ga-card !rounded-2xl !bg-white"
          >
            <div className="divide-y divide-paper-line">
              <div className="space-y-3 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span
                    className={cx(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border",
                      provider.isVerified
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-700",
                    )}
                  >
                    <ShieldCheck size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-950">
                      {provider.isVerified
                        ? t("provider.profile.identityVerified")
                        : t("provider.profile.notVerified")}
                    </p>
                    <p className="mt-1 text-[13px] leading-5 text-ink-500">
                      {provider.isVerified
                        ? t("provider.profile.identityVerifiedHint")
                        : t("provider.profile.identityNotVerifiedHint")}
                    </p>
                  </div>
                </div>
                <Link
                  to="/dashboard/verification"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t(
                    "provider.profile.openVerificationCentre",
                    "Open verification centre",
                  )}
                  <ArrowRight
                    size={14}
                    className="rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <div className="space-y-3 p-5 sm:p-6">
                <h3 className="text-[13px] font-semibold text-ink-950">
                  {t("provider.profile.categoriesTitle")}
                </h3>
                {verificationError ? (
                  <div className="space-y-2">
                    <p className="text-[13px] leading-5 text-rose-700">
                      {verificationError}
                    </p>
                    <Button
                      variant="secondary"
                      icon={RefreshCw}
                      onClick={load}
                    >
                      {t("common.retry")}
                    </Button>
                  </div>
                ) : categoryRows.length === 0 ? (
                  <div className="space-y-2">
                    <p className="text-[13px] leading-5 text-ink-500">
                      {t("provider.profile.noCategories")}
                    </p>
                    <Link
                      to="/dashboard/verification"
                      className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    >
                      {hasApprovedVerification
                        ? t(
                            "provider.profile.openVerificationCentre",
                            "Open verification centre",
                          )
                        : t("provider.profile.startVerification")}
                      <ArrowRight
                        size={14}
                        className="rtl:rotate-180"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {categoryRows.map((request) => (
                      <li key={request.id || request.relatedId}>
                        <Badge tone="slate">{request.label}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-3 p-5 sm:p-6">
                <h3 className="text-[13px] font-semibold text-ink-950">
                  {t("provider.profile.badgesTitle", "Badges")}
                </h3>
                {badgesError ? (
                  <div className="space-y-2">
                    <p className="text-[13px] leading-5 text-rose-700">
                      {badgesError}
                    </p>
                    <Button
                      variant="secondary"
                      icon={RefreshCw}
                      onClick={load}
                    >
                      {t("common.retry")}
                    </Button>
                  </div>
                ) : badges.length === 0 ? (
                  <div className="space-y-2">
                    {hasApprovedVerification ? (
                      <>
                        <p className="text-[13px] leading-5 text-ink-500">
                          {t(
                            "provider.profile.badgesAfterApproval",
                            "Qualification badges are awarded automatically when a matching credential is approved.",
                          )}
                        </p>
                        <Link
                          to="/dashboard/verification"
                          className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {t(
                            "provider.profile.openVerificationCentre",
                            "Open verification centre",
                          )}
                          <ArrowRight
                            size={14}
                            className="rtl:rotate-180"
                            aria-hidden="true"
                          />
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="text-[13px] leading-5 text-ink-500">
                          {t("provider.profile.noBadgesCta")}
                        </p>
                        {!verificationError && (
                          <Link
                            to="/dashboard/verification"
                            className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {t("provider.profile.startVerification")}
                            <ArrowRight
                              size={14}
                              className="rtl:rotate-180"
                              aria-hidden="true"
                            />
                          </Link>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {badges.map((rawBadge) => {
                      const badge = localizeProviderBadge(rawBadge, t);
                      const Icon = badgeIcon(badge);
                      return (
                        <li
                          key={badge.id || badge.key || badge.name}
                          className="flex items-start gap-3"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-paper-line bg-paper-subtle text-brand-800">
                            <Icon size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-semibold text-ink-950">
                                {badge.name || badge.key}
                              </span>
                              <Badge
                                tone={
                                  badge.kind === "performance"
                                    ? "amber"
                                    : "green"
                                }
                              >
                                {badge.kind === "performance"
                                  ? t("provider.profile.performanceBadge")
                                  : t("provider.profile.qualificationBadge")}
                              </Badge>
                            </div>
                            {badge.description && (
                              <p className="mt-1 text-[12.5px] leading-5 text-ink-500">
                                {badge.description}
                              </p>
                            )}
                            {(badge.awardedAt || badge.expiresAt) && (
                              <p className="mt-1 text-[12px] text-ink-500">
                                {badge.awardedAt &&
                                  t(
                                    "provider.profile.badgeAwarded",
                                    "Awarded {date}",
                                    { date: formatDate(badge.awardedAt) },
                                  )}
                                {badge.awardedAt && badge.expiresAt ? " · " : ""}
                                {badge.expiresAt &&
                                  t(
                                    "provider.profile.badgeExpires",
                                    "Expires {date}",
                                    { date: formatDate(badge.expiresAt) },
                                  )}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="text-[12px] leading-5 text-ink-500">
                  {t("provider.profile.badgesHintShort")}
                </p>
              </div>
            </div>
          </ProfileSection>

          {canManageProfile && onboardingState?.applicable !== false && (
            <ProfileSection
              title={t("provider.onboarding.title")}
              className="ga-card !rounded-2xl !bg-white"
            >
              <div className="space-y-3 p-5 sm:p-6">
                {onboardingState ? (
                  onboardingState.isComplete ? (
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-medium text-ink-950">
                          {t("provider.onboarding.completeTitle")}
                        </p>
                        <p className="mt-1 text-[13px] leading-5 text-ink-500">
                          {t("provider.onboarding.completeBody")}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[13px] font-medium text-ink-700">
                        {t("provider.onboarding.progress", {
                          done: onboardingState.completed,
                          total: onboardingState.total,
                        })}
                      </p>
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={onboardingState.total}
                        aria-valuenow={onboardingState.completed}
                        aria-label={t("provider.onboarding.progressAria")}
                        className="h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle"
                      >
                        <div
                          className="h-full rounded-full bg-solid transition-[width]"
                          style={{
                            width: `${
                              onboardingState.total
                                ? Math.round(
                                    (onboardingState.completed /
                                      onboardingState.total) *
                                      100,
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                ) : onboardingLoading ? (
                  <p
                    role="status"
                    className="text-[13px] leading-5 text-ink-500"
                  >
                    {t("provider.onboarding.loading")}
                  </p>
                ) : onboardingError ? (
                  <p className="text-[13px] leading-5 text-ink-500">
                    {t("provider.onboarding.errorBody")}
                  </p>
                ) : null}
                <Link
                  to="/dashboard/getting-started"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("provider.onboarding.openGuide")}
                  <ArrowRight
                    size={13}
                    className="rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </ProfileSection>
          )}
        </div>
      </div>

      <AccountDeletionSection role={profile?.role || "client"} />

      <ProviderEditModal
        open={editOpen}
        provider={provider}
        onClose={closeEdit}
        onSaved={handleSaved}
        onRequestTypeChange={openTypeRequest}
      />

      <CompanyUpgradeRequestModal
        open={typeRequestOpen}
        provider={provider}
        onClose={closeTypeRequest}
        onSubmitted={load}
      />
    </div>
  );
}
