import {
  Star,
  Loader2,
  CreditCard,
  ArrowRight,
  Calendar,
  Clock,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { formatPrice } from "./formatPrice";
import { useLanguage, useT } from "../../../i18n/index.jsx";
import { useFormatters } from "../../../i18n/format.js";
import { localizeCategoryLabel } from "../serviceCategories";
import ModalPortal from "../../../components/ui/ModalPortal";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  sessionCountLabel,
  summarizeSessions,
} from "../sessions";

const EMPTY_ARRAY = [];
const KNOWN_ORDER_STATUSES = new Set([
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
  "cancelled",
  "refunded",
]);

function useSheetFocus(isOpen, onClose, restoreRef) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const restoreNode = restoreRef?.current;
    const panel = panelRef.current;

    const getFocusable = () =>
      panel
        ? Array.from(
            panel.querySelectorAll(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    const focusables = getFocusable();
    (focusables[0] || panel)?.focus?.();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (!panel?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? lastEl : firstEl).focus();
      } else if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const appRoot = document.getElementById("root");
    const previousRootInert = appRoot ? appRoot.inert : undefined;
    if (appRoot) appRoot.inert = true;

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (appRoot) appRoot.inert = previousRootInert ?? false;
      const target =
        previouslyFocused &&
        previouslyFocused.isConnected &&
        previouslyFocused !== document.body
          ? previouslyFocused
          : restoreNode;
      target?.focus?.();
    };
  }, [isOpen, restoreRef]);

  return panelRef;
}

