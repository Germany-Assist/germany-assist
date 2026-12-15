import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronRight,
  Share2,
  Heart,
  Loader2,
  MessageCircle,
  AlertCircle,
  BadgeCheck,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  fetchServiceProfile,
  fetchPaymentIntentApi,
  startConversationForService,
} from "../../../api/publicApis";
import ImageGallery from "../../../components/ui/ImageGallery";
import BookingSidebar from "./BookingSidebar";
import ReviewsSection from "./ReviewComponent";
import NavigationBar from "../../../components/ui/NavigationBar";
import ShareSheet from "../../../components/ui/ShareSheet";
import PaymentModal from "../../../components/ui/payments/PaymentModal";
import { useProfile } from "../../../contexts/ProfileContext";
import { useAuth } from "../../../contexts/AuthContext";
import {
  fetchReviewEligibilityApi,
  fetchUserReviewForServiceApi,
} from "../../../api/profile";
import StatusModal from "../../../components/ui/StatusModal";
import { checkIfBoughtClientApi } from "../../../api/clientUserApis";
import { localizeProviderBadge } from "../../badges/providerBadgeCopy";
import { useT } from "../../../i18n/index.jsx";

const EMPTY_PAYMENT = {
  isOpen: false,
  clientSecret: "",
  amount: 0,
  free: false,
  optionId: null,
  optionLabel: "",
};

