import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserCircle,
  Mail,
  Phone,
  MapPin,
  BadgeCheck,
  Star,
  Pencil,
  Share2,
  ExternalLink,
  Briefcase,
  ShieldCheck,
  RefreshCw,
  Award,
  Building2,
  Globe2,
  Camera,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useMeta } from "../../../contexts/MetadataContext";
import { useT } from "../../../i18n";
import {
  getMyBadges,
  getMyProviderProfile,
  getProviderSettings,
  getVerificationProfile,
  updateProviderProfile,
} from "../../../api/providerPortalApi";
import { getAllServices } from "../../../api/serviceProviderApis";
import { localizeProviderBadge } from "../../badges/providerBadgeCopy";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Select,
  Field,
  Tabs,
  Loading,
  ErrorBox,
  Modal,
  formatDate,
  useSnack,
  errorText,
  C,
} from "../ui";

const serviceStatusKey = (status) =>
  ({
    approved: "provider.status.approved",
    pending: "provider.status.underReview",
    rejected: "provider.status.rejected",
    draft: "provider.status.draft",
    archived: "provider.status.archived",
  })[status] || status;

const EMPTY_FORM = {
  name: "",
  about: "",
  phoneNumber: "",
  email: "",
  type: "freelancer",
  legalName: "",
  registrationNumber: "",
  vatId: "",
  legalAddress: "",
  city: "",
  country: "",
  timezone: "",
};

