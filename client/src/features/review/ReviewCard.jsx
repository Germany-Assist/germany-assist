import { Star } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

const ReviewCard = ({ review }) => {
  const t = useT();
  const rating = Number(review?.rating) || 0;
  const initial = review?.user?.name?.charAt(0) || "U";

  return (
    <div className="rounded-xl border border-paper-line bg-white p-5">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-solid font-sans text-[11px] font-semibold text-white"
          aria-hidden="true"
        >
          {initial}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13px] font-medium capitalize text-ink-950">
            {review?.user?.name || t("service.review.verifiedCustomer")}
          </h3>

          <div
            className="mt-1 flex gap-0.5"
            role="img"
            aria-label={t(
              "service.review.ratedAria",
              "Rated {rating} out of 5",
              {
                rating,
              },
            )}
          >
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={11}
                aria-hidden="true"
                className={
                  i < rating ? "fill-amber-500 text-amber-500" : "text-ink-400"
                }
              />
            ))}
          </div>
        </div>
      </div>

      {review?.body ? (
        <p className="mt-4 line-clamp-4 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink-600">
          {review.body}
        </p>
      ) : (
        <p className="mt-4 text-[13px] italic text-ink-500">
          {t("service.review.noComment")}
        </p>
      )}
    </div>
  );
};

export default ReviewCard;
