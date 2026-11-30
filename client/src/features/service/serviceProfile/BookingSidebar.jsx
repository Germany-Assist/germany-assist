import {
  Star,
  Loader2,
  CreditCard,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  MessageCircle,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "./formatPrice";
import { useT } from "../../../i18n/index.jsx";

const BookingSidebar = ({
  serviceType,
  options = [],
  purchasedItems = [],
  category,
  rating = 0,
  providerId,
  providerName,
  onBuy,
  isProcessing = false,
  onNavigate,
  isAuthenticated = false,
  onContactProvider,
  isContacting = false,
  contactError,
  bookingError,
  onRetryBooking,
}) => {
  const t = useT();
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (options.length > 0 && !options.some((o) => o.id === selectedId)) {
      setSelectedId(options[0].id);
    }
  }, [options, selectedId]);

  const selectedOption = options.find((o) => o.id === selectedId) || options[0];
  const hasOptions = options.length > 0;
  const freeLabel = t("service.common.free");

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
    <div className="sticky top-32 bg-white dark:bg-dark-900 border border-light-700 dark:border-white/5 rounded-[2.5rem] p-8 shadow-2xl shadow-light-900/50 dark:shadow-none transition-all duration-500">
      {/* Price and Rating Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <span className="text-4xl font-black text-slate-900 dark:text-white">
            {hasOptions ? formatPrice(selectedOption?.price, freeLabel) : "—"}
          </span>
          <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mt-1">
            {serviceType === "timeline"
              ? t("service.booking.perSchedule")
              : t("service.booking.selectedVariant")}
          </p>
        </div>
        <div
          className="flex items-center bg-light-50 dark:bg-dark-800 px-3 py-1.5 rounded-xl border border-light-200 dark:border-white/5"
          aria-label={
            rating > 0
              ? t("service.booking.ratingAria", "Rating: {rating} out of 5", {
                  rating: ratingLabel,
                })
              : t("service.booking.ratingNone")
          }
        >
          <Star size={14} className="mr-1.5 fill-accent text-accent" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {ratingLabel}
          </span>
        </div>
      </div>

      {/* Selection Area */}
      <div className="space-y-3 mb-8">
        <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">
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
                              option.label || t("service.booking.optionFallback"),
                            price: formatPrice(option.price, freeLabel),
                          },
                        )
                      : t("service.booking.optionAria", "{label}, {price}", {
                          label:
                            option.label || t("service.booking.optionFallback"),
                          price: formatPrice(option.price, freeLabel),
                        })
                  }
                  className={`w-full text-left p-4 rounded-2xl border transition-all relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-dark-900 ${
                    isSelected
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20"
                      : "border-light-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-2">
                        <p
                          className={`font-bold text-sm ${
                            isSelected
                              ? "text-accent"
                              : "text-slate-700 dark:text-slate-200"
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
                        <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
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
                    </div>

                    <div className="text-right">
                      <p className="font-black text-slate-900 dark:text-white">
                        {formatPrice(option.price, freeLabel)}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <div
                      className="absolute top-0 right-0 p-1 bg-accent text-white rounded-bl-lg"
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
            className="p-4 rounded-2xl border border-dashed border-light-200 dark:border-white/10 text-sm text-slate-500 dark:text-slate-400"
          >
            {t("service.booking.noOptions")}
          </div>
        )}
      </div>

      {/* Booking error with retry */}
      {bookingError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-sm"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p>{bookingError}</p>
              {hasOptions && (
                <button
                  type="button"
                  onClick={() => onRetryBooking?.(selectedOption)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-black uppercase tracking-widest underline underline-offset-4 hover:text-rose-900 dark:hover:text-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
                >
                  {t("common.retry")} <ArrowRight size={12} aria-hidden="true" />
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
          className="w-full bg-emerald-500 text-white font-black uppercase tracking-widest py-5 rounded-2xl transition-all active:scale-[0.98] mb-4 shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 group hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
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
          className="w-full bg-emerald-500 text-white font-black uppercase tracking-widest py-5 rounded-2xl transition-all active:scale-[0.98] mb-4 shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 group hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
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
          className="w-full bg-slate-900 dark:bg-white text-white dark:text-black font-black uppercase tracking-widest py-5 rounded-2xl transition-all active:scale-[0.98] mb-4 shadow-xl flex items-center justify-center gap-3 group hover:bg-accent hover:text-white disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {isProcessing ? (
            <>
              <Loader2 className="animate-spin motion-reduce:animate-none" size={20} aria-hidden="true" />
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
          className="text-center text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-4"
        >
          {t("service.booking.signIn")}
        </p>
      )}

      {/* Provider actions */}
      <div className="space-y-2 mb-6">
        {onContactProvider && (
          <button
            type="button"
            onClick={onContactProvider}
            disabled={isContacting}
            aria-busy={isContacting}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-light-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-200 hover:border-accent hover:text-accent transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {isContacting ? (
              <Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <MessageCircle size={14} aria-hidden="true" />
            )}
            {isContacting
              ? t("service.common.openingChat")
              : t("service.booking.contactProvider")}
          </button>
        )}

        {providerId && (
          <Link
            to={`/service-provider/${providerId}`}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-2xl"
          >
            <ExternalLink size={14} aria-hidden="true" />
            {t("service.booking.viewProviderProfile")}
          </Link>
        )}

        {contactError && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 text-center">
            {contactError}
          </p>
        )}
      </div>

      {/* Footer Details */}
      <div className="space-y-4 pt-6 border-t border-light-100 dark:border-white/5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 font-bold uppercase tracking-tighter">
            {t("service.common.category")}
          </span>
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {category?.label || t("service.common.general")}
          </span>
        </div>

        {anyPurchased && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-500/5 rounded-xl border border-emerald-100 dark:border-emerald-500/10">
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase text-center">
              {isAlreadyPurchased
                ? t("service.booking.ownOption")
                : t("service.booking.ownAnother")}
            </p>
          </div>
        )}

        {providerName && (
          <p className="text-[10px] text-slate-400 text-center">
            {t("service.booking.providedBy")}{" "}
            <span className="font-bold text-slate-600 dark:text-slate-300">
              {providerName}
            </span>
          </p>
        )}
      </div>
    </div>
  );
};

export default BookingSidebar;