export default function Profile() {
  const t = useT();
  const { profile, setProfile } = useProfile();
  const { categories } = useMeta();
  const { snack, showSnack } = useSnack();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [badges, setBadges] = useState([]);
  const [verification, setVerification] = useState([]);
  const [tab, setTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const photoInputRef = useRef(null);
  const loadRequestRef = useRef(0);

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
        getAllServices({ limit: 100, page: 1 }),
        getMyBadges(),
        getVerificationProfile(),
      ]);
      if (requestId !== loadRequestRef.current) return;
      if (providerResult.status !== "fulfilled") {
        throw providerResult.reason;
      }
      const providerData = providerResult.value;
      // Settings holds the shared timezone preference; fall back to the
      // profile value when the settings request is unavailable.
      const sharedTimezone =
        (settingsResult.status === "fulfilled" &&
          settingsResult.value?.timezone) ||
        providerData.timezone ||
        "";
      const hydratedProvider = {
        ...providerData,
        timezone: sharedTimezone,
      };
      setProvider(hydratedProvider);
      setServices(
        serviceResult.status === "fulfilled"
          ? serviceResult.value.data || []
          : [],
      );
      setBadges(
        badgeResult.status === "fulfilled"
          ? badgeResult.value?.data || []
          : [],
      );
      setVerification(
        verificationResult.status === "fulfilled"
          ? verificationResult.value?.data || []
          : [],
      );
      setForm({
        name: providerData.name || "",
        about: providerData.about || "",
        phoneNumber: providerData.phoneNumber || "",
        email: providerData.email || "",
        type: providerData.type || "freelancer",
        legalName: providerData.legalName || "",
        registrationNumber: providerData.registrationNumber || "",
        vatId: providerData.vatId || "",
        legalAddress: providerData.legalAddress || "",
        city: providerData.city || "",
        country: providerData.country || "",
        timezone: sharedTimezone,
      });
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [profile?.relatedId, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!photoPreview) return undefined;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const resetFormFromProvider = () => {
    setForm({
      name: provider?.name || "",
      about: provider?.about || "",
      phoneNumber: provider?.phoneNumber || "",
      email: provider?.email || "",
      type: provider?.type || "freelancer",
      legalName: provider?.legalName || "",
      registrationNumber: provider?.registrationNumber || "",
      vatId: provider?.vatId || "",
      legalAddress: provider?.legalAddress || "",
      city: provider?.city || "",
      country: provider?.country || "",
      timezone: provider?.timezone || "",
    });
  };

  const openEdit = () => {
    resetFormFromProvider();
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoError("");
    setFormError("");
    setEditOpen(true);
  };

  const closeEdit = () => {
    setEditOpen(false);
    resetFormFromProvider();
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoError("");
    setFormError("");
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPhotoError("");
    if (!file.type.startsWith("image/")) {
      setPhotoError(t("provider.profile.photoTypeError"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError(t("provider.profile.photoSizeError"));
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const save = async () => {
    if (!form.name.trim()) {
      setFormError(t("provider.profile.nameRequired"));
      return;
    }
    const email = String(form.email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError(
        t(
          "provider.profile.businessEmailInvalid",
          "Enter a valid business email address.",
        ),
      );
      return;
    }
    const bio = String(form.about || "").trim();
    if (bio && (bio.length < 10 || bio.length > 600)) {
      setFormError(
        t(
          "provider.profile.bioLength",
          "Bio must be between 10 and 600 characters.",
        ),
      );
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        ...form,
        email,
        timezone: String(form.timezone || "").trim(),
      };
      const updated = await updateProviderProfile(payload, photoFile);
      closeEdit();
      if (updated?.image) {
        setProfile((current) =>
          current ? { ...current, image: updated.image } : current,
        );
      }
      await load();
      showSnack(t("provider.profile.updated"));
    } catch (err) {
      setFormError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!profile?.relatedId) {
      showSnack(t("provider.profile.linkUnavailable"), "error");
      return;
    }
    const url = `${window.location.origin}/service-provider/${profile?.relatedId}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: provider?.name || t("provider.profile.yourBusiness"),
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      showSnack(t("provider.profile.linkCopied"));
    } catch (error) {
      if (error?.name === "AbortError") return;
      showSnack(t("provider.profile.copyFailed"), "error");
    }
  };

  if (loading) return <Loading label={t("provider.profile.loading")} />;

  if (!provider && error) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        {snack}
        <PageHeader
          title={t("provider.profile.title")}
          subtitle={t("provider.profile.subtitle")}
          actions={
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
          }
        />
        <Card>
          <EmptyState
            title={t("provider.profile.loadErrorTitle", "Profile unavailable")}
            text={error}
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

  const initials = (provider?.name || "GA")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const photoSrc = photoPreview || provider?.image || "";

  const activeServices = services.filter(
    (service) => service.status === "approved" && !service.isPaused,
  );

  const categoryRows = verification
    .filter(
      (request) =>
        request.type === "category" && request.status === "approved",
    )
    .map((request) => {
      const match = (categories || []).find(
        (category) => category.id === request.relatedId,
      );
      return {
        ...request,
        label:
          match?.label ||
          match?.title ||
          t("provider.profile.unknownCategory", "Category"),
      };
    });

  const locationLine = [provider?.city, provider?.country]
    .filter(Boolean)
    .join(", ");
  const canManageProfile = profile?.role === "service_provider_root";

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.profile.title")}
        subtitle={t("provider.profile.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
            <Button variant="secondary" icon={Share2} onClick={share}>
              {t("provider.profile.share")}
            </Button>
            {canManageProfile && (
              <Button icon={Pencil} onClick={openEdit}>
                {t("provider.profile.edit")}
              </Button>
            )}
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Card style={{ overflow: "hidden", marginBottom: "14px" }}>
        <div
          style={{
            height: "92px",
            background:
              "linear-gradient(120deg, rgb(var(--ink-900) / 0.16), rgb(var(--ink-400) / 0.22))",
          }}
        />
        <div
          style={{
            padding: "0 18px 16px",
            display: "flex",
            gap: "14px",
            alignItems: "flex-end",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: "74px",
              height: "74px",
              borderRadius: "14px",
              background: provider?.image
                ? `url(${provider.image}) center/cover`
                : C.blue,
              color: "rgb(var(--paper))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
              border: "4px solid rgb(var(--paper))",
              marginTop: "-30px",
              flexShrink: 0,
            }}
          >
            {!provider?.image && initials}
          </div>
          <div style={{ flex: 1, minWidth: "200px", paddingBottom: "2px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{ fontSize: "18px", fontWeight: 700, color: C.text }}
              >
                {provider?.name || t("provider.profile.yourBusiness")}
              </span>
              {provider?.isVerified && (
                <Badge tone="green">
                  <BadgeCheck size={11} /> {t("home.verified")}
                </Badge>
              )}
              <Badge tone="blue">
                {provider?.type === "company"
                  ? t("provider.profile.registeredCompany", "Company")
                  : provider?.type === "school"
                    ? t("provider.profile.school", "School")
                    : t("provider.profile.freelancer", "Freelance")}
              </Badge>
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "5px",
                fontSize: "11.5px",
                color: C.muted,
              }}
            >
              {locationLine && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <MapPin size={12} /> {locationLine}
                </span>
              )}
              {provider?.timezone && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Globe2 size={12} /> {provider.timezone}
                </span>
              )}
              <span
                title={t("provider.profile.businessEmail", "Business email")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Mail size={12} aria-hidden="true" />{" "}
                {provider?.email || profile?.email}
              </span>
              {provider?.phoneNumber && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Phone size={12} /> {provider.phoneNumber}
                </span>
              )}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Star size={12} color="rgb(var(--c-amber-600))" />
                {provider?.rating ? Number(provider.rating).toFixed(1) : "—"} (
                {t("provider.profile.reviews", {
                  count: provider?.totalReviews || 0,
                })}
                )
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", paddingBottom: "2px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "18px", fontWeight: 700 }}>
                {activeServices.length}
              </div>
              <div style={{ fontSize: "10.5px", color: C.muted }}>
                {t("provider.profile.liveServices")}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Tabs
        items={[
          { value: "general", label: t("provider.profile.tabGeneral") },
          {
            value: "services",
            label: t("home.services"),
            count: services.length,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "general" ? (
        <div
          className="ga-grid-2"
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "12px",
          }}
        >
          <Card>
            <CardHeader
              title={t("provider.profile.aboutTitle")}
              subtitle={t("provider.profile.aboutHint")}
            />
            <div
              style={{
                padding: "14px 16px",
                display: "grid",
                gap: "12px",
                fontSize: "12.5px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: C.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: "3px",
                  }}
                >
                  {t("provider.profile.bio")}
                </div>
                <div style={{ lineHeight: 1.6, color: C.text }}>
                  {provider?.about || t("provider.profile.bioPlaceholder")}
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <InfoRow
                  label={t("provider.profile.providerType")}
                  value={
                    provider?.type === "company"
                      ? t("provider.profile.registeredCompany", "Company")
                      : provider?.type === "school"
                        ? t("provider.profile.school", "School")
                        : t("provider.profile.freelancer", "Freelance")
                  }
                />
                <InfoRow
                  label={t("provider.profile.businessEmail", "Business email")}
                  value={provider?.email || "—"}
                />
                <InfoRow
                  label={t("provider.profile.phone")}
                  value={
                    provider?.phoneNumber || t("provider.common.notProvided")
                  }
                />
                <InfoRow
                  label={t("home.verification")}
                  value={
                    provider?.isVerified
                      ? t("home.verified")
                      : t("provider.profile.notVerified")
                  }
                />
              </div>
              {(provider?.legalName ||
                provider?.registrationNumber ||
                provider?.vatId ||
                provider?.legalAddress ||
                provider?.city ||
                provider?.country ||
                provider?.timezone) && (
                <div
                  style={{
                    borderTop: `1px solid ${C.border}`,
                    paddingTop: "11px",
                    display: "grid",
                    gap: "9px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: C.muted,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Building2 size={11} aria-hidden="true" />
                    {t(
                      "provider.profile.locationLegal",
                      "Location & legal entity",
                    )}
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "10px",
                    }}
                  >
                    {provider?.legalName && (
                      <InfoRow
                        label={t(
                          "provider.profile.legalName",
                          "Registered legal name",
                        )}
                        value={provider.legalName}
                      />
                    )}
                    {provider?.registrationNumber && (
                      <InfoRow
                        label={t(
                          "provider.profile.registrationNumber",
                          "Registration number",
                        )}
                        value={provider.registrationNumber}
                      />
                    )}
                    {provider?.vatId && (
                      <InfoRow
                        label={t("provider.profile.vatId", "VAT ID")}
                        value={provider.vatId}
                      />
                    )}
                    {provider?.legalAddress && (
                      <InfoRow
                        label={t(
                          "provider.profile.legalAddress",
                          "Registered address",
                        )}
                        value={provider.legalAddress}
                      />
                    )}
                    {provider?.city && (
                      <InfoRow
                        label={t("provider.profile.city", "City")}
                        value={provider.city}
                      />
                    )}
                    {provider?.country && (
                      <InfoRow
                        label={t("provider.profile.country", "Country")}
                        value={provider.country}
                      />
                    )}
                    {provider?.timezone && (
                      <InfoRow
                        label={t("provider.profile.timezone", "Timezone")}
                        value={provider.timezone}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          <div style={{ display: "grid", gap: "12px" }}>
            <Card>
              <CardHeader title={t("provider.profile.completeness")} />
              <div
                style={{ padding: "13px 16px", display: "grid", gap: "9px" }}
              >
                <ProgressRow
                  label={t("provider.profile.photo")}
                  done={Boolean(provider?.image)}
                />
                <ProgressRow
                  label={t("provider.profile.bioLabel")}
                  done={Boolean(provider?.about)}
                />
                <ProgressRow
                  label={t("provider.profile.emailVerified")}
                  done={Boolean(profile?.isVerified)}
                />
                <ProgressRow
                  label={t("provider.profile.identityVerified")}
                  done={Boolean(provider?.isVerified)}
                />
                <ProgressRow
                  label={t("provider.profile.oneLiveService")}
                  done={activeServices.length > 0}
                />
              </div>
            </Card>
            <Card>
              <CardHeader
                title={t("provider.profile.badgesTitle", "Badges")}
                subtitle={t(
                  "provider.profile.badgesHint",
                  "Qualification badges stay active while the credential is valid; performance badges are re-evaluated regularly.",
                )}
              />
              <div
                style={{
                  padding: "13px 16px",
                  display: "grid",
                  gap: "10px",
                }}
              >
                {badges.length === 0 ? (
                  <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.5 }}>
                    {t(
                      "provider.dashboard.noBadges",
                      "No badges yet — complete verification to earn qualification badges",
                    )}
                  </div>
                ) : (
                  badges.map((rawBadge) => {
                    const badge = localizeProviderBadge(rawBadge, t);
                    return (
                    <div
                      key={badge.id || badge.key || badge.name}
                      style={{
                        display: "flex",
                        gap: "9px",
                        alignItems: "flex-start",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "8px",
                          background: C.soft,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "14px",
                          flexShrink: 0,
                        }}
                      >
                        {badge.icon || "🏅"}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <span style={{ fontSize: "12.5px", fontWeight: 600 }}>
                            {badge.name || badge.key}
                          </span>
                          <Badge
                            tone={
                              badge.kind === "performance" ? "warn" : "green"
                            }
                          >
                            {badge.kind === "performance"
                              ? t(
                                  "provider.profile.performanceBadge",
                                  "Performance",
                                )
                              : t(
                                  "provider.profile.qualificationBadge",
                                  "Qualification",
                                )}
                          </Badge>
                        </div>
                        {badge.description && (
                          <div
                            style={{
                              fontSize: "11px",
                              color: C.muted,
                              lineHeight: 1.5,
                              marginTop: "2px",
                            }}
                          >
                            {badge.description}
                          </div>
                        )}
                        <div
                          style={{
                            fontSize: "10.5px",
                            color: C.muted,
                            marginTop: "3px",
                          }}
                        >
                          {badge.awardedAt &&
                            t(
                              "provider.profile.badgeAwarded",
                              "Awarded {date}",
                              { date: formatDate(badge.awardedAt) },
                            )}
                          {badge.awardedAt && badge.expiresAt ? " · " : ""}
                          {badge.expiresAt &&
                            t("provider.profile.badgeExpires", "Expires {date}", {
                              date: formatDate(badge.expiresAt),
                            })}
                        </div>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title={t(
                  "provider.profile.categoriesTitle",
                  "Verification categories",
                )}
                subtitle={t(
                  "provider.profile.categoriesHint",
                  "Approved categories you are verified for. Your primary category is shown first.",
                )}
              />
              <div
                style={{
                  padding: "13px 16px",
                  display: "grid",
                  gap: "8px",
                }}
              >
                {categoryRows.length === 0 ? (
                  <div style={{ fontSize: "12px", color: C.muted }}>
                    {t(
                      "provider.profile.noCategories",
                      "No approved categories yet.",
                    )}{" "}
                    <Link
                      to="/dashboard/verification"
                      style={{ color: C.blue }}
                    >
                      {t(
                        "provider.profile.startVerification",
                        "Start verification",
                      )}{" "}
                      →
                    </Link>
                  </div>
                ) : (
                  categoryRows.map((request) => (
                    <div
                      key={request.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        flexWrap: "wrap",
                        fontSize: "12.5px",
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{request.label}</span>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title={t("provider.profile.trustTitle")} />
              <div
                style={{
                  padding: "13px 16px",
                  display: "grid",
                  gap: "8px",
                  fontSize: "12px",
                  color: C.muted,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "7px",
                    alignItems: "flex-start",
                  }}
                >
                  <ShieldCheck
                    size={14}
                    color={C.green}
                    style={{ marginTop: "1px" }}
                  />
                  {t("provider.profile.trustEscrow")}
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "7px",
                    alignItems: "flex-start",
                  }}
                >
                  <MapPin
                    size={14}
                    color={C.blue}
                    style={{ marginTop: "1px" }}
                  />
                  {t("provider.profile.trustContact")}
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader
            title={t("provider.profile.servicesTitle")}
            subtitle={t("provider.profile.servicesHint")}
          />
          {services.length === 0 ? (
            <div
              style={{
                padding: "28px",
                textAlign: "center",
                fontSize: "12.5px",
                color: C.muted,
              }}
            >
              {t("provider.profile.noServices")}{" "}
              <Link
                to="/dashboard/services/new"
                style={{ color: C.blue }}
              >
                {t("provider.profile.createFirst")} →
              </Link>
            </div>
          ) : (
            <div>
              {services.map((service) => (
                <div
                  key={service.id}
                  className="ga-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "11px 16px",
                    borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                  }}
                >
                  <div
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "8px",
                      background: C.soft,
                      color: C.blue,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Briefcase size={14} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                      {service.title}
                    </div>
                    <div style={{ fontSize: "10.5px", color: C.muted }}>
                      {service.type === "timeline"
                        ? t("provider.type.course")
                        : t("provider.type.oneTimeShort")}{" "}
                      · {t(serviceStatusKey(service.status))}
                    </div>
                  </div>
                  <Badge
                    tone={
                      service.status === "approved"
                        ? "green"
                        : service.status === "pending"
                          ? "warn"
                          : "gray"
                    }
                  >
                    {t(serviceStatusKey(service.status))}
                  </Badge>
                  <Link to={`/dashboard/services/${service.id}`}>
                    <Button
                      variant="ghost"
                      icon={ExternalLink}
                      style={{ padding: "5px 8px", fontSize: "11px" }}
                    >
                      {t("provider.common.view")}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={editOpen}
        onClose={closeEdit}
        title={t("provider.profile.edit")}
        subtitle={t("provider.profile.editHint")}
        width={520}
      >
        <ErrorBox>{formError}</ErrorBox>
        <div style={{ display: "grid", gap: "11px" }}>
          <div
            style={{
              display: "flex",
              gap: "12px",
              alignItems: "center",
              padding: "12px",
              border: `1px solid ${C.border}`,
              borderRadius: "12px",
              background: C.soft,
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "14px",
                background: photoSrc
                  ? `url(${photoSrc}) center/cover`
                  : C.blue,
                color: "rgb(var(--paper))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {!photoSrc && initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                {t("provider.profile.photoLabel")}
              </div>
              <p
                id="provider-photo-hint"
                style={{
                  fontSize: "11px",
                  color: C.muted,
                  margin: "2px 0 0",
                  lineHeight: 1.5,
                }}
              >
                {t("provider.profile.photoHint")}
              </p>
              <input
                ref={photoInputRef}
                id="provider-profile-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="peer sr-only"
                onChange={handlePhotoChange}
                aria-describedby={
                  photoError ? "provider-photo-error" : "provider-photo-hint"
                }
              />
              <label
                htmlFor="provider-profile-photo"
                className="mt-2 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 transition hover:border-ink-500 hover:text-ink-900 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-900"
              >
                <Camera size={13} aria-hidden="true" />
                {photoFile
                  ? t("provider.profile.changePhoto")
                  : t("provider.profile.uploadPhoto")}
              </label>
              {photoError && (
                <p
                  id="provider-photo-error"
                  role="alert"
                  style={{
                    fontSize: "11px",
                    color: "rgb(var(--c-rose-700))",
                    margin: "4px 0 0",
                  }}
                >
                  {photoError}
                </p>
              )}
            </div>
          </div>
          <Field label={t("provider.profile.displayName")} required>
            <Input
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              maxLength={200}
            />
          </Field>
          <Field
            label={t("provider.profile.bioLabel")}
            hint={t("provider.profile.bioHint")}
          >
            <Textarea
              value={form.about}
              onChange={(event) =>
                setForm({ ...form, about: event.target.value })
              }
              maxLength={600}
              rows={4}
            />
          </Field>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <Field
              label={t("provider.profile.businessEmail", "Business email")}
              required
              hint={t(
                "provider.profile.businessEmailHint",
                "Shown on your public profile and used for business contact. This is separate from the email you sign in with.",
              )}
            >
              <Input
                type="email"
                value={form.email}
                required
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </Field>
            <Field label={t("provider.profile.phone")}>
              <Input
                value={form.phoneNumber}
                onChange={(event) =>
                  setForm({ ...form, phoneNumber: event.target.value })
                }
              />
            </Field>
          </div>
          <div
            style={{
              borderTop: `1px solid ${C.border}`,
              paddingTop: "11px",
              display: "grid",
              gap: "10px",
            }}
          >
            <div
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: C.muted,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {t("provider.profile.legalEntity", "Legal entity & location")}
            </div>
            <Field
              label={t("provider.profile.providerType", "Provider type")}
            >
              <Select
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value })
                }
              >
                <option value="freelancer">
                  {t("provider.profile.freelancer", "Freelance")}
                </option>
                <option value="company">
                  {t("provider.profile.registeredCompany", "Company")}
                </option>
                <option value="school">
                  {t("provider.profile.school", "School")}
                </option>
              </Select>
            </Field>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: "10px",
              }}
            >
              <Field
                label={t(
                  "provider.profile.legalName",
                  "Registered legal name",
                )}
              >
                <Input
                  value={form.legalName}
                  maxLength={200}
                  onChange={(event) =>
                    setForm({ ...form, legalName: event.target.value })
                  }
                />
              </Field>
              <Field
                label={t(
                  "provider.profile.registrationNumber",
                  "Registration number",
                )}
              >
                <Input
                  value={form.registrationNumber}
                  maxLength={80}
                  onChange={(event) =>
                    setForm({ ...form, registrationNumber: event.target.value })
                  }
                />
              </Field>
              <Field label={t("provider.profile.vatId", "VAT ID")}>
                <Input
                  value={form.vatId}
                  maxLength={40}
                  onChange={(event) =>
                    setForm({ ...form, vatId: event.target.value })
                  }
                />
              </Field>
              <Field label={t("provider.profile.city", "City")}>
                <Input
                  value={form.city}
                  maxLength={120}
                  onChange={(event) =>
                    setForm({ ...form, city: event.target.value })
                  }
                />
              </Field>
              <Field label={t("provider.profile.country", "Country")}>
                <Input
                  value={form.country}
                  maxLength={80}
                  onChange={(event) =>
                    setForm({ ...form, country: event.target.value })
                  }
                />
              </Field>
              <Field
                label={t("provider.profile.timezone", "Timezone")}
                hint={t(
                  "provider.profile.timezoneSharedHint",
                  "IANA name, e.g. Europe/Berlin. This is the same timezone saved in Settings.",
                )}
              >
                <Input
                  value={form.timezone}
                  maxLength={64}
                  placeholder="Europe/Berlin"
                  onChange={(event) =>
                    setForm({ ...form, timezone: event.target.value })
                  }
                />
              </Field>
            </div>
            <Field
              label={t("provider.profile.legalAddress", "Registered address")}
            >
              <Input
                value={form.legalAddress}
                maxLength={255}
                onChange={(event) =>
                  setForm({ ...form, legalAddress: event.target.value })
                }
              />
            </Field>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={closeEdit}>
            {t("common.cancel")}
          </Button>
          <Button loading={saving} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <div
        style={{
          fontSize: "10px",
          fontWeight: 700,
          color: C.muted,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "12.5px",
          marginTop: "2px",
          wordBreak: "break-word",
        }}
      >
        {value || "—"}
      </div>
    </div>
  );
}

function ProgressRow({ label, done }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "12px",
      }}
    >
      <span
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: done ? "rgb(var(--c-emerald-600) / 0.12)" : "rgb(var(--ink-400) / 0.12)",
          color: done ? C.green : C.muted,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "9px",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {done ? "✓" : "—"}
      </span>
      <span style={{ color: done ? C.text : C.muted }}>{label}</span>
    </div>
  );
}
