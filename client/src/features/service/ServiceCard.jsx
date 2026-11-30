import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Heart, Star } from "lucide-react";
import LOCAL_FALLBACK from "../../assets/placeholders/placeholder.png";

const formatEuro = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  const formatted = amount.toLocaleString("de-DE", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `€${formatted}`;
};

const ServiceCard = ({
  data = {},
  isDummy = false,
  dummyProfileImage,
  favorite = false,
  onFavoriteClick,
}) => {
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(Boolean(favorite));
  const [favoritePending, setFavoritePending] = useState(false);

  useEffect(() => {
    setIsFavorite(Boolean(favorite));
  }, [favorite]);

  const {
    id,
    serviceProvider,
    image,
    title = "Untitled service",
    description = "No description available yet.",
    rating = 0,
    totalReviews = 0,
    variants = null,
    timelines = null,
  } = data;

  const priceSource = variants || timelines;
  const minPrice = Number(priceSource?.minPrice);
  const maxPrice = Number(priceSource?.maxPrice);
  const hasPrice =
    Boolean(priceSource) &&
    Number.isFinite(minPrice) &&
    (minPrice > 0 || (minPrice === 0 && maxPrice > 0));
  const isFree =
    Boolean(priceSource) &&
    Number.isFinite(minPrice) &&
    minPrice === 0 &&
    (!Number.isFinite(maxPrice) || maxPrice === 0);
  const hasReviews = Number(totalReviews) > 0 && Number(rating) > 0;

  const minPriceLabel = hasPrice ? formatEuro(minPrice) : null;
  const maxPriceLabel =
    hasPrice && Number.isFinite(maxPrice) && maxPrice > minPrice
      ? formatEuro(maxPrice)
      : null;

  const handleFavorite = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isDummy || !onFavoriteClick || favoritePending) return;

    setFavoritePending(true);
    try {
      const response = await onFavoriteClick();
      if (response?.authRequired) {
        navigate(`/signin?next=${encodeURIComponent(`/service/${id}`)}`);
        return;
      }
      if (response) {
        setIsFavorite((current) => !current);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setFavoritePending(false);
    }
  };

  const cardContent = (
    <>
      <div className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={dummyProfileImage || image || LOCAL_FALLBACK}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = LOCAL_FALLBACK;
          }}
        />
        {serviceProvider && (
          <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-700 backdrop-blur dark:bg-slate-950/80 dark:text-slate-200">
            {serviceProvider}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex-1">
          <h3 className="text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-sky-800 dark:text-white dark:group-hover:text-sky-300">
            {title}
          </h3>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </p>

          <div className="mt-3 flex items-center gap-2 text-sm">
            {hasReviews ? (
              <>
                <Star
                  className="h-4 w-4 text-amber-500"
                  fill="currentColor"
                  aria-hidden="true"
                />
                <span className="font-semibold text-slate-900 dark:text-white">
                  {Number(rating).toFixed(1)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  ({totalReviews})
                </span>
              </>
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                New
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div>
            {hasPrice ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  From
                </p>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {minPriceLabel}
                  <span className="ml-1 align-middle text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    EUR
                  </span>
                </p>
                {maxPriceLabel && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    up to {maxPriceLabel}
                  </p>
                )}
              </>
            ) : isFree ? (
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                Free
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Price on request
              </p>
            )}
          </div>

          <span
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition-colors group-hover:border-sky-700 group-hover:bg-sky-700 group-hover:text-white dark:border-slate-700 dark:text-slate-200 dark:group-hover:border-sky-500 dark:group-hover:bg-sky-600"
            aria-hidden="true"
          >
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </div>
    </>
  );

  const cardClassName =
    "flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-800 dark:bg-slate-900 dark:group-hover:border-slate-700";

  return (
    <article className="group relative h-full w-full">
      {isDummy ? (
        <div className={cardClassName}>{cardContent}</div>
      ) : (
        <Link
          to={`/service/${id}`}
          className={cardClassName}
          aria-label={`View ${title}${
            serviceProvider ? ` from ${serviceProvider}` : ""
          }`}
        >
          {cardContent}
        </Link>
      )}

      {!isDummy && (
        <button
          type="button"
          onClick={handleFavorite}
          disabled={favoritePending}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Remove ${title} from favourites`
              : `Save ${title} to favourites`
          }
          title={
            isFavorite
              ? "Remove from favourites"
              : "Save to favourites"
          }
          className={`absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm backdrop-blur transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-wait disabled:opacity-70 ${
            isFavorite
              ? "border-red-200 bg-white text-red-600 dark:border-red-500/30 dark:bg-slate-900 dark:text-red-400"
              : "border-white/60 bg-white/90 text-slate-700 hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          }`}
        >
          <Heart
            className="h-5 w-5"
            fill={isFavorite ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      )}
    </article>
  );
};

export default ServiceCard;
