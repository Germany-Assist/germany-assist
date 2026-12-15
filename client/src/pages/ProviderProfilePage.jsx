import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BadgeCheck,
  Star,
  MessageSquare,
  Briefcase,
  ArrowLeft,
  Share2,
  AlertCircle,
  MapPin,
  Globe2,
  RefreshCw,
  Mail,
  Phone,
  Building2,
} from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useAuth } from "../contexts/AuthContext";
import {
  fetchProviderProfile,
  startConversationWithProvider,
} from "../api/publicApis";
import { getProviderBadges } from "../api/providerPortalApi";
import { localizeProviderBadge } from "../features/badges/providerBadgeCopy";
import { useT } from "../i18n";
import {
  Card,
  Badge,
  Button,
  EmptyState,
  Loading,
  ErrorBox,
  errorText,
  C,
} from "../features/updatedDashboard/ui";

function initialsOf(name) {
  if (!name) return "GA";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function ProviderProfilePage() {
  const t = useT();
  const { providerId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const isAdminViewer =
    user?.role === "admin" || user?.role === "super_admin";
  const [provider, setProvider] = useState(null);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ctaError, setCtaError] = useState("");
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchProviderProfile(providerId);
      setProvider(data);
      try {
        const badgeData = await getProviderBadges(providerId);
        setBadges(
          Array.isArray(badgeData)
            ? badgeData
            : Array.isArray(badgeData?.data)
              ? badgeData.data
              : [],
        );
      } catch {
        // The profile response already includes public badges; use it rather
        // than showing an error when the dedicated endpoint is unavailable.
        setBadges(Array.isArray(data?.badges) ? data.badges : []);
      }
    } catch (err) {
      setError(errorText(err));
      setBadges([]);
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  useEffect(() => {
    load();
  }, [load]);

  const messageProvider = async () => {
    setCtaError("");
    if (!isAuthenticated) {
      const next = encodeURIComponent(`/service-provider/${providerId}`);
      navigate(`/signin?next=${next}`);
      return;
    }
    if (user?.role !== "client") {
      setCtaError(
        t(
          "public.provider.roleError",
          "Messaging a provider is available from a client account. You are currently signed in with a provider or admin account.",
        ),
      );
      return;
    }
    setStarting(true);
    try {
      const conversation = await startConversationWithProvider(providerId);
      const id = conversation?.id;
      navigate(
        id
          ? `/dashboard/messages?conversation=${encodeURIComponent(id)}`
          : "/dashboard/messages",
      );
    } catch (err) {
      setCtaError(errorText(err));
    } finally {
      setStarting(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/service-provider/${providerId}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title:
            provider?.name ||
            t("public.provider.fallbackName", "Provider"),
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      if (error?.name === "AbortError") return;
      setCtaError(
        t("public.provider.copyError", "Could not copy the profile link."),
      );
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: C.light,
          fontFamily: "Inter, sans-serif",
        }}
      >
        <NavigationBar />
        <div
          style={{ maxWidth: "1040px", margin: "0 auto", padding: "40px 20px" }}
        >
          <Loading
            label={t("public.provider.loading", "Loading provider profile…")}
          />
        </div>
      </div>
    );
  }

  const typeLabel =
    provider?.type === "company"
      ? t("public.provider.company", "Company")
      : provider?.type === "school"
        ? t("public.provider.school", "School")
        : provider?.type === "freelancer"
          ? t("public.provider.freelance", "Freelance")
          : "";
  const location = [provider?.city, provider?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.light,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <style>{`.ga-btn { min-height: 44px; }`}</style>
      <NavigationBar />
      <main
        style={{
          maxWidth: "1040px",
          margin: "0 auto",
          padding: "28px 20px 60px",
        }}
      >
        <div style={{ marginBottom: "14px" }}>
          <Link
            to="/services"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "12.5px",
              color: C.muted,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} />{" "}
            {t("public.provider.backToServices", "Back to services")}
          </Link>
        </div>

        <ErrorBox>{error}</ErrorBox>

        {!provider ? (
          <Card>
            <EmptyState
              icon={Briefcase}
              title={
                error
                  ? t("public.provider.loadErrorTitle", "Profile unavailable")
                  : t("public.provider.notFoundTitle", "Provider not found")
              }
              text={
                error ||
                t(
                  "public.provider.notFoundText",
                  "This provider profile does not exist or is no longer available.",
                )
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {error && (
                    <Button
                      variant="secondary"
                      icon={RefreshCw}
                      onClick={load}
                    >
                      {t("common.retry")}
                    </Button>
                  )}
                  <Button to="/services" variant="secondary" icon={ArrowLeft}>
                    {t("public.provider.backToServices", "Back to services")}
                  </Button>
                </div>
              }
            />
          </Card>
        ) : (
          <>
            <Card style={{ overflow: "hidden", marginBottom: "16px" }}>
              <div
                style={{
                  height: "128px",
                  background:
                    "linear-gradient(120deg, rgb(var(--ink-900) / 0.16), rgb(var(--ink-400) / 0.24))",
                }}
              />
              <div style={{ padding: "0 20px 20px" }}>
                <div
                  style={{
                    display: "flex",
                    gap: "16px",
                    alignItems: "flex-end",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: "92px",
                      height: "92px",
                      borderRadius: "18px",
                      background: provider.image
                        ? `url(${provider.image}) center/cover`
                        : C.blue,
                      color: "rgb(var(--paper))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "30px",
                      fontWeight: 700,
                      border: "4px solid rgb(var(--paper))",
                      marginTop: "-42px",
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    {!provider.image && initialsOf(provider.name)}
                  </div>
                  <div
                    style={{ flex: 1, minWidth: "220px", paddingBottom: "2px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <h1
                        style={{
                          margin: 0,
                          fontSize: "25px",
                          fontWeight: 800,
                          color: C.text,
                        }}
                      >
                        {provider.name ||
                          t("public.provider.fallbackName", "Provider")}
                      </h1>
                      {provider.isVerified === true && (
                        <Badge tone="green">
                          <BadgeCheck size={11} /> {t("home.verified")}
                        </Badge>
                      )}
                      {typeLabel && <Badge tone="blue">{typeLabel}</Badge>}
                    </div>
                    {badges.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          flexWrap: "wrap",
                          marginTop: "8px",
                        }}
                        aria-label={t(
                          "public.provider.badgesAria",
                          "Verified badges",
                        )}
                      >
                        {badges.map((rawBadge) => {
                          const badge = localizeProviderBadge(rawBadge, t);
                          const performance =
                            badge.kind === "performance";
                          return (
                            <span
                              key={badge.key || badge.name}
                              title={badge.description || undefined}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                border: `1px solid ${
                                  performance
                                    ? "rgb(var(--c-amber-600) / 0.28)"
                                    : "rgb(var(--c-emerald-600) / 0.28)"
                                }`,
                                background: performance
                                  ? "rgb(var(--c-amber-600) / 0.10)"
                                  : "rgb(var(--c-emerald-600) / 0.10)",
                                color: performance ? C.warn : C.green,
                                borderRadius: "999px",
                                padding: "3px 9px",
                                fontSize: "11px",
                                fontWeight: 600,
                                maxWidth: "100%",
                              }}
                            >
                              <span aria-hidden="true">
                                {badge.icon || "🏅"}
                              </span>
                              <span
                                style={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {badge.name || badge.key}
                              </span>
                              <span
                                style={{
                                  fontSize: "9px",
                                  textTransform: "uppercase",
                                  letterSpacing: "0.06em",
                                  opacity: 0.85,
                                }}
                              >
                                {performance
                                  ? t(
                                      "public.provider.performanceBadge",
                                      "Performance",
                                    )
                                  : t(
                                      "public.provider.qualificationBadge",
                                      "Qualification",
                                    )}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        gap: "14px",
                        flexWrap: "wrap",
                        marginTop: "6px",
                        fontSize: "12.5px",
                        color: C.muted,
                      }}
                    >
                      {location && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <MapPin size={13} aria-hidden="true" />
                          {location}
                        </span>
                      )}
                      {provider.timezone && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Globe2 size={13} aria-hidden="true" />
                          {provider.timezone}
                        </span>
                      )}
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Star size={13} color="rgb(var(--c-amber-600))" />
                        {provider.rating
                          ? Number(provider.rating).toFixed(1)
                          : t("public.provider.noRatingYet", "No rating yet")}
                        {" · "}
                        {t("public.provider.reviewCount", "{count} reviews", {
                          count: provider.totalReviews || 0,
                        })}
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      flexWrap: "wrap",
                      paddingBottom: "2px",
                    }}
                  >
                    <Button variant="secondary" icon={Share2} onClick={share}>
                      {copied
                        ? t("public.provider.linkCopied", "Link copied")
                        : t("public.provider.share", "Share profile")}
                    </Button>
                    <Button
                      icon={MessageSquare}
                      loading={starting}
                      onClick={messageProvider}
                    >
                      {t("public.provider.message", "Message provider")}
                    </Button>
                  </div>
                </div>

                {ctaError && (
                  <div
                    role="alert"
                    style={{
                      marginTop: "12px",
                      display: "flex",
                      gap: "8px",
                      alignItems: "flex-start",
                      background: "rgba(217,119,6,0.07)",
                      border: "1px solid rgba(217,119,6,0.20)",
                      borderRadius: "8px",
                      padding: "9px 12px",
                      fontSize: "12px",
                      color: C.warn,
                      lineHeight: 1.55,
                    }}
                  >
                    <AlertCircle
                      size={14}
                      style={{ flexShrink: 0, marginTop: "1px" }}
                    />
                    {ctaError}
                  </div>
                )}
              </div>
            </Card>

            <div
              className="ga-grid-2"
              style={{
                display: "grid",
                gridTemplateColumns: "1.5fr 1fr",
                gap: "14px",
                alignItems: "start",
              }}
            >
              <Card>
                <div style={{ padding: "16px 18px" }}>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      letterSpacing: "0.07em",
                      textTransform: "uppercase",
                      color: C.muted,
                      marginBottom: "6px",
                    }}
                  >
                    {t("public.provider.about", "About")}
                  </div>
                  <div
                    style={{ fontSize: "13px", lineHeight: 1.7, color: C.text }}
                  >
                    {provider.about ||
                      t(
                        "public.provider.noBio",
                        "This provider has not added a bio yet.",
                      )}
                  </div>
                </div>
              </Card>

              <div style={{ display: "grid", gap: "14px" }}>
                {isAdminViewer && (
                  <Card>
                    <section
                      aria-labelledby="provider-admin-contact-title"
                      style={{
                        padding: "16px 18px",
                        display: "grid",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            letterSpacing: "0.07em",
                            textTransform: "uppercase",
                            color: C.muted,
                            marginBottom: "4px",
                          }}
                        >
                          {t("public.provider.adminContactEyebrow", "Admin view")}
                        </div>
                        <h2
                          id="provider-admin-contact-title"
                          style={{
                            margin: 0,
                            fontSize: "15px",
                            fontWeight: 700,
                            color: C.text,
                          }}
                        >
                          {t(
                            "public.provider.adminContactTitle",
                            "Provider contact details",
                          )}
                        </h2>
                        <p
                          style={{
                            margin: "4px 0 0",
                            fontSize: "11.5px",
                            lineHeight: 1.5,
                            color: C.muted,
                          }}
                        >
                          {t(
                            "public.provider.adminContactHint",
                            "Private email and phone number. Visible only to admins and super admins.",
                          )}
                        </p>
                      </div>
                      <dl
                        style={{
                          margin: 0,
                          display: "grid",
                          gap: "8px",
                        }}
                      >
                        <div
                          style={{
                            borderRadius: "10px",
                            border: `1px solid ${C.border}`,
                            background: C.light,
                            padding: "9px 12px",
                          }}
                        >
                          <dt
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "10px",
                              fontWeight: 700,
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                              color: C.muted,
                            }}
                          >
                            <Mail size={12} aria-hidden="true" />
                            {t("common.email", "Email")}
                          </dt>
                          <dd
                            style={{
                              margin: "3px 0 0",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: C.text,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {provider.email ? (
                              <a
                                href={`mailto:${provider.email}`}
                                style={{
                                  color: "rgb(var(--brand-700))",
                                  textDecoration: "underline",
                                  textUnderlineOffset: "2px",
                                }}
                              >
                                {provider.email}
                              </a>
                            ) : (
                              "—"
                            )}
                          </dd>
                        </div>
                        <div
                          style={{
                            borderRadius: "10px",
                            border: `1px solid ${C.border}`,
                            background: C.light,
                            padding: "9px 12px",
                          }}
                        >
                          <dt
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "10px",
                              fontWeight: 700,
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                              color: C.muted,
                            }}
                          >
                            <Phone size={12} aria-hidden="true" />
                            {t("common.phone", "Phone")}
                          </dt>
                          <dd
                            style={{
                              margin: "3px 0 0",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: C.text,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {provider.phoneNumber ? (
                              <a
                                href={`tel:${provider.phoneNumber}`}
                                style={{
                                  color: "rgb(var(--brand-700))",
                                  textDecoration: "underline",
                                  textUnderlineOffset: "2px",
                                }}
                              >
                                {provider.phoneNumber}
                              </a>
                            ) : (
                              t(
                                "public.provider.noPhoneNumber",
                                "Not provided",
                              )
                            )}
                          </dd>
                        </div>
                        <div
                          style={{
                            borderRadius: "10px",
                            border: `1px solid ${C.border}`,
                            background: C.light,
                            padding: "9px 12px",
                          }}
                        >
                          <dt
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "10px",
                              fontWeight: 700,
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                              color: C.muted,
                            }}
                          >
                            <Building2 size={12} aria-hidden="true" />
                            {t(
                              "public.provider.providerTypeLabel",
                              "Provider type",
                            )}
                          </dt>
                          <dd
                            style={{
                              margin: "3px 0 0",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: C.text,
                            }}
                          >
                            {typeLabel || "—"}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  </Card>
                )}
                <Card>
                  <div
                    style={{ padding: "16px 18px", display: "grid", gap: "10px" }}
                  >
                    <div style={{ fontSize: "13px", fontWeight: 700 }}>
                      {t("public.provider.whyTitle", "Why book here?")}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: C.muted,
                        lineHeight: 1.6,
                      }}
                    >
                      {t(
                        "public.provider.whyBody",
                        "Every order is paid through Germany Assist. Review the service, message the provider with questions, and keep the conversation in one place.",
                      )}
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted }}>
                      {t(
                        "public.provider.pricesEur",
                        "Prices are shown in EUR (€).",
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  marginBottom: "10px",
                  flexWrap: "wrap",
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontSize: "17px",
                    fontWeight: 700,
                    color: C.text,
                  }}
                >
                  {t("home.services")}
                </h2>
                <Badge tone="blue">
                  {t("public.provider.liveListings", "{count} live listings", {
                    count: (provider.services || []).length,
                  })}
                </Badge>
              </div>

              {(provider.services || []).length === 0 ? (
                <Card>
                  <EmptyState
                    icon={Briefcase}
                    title={t(
                      "public.provider.noLiveTitle",
                      "No live services yet",
                    )}
                    text={t(
                      "public.provider.noLiveText",
                      "This provider has no published services at the moment.",
                    )}
                  />
                </Card>
              ) : (
                <div
                  className="ga-grid-3"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "10px",
                  }}
                >
                  {(provider.services || []).map((service) => (
                    <Link
                      key={service.id}
                      to={`/service/${service.id}`}
                      style={{ textDecoration: "none", color: "inherit" }}
                    >
                      <Card
                        className="ga-row"
                        style={{
                          overflow: "hidden",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        <div
                          style={{
                            height: "92px",
                            background: service.image
                              ? `url(${service.image}) center/cover`
                              : "linear-gradient(120deg, rgb(var(--ink-900) / 0.10), rgba(160, 160, 160,0.16))",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: C.blue,
                          }}
                        >
                          {!service.image && <Briefcase size={20} />}
                        </div>
                        <div
                          style={{
                            padding: "11px 13px",
                            display: "grid",
                            gap: "5px",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "12.5px",
                              fontWeight: 600,
                              color: C.text,
                              lineHeight: 1.35,
                            }}
                          >
                            {service.title}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11px",
                              color: C.muted,
                            }}
                          >
                            <Star size={11} color="rgb(var(--c-amber-600))" />
                            {service.rating
                              ? Number(service.rating).toFixed(1)
                              : t("public.provider.noRating", "No rating")}
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
      <FooterSection />
    </div>
  );
}
