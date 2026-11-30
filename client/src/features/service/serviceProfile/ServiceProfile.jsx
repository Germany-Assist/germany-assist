import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronRight,
  Share2,
  Heart,
  Loader2,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  fetchServiceProfile,
  fetchPaymentIntentApi,
  startConversationWithProvider,
} from "../../../api/publicApis";
import ImageGallery from "../../../components/ui/ImageGallery";
import BookingSidebar from "./BookingSidebar";
import ReviewsSection from "./ReviewComponent";
import NavigationBar from "../../../components/ui/NavigationBar";
import ShareSheet from "../../../components/ui/ShareSheet";
import PaymentModal from "../../../components/ui/payments/PaymentModal";
import { useProfile } from "../../../contexts/ProfileContext";
import { useAuth } from "../../../contexts/AuthContext";
import { fetchUserReviewForServiceApi } from "../../../api/profile";
import StatusModal from "../../../components/ui/StatusModal";
import { checkIfBoughtClientApi } from "../../../api/clientUserApis";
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
  const [purchasedItems, setPurchasedItems] = useState([]);
  const [hasReview, setHasReview] = useState(false);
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
      const history = await checkIfBoughtClientApi(data.id);
      const ids = Array.isArray(history) ? history : [];
      setPurchasedItems(ids);
      if (ids.length > 0) {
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
    const providerId = data?.serviceProvider?.id;
    if (!providerId) {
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
      const conversation = await startConversationWithProvider(providerId);
      const conversationId =
        conversation?.id ?? conversation?.data?.id ?? conversation?.chat?.id;
      const messagesPath =
        profile?.role === "service_provider_root" ||
        profile?.role === "service_provider_rep"
          ? "/updated-dashboard/messages"
          : "/dashboard/messages";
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
        className="min-h-screen bg-white flex items-center justify-center"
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
  const galleryAssets =
    data.assets?.length > 0
      ? data.assets
      : [
          {
            url: "https://via.placeholder.com/1200x600?text=No+Media",
            mediaType: "image",
          },
        ];

  // Pick the correct options array based on the service type
  const options =
    data.type === "oneTime" ? data.variants || [] : data.timelines || [];

  const providerId = data.serviceProvider?.id;
  const providerName = data.serviceProvider?.name;
  const providerInitial = providerName?.charAt(0)?.toUpperCase() || "P";

  return (
    <div className="relative min-h-screen bg-white pb-20 text-ink-950">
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
        className="sticky top-16 z-30 border-b border-paper-line bg-white/90 backdrop-blur-xl lg:top-[72px]"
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

      <main className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14">
        {/* Title & Provider */}
        <div className="mb-10 border-b border-paper-line pb-10">
          <p className="eyebrow">{t("service.profile.eyebrow", "Service")}</p>
          <h1 className="display-lg mt-4 max-w-[22ch]">{data.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {providerId ? (
              <Link
                to={`/service-provider/${providerId}`}
                className="group flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                aria-label={t(
                  "service.profile.viewProviderAria",
                  "View {provider} profile",
                  {
                    provider:
                      providerName || t("service.profile.defaultProvider"),
                  },
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-[11px] font-medium text-white">
                  {providerInitial}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {t("service.profile.by")}{" "}
                  <span className="text-ink-900 underline-offset-4 group-hover:underline">
                    {providerName}
                  </span>
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-[11px] font-medium text-white">
                  {providerInitial}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {t("service.profile.by")}{" "}
                  <span className="text-ink-900">
                    {providerName || t("service.profile.defaultProvider")}
                  </span>
                </span>
              </div>
            )}

            {!previewData && (
              <button
                type="button"
                onClick={handleContactProvider}
                disabled={isContactingProvider}
                aria-busy={isContactingProvider}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-paper-line px-4 text-[12px] font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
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
          </div>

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

        {/* Media Section */}
        <div className="mb-14 overflow-hidden rounded-2xl border border-paper-line">
          <ImageGallery assets={galleryAssets} title={data.title} />
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div className="space-y-14">
            <section>
              <h2 className="eyebrow mb-5">
                {t("service.profile.experience")}
              </h2>
              <p className="whitespace-pre-line break-words text-[16.5px] leading-[1.75] text-ink-600">
                {data.description}
              </p>
            </section>

            <section className="border-t border-paper-line pt-10">
              <ReviewsSection
                reviews={data.reviews || []}
                totalReviews={data.totalReviews || 0}
                rating={data.rating || 0}
                serviceId={data.id}
                existingReview={hasReview}
                canReview={Boolean(purchasedItems.length > 0)}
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
              providerId={providerId}
              providerName={providerName}
              onBuy={handleInitiatePayment}
              isProcessing={isPreparingPayment}
              onNavigate={handleNavigateToTimeline}
              isAuthenticated={isAuthenticated}
              onContactProvider={
                previewData || (profile && profile.role !== "client")
                  ? undefined
                  : handleContactProvider
              }
              isContacting={isContactingProvider}
              contactError={contactError}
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
