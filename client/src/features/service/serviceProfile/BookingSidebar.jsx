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
  Video,
} from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "./formatPrice";
import { useLanguage, useT } from "../../../i18n/index.jsx";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  sessionCountLabel,
  summarizeSessions,
} from "../sessions";

const BookingSidebar = ({
  serviceType,
  options = [],
  purchasedItems = [],
  category,
  rating = 0,
  providerName,
  onBuy,
  isProcessing = false,
  onNavigate,
  isAuthenticated = false,
  showMobileBar = false,
  bookingError,
  onRetryBooking,
  sessions = [],
  meetingLink = "",
}) => {
  const t = useT();
  const { language } = useLanguage();
  const schedule = useMemo(() => summarizeSessions(sessions), [sessions]);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (options.length > 0 && !options.some((o) => o.id === selectedId)) {
      setSelectedId(options[0].id);
    }
  }, [options, selectedId]);

  const selectedOption = options.find((o) => o.id === selectedId) || options[0];
  const hasOptions = options.length > 0;
  const freeLabel = t("service.common.free");

  const timelineSchedule = useMemo(
    () => summarizeSessions(selectedOption?.sessions || []),
    [selectedOption?.sessions],
  );
  const activeSchedule =
    serviceType === "timeline" ? timelineSchedule : schedule;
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
    purchasedItems.some(
      (item) =>
        item === option.id ||
        item?.id === option.id ||
        String(item) === String(option.id),
    );

  const isAlreadyPurchased = isPurchased(selectedOption);
  const anyPurchased = options.some((option) => isPurchased(option));
  const ratingLabel =
    rating > 0 ? Number(rating).toFixed(1) : t("service.common.new");

  return (
    <>
      <div className="sticky top-32 rounded-2xl border border-paper-line bg-white p-6">
      {/* Price and Rating Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <span className="font-display text-[42px] leading-none tracking-[-0.01em] text-ink-950">
            {hasOptions ? formatPrice(selectedOption?.price, freeLabel) : "—"}
          </span>
          <p className="meta mt-2">
            {serviceType === "timeline"
              ? t("service.booking.perSchedule")
              : t("service.booking.selectedVariant")}
          </p>
        </div>
        <div
          className="flex items-center rounded-full border border-paper-line bg-white px-3 py-1.5"
          aria-label={
            rating > 0
              ? t("service.booking.ratingAria", "Rating: {rating} out of 5", {
                  rating: ratingLabel,
                })
              : t("service.booking.ratingNone")
          }
        >
          <Star size={14} className="mr-1.5 fill-ink-900 text-ink-900" />
          <span className="font-mono text-[11px] font-medium text-ink-900">
            {ratingLabel}
          </span>
        </div>
      </div>

      {/* Selection Area */}
      <div className="space-y-3 mb-8">
        <span className="meta mb-2 block">
          {serviceType === "timeline"
            ? t("service.booking.chooseSchedule")
            : t("service.booking.choosePackage")}
        </span>

        {hasOptions ? (
          <div
            className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar"
            role="group"
            aria-label={
              serviceType === "timeline"
                ? t("service.booking.schedulesAria")
                : t("service.booking.packagesAria")
            }
          >
            {options.map((option) => {
              const isItemPurchased = isPurchased(option);
              const isSelected = selectedId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedId(option.id)}
                  aria-pressed={isSelected}
                  aria-label={
                    isItemPurchased
                      ? t(
                          "service.booking.optionAriaPurchased",
                          "{label}, {price}, already purchased",
                          {
                            label:
                              option.label ||
                              t("service.booking.optionFallback"),
                            price: formatPrice(option.price, freeLabel),
                          },
                        )
                      : t("service.booking.optionAria", "{label}, {price}", {
                          label:
                            option.label || t("service.booking.optionFallback"),
                          price: formatPrice(option.price, freeLabel),
                        })
                  }
                  className={`group relative w-full rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-ink-900 bg-paper-subtle"
                      : "border-paper-line hover:border-ink-300"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-[13.5px] font-medium ${
                            isSelected ? "text-ink-950" : "text-ink-700"
                          }`}
                        >
                          {option.label || t("service.common.session")}
                        </p>
                        {isItemPurchased && (
                          <CheckCircle2
                            size={12}
                            className="text-emerald-500"
                            aria-label={t("service.booking.purchased")}
                          />
                        )}
                      </div>

                      {serviceType === "timeline" && option.startDate && (
                        <p className="text-[10px] text-ink-500 mt-1 flex items-center gap-1">
                          <Calendar size={10} aria-hidden="true" />
                          {new Date(option.startDate).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" },
                          )}{" "}
                          -{" "}
                          {new Date(option.endDate).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" },
                          )}
                        </p>
                      )}

                      {serviceType === "timeline" &&
                        (option.sessions || []).length > 0 && (
                          <p className="text-[10px] text-ink-500 mt-1 flex items-center gap-1">
                            <Clock size={10} aria-hidden="true" />
                            {t("service.schedule.total", {
                              sessions: sessionCountLabel(
                                (option.sessions || []).length,
                                t,
                              ),
                              hours: formatHours(
                                summarizeSessions(option.sessions).totalMinutes,
                              ),
                            })}
                          </p>
                        )}

                      {serviceType !== "timeline" &&
                        Number(option.deliveryTime) > 0 && (
                          <p className="text-[10px] text-ink-500 mt-1 flex items-center gap-1">
                            <Clock size={10} aria-hidden="true" />
                            {t(
                              "service.booking.deliveryTime",
                              "Delivery in {days} day(s)",
                              { days: option.deliveryTime },
                            )}
                          </p>
                        )}
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-[12px] font-medium text-ink-950">
                        {formatPrice(option.price, freeLabel)}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <div
                      className="absolute top-0 right-0 p-1 bg-solid text-white rounded-bl-md"
                      aria-hidden="true"
                    >
                      <Check size={10} strokeWidth={4} />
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

      {activeSchedule.sessionCount > 0 && (
        <div className="mb-8 rounded-lg border border-paper-line bg-paper-subtle p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="meta">{t("service.booking.scheduleTitle")}</span>
            <span className="font-mono text-[10px] text-ink-600">
              {t("service.schedule.hoursTotal", {
                hours: formatHours(activeSchedule.totalMinutes),
              })}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] font-medium text-ink-950">
            {sessionCountLabel(activeSchedule.sessionCount, t)}
          </p>
          <ul className="m-0 mt-2 max-h-36 list-none space-y-1 overflow-y-auto p-0 pr-1 custom-scrollbar">
            {activeSessions.map((session, index) => (
              <li
                key={`${session.date}-${session.start}-${index}`}
                className="flex items-center justify-between gap-2 text-[11px] text-ink-600"
              >
                <span>{formatSessionDate(session.date, language)}</span>
                <span className="font-mono">
                  {formatSessionTimeRange(session)}
                </span>
              </li>
            ))}
          </ul>
          {meetingLink && (
            <a
              href={meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-[11.5px] font-medium text-brand-800 underline decoration-brand-700/40 underline-offset-4 hover:decoration-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <Video size={13} strokeWidth={1.5} aria-hidden="true" />
              {t("service.booking.meetingLink")}
            </a>
          )}
        </div>
      )}

      {/* Booking error with retry */}
      {bookingError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              size={16}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p>{bookingError}</p>
              {hasOptions && (
                <button
                  type="button"
                  onClick={() => onRetryBooking?.(selectedOption)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest underline underline-offset-4 hover:text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
                >
                  {t("common.retry")}{" "}
                  <ArrowRight size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Action Button */}
      {isAlreadyPurchased && serviceType === "timeline" ? (
        <button
          type="button"
          onClick={() => onNavigate?.(selectedId)}
          className="mb-4 flex w-full items-center justify-center gap-3 rounded-full bg-solid px-5 py-4 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          <span>{t("service.booking.viewTimeline")}</span>
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="group-hover:translate-x-1 transition-transform motion-reduce:transition-none motion-reduce:transform-none"
          />
        </button>
      ) : isAlreadyPurchased ? (
        <Link
          to="/dashboard/orders"
          className="mb-4 flex w-full items-center justify-center gap-3 rounded-full bg-solid px-5 py-4 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          <span>{t("service.booking.viewOrders")}</span>
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="group-hover:translate-x-1 transition-transform motion-reduce:transition-none motion-reduce:transform-none"
          />
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onBuy?.(selectedOption)}
          disabled={isProcessing || !hasOptions}
          aria-busy={isProcessing}
          className="mb-4 flex w-full items-center justify-center gap-3 rounded-full bg-solid px-5 py-4 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          {isProcessing ? (
            <>
              <Loader2
                className="animate-spin motion-reduce:animate-none"
                size={20}
                aria-hidden="true"
              />
              <span>{t("service.booking.preparing")}</span>
            </>
          ) : (
            <>
              <CreditCard
                size={18}
                aria-hidden="true"
                className="group-hover:scale-110 transition-transform motion-reduce:transform-none"
              />
              <span>{t("service.booking.bookNow")}</span>
            </>
          )}
        </button>
      )}

      {!isAuthenticated && !isAlreadyPurchased && (
        <p
          role="status"
          className="mb-4 text-center text-[11.5px] text-ink-500"
        >
          {t("service.booking.signIn")}
        </p>
      )}

      {/* Footer Details */}
      <div className="space-y-4 border-t border-paper-line pt-5">
        <div className="flex items-center justify-between text-xs">
          <span className="meta">{t("service.common.category")}</span>
          <span className="text-[12.5px] font-medium text-ink-800">
            {category?.label || t("service.common.general")}
          </span>
        </div>

        {anyPurchased && (
          <div className="rounded-lg border border-paper-line bg-paper-subtle p-3">
            <p className="text-center font-mono text-[10px] uppercase tracking-[0.08em] text-ink-600">
              {isAlreadyPurchased
                ? t("service.booking.ownOption")
                : t("service.booking.ownAnother")}
            </p>
          </div>
        )}

        {providerName && (
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.06em] text-ink-500">
            {t("service.booking.providedBy")}{" "}
            <span className="font-medium normal-case tracking-normal text-ink-700">
              {providerName}
            </span>
          </p>
        )}
      </div>
      </div>

      {showMobileBar && hasOptions && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-paper-line bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="m-0 font-display text-[24px] leading-none text-ink-950">
                {formatPrice(selectedOption?.price, freeLabel)}
              </p>
              <p className="meta m-0 mt-1 truncate">
                {serviceType === "timeline"
                  ? t("service.booking.perSchedule")
                  : t("service.booking.selectedVariant")}
              </p>
            </div>

            {isAlreadyPurchased ? (
              serviceType === "timeline" ? (
                <button
                  type="button"
                  onClick={() => onNavigate?.(selectedId)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-solid px-5 text-[13px] font-medium text-white hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {t("service.booking.viewTimeline")}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <Link
                  to="/dashboard/orders"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-solid px-5 text-[13px] font-medium text-white no-underline hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {t("service.booking.viewOrders")}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )
            ) : (
              <button
                type="button"
                onClick={() => onBuy?.(selectedOption)}
                disabled={isProcessing}
                aria-busy={isProcessing}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-solid px-5 text-[13px] font-medium text-white hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                {isProcessing ? (
                  <>
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      size={16}
                      aria-hidden="true"
                    />
                    {t("service.booking.preparing")}
                  </>
                ) : (
                  <>
                    <CreditCard size={16} aria-hidden="true" />
                    {t("service.booking.bookNow")}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default BookingSidebar;
