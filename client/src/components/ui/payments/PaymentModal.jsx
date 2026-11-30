import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  ShieldCheck,
  Lock,
  X,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { STRIPE_KEY } from "../../../config/api";
import { useT } from "../../../i18n";

const stripePromise = loadStripe(STRIPE_KEY);

const eurFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

const formatPrice = (value, freeLabel = "Free") => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  if (amount === 0) return freeLabel;
  return eurFormatter.format(amount);
};

function withAmount(text, amountText) {
  const parts = String(text).split("{amount}");
  return parts.map((part, index) => (
    <React.Fragment key={index}>
      {index > 0 && (
        <span className="font-bold not-italic text-slate-900 dark:text-white">
          {amountText}
        </span>
      )}
      {part}
    </React.Fragment>
  ));
}

/**
 * Small focus-trap + Escape handler shared by the checkout modal and its
 * confirmation step. Returns a ref that must be attached to the dialog panel.
 */
function useDialogFocus(isOpen, onClose) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;

    const getFocusable = () =>
      panel
        ? Array.from(
            panel.querySelectorAll(
              'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    const first = getFocusable()[0];
    first?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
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

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  return panelRef;
}

const CheckoutForm = ({
  clientSecret,
  onPaymentSuccess,
  amount,
  onBusyChange,
}) => {
  const t = useT();
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    onBusyChange?.(loading);
  }, [loading, onBusyChange]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!stripe || !elements) {
      setError(t("public.payment.formLoading", "The payment form is still loading. Please try again."));
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: elements.getElement(CardElement) },
      });

      if (result.error) {
        setError(result.error.message || t("public.payment.declined", "Your card was declined."));
        return;
      }
      if (result.paymentIntent?.status === "succeeded") {
        onPaymentSuccess?.();
      } else {
        setError(
          t("public.payment.confirmError", "We could not confirm the payment. Please try again."),
        );
      }
    } catch (err) {
      setError(
        err?.message ||
          t(
            "public.payment.genericError",
            "Something went wrong while processing the payment.",
          ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          {t("public.payment.cardDetails", "Card details")}
        </p>
        <div className="rounded-2xl border border-light-200 bg-white p-5 dark:border-white/5 dark:bg-dark-900 shadow-inner">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  fontFamily: "Inter, sans-serif",
                  color: "#000000",
                  "::placeholder": { color: "#94a3b8" },
                },
              },
            }}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400 font-semibold bg-red-500/10 p-3 rounded-xl"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !stripe}
        aria-busy={loading}
        className="w-full bg-accent py-5 rounded-2xl text-white font-black uppercase tracking-widest hover:brightness-110 transition-all active:scale-95 shadow-xl shadow-accent/25 disabled:grayscale disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2
              size={18}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t("public.payment.processing", "Processing…")}
          </span>
        ) : (
          t("public.payment.pay", "Pay {amount}", {
            amount: formatPrice(amount, t("public.payment.free", "Free")),
          })
        )}
      </button>

      <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
        <Lock size={12} aria-hidden="true" />{" "}
        {t("public.payment.secure", "Secure payment · EUR")}
      </div>
    </form>
  );
};