const BookingSidebar = ({
  serviceType,
  options = EMPTY_ARRAY,
  purchasedItems = EMPTY_ARRAY,
  category,
  rating = 0,
  totalReviews = 0,
  providerName,
  onBuy,
  isProcessing = false,
  onNavigate,
  isAuthenticated = false,
  showMobileBar = false,
  bookingError,
  onRetryBooking,
  canBook = true,
  purchaseState = "guest",
  ownedOrders = EMPTY_ARRAY,
  onRetryPurchaseState,
  onClearBookingError,
}) => {
  const t = useT();
  const { language } = useLanguage();
  const { formatDate } = useFormatters();
  const [searchParams, setSearchParams] = useSearchParams();
  const optionParam = searchParams.get("option");

  const safeOptions = useMemo(
    () => (Array.isArray(options) ? options : EMPTY_ARRAY),
    [options],
  );
  const safePurchasedItems = Array.isArray(purchasedItems)
    ? purchasedItems
    : EMPTY_ARRAY;
  const safeOwnedOrders = Array.isArray(ownedOrders)
    ? ownedOrders
    : EMPTY_ARRAY;

  const activeOptions = useMemo(() => {
    const nonArchived = safeOptions.filter(
      (option) => option && !option.isArchived,
    );
    if (nonArchived.length > 0) return nonArchived;
    return safeOptions.filter(Boolean);
  }, [safeOptions]);

  const [selectedId, setSelectedId] = useState(() => {
    const matched = optionParam
      ? activeOptions.find(
          (option) => String(option.id) === String(optionParam),
        )
      : null;
    return matched ? matched.id : activeOptions[0]?.id ?? null;
  });
  const previousParamRef = useRef(optionParam);
  const clearBookingErrorRef = useRef(onClearBookingError);
  clearBookingErrorRef.current = onClearBookingError;

  useEffect(() => {
    const previousParam = previousParamRef.current;
    previousParamRef.current = optionParam;

    if (activeOptions.length === 0) {
      setSelectedId(null);
      return;
    }
    if (optionParam) {
      const matched = activeOptions.find(
        (option) => String(option.id) === String(optionParam),
      );
      if (matched) {
        setSelectedId(matched.id);
      } else {
        const fallbackId = activeOptions[0].id;
        setSelectedId(fallbackId);
        setSearchParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            next.set("option", fallbackId);
            return next;
          },
          { replace: true },
        );
      }
      if (previousParam !== null && previousParam !== optionParam) {
        clearBookingErrorRef.current?.();
      }
      setDismissedBookingError(false);
      return;
    }
    if (previousParam) {
      setSelectedId(activeOptions[0].id);
      clearBookingErrorRef.current?.();
      setDismissedBookingError(false);
      return;
    }
    setSelectedId((previous) => {
      if (
        previous !== null &&
        activeOptions.some((option) => String(option.id) === String(previous))
      ) {
        return previous;
      }
      return activeOptions[0].id;
    });
  }, [activeOptions, optionParam, setSearchParams]);

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [dismissedBookingError, setDismissedBookingError] = useState(false);
  const changeTriggerRef = useRef(null);
  const closeSheet = useCallback(() => setIsSheetOpen(false), []);
  const sheetPanelRef = useSheetFocus(
    isSheetOpen,
    closeSheet,
    changeTriggerRef,
  );

  useEffect(() => {
    setDismissedBookingError(false);
  }, [bookingError]);

  const urlMatchedOption = optionParam
    ? activeOptions.find(
        (option) => String(option.id) === String(optionParam),
      ) || null
    : null;
  const selectedOption =
    urlMatchedOption ||
    activeOptions.find(
      (option) => String(option.id) === String(selectedId),
    ) ||
    activeOptions[0] ||
    null;
  const hasOptions = activeOptions.length > 0;
  const freeLabel = t("service.common.free");

  const timelineSchedule = useMemo(
    () => summarizeSessions(selectedOption?.sessions || []),
    [selectedOption?.sessions],
  );
  const activeSchedule = timelineSchedule;
  const activeSessions = useMemo(
    () =>
      [...activeSchedule.sessions].sort(
        (a, b) =>
          String(a.date).localeCompare(String(b.date)) ||
          String(a.start).localeCompare(String(b.start)),
      ),
    [activeSchedule.sessions],
  );

  const isPurchased = (option) =>
    Boolean(option) &&
    safePurchasedItems.some(
      (item) =>
        item === option.id ||
        item?.id === option.id ||
        String(item) === String(option.id),
    );

  const orderForOption = (option) =>
    option
      ? safeOwnedOrders.find(
          (order) =>
            order && String(order.optionId) === String(option.id),
        ) || null
      : null;

  const isOwnedOption = (option) =>
    Boolean(orderForOption(option)) || isPurchased(option);

  const selectedOrder = orderForOption(selectedOption);
  const isAlreadyPurchased =
    Boolean(selectedOrder) || isPurchased(selectedOption);
  const anyPurchased = activeOptions.some((option) => isOwnedOption(option));

  const hasRating = Number(totalReviews) > 0 && Number(rating) > 0;
  const ratingLabel = hasRating
    ? Number(rating).toFixed(1)
    : t("service.common.new");
  const ratingAria = hasRating
    ? t("service.booking.ratingAria", "Rating: {rating} out of 5", {
        rating: ratingLabel,
      })
    : t("service.booking.ratingNone");

  const categoryLabel =
    localizeCategoryLabel(t, category) || t("service.common.general");

  const locale =
    language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";
  const formatDeliveryDays = (value) => {
    const days = Number(value);
    if (!Number.isFinite(days)) return "";
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "day",
      unitDisplay: "long",
    }).format(days);
  };

  const getOptionLabel = (option) =>
    option?.label || t("service.booking.optionFallback");
  const optionAriaLabel = (option) => {
    const label = getOptionLabel(option);
    const price = formatPrice(option?.price, freeLabel);
    return isOwnedOption(option)
      ? t(
          "service.booking.optionAriaPurchased",
          "{label}, {price}, already purchased",
          { label, price },
        )
      : t("service.booking.optionAria", "{label}, {price}", {
          label,
          price,
        });
  };

  const selectOption = (option, { closeSheetAfter = false } = {}) => {
    if (!option) return;
    setSelectedId(option.id);
    if (String(optionParam) !== String(option.id)) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set("option", option.id);
          return next;
        },
        { replace: true },
      );
    }
    onClearBookingError?.();
    setDismissedBookingError(true);
    if (closeSheetAfter) {
      setIsSheetOpen(false);
    }
  };

  const openSheet = () => {
    onClearBookingError?.();
    setDismissedBookingError(true);
    setIsSheetOpen(true);
  };

  const renderOptionMeta = (option) => {
    if (!option) return null;
    const items = [];
    if (serviceType === "timeline" && option.startDate) {
      const startLabel = formatDate(option.startDate);
      const endLabel = option.endDate ? formatDate(option.endDate) : "";
      items.push(
        <p
          key="dates"
          className="m-0 mt-1 flex items-center gap-1.5 text-[12px] leading-snug text-ink-600"
        >
          <Calendar size={12} aria-hidden="true" className="shrink-0" />
          <bdi dir="ltr">
            {startLabel}
            {endLabel ? ` – ${endLabel}` : ""}
          </bdi>
        </p>,
      );
    }
    if (
      serviceType === "timeline" &&
      Array.isArray(option.sessions) &&
      option.sessions.length > 0
    ) {
      items.push(
        <p
          key="sessions"
          className="m-0 mt-1 flex items-center gap-1.5 text-[12px] leading-snug text-ink-600"
        >
          <Clock size={12} aria-hidden="true" className="shrink-0" />
          <span>
            {t("service.schedule.total", {
              sessions: sessionCountLabel(option.sessions.length, t),
              hours: formatHours(
                summarizeSessions(option.sessions).totalMinutes,
              ),
            })}
          </span>
        </p>,
      );
    }
    if (serviceType !== "timeline" && Number(option.deliveryTime) > 0) {
      items.push(
        <p
          key="delivery"
          className="m-0 mt-1 flex items-center gap-1.5 text-[12px] leading-snug text-ink-600"
        >
          <Clock size={12} aria-hidden="true" className="shrink-0" />
          <span>
            {t("service.booking.deliveryLabel")}:{" "}
            <bdi dir="ltr">{formatDeliveryDays(option.deliveryTime)}</bdi>
          </span>
        </p>,
      );
    }
    return items;
  };

  const ownedOptionLabel =
    selectedOrder?.optionLabel ||
    selectedOption?.label ||
    t("service.booking.optionFallback");

  let ownedStatusLabel = null;
  let ownedNextStep = null;
  if (selectedOrder) {
    const disputeStatus = selectedOrder.dispute?.status;
    let statusKey = null;
    let nextStepKey = null;
    if (disputeStatus === "open" || disputeStatus === "in_review") {
      statusKey = `dispute_${disputeStatus}`;
      nextStepKey = `dispute_${disputeStatus}`;
    } else if (KNOWN_ORDER_STATUSES.has(selectedOrder.status)) {
      statusKey = selectedOrder.status;
      nextStepKey = selectedOrder.status;
    }
    if (statusKey) {
      ownedStatusLabel = t(`service.booking.orderStatus.${statusKey}`);
    }
    if (nextStepKey === "active") {
      if (selectedOrder.dueAt) {
        const dueDate = formatDate(selectedOrder.dueAt);
        const template = t(
          "service.booking.orderNextStep.active",
          "Due {date}",
          { date: "__DUE_DATE__" },
        );
        const parts = String(template).split("__DUE_DATE__");
        ownedNextStep =
          parts.length > 1 ? (
            <>
              {parts[0]}
              <bdi dir="ltr">{dueDate}</bdi>
              {parts.slice(1).join("__DUE_DATE__")}
            </>
          ) : (
            <>
              {template} <bdi dir="ltr">{dueDate}</bdi>
            </>
          );
      } else {
        ownedNextStep = t(
          "service.booking.orderNextStep.activeNoDue",
          "Your order is in progress.",
        );
      }
    } else if (nextStepKey) {
      ownedNextStep = t(`service.booking.orderNextStep.${nextStepKey}`);
    }
  }

  const guestHintId = useId();
  const mobileGuestHintId = useId();
  const selectedInfoId = useId();
  const sheetTitleId = useId();
  const stepsTitleId = useId();

  const arrowClass =
    "shrink-0 transition-transform motion-reduce:transition-none motion-reduce:transform-none group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1";

  const renderOwnedPrimary = (compact = false) => {
    const sizeClasses = compact
      ? "shrink-0 px-3.5 text-[13px] sm:px-4"
      : "w-full px-5 text-[13px]";
    const baseClass = `group inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-solid py-3 font-medium text-white no-underline transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 ${sizeClasses}`;
    const arrow = (
      <ArrowRight
        size={compact ? 15 : 18}
        aria-hidden="true"
        className={arrowClass}
      />
    );
    if (selectedOrder) {
      if (selectedOrder.timelineId) {
        return (
          <Link
            to={`/timeline/${encodeURIComponent(selectedOrder.timelineId)}`}
            className={baseClass}
          >
            <span>{t("service.booking.openTimeline")}</span>
            {arrow}
          </Link>
        );
      }
      return (
        <Link
          to={`/dashboard/orders/${encodeURIComponent(selectedOrder.id)}`}
          className={baseClass}
        >
          <span>{t("service.booking.viewOrder")}</span>
          {arrow}
        </Link>
      );
    }
    if (serviceType === "timeline" && typeof onNavigate === "function") {
      return (
        <button
          type="button"
          onClick={() => onNavigate?.(selectedOption?.id ?? selectedId)}
          className={baseClass}
        >
          <span>{t("service.booking.viewTimeline")}</span>
          {arrow}
        </button>
      );
    }
    return (
      <Link to="/dashboard/orders" className={baseClass}>
        <span>{t("service.booking.viewOrders")}</span>
        {arrow}
      </Link>
    );
  };

  const renderBookNow = (compact = false) => {
    const className = compact
      ? "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-solid px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 sm:px-4"
      : "mb-4 hidden min-h-11 w-full items-center justify-center gap-2 rounded-full bg-solid px-5 py-3.5 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 lg:flex";
    return (
      <button
        type="button"
        onClick={() => onBuy?.(selectedOption)}
        disabled={isProcessing || !hasOptions}
        aria-busy={isProcessing}
        aria-describedby={
          !isAuthenticated && canBook
            ? compact
              ? mobileGuestHintId
              : guestHintId
            : undefined
        }
        className={className}
      >
        {isProcessing ? (
          <>
            <Loader2
              className="animate-spin motion-reduce:animate-none"
              size={compact ? 16 : 20}
              aria-hidden="true"
            />
            <span>{t("service.booking.preparing")}</span>
          </>
        ) : (
          <>
            <CreditCard
              size={compact ? 15 : 18}
              aria-hidden="true"
              className="shrink-0"
            />
            <span>{t("service.booking.bookNow")}</span>
          </>
        )}
      </button>
    );
  };

  const renderStickyPrimary = () => {
    if (purchaseState === "error") {
      return (
        <button
          type="button"
          onClick={() => onRetryPurchaseState?.()}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white px-2.5 text-[12.5px] font-medium text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 sm:px-3.5"
        >
          {t("common.retry")}
        </button>
      );
    }
    if (isAlreadyPurchased) return renderOwnedPrimary(true);
    return renderBookNow(true);
  };

  const bookingErrorText =
    typeof bookingError === "string" ? bookingError.trim() : "";
  const showBookingError =
    Boolean(bookingErrorText) &&
    !dismissedBookingError &&
    canBook &&
    purchaseState !== "loading" &&
    purchaseState !== "error";
  const showStickyBar =
    showMobileBar &&
    hasOptions &&
    (purchaseState === "loading" || canBook);
  const showStickyProcessing =
    purchaseState !== "loading" &&
    purchaseState !== "error" &&
    isProcessing &&
    !isAlreadyPurchased;
  const selectedLabel = getOptionLabel(selectedOption);

  return (
    <>
      <section
        aria-label={t("service.booking.panelAria", "Booking")}
        className="sticky top-32 rounded-2xl border border-paper-line bg-white p-6"
      >
        {/* Price and Rating Header */}
        <div className="mb-8 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-display text-[34px] leading-none tracking-[-0.01em] text-ink-950 sm:text-[42px]">
              <bdi dir="ltr">
                {hasOptions
                  ? formatPrice(selectedOption?.price, freeLabel)
                  : "—"}
              </bdi>
            </span>
            <p className="meta mt-2">
              {serviceType === "timeline"
                ? t("service.booking.perSchedule")
                : t("service.booking.selectedVariant")}
            </p>
          </div>
          <div
            role="img"
            aria-label={ratingAria}
            className="flex shrink-0 items-center rounded-full border border-paper-line bg-white px-3 py-1.5"
          >
            <Star
              size={14}
              className="me-1.5 shrink-0 fill-amber-500 text-amber-500"
              aria-hidden="true"
            />
            <span className="font-sans text-[12px] font-semibold tabular-nums text-ink-900">
              {ratingLabel}
            </span>
          </div>
        </div>

        {/* Selection Area */}
        <div className="mb-8 space-y-3">
          <span className="meta mb-2 block">
            {serviceType === "timeline"
              ? t("service.booking.chooseSchedule")
              : t("service.booking.choosePackage")}
          </span>

          {hasOptions ? (
            <div
              className="custom-scrollbar max-h-[300px] space-y-2 overflow-y-auto pe-1"
              role="group"
              aria-label={
                serviceType === "timeline"
                  ? t("service.booking.schedulesAria")
                  : t("service.booking.packagesAria")
              }
            >
              {activeOptions.map((option) => {
                const isItemPurchased = isOwnedOption(option);
                const isSelected =
                  String(selectedOption?.id) === String(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectOption(option)}
                    aria-pressed={isSelected}
                    aria-label={optionAriaLabel(option)}
                    className={`group relative min-h-11 w-full rounded-lg border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 ${
                      isSelected
                        ? "border-ink-900 bg-paper-subtle"
                        : "border-ink-300 bg-white hover:border-brand-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 pe-4">
                        <div className="flex items-center gap-2">
                          <p
                            className={`m-0 text-[13.5px] font-medium leading-snug ${
                              isSelected ? "text-ink-950" : "text-ink-700"
                            }`}
                          >
                            {getOptionLabel(option)}
                          </p>
                          {isItemPurchased && (
                            <>
                              <CheckCircle2
                                size={14}
                                className="shrink-0 text-emerald-600"
                                aria-hidden="true"
                              />
                              <span className="sr-only">
                                {t("service.booking.purchased")}
                              </span>
                            </>
                          )}
                        </div>
                        {renderOptionMeta(option)}
                      </div>

                      <div className="shrink-0 text-end">
                        <p className="m-0 font-sans text-[13px] font-semibold tabular-nums text-ink-950">
                          <bdi dir="ltr">
                            {formatPrice(option.price, freeLabel)}
                          </bdi>
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <div
                        className="absolute top-0 end-0 rounded-es-md bg-solid p-1 text-white"
                        aria-hidden="true"
                      >
                        <Check size={12} strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              role="status"
              className="rounded-lg border border-dashed border-paper-line p-4 text-[13px] text-ink-500"
            >
              {t("service.booking.noOptions")}
            </div>
          )}
        </div>

        {serviceType === "timeline" && activeSchedule.sessionCount > 0 && (
          <div className="mb-8 rounded-lg border border-paper-line bg-paper-subtle p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="meta">
                {t("service.booking.scheduleTitle")}
              </span>
              <span className="font-sans text-[12px] tabular-nums text-ink-600">
                {t("service.schedule.hoursTotal", {
                  hours: formatHours(activeSchedule.totalMinutes),
                })}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] font-medium text-ink-950">
              {sessionCountLabel(activeSchedule.sessionCount, t)}
            </p>
            <ul className="custom-scrollbar m-0 mt-2 max-h-36 list-none space-y-1 overflow-y-auto p-0 pe-1">
              {activeSessions.map((session, index) => (
                <li
                  key={`${session.date}-${session.start}-${index}`}
                  className="flex items-center justify-between gap-2 text-[12px] text-ink-600"
                >
                  <span>{formatSessionDate(session.date, language)}</span>
                  <span className="font-sans tabular-nums">
                    <bdi dir="ltr">
                      {formatSessionTimeRange(session)}
                    </bdi>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Booking error with retry */}
        {showBookingError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700"
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="m-0 leading-snug">{bookingErrorText}</p>
                {hasOptions && (
                  <button
                    type="button"
                    onClick={() => onRetryBooking?.(selectedOption)}
                    className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded text-[12.5px] font-semibold underline underline-offset-4 hover:text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    {t("common.retry")}
                    <ArrowRight
                      size={13}
                      aria-hidden="true"
                      className="shrink-0 transition-transform motion-reduce:transition-none rtl:rotate-180"
                    />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action area: state precedence loading → access error → role-gated → normal */}
        {purchaseState === "loading" ? (
          <button
            type="button"
            disabled
            aria-busy="true"
            className="mb-4 flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-solid px-5 py-3.5 text-[13px] font-medium text-white opacity-60"
          >
            <Loader2
              className="animate-spin motion-reduce:animate-none"
              size={20}
              aria-hidden="true"
            />
            <span>{t("service.booking.checkingAccess")}</span>
          </button>
        ) : purchaseState === "error" ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700"
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="m-0 leading-snug">
                  {t("service.booking.accessCheckError")}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    onClick={() => onRetryPurchaseState?.()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded text-[12.5px] font-semibold underline underline-offset-4 hover:text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    {t("common.retry")}
                    <ArrowRight
                      size={13}
                      aria-hidden="true"
                      className="shrink-0 transition-transform motion-reduce:transition-none rtl:rotate-180"
                    />
                  </button>
                  <Link
                    to="/dashboard/orders"
                    className="inline-flex min-h-11 items-center rounded text-[12.5px] font-medium underline underline-offset-4 hover:text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    {t("service.booking.viewOrders")}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : canBook ? (
          <>
            {!isAuthenticated && !isAlreadyPurchased && (
              <p
                id={guestHintId}
                className="mb-3 hidden rounded-lg border border-paper-line bg-paper-subtle px-3 py-2 text-[12.5px] leading-snug text-ink-700 lg:block"
              >
                {t("service.booking.signInKeep")}
              </p>
            )}
            {isAlreadyPurchased ? (
              <div className="mb-4 rounded-xl border border-paper-line bg-paper-subtle p-4">
                <p className="m-0 text-[12px] font-medium leading-snug text-ink-700">
                  {t("service.booking.ownedThis")}
                </p>
                <p className="m-0 mt-1 text-[14px] font-semibold leading-snug text-ink-950">
                  {ownedOptionLabel}
                </p>
                {selectedOrder && ownedStatusLabel && (
                  <p className="m-0 mt-2 flex items-center gap-1.5 text-[12.5px] font-medium leading-snug text-ink-900">
                    <CheckCircle2
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-emerald-600"
                    />
                    <span>{ownedStatusLabel}</span>
                  </p>
                )}
                {selectedOrder && ownedNextStep && (
                  <p className="m-0 mt-1 text-[12.5px] leading-snug text-ink-600">
                    {ownedNextStep}
                  </p>
                )}
                <div className="mt-4 hidden lg:block">
                  {renderOwnedPrimary(false)}
                </div>
              </div>
            ) : (
              renderBookNow(false)
            )}
          </>
        ) : null}

        {/* How booking works — payment protection and order lifecycle */}
        <section
          aria-labelledby={stepsTitleId}
          className="mb-5 rounded-xl border border-paper-line bg-paper-subtle p-4"
        >
          <h2
            id={stepsTitleId}
            className="m-0 font-sans text-[12px] font-semibold tracking-[0.01em] text-ink-700"
          >
            {t("service.profile.bookingStepsTitle", "How booking works")}
          </h2>
          <ol className="m-0 mt-3 list-decimal space-y-2 ps-5 text-[12.5px] leading-[1.45] text-ink-600">
            <li>
              {t(
                "service.profile.bookingStepProtect",
                "Your payment is protected until you confirm the work is delivered. If no dispute is raised, it is released after the 14-day review window.",
              )}
            </li>
            <li>
              {t(
                "service.profile.bookingStepAccept",
                "The provider has 3 days to accept or decline. If they decline or don't respond, the order is cancelled and you're refunded automatically.",
              )}
            </li>
            <li>
              {t(
                "service.profile.bookingStepConfirm",
                "Confirm delivery when the work is done, or open a dispute if something is wrong.",
              )}
            </li>
          </ol>
          <Link
            to="/legal/terms"
            className="mt-2 inline-flex min-h-11 items-center rounded text-[12.5px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 transition-colors hover:decoration-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            {t("service.profile.termsLink", "Read the terms")}
          </Link>
        </section>

        {/* Footer Details */}
        <div className="space-y-4 border-t border-paper-line pt-5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="meta">{t("service.common.category")}</span>
            <span className="text-[12.5px] font-medium text-ink-800">
              {categoryLabel}
            </span>
          </div>

          {anyPurchased && !isAlreadyPurchased && (
            <div className="rounded-lg border border-paper-line bg-paper-subtle p-3">
              <p className="m-0 text-center text-[12px] font-medium text-ink-700">
                {t("service.booking.ownAnother")}
              </p>
            </div>
          )}

          {providerName && (
            <p className="m-0 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-center text-[12px] leading-snug text-ink-600">
              <span>{t("service.booking.providedBy")}</span>
              <span className="font-medium text-ink-900">{providerName}</span>
            </p>
          )}
        </div>
      </section>

      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-paper-line bg-white px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-4 lg:hidden">
          {purchaseState === "loading" || showStickyProcessing ? (
            <div className="mx-auto flex max-w-[1240px]">
              <button
                type="button"
                disabled
                aria-busy="true"
                className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-solid px-4 text-[13px] font-medium text-white opacity-60"
              >
                <Loader2
                  className="animate-spin motion-reduce:animate-none"
                  size={16}
                  aria-hidden="true"
                />
                <span>
                  {purchaseState === "loading"
                    ? t("service.booking.checkingAccess")
                    : t("service.booking.preparing")}
                </span>
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-[1240px]">
              {!isAuthenticated && canBook && !isAlreadyPurchased && (
                <p
                  id={mobileGuestHintId}
                  className="m-0 mb-2 text-center text-[11.5px] leading-snug text-ink-600"
                >
                  {t("service.booking.signInKeep")}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="min-w-0 flex-1">
                <bdi
                  dir="ltr"
                  className="block font-sans text-[20px] font-semibold leading-none tabular-nums tracking-[-0.01em] text-ink-950 sm:text-[24px]"
                >
                  {hasOptions
                    ? formatPrice(selectedOption?.price, freeLabel)
                    : "—"}
                </bdi>
                <p
                  className="m-0 mt-1 truncate text-[12px] font-medium leading-tight text-ink-700"
                  title={selectedLabel}
                >
                  {selectedLabel}
                </p>
                <span id={selectedInfoId} className="sr-only">
                  {t(
                    "service.booking.selectedOptionAria",
                    "Selected option: {label}, {price}",
                    {
                      label: selectedLabel,
                      price: hasOptions
                        ? formatPrice(selectedOption?.price, freeLabel)
                        : "—",
                    },
                  )}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                <button
                  ref={changeTriggerRef}
                  type="button"
                  onClick={openSheet}
                  aria-describedby={selectedInfoId}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-1.5 text-[12.5px] font-medium text-ink-700 underline decoration-ink-300 underline-offset-4 transition-colors hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 sm:px-2"
                >
                  {t("service.booking.changeOption")}
                </button>
                {renderStickyPrimary()}
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {isSheetOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={closeSheet}
              className="absolute inset-0 h-full w-full cursor-default bg-black/40"
            />
            <div
              ref={sheetPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={sheetTitleId}
              className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-paper-line bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lift sm:rounded-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id={sheetTitleId}
                  className="m-0 text-[20px] font-semibold leading-tight text-ink-950"
                >
                  {t("service.booking.optionSheetTitle")}
                </h2>
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label={t("service.booking.optionSheetClose")}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div
                className="mt-4 space-y-2"
                role="group"
                aria-label={t("service.booking.optionsDialogAria")}
              >
                {activeOptions.map((option) => {
                  const isSelected =
                    String(selectedOption?.id) === String(option.id);
                  const isItemPurchased = isOwnedOption(option);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        selectOption(option, { closeSheetAfter: true })
                      }
                      aria-pressed={isSelected}
                      aria-label={optionAriaLabel(option)}
                      className={`flex min-h-11 w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 ${
                        isSelected
                          ? "border-ink-900 bg-paper-subtle"
                          : "border-ink-300 bg-white hover:border-brand-600"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[13.5px] font-medium leading-snug ${
                              isSelected ? "text-ink-950" : "text-ink-700"
                            }`}
                          >
                            {getOptionLabel(option)}
                          </span>
                          {isSelected && (
                            <Check
                              size={14}
                              aria-hidden="true"
                              className="shrink-0 text-ink-900"
                            />
                          )}
                          {isItemPurchased && (
                            <>
                              <CheckCircle2
                                size={14}
                                aria-hidden="true"
                                className="shrink-0 text-emerald-600"
                              />
                              <span className="sr-only">
                                {t("service.booking.purchased")}
                              </span>
                            </>
                          )}
                        </div>
                        {renderOptionMeta(option)}
                      </div>
                      <p className="m-0 shrink-0 font-sans text-[13px] font-semibold tabular-nums text-ink-950">
                        <bdi dir="ltr">
                          {formatPrice(option.price, freeLabel)}
                        </bdi>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
};

export default BookingSidebar;
