import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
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
import FooterSection from "../../../components/ui/FooterSection";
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
import {
  checkIfBoughtClientApi,
  fetchOwnedServiceOrders,
} from "../../../api/clientUserApis";
import { localizeProviderBadge } from "../../badges/providerBadgeCopy";
import { useT } from "../../../i18n/index.jsx";
import { localizeCategoryLabel } from "../serviceCategories";

const EMPTY_PAYMENT = {
  isOpen: false,
  clientSecret: "",
  amount: 0,
  free: false,
  optionId: null,
  optionLabel: "",
};

const PULSE_BLOCK = "animate-pulse motion-reduce:animate-none rounded bg-ink-100";

const VALID_DELIVERY_MODES = new Set(["online", "inPerson", "hybrid"]);

function ServiceProfileLoading({ t }) {
  return (
    <>
      <nav
        aria-hidden="true"
        className="sticky top-16 z-30 border-b border-ink-200 bg-white lg:top-[72px]"
      >
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className={`${PULSE_BLOCK} h-4 w-16`} />
            <div className={`${PULSE_BLOCK} h-3 w-3 rounded-full`} />
            <div className={`${PULSE_BLOCK} h-4 w-28`} />
          </div>
          <div className="flex items-center gap-2">
            <div className={`${PULSE_BLOCK} h-11 w-11 rounded-full`} />
          </div>
        </div>
      </nav>
      <div role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">{t("service.profile.loading")}</span>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-[1240px] scroll-mt-16 px-4 py-4 sm:px-6 lg:py-2 lg:scroll-mt-20"
        >
          <div aria-hidden="true">
            <div className="mb-5 border-b border-paper-line pb-5 lg:mb-3 lg:pb-3">
              <div className={`${PULSE_BLOCK} h-3 w-20`} />
              <div className={`${PULSE_BLOCK} mt-3 h-12 w-full max-w-lg`} />
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-paper-line bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 lg:mt-2 lg:p-3">
                <div className="flex items-center gap-3.5">
                  <div className={`${PULSE_BLOCK} h-11 w-11 shrink-0 rounded-full`} />
                  <div className="min-w-0 space-y-2">
                    <div className={`${PULSE_BLOCK} h-3 w-24`} />
                    <div className={`${PULSE_BLOCK} h-5 w-40`} />
                  </div>
                </div>
                <div className={`${PULSE_BLOCK} h-11 w-36 rounded-full`} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
              <div className="min-w-0 space-y-6">
                <div className={`${PULSE_BLOCK} aspect-[16/10] w-full rounded-2xl`} />
                <div className="space-y-3">
                  <div className={`${PULSE_BLOCK} h-4 w-32`} />
                  <div className={`${PULSE_BLOCK} h-4 w-full`} />
                  <div className={`${PULSE_BLOCK} h-4 w-11/12`} />
                  <div className={`${PULSE_BLOCK} h-4 w-3/4`} />
                </div>
              </div>
              <div>
                <div className="rounded-2xl border border-paper-line bg-white p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className={`${PULSE_BLOCK} h-10 w-32`} />
                    <div className={`${PULSE_BLOCK} h-7 w-20 rounded-full`} />
                  </div>
                  <div className={`${PULSE_BLOCK} mt-3 h-3 w-24`} />
                  <div className="mt-6 space-y-2">
                    <div className={`${PULSE_BLOCK} h-16 w-full rounded-lg`} />
                    <div className={`${PULSE_BLOCK} h-16 w-full rounded-lg`} />
                  </div>
                  <div className={`${PULSE_BLOCK} mt-6 h-12 w-full rounded-full`} />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

const ServiceProfile = ({ previewData = null }) => {
  const t = useT();
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const {
    toggleFavorite,
    profile,
    loading: profileLoading,
    error: profileError,
    fetchProfile,
  } = useProfile();

  const [data, setData] = useState(previewData);
  const [loading, setLoading] = useState(!previewData);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPreparingPayment, setIsPreparingPayment] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [isContactingProvider, setIsContactingProvider] = useState(false);
  const [contactError, setContactError] = useState(null);
  const [activeBadgeKey, setActiveBadgeKey] = useState(null);
  const [purchasedItems, setPurchasedItems] = useState([]);
  const [ownedOrders, setOwnedOrders] = useState([]);
  const [purchaseState, setPurchaseState] = useState("loading");
  const [hasReview, setHasReview] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [isRefreshingReviews, setIsRefreshingReviews] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState(EMPTY_PAYMENT);

  const nextParam = encodeURIComponent(
    `${location.pathname}${location.search || ""}`,
  );

  /* -------------------- Viewer role -------------------- */
  const listingProviderId = data?.serviceProvider?.id;
  const viewer = useMemo(() => {
    if (!isAuthenticated) {
      return { kind: "guest", canBook: true };
    }
    if (!profile) {
      if (profileError && !profileLoading) {
        return { kind: "profileError", canBook: false };
      }
      return { kind: "loading", canBook: false };
    }
    const role = profile.role;
    if (role === "admin" || role === "super_admin") {
      return { kind: "admin", canBook: false };
    }
    if (
      role === "service_provider_root" ||
      role === "service_provider_rep"
    ) {
      const myProviderId =
        profile.providerAccess?.provider?.id ?? profile.relatedId;
      const sameProvider =
        listingProviderId != null &&
        myProviderId != null &&
        String(myProviderId) === String(listingProviderId);
      if (sameProvider) {
        return { kind: "providerOwner", canBook: false };
      }
      return { kind: "provider", canBook: false };
    }
    if (role === "client") {
      return { kind: "client", canBook: true };
    }
    // Any other authenticated role (for example employer accounts) cannot
    // book, favourite or start client enquiries, so render a read-only page.
    return { kind: "restricted", canBook: false };
  }, [isAuthenticated, profile, profileError, profileLoading, listingProviderId]);

  const viewerKind = viewer.kind;
  const effectivePurchaseState =
    viewerKind === "loading"
      ? "loading"
      : viewerKind === "guest"
        ? "guest"
        : viewerKind === "client"
          ? purchaseState
          : "ready";

  const canEditOwnedService =
    profile?.role === "service_provider_root" ||
    profile?.providerAccess?.flags?.isOwner === true ||
    profile?.providerAccess?.permissions?.some(
      (permission) =>
        permission?.action === "update" && permission?.resource === "service",
    ) === true;

  /* -------------------- Data loading -------------------- */
  useEffect(() => {
    if (previewData) {
      setData(previewData);
      setLoadError(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetchServiceProfile(serviceId);
        if (cancelled) return;
        if (!res) {
          setData(null);
          setLoadError("notFound");
        } else {
          setData(res);
        }
      } catch (err) {
        if (cancelled) return;
        const status = err?.response?.status;
        console.warn("Failed to load service profile", {
          serviceId,
          status,
        });
        setData(null);
        setLoadError(status === 404 ? "notFound" : "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [serviceId, previewData, reloadKey]);

  /* -------------------- Purchased / review state -------------------- */
  const refreshPurchasedState = useCallback(async () => {
    if (previewData || !data?.id || !isAuthenticated) return;
    setPurchaseState("loading");
    try {
      const [history, owned, eligibility] = await Promise.all([
        checkIfBoughtClientApi(data.id),
        fetchOwnedServiceOrders(data.id),
        fetchReviewEligibilityApi(data.id).catch(() => null),
      ]);
      const ids = Array.isArray(history)
        ? history
        : Array.isArray(history?.data)
          ? history.data
          : [];
      const orders = Array.isArray(owned) ? owned : [];
      setPurchasedItems(ids);
      setOwnedOrders(orders);
      setCanReview(Boolean(eligibility?.canReview));
      if (ids.length > 0 || orders.length > 0 || eligibility?.canReview) {
        const review = await fetchUserReviewForServiceApi(data.id).catch(
          () => null,
        );
        setHasReview(review || false);
      } else {
        setHasReview(false);
      }
      setPurchaseState("ready");
    } catch (err) {
      const status = err?.response?.status;
      console.warn("Failed to load purchased state", {
        serviceId: data?.id,
        status,
      });
      if (status === 401) {
        setPurchaseState("guest");
        setPurchasedItems([]);
        setOwnedOrders([]);
        setCanReview(false);
        setHasReview(false);
      } else {
        setPurchaseState("error");
      }
    }
  }, [data?.id, previewData, isAuthenticated]);

  useEffect(() => {
    if (previewData || !data?.id) return;
    if (viewerKind === "loading") {
      setPurchaseState("loading");
      return;
    }
    if (!isAuthenticated || viewerKind === "guest") {
      setPurchasedItems([]);
      setOwnedOrders([]);
      setHasReview(false);
      setCanReview(false);
      setIsFavorite(false);
      setPurchaseState("guest");
      return;
    }
    if (viewerKind !== "client") {
      setPurchasedItems([]);
      setOwnedOrders([]);
      setHasReview(false);
      setCanReview(false);
      setIsFavorite(false);
      setPurchaseState("ready");
      return;
    }
    refreshPurchasedState();
  }, [
    profile?.id,
    profile?.role,
    data?.id,
    listingProviderId,
    previewData,
    isAuthenticated,
    refreshPurchasedState,
    viewerKind,
  ]);

  // Favourite state is synced separately so toggling a favourite does not
  // re-run the purchased/order access check.
  useEffect(() => {
    if (!isAuthenticated || !profile || !data?.id) return;
    if (viewerKind !== "client" && viewerKind !== "guest") return;
    const favourites = Array.isArray(profile.favorites)
      ? profile.favorites
      : [];
    setIsFavorite(
      favourites.some(
        (item) => String(item?.service?.id) === String(data.id),
      ),
    );
  }, [profile, data?.id, isAuthenticated, viewerKind]);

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

  /* -------------------- Document title & meta -------------------- */
  const localizedCategory = data ? localizeCategoryLabel(t, data.category) : "";
  const brandShort = t("meta.brandShort", "Germany Assist");
  const routeDefaultTitle = `${t("service.profile.eyebrow", "Service")} · ${brandShort}`;

  useEffect(() => {
    let cancelled = false;
    const meta = document.querySelector('meta[name="description"]');
    const defaultDescription = t("meta.description", "");
    const hasService = Boolean(data?.id);
    const serviceTitle = hasService
      ? `${data.title} · ${localizedCategory} · ${brandShort}`
      : null;
    const serviceDescription = hasService
      ? String(data.description || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 155) || defaultDescription
      : defaultDescription;

    const applyTitleAndMeta = () => {
      if (cancelled) return;
      document.title = serviceTitle || routeDefaultTitle;
      if (meta && serviceDescription) {
        meta.setAttribute("content", serviceDescription);
      }
    };

    applyTitleAndMeta();
    queueMicrotask(() => {
      applyTitleAndMeta();
      queueMicrotask(applyTitleAndMeta);
    });

    return () => {
      cancelled = true;
      document.title = routeDefaultTitle;
      if (meta && defaultDescription) {
        meta.setAttribute("content", defaultDescription);
      }
    };
  }, [
    data?.id,
    data?.title,
    data?.description,
    localizedCategory,
    brandShort,
    routeDefaultTitle,
    t,
  ]);

  /* -------------------- Favorites -------------------- */
  const handleFavorite = async () => {
    if (previewData) return;
    setFavoriteError(null);
    if (!isAuthenticated || viewerKind === "guest") {
      navigate(`/signin?next=${nextParam}`);
      return;
    }
    if (viewerKind !== "client") return;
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
      const status = err?.response?.status;
      console.warn("Failed to update favourite", { serviceId: data?.id, status });
      if (status === 401) {
        navigate(`/signin?next=${nextParam}`);
        return;
      }
      setFavoriteError(
        status === 403
          ? t(
              "service.profile.actionNotAllowed",
              "This action isn't available for your account.",
            )
          : t(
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
    if (!viewer.canBook) return;
    if (
      effectivePurchaseState !== "ready" &&
      effectivePurchaseState !== "guest"
    ) {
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
      const payload =
        res?.message ?? res?.data?.message ?? res?.data ?? res ?? {};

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
      const status = err?.response?.status;
      console.warn("Failed to start checkout", {
        serviceId: data?.id,
        optionId: selectedOption.id,
        status,
      });
      if (status === 401) {
        navigate(`/signin?next=${nextParam}`);
        return;
      }
      if (status === 403) {
        setBookingError(
          t(
            "service.profile.actionNotAllowed",
            "This action isn't available for your account.",
          ),
        );
      } else if (status === 409) {
        setBookingError(
          t(
            "service.profile.checkoutOptionError",
            "We could not start checkout for this option. Please try again.",
          ),
        );
      } else {
        setBookingError(
          t(
            "service.profile.checkoutError",
            "We could not start checkout. Check your connection and try again.",
          ),
        );
      }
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
    if (!isAuthenticated || viewerKind === "guest") {
      navigate(`/signin?next=${nextParam}`);
      return;
    }
    if (viewerKind !== "client") return;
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
      const status = err?.response?.status;
      console.warn("Failed to start service enquiry", { listingId, status });
      if (status === 401) {
        navigate(`/signin?next=${nextParam}`);
        return;
      }
      setContactError(
        status === 403
          ? t(
              "service.profile.actionNotAllowed",
              "This action isn't available for your account.",
            )
          : t(
              "service.profile.chatError",
              "We could not open an enquiry for this service. Please try again.",
            ),
      );
    } finally {
      setIsContactingProvider(false);
    }
  };

  /* -------------------- Loading / error / not found shells -------------------- */
  if (loading && !previewData) {
    return (
      <div className="relative min-h-screen bg-paper pb-28 text-start text-ink-950 lg:pb-20">
        <NavigationBar />
        <ServiceProfileLoading t={t} />
      </div>
    );
  }

  if (loadError || !data) {
    const isNotFound = loadError === "notFound" || (!loadError && !data);
    return (
      <div className="relative min-h-screen bg-paper text-start text-ink-950">
        {!previewData && <NavigationBar />}
        <nav
          aria-label={t("service.profile.breadcrumbAria", "Breadcrumb")}
          className="sticky top-16 z-30 border-b border-ink-200 bg-white lg:top-[72px]"
        >
          <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-[13px]">
              <Link
                to="/services"
                className="inline-flex min-h-11 shrink-0 items-center text-ink-500 transition-colors hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                {t("nav.services")}
              </Link>
              <ChevronRight
                size={13}
                className="shrink-0 text-ink-400 rtl:rotate-180"
                aria-hidden="true"
              />
              <span
                aria-current="page"
                className="min-w-0 truncate font-medium text-ink-900"
              >
                {t("service.profile.eyebrow", "Service")}
              </span>
            </div>
          </div>
        </nav>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-[1240px] scroll-mt-16 px-4 py-10 sm:px-6 sm:py-14 lg:scroll-mt-20"
        >
          <div
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-paper-line bg-white p-6 text-start sm:p-8"
          >
            <p className="eyebrow">
              {t("service.profile.eyebrow", "Service")}
            </p>
            <h1 className="display-lg mt-3">
              {isNotFound
                ? t("service.profile.notFound", "Service not found")
                : t("service.profile.unavailable", "Service unavailable")}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
              {isNotFound
                ? t(
                    "service.profile.notFoundBody",
                    "This service is no longer available.",
                  )
                : t(
                    "service.profile.loadErrorBody",
                    "We couldn't load this service right now. Check your connection and try again.",
                  )}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!isNotFound && (
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-solid px-5 text-[13px] font-medium text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {t("common.retry", "Try again")}
                </button>
              )}
              <Link
                to="/services"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-5 text-[13px] font-medium text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                {t("service.profile.browseServices", "Browse services")}
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              </Link>
            </div>
          </div>
        </main>
        {!previewData && <FooterSection />}
      </div>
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

  const deliveryModeKey = VALID_DELIVERY_MODES.has(data.deliveryMode)
    ? data.deliveryMode
    : null;
  const subCategory = data.subCategory || null;
  const subCategoryTitle = subCategory?.title || "";
  const subCategoryLabel = subCategory
    ? subCategoryTitle
      ? t(
          `service.subcategory.${subCategoryTitle}`,
          subCategory.label || subCategoryTitle,
        )
      : subCategory.label || ""
    : "";
  const requirements = Array.isArray(data.requirements)
    ? data.requirements
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];

  const showFavoriteButton =
    !previewData && (viewerKind === "guest" || viewerKind === "client");
  const showProviderMessage =
    !previewData && (viewerKind === "guest" || viewerKind === "client");
  const providerMessageLabel =
    viewerKind === "client" && ownedOrders.length > 0
      ? t("service.profile.messageProviderOrder", "Message about your order")
      : t("service.profile.messageProvider", "Ask about this service");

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
        aria-label={t("service.profile.breadcrumbAria", "Breadcrumb")}
        className="sticky top-16 z-30 border-b border-ink-200 bg-white lg:top-[72px]"
      >
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <Link
              to="/services"
              className="inline-flex min-h-11 shrink-0 items-center text-ink-500 transition-colors hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
            >
              {t("nav.services")}
            </Link>
            <ChevronRight
              size={13}
              className="shrink-0 text-ink-400 rtl:rotate-180"
              aria-hidden="true"
            />
            <span
              aria-current="page"
              className="min-w-0 truncate font-medium text-ink-900"
            >
              {localizedCategory || t("service.common.general")}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              aria-label={t("service.profile.shareAria", "Share this service")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white text-[12px] font-medium text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 sm:w-auto sm:gap-2 sm:px-3"
            >
              <Share2 size={15} aria-hidden="true" />
              <span className="hidden sm:inline">
                {t("service.profile.share", "Share")}
              </span>
            </button>
            {showFavoriteButton && (
              <button
                type="button"
                onClick={handleFavorite}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? t("service.profile.removeFavorite", "Remove from favourites")
                    : t("service.profile.addFavorite", "Add to favourites")
                }
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white text-[12px] font-medium text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-red-600 sm:w-auto sm:gap-2 sm:px-3"
              >
                <Heart
                  size={15}
                  className={isFavorite ? "fill-red-500 text-red-500" : ""}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {isFavorite
                    ? t("service.profile.saved", "Saved")
                    : t("service.profile.favorite", "Favourite")}
                </span>
              </button>
            )}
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

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-[1240px] scroll-mt-16 px-4 py-4 sm:px-6 lg:py-2 lg:scroll-mt-20"
      >
        {/* Title & Provider */}
        <div className="mb-5 border-b border-paper-line pb-5 lg:mb-2 lg:pb-2">
          {viewerKind === "providerOwner" && !previewData && (
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-paper-line bg-paper-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] font-medium text-ink-900">
                {t(
                  "service.profile.ownerBanner",
                  "You're viewing your public listing",
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/dashboard/services/${encodeURIComponent(data.id)}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink-300 bg-white px-4 text-[12px] font-medium text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {t("service.profile.ownerWorkspace", "Back to workspace")}
                </Link>
                {canEditOwnedService && (
                  <Link
                    to={`/dashboard/services/${encodeURIComponent(data.id)}/edit`}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-solid px-4 text-[12px] font-medium text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                  >
                    {t("service.profile.ownerEdit", "Edit service")}
                  </Link>
                )}
              </div>
            </div>
          )}

          {viewerKind === "admin" && !previewData && (
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-paper-line bg-paper-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] font-medium text-ink-900">
                {t("service.profile.adminPreview", "Admin preview")}
              </p>
              <Link
                to={`/admin/service/${encodeURIComponent(data.id)}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-ink-300 bg-white px-4 text-[12px] font-medium text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 sm:self-auto"
              >
                {t("service.profile.adminOpen", "Open admin view")}
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              </Link>
            </div>
          )}

          <p className="eyebrow">{t("service.profile.eyebrow", "Service")}</p>
          <h1 className="display-lg mt-2 max-w-[24ch]">{data.title}</h1>

          {viewerKind === "profileError" && !previewData && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="m-0 flex items-start gap-2 leading-relaxed">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {t(
                    "service.profile.accountError",
                    "We couldn't load your account details. Try again to see your booking options.",
                  )}
                </span>
              </p>
              <button
                type="button"
                onClick={() => fetchProfile?.()}
                disabled={profileLoading}
                aria-busy={profileLoading}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-solid px-4 text-[12px] font-medium text-on-solid transition-colors hover:bg-solid-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                {t("common.retry", "Try again")}
              </button>
            </div>
          )}

          {viewerKind === "provider" && !previewData && (
            <p className="mt-4 rounded-xl border border-paper-line bg-paper-subtle px-4 py-3 text-[13px] leading-relaxed text-ink-700">
              {t(
                "service.profile.clientOnlyNote",
                "You're signed in with a provider or admin account. Booking, favourites and enquiries are available with a client account.",
              )}
            </p>
          )}

          {viewerKind === "restricted" && !previewData && (
            <p className="mt-4 rounded-xl border border-paper-line bg-paper-subtle px-4 py-3 text-[13px] leading-relaxed text-ink-700">
              {t(
                "service.profile.actionNotAllowed",
                "This action isn't available for your account.",
              )}
            </p>
          )}

          <section
            aria-labelledby="service-provided-by"
            className="mt-4 flex flex-col gap-3 rounded-2xl border border-paper-line bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 lg:mt-2 lg:px-3 lg:py-2"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-solid text-[13px] font-medium text-on-solid"
                aria-hidden="true"
              >
                {providerInitial}
              </div>
              <div className="min-w-0">
                <p
                  id="service-provided-by"
                  className="font-sans text-[12px] font-medium text-ink-500"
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
                      className="inline-flex min-h-11 items-center rounded text-[16px] font-semibold text-ink-950 underline-offset-4 hover:underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                    >
                      {providerName || t("service.profile.defaultProvider")}
                    </Link>
                  ) : (
                    <span className="text-[16px] font-semibold text-ink-950">
                      {providerName || t("service.profile.defaultProvider")}
                    </span>
                  )}
                  {providerVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <BadgeCheck size={12} aria-hidden="true" />
                      {t("home.verified")}
                    </span>
                  )}
                  {providerTypeKey && (
                    <span className="font-sans text-[12px] font-medium text-ink-500">
                      {t(providerTypeKey)}
                    </span>
                  )}
                </div>

                {providerBadges.length > 0 && (
                  <div className="mt-2">
                    <ul
                      className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5"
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
                          <li key={badgeKey} className="min-w-0 max-w-full">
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
                              className={`inline-flex max-w-full min-h-11 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-1 ${
                                performance
                                  ? "border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-300 hover:bg-amber-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100"
                              } ${active ? "ring-2 ring-ink-900/20" : ""}`}
                            >
                              <span aria-hidden="true" className="shrink-0">
                                {badge.icon || "🏅"}
                              </span>
                              <span className="min-w-0 max-w-[12rem] truncate">
                                {badge.name || badge.key}
                              </span>
                              <span className="shrink-0 font-sans text-[11px] font-semibold">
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
                      className="mt-1 max-w-xl text-[12px] leading-snug text-ink-600"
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

            <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:justify-end sm:self-center">
              {providerId && (
                <Link
                  to={`/service-provider/${providerId}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-brand-800 transition-colors hover:bg-brand-50 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {t("service.profile.providerView", "View provider profile")}
                  <ArrowRight
                    size={14}
                    aria-hidden="true"
                    className="rtl:rotate-180"
                  />
                </Link>
              )}
              {showProviderMessage && (
                <button
                  type="button"
                  onClick={handleContactProvider}
                  disabled={isContactingProvider}
                  aria-busy={isContactingProvider}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[12px] font-medium text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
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
                    ? t("service.common.openingChat", "Opening chat…")
                    : providerMessageLabel}
                </button>
              )}
            </div>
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
                {t("service.profile.experience", "The Experience")}
              </h2>
              <p className="max-w-[68ch] whitespace-pre-line break-words text-[16.5px] leading-[1.75] text-ink-600">
                {data.description}
              </p>

              {(deliveryModeKey || subCategoryLabel) && (
                <dl className="mt-6 grid max-w-[68ch] gap-x-8 gap-y-3 border-t border-paper-line pt-5 sm:grid-cols-2">
                  {deliveryModeKey && (
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <dt className="meta text-ink-600">
                        {t("service.profile.formatLabel", "Format")}
                      </dt>
                      <dd className="m-0 text-[14px] font-medium text-ink-900">
                        {t(`service.create.delivery.${deliveryModeKey}`)}
                      </dd>
                    </div>
                  )}
                  {subCategoryLabel && (
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <dt className="meta text-ink-600">
                        {t(
                          "service.profile.specialisationLabel",
                          "Specialisation",
                        )}
                      </dt>
                      <dd className="m-0 text-[14px] font-medium text-ink-900">
                        {subCategoryLabel}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {requirements.length > 0 && (
                <div className="mt-6 max-w-[68ch] border-t border-paper-line pt-5">
                  <h3 className="meta text-ink-600">
                    {t(
                      "service.profile.requirementsTitle",
                      "What you need to prepare",
                    )}
                  </h3>
                  <ul className="mt-3 list-disc space-y-1.5 ps-5 text-[14px] leading-relaxed text-ink-700">
                    {requirements.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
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
                onRetryReviews={refreshReviews}
                isRefreshing={isRefreshingReviews}
              />
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside
            aria-label={t("service.booking.panelAria", "Booking")}
            className="lg:col-span-1"
          >
            <BookingSidebar
              serviceType={data.type}
              options={options}
              purchasedItems={viewerKind === "client" ? purchasedItems : []}
              category={data.category}
              rating={data.rating}
              totalReviews={data.totalReviews}
              providerName={providerName}
              onBuy={handleInitiatePayment}
              isProcessing={isPreparingPayment}
              onNavigate={handleNavigateToTimeline}
              isAuthenticated={isAuthenticated}
              showMobileBar={!previewData}
              bookingError={bookingError}
              onRetryBooking={handleInitiatePayment}
              canBook={viewer.kind === "guest" || viewer.kind === "client"}
              purchaseState={effectivePurchaseState}
              ownedOrders={viewerKind === "client" ? ownedOrders : []}
              onRetryPurchaseState={refreshPurchasedState}
              onClearBookingError={() => setBookingError(null)}
            />
          </aside>
        </div>
      </main>
      {!previewData && <FooterSection />}
    </div>
  );
};

export default ServiceProfile;