const PaymentModal = ({
  isOpen,
  onClose,
  clientSecret,
  amount,
  isFree = false,
  serviceTitle,
  optionLabel,
  isTimeline = false,
  timelineId,
  onSuccess,
}) => {
  const t = useT();
  const [step, setStep] = useState("pay");
  const [processing, setProcessing] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  const handleClose = useCallback(() => {
    if (processing) return;
    onClose?.();
  }, [processing, onClose]);

  const panelRef = useDialogFocus(isOpen, handleClose);

  useEffect(() => {
    if (!isOpen) return;
    setStep(isFree ? "success" : "pay");
    setProcessing(false);
  }, [isOpen, isFree]);

  if (!isOpen) return null;

  const handlePaymentSuccess = () => {
    setProcessing(false);
    setStep("success");
    onSuccess?.();
  };

  const successCopy = isFree
    ? t("public.payment.freeSuccess", "This service is free. Your booking has been confirmed.")
    : t(
        "public.payment.paidSuccess",
        "Your payment was received and your booking is confirmed.",
      );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={handleClose}
        className="absolute inset-0 h-full w-full cursor-default bg-light-950/60 backdrop-blur-md dark:bg-black/80 animate-in fade-in"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={step === "success" ? descriptionId : undefined}
        className="relative z-10 w-full max-w-md bg-white dark:bg-dark-950 rounded-[3rem] overflow-hidden shadow-[0_32px_64px_-15px_rgba(0,0,0,0.3)] ring-1 ring-black/5 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={processing}
          aria-label={t("public.payment.close", "Close checkout")}
          className="absolute right-6 top-6 h-11 w-11 inline-flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors z-10 rounded-full disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={20} aria-hidden="true" />
        </button>

        {step !== "success" ? (
          <>
            <div className="p-10 pb-0">
              <div className="w-14 h-14 bg-accent/10 rounded-2xl flex items-center justify-center text-accent mb-6">
                <ShieldCheck size={32} aria-hidden="true" />
              </div>
              <h2
                id={titleId}
                className="text-3xl font-black text-slate-900 dark:text-white tracking-tight"
              >
                {t("public.payment.checkout", "Checkout")}
              </h2>
              {serviceTitle && (
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mt-2">
                  {serviceTitle}
                  {optionLabel ? ` · ${optionLabel}` : ""}
                </p>
              )}
              <p className="text-slate-500 dark:text-slate-400 mt-2 mb-8 italic">
                {withAmount(
                  t(
                    "public.payment.chargeIntro",
                    "Complete your booking securely. You will be charged {amount}.",
                  ),
                  formatPrice(amount, t("public.payment.free", "Free")),
                )}
              </p>
            </div>
            <div className="bg-light-50/50 dark:bg-white/5 p-10 pt-8">
              <Elements stripe={stripePromise}>
                <CheckoutForm
                  clientSecret={clientSecret}
                  amount={amount}
                  onPaymentSuccess={handlePaymentSuccess}
                  onBusyChange={setProcessing}
                />
              </Elements>
            </div>
          </>
        ) : (
          <div className="p-10" aria-live="polite">
            <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center text-emerald-500 mb-6">
              <CheckCircle2 size={36} aria-hidden="true" />
            </div>
            <h2
              id={titleId}
              className="text-3xl font-black text-slate-900 dark:text-white tracking-tight"
            >
              {t("public.payment.confirmed", "Booking confirmed")}
            </h2>
            <p
              id={descriptionId}
              className="text-slate-600 dark:text-slate-300 mt-3 mb-8 text-sm leading-relaxed"
            >
              {successCopy}
              {!isFree && amount > 0 && (
                <>
                  {" "}
                  {withAmount(
                    t("public.payment.charged", "Charged {amount}."),
                    formatPrice(amount, t("public.payment.free", "Free")),
                  )}
                </>
              )}
            </p>

            <div className="space-y-3">
              <Link
                to="/dashboard/orders"
                onClick={handleClose}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-black font-black uppercase tracking-widest text-xs py-4 rounded-2xl hover:bg-accent hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                {t("public.payment.viewOrders", "View my orders")}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>

              {isTimeline && timelineId && (
                <Link
                  to={`/timeline/${timelineId}`}
                  onClick={handleClose}
                  className="w-full flex items-center justify-center gap-2 border border-light-200 dark:border-white/10 text-slate-700 dark:text-slate-200 font-black uppercase tracking-widest text-xs py-4 rounded-2xl hover:border-accent hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {t("public.payment.openTimeline", "Open my timeline")}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}

              <button
                type="button"
                onClick={handleClose}
                className="w-full text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] py-3 rounded-2xl hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t("public.payment.closeButton", "Close")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;
