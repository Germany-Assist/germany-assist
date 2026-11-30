import { Star } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

const ReviewCard = ({ review }) => {
  const t = useT();
  const rating = Number(review?.rating) || 0;
  const initial = review?.user?.name?.charAt(0) || "U";

  return (
    <div className="p-5 space-y-4 rounded-3xl bg-white/50 border border-paper-line shadow-sm overflow-hidden transition-all hover:shadow-md">
      <div className="flex items-center gap-4">
        {/* User Initial Circle */}
        <div
          className="flex-shrink-0 h-10 w-10 bg-ink-900/10 rounded-full flex items-center justify-center text-ink-900 font-semibold border border-ink-900/10 uppercase text-xs tracking-tight"
          aria-hidden="true"
        >
          {initial}
        </div>

        <div className="min-w-0 flex-1">
          {/* User Name with truncation if too long */}
          <h4 className="font-bold text-ink-950 leading-tight capitalize text-sm truncate">
            {review?.user?.name || t("service.review.verifiedCustomer")}
          </h4>

          {/* Star Rating */}
          <div
            className="flex gap-0.5 mt-1"
            role="img"
            aria-label={t(
              "service.review.ratedAria",
              "Rated {rating} out of 5",
              { rating },
            )}
          >
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={12}
                aria-hidden="true"
                className={
                  i < rating ? "fill-ink-900 text-ink-900 " : "text-ink-200 "
                }
              />
            ))}
          </div>
        </div>
      </div>

      {/* Review Body with proper line breaking */}
      {review?.body ? (
        <p className="text-ink-600 leading-relaxed font-light italic text-sm whitespace-pre-line break-words line-clamp-3">
          "{review.body}"
        </p>
      ) : (
        <p className="text-ink-500 text-sm italic">
          {t("service.review.noComment")}
        </p>
      )}
    </div>
  );
};

export default ReviewCard;