const ServiceProfile = ({ previewData = null }) => {
  const t = useT();
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { toggleFavorite, isInFavorite, profile } = useProfile();

  const [data, setData] = useState(previewData);
  const [loading, setLoading] = useState(!previewData);
  const [error, setError] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPreparingPayment, setIsPreparingPayment] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [isContactingProvider, setIsContactingProvider] = useState(false);
  const [contactError, setContactError] = useState(null);
  const [activeBadgeKey, setActiveBadgeKey] = useState(null);
  const [purchasedItems, setPurchasedItems] = useState([]);
  const [hasReview, setHasReview] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [isRefreshingReviews, setIsRefreshingReviews] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState(EMPTY_PAYMENT);

  const nextParam = encodeURIComponent(
    `${location.pathname}${location.search || ""}`,
  );

  /* -------------------- Data loading -------------------- */
  useEffect(() => {
    if (previewData) {
      setData(previewData);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetchServiceProfile(serviceId);
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              t(
                "service.profile.loadError",
                "We could not load this service. Please try again.",
              ),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [serviceId, previewData, t]);

  /* -------------------- Purchased / review state -------------------- */
  const refreshPurchasedState = useCallback(async () => {
    if (previewData || !data?.id || !isAuthenticated) return;
    try {
      const [history, eligibility] = await Promise.all([
        checkIfBoughtClientApi(data.id),
        fetchReviewEligibilityApi(data.id).catch(() => null),
      ]);
      const ids = Array.isArray(history) ? history : [];
      setPurchasedItems(ids);
      setCanReview(Boolean(eligibility?.canReview));
      if (ids.length > 0 || eligibility?.canReview) {
        const review = await fetchUserReviewForServiceApi(data.id).catch(
          () => null,
        );
        setHasReview(review || false);
      } else {
        setHasReview(false);
      }
    } catch {
      // Purchased state is a progressive enhancement; booking still works.
    }
  }, [data?.id, previewData, isAuthenticated]);

  useEffect(() => {
    if (previewData || !data?.id) return;
    if (!isAuthenticated) {
      setPurchasedItems([]);
      setHasReview(false);
      setCanReview(false);
      setIsFavorite(false);
      return;
    }
    setIsFavorite(isInFavorite(data.id));
    refreshPurchasedState();
  }, [
    profile,
    data?.id,
    previewData,
    isAuthenticated,
    isInFavorite,
    refreshPurchasedState,
  ]);

  /* -------------------- Reviews -------------------- */
  const refreshReviews = useCallback(async () => {
    if (previewData || !data?.id) return;
    setIsRefreshingReviews(true);
    try {
      const [res, review] = await Promise.all([
        fetchServiceProfile(serviceId || data.id),
        fetchUserReviewForServiceApi(data.id).catch(() => null),
      ]);
      if (res) setData(res);
      setHasReview(review || false);
    } catch {
      // The review section already reports submission success; a failed
      // refresh should not hide that confirmation.
    } finally {
      setIsRefreshingReviews(false);
    }
  }, [data?.id, previewData, serviceId]);

  /* -------------------- Review deep link -------------------- */
  useEffect(() => {
    if (previewData || loading || !data?.id) return undefined;
    if (location.hash !== "#reviews") return undefined;
    const frame = window.requestAnimationFrame(() => {
      const section = document.getElementById("reviews");
      if (!section) return;
      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      section.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [data?.id, loading, location.hash, previewData]);

  /* -------------------- Favorites -------------------- */
  const handleFavorite = async () => {
    if (previewData) return;
    setFavoriteError(null);
    if (!isAuthenticated) {
      navigate(`/signin?next=${nextParam}`);
      return;
    }
    if (!profile) {
      setFavoriteError(
        t(
          "service.profile.accountLoading",
          "Your account is still loading. Please try again in a moment.",
        ),
      );
      return;
    }
    try {
      const result = await toggleFavorite(data);
      if (result?.authRequired) {
        navigate(`/signin?next=${nextParam}`);
        return;
      }
      if (result === false) {
        setFavoriteError(
          t(
            "service.profile.favoriteError",
            "We could not update your favourites. Please try again.",
          ),
        );
        return;
      }
      setIsFavorite((prev) => !prev);
    } catch (err) {
      setFavoriteError(
        err?.response?.data?.message ||
          t(
            "service.profile.favoriteError",
            "We could not update your favourites. Please try again.",
          ),
      );
    }
  };

  /* -------------------- Payments -------------------- */
  const handleClosePayment = () => {
    setPaymentConfig(EMPTY_PAYMENT);
  };

  const handleInitiatePayment = async (selectedOption) => {
    if (previewData || !selectedOption) return;
    if (!isAuthenticated) {
      navigate(`/signin?next=${nextParam}`);
      return;
    }

    setBookingError(null);
    setIsPreparingPayment(true);

    try {
      const res = await fetchPaymentIntentApi({
        serviceId: data.id,
        optionId: selectedOption.id,
        type: data.type,
      });
      const payload = res?.message ?? res ?? {};

      if (payload.clientSecret) {
        setPaymentConfig({
          isOpen: true,
          clientSecret: payload.clientSecret,
          amount: Number(selectedOption.price) || 0,
          free: false,
          optionId: selectedOption.id,
          optionLabel: selectedOption.label || "",
        });
      } else if (payload.success) {
        setPaymentConfig({
          isOpen: true,
          clientSecret: "",
          amount: 0,
          free: true,
          optionId: selectedOption.id,
          optionLabel: selectedOption.label || "",
        });
        await refreshPurchasedState();
      } else {
        setBookingError(
          t(
            "service.profile.checkoutOptionError",
            "We could not start checkout for this option. Please try again.",
          ),
        );
      }
    } catch (err) {
      setBookingError(
        err?.response?.data?.message ||
          t(
            "service.profile.checkoutError",
            "We could not start checkout. Check your connection and try again.",
          ),
      );
    } finally {
      setIsPreparingPayment(false);
    }
  };

  const handleNavigateToTimeline = (tid) => {
    if (previewData) return;
    navigate(`/timeline/${tid}`);
  };

  /* -------------------- Provider chat -------------------- */
  const handleContactProvider = async () => {
    if (previewData) return;
    if (!isAuthenticated) {
      navigate(`/signin?next=${nextParam}`);
      return;
    }
    // Enquiries are linked to this exact service (not just the provider), so
    // the provider sees which listing the client is asking about and the
    // thread can point at the order once it exists.
    const listingId = data?.id || serviceId;
    if (!listingId) {
      setContactError(
        t(
          "service.profile.providerContactUnavailable",
          "Provider contact details are unavailable right now.",
        ),
      );
      return;
    }

    setContactError(null);
    setIsContactingProvider(true);
    try {
      const conversation = await startConversationForService(listingId);
      const conversationId =
        conversation?.id ?? conversation?.data?.id ?? conversation?.chat?.id;
      const messagesPath = "/dashboard/messages";
      navigate(
        conversationId
          ? `${messagesPath}?conversation=${encodeURIComponent(conversationId)}`
          : messagesPath,
      );
    } catch (err) {
      setContactError(
        err?.response?.data?.message ||
          t(
            "service.profile.chatError",
            "We could not open a chat with this provider. Please try again.",
          ),
      );
    } finally {
      setIsContactingProvider(false);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-paper flex items-center justify-center"
      >
        <Loader2
          className="animate-spin motion-reduce:animate-none text-ink-900"
          size={32}
          aria-hidden="true"
        />
        <span className="sr-only">{t("service.profile.loading")}</span>
      </div>
    );
  }
  if (error) {
    return (
      <StatusModal
        isOpen={true}
        onClose={() => navigate("/")}
        type={"error"}
        title={t("service.profile.unavailable")}
        message={error}
      />
    );
  }

  if (!data) {
    return (
      <StatusModal
        isOpen={true}
        onClose={() => navigate("/services")}
        type={"warning"}
        title={t("service.profile.notFound")}
        message={t("service.profile.notFoundBody")}
      />
    );
  }

  /* -------------------- Asset & Option Normalization -------------------- */
  const galleryAssets = data.assets || [];

  // Pick the correct options array based on the service type
  const options =
    data.type === "oneTime" ? data.variants || [] : data.timelines || [];

  const providerId = data.serviceProvider?.id;
  const providerName = data.serviceProvider?.name;
  const providerInitial = providerName?.charAt(0)?.toUpperCase() || "P";
  const providerVerified = data.serviceProvider?.isVerified === true;
  const providerTypeKey =
    {
      freelancer: "public.provider.freelance",
      company: "public.provider.company",
      school: "public.provider.school",
    }[data.serviceProvider?.type] || null;
  const providerBadges = Array.isArray(data.serviceProvider?.badges)
    ? data.serviceProvider.badges.map((badge) => localizeProviderBadge(badge, t))
    : [];
  const activeBadge =
    providerBadges.find((badge) => (badge.key || badge.name) === activeBadgeKey) ||
    null;

  return (
    <div className="relative min-h-screen bg-paper pb-28 text-start text-ink-950 lg:pb-20">
      {!previewData && <NavigationBar />}
      <ShareSheet
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        url={typeof window !== "undefined" ? window.location.href : ""}
        title={data.title}
        description={data.description}
        image={
          data.assets?.find(
            (asset) =>
              asset.mediaType !== "video" &&
              !String(asset.key || "")
                .toLowerCase()
                .includes("video"),
          )?.url ||
          data.assets?.[0]?.url ||
          ""
        }
      />
      <PaymentModal
        isOpen={paymentConfig.isOpen}
        onClose={handleClosePayment}
        clientSecret={paymentConfig.clientSecret}
        amount={paymentConfig.amount}
        isFree={paymentConfig.free}
        serviceTitle={data.title}
        optionLabel={paymentConfig.optionLabel}
        isTimeline={data.type === "timeline"}
        timelineId={paymentConfig.optionId}
        onSuccess={refreshPurchasedState}
      />

      {/* Breadcrumb Header */}
      <nav
        aria-label={t("service.profile.breadcrumbAria")}
        className="sticky top-16 z-30 border-b border-ink-200 bg-white/90 backdrop-blur-xl lg:top-[72px]"
      >
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <Link
              to="/services"
              className="shrink-0 text-ink-500 transition-colors hover:text-ink-950"
            >
              {t("nav.services")}
            </Link>
            <ChevronRight
              size={13}
              className="shrink-0 text-ink-300"
              aria-hidden="true"
            />
            <span
              aria-current="page"
              className="min-w-0 truncate font-medium text-ink-900"
            >
              {data.category?.label || t("service.common.general")}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              aria-label={t("service.profile.shareAria")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-950 sm:w-auto sm:gap-2 sm:px-3"
            >
              <Share2 size={15} aria-hidden="true" />
              <span className="hidden sm:inline">
                {t("service.profile.share")}
              </span>
            </button>
            <button
              type="button"
              onClick={handleFavorite}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? t("service.profile.removeFavorite")
                  : t("service.profile.addFavorite")
              }
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-red-600 sm:w-auto sm:gap-2 sm:px-3"
            >
              <Heart
                size={15}
                className={isFavorite ? "fill-red-500 text-red-500" : ""}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isFavorite
                  ? t("service.profile.saved")
                  : t("service.profile.favorite")}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {favoriteError && (
        <div className="mx-auto max-w-[1240px] px-4 pt-4 sm:px-6">
          <p
            role="alert"
            className="flex items-center gap-2 text-sm text-rose-600"
          >
            <AlertCircle size={16} aria-hidden="true" />
            {favoriteError}
          </p>
        </div>
      )}

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 sm:py-10">
        {/* Title & Provider */}
        <div className="mb-8 border-b border-paper-line pb-8">
          <p className="eyebrow">{t("service.profile.eyebrow", "Service")}</p>
          <h1 className="display-lg mt-3 max-w-[24ch]">{data.title}</h1>
          <section
            aria-labelledby="service-provided-by"
            className="mt-6 flex flex-col gap-4 rounded-2xl border border-paper-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-solid text-[13px] font-medium text-white"
                aria-hidden="true"
              >
                {providerInitial}
              </div>
              <div className="min-w-0">
                <p
                  id="service-provided-by"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-500"
                >
                  {t("service.profile.providedBy", "Provided by")}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {providerId ? (
                    <Link
                      to={`/service-provider/${providerId}`}
                      aria-label={t(
                        "service.profile.viewProviderAria",
                        "View {provider} profile",
                        {
                          provider:
                            providerName ||
                            t("service.profile.defaultProvider"),
                        },
                      )}
                      className="rounded text-[16px] font-semibold text-ink-950 underline-offset-4 hover:underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                    >
                      {providerName || t("service.profile.defaultProvider")}
                    </Link>
                  ) : (
                    <span className="text-[16px] font-semibold text-ink-950">
                      {providerName || t("service.profile.defaultProvider")}
                    </span>
                  )}
                  {providerVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-600/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      <BadgeCheck size={11} aria-hidden="true" />
                      {t("home.verified")}
                    </span>
                  )}
                  {providerTypeKey && (
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-400">
                      {t(providerTypeKey)}
                    </span>
                  )}
                </div>

                {providerBadges.length > 0 && (
                  <div className="mt-3">
                    <ul
                      className="flex flex-wrap items-center gap-1.5"
                      aria-label={t(
                        "public.provider.badgesAria",
                        "Verified badges",
                      )}
                    >
                      {providerBadges.map((badge) => {
                        const badgeKey = badge.key || badge.name;
                        const active = activeBadgeKey === badgeKey;
                        const performance = badge.kind === "performance";
                        return (
                          <li key={badgeKey}>
                            <button
                              type="button"
                              aria-describedby="service-provided-by-badge-detail"
                              onMouseEnter={() => setActiveBadgeKey(badgeKey)}
                              onMouseLeave={() => setActiveBadgeKey(null)}
                              onFocus={() => setActiveBadgeKey(badgeKey)}
                              onBlur={() => setActiveBadgeKey(null)}
                              onClick={() =>
                                setActiveBadgeKey((current) =>
                                  current === badgeKey ? null : badgeKey,
                                )
                              }
                              className={`inline-flex max-w-full min-h-10 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-1 ${
                                performance
                                  ? "border-amber-600/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/15"
                                  : "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/15"
                              } ${active ? "ring-2 ring-ink-900/20" : ""}`}
                            >
                              <span aria-hidden="true" className="shrink-0">
                                {badge.icon || "🏅"}
                              </span>
                              <span className="min-w-0 max-w-[12rem] truncate">
                                {badge.name || badge.key}
                              </span>
                              <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.08em] opacity-80">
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
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <p
                      id="service-provided-by-badge-detail"
                      aria-live="polite"
                      className="mt-2 min-h-[2.6em] max-w-md text-[11.5px] leading-snug text-ink-500"
                    >
                      {activeBadge ? (
                        <>
                          <span className="font-semibold text-ink-900">
                            {activeBadge.name || activeBadge.key}
                          </span>
                          {activeBadge.description
                            ? ` — ${activeBadge.description}`
                            : null}
                        </>
                      ) : (
                        t(
                          "service.profile.badgeHint",
                          "Hover or tap a badge to see what it means.",
                        )
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {!previewData && (
              <button
                type="button"
                onClick={handleContactProvider}
                disabled={isContactingProvider}
                aria-busy={isContactingProvider}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border border-paper-line px-4 text-[12px] font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 sm:self-center"
              >
                {isContactingProvider ? (
                  <Loader2
                    size={14}
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <MessageCircle size={14} aria-hidden="true" />
                )}
                {isContactingProvider
                  ? t("service.common.openingChat")
                  : t("service.profile.messageProvider")}
              </button>
            )}
          </section>

          {contactError && (
            <p
              role="alert"
              className="mt-3 flex items-center gap-2 text-sm text-rose-600"
            >
              <AlertCircle size={16} aria-hidden="true" />
              {contactError}
            </p>
          )}
        </div>

        {/* Content grid: media and story on the left, booking on the right. */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
          <div className="min-w-0 space-y-10">
            {galleryAssets.length > 0 && (
              <ImageGallery assets={galleryAssets} title={data.title} />
            )}

            <section>
              <h2 className="eyebrow mb-4">
                {t("service.profile.experience")}
              </h2>
              <p className="max-w-[68ch] whitespace-pre-line break-words text-[16.5px] leading-[1.75] text-ink-600">
                {data.description}
              </p>
            </section>

            <section id="reviews" className="scroll-mt-24">
              <ReviewsSection
                reviews={data.reviews || []}
                totalReviews={data.totalReviews || 0}
                rating={data.rating || 0}
                serviceId={data.id}
                existingReview={hasReview}
                canReview={canReview || Boolean(hasReview)}
                onReviewSubmitted={refreshReviews}
                isRefreshing={isRefreshingReviews}
              />
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:col-span-1">
            <BookingSidebar
              serviceType={data.type}
              options={options}
              purchasedItems={purchasedItems}
              category={data.category}
              rating={data.rating}
              providerName={providerName}
              onBuy={handleInitiatePayment}
              isProcessing={isPreparingPayment}
              onNavigate={handleNavigateToTimeline}
              isAuthenticated={isAuthenticated}
              showMobileBar={!previewData}
              bookingError={bookingError}
              onRetryBooking={handleInitiatePayment}
            />
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ServiceProfile;
