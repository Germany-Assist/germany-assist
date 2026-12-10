import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Heart, Star } from "lucide-react";
import LOCAL_FALLBACK from "../../assets/placeholders/placeholder.png";
import { useT } from "../../i18n/index.jsx";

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
  const t = useT();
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
    title,
    description,
    rating = 0,
    totalReviews = 0,
    variants = null,
    timelines = null,
  } = data;

  const displayTitle = title || t("service.catalogue.untitled");
  const displayDescription =
    description || t("service.catalogue.noDescription");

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
      <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-ink-50">
        <img
          src={dummyProfileImage || image || LOCAL_FALLBACK}
          alt={displayTitle}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = LOCAL_FALLBACK;
          }}
        />
        {serviceProvider && (
          <span className="absolute left-3 top-3 max-w-[58%] truncate rounded-full bg-solid/95 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-on-solid backdrop-blur">
            {serviceProvider}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex-1">
          <h3 className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-ink-900 transition-colors group-hover:text-ink-600">
            {displayTitle}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-500">
            {displayDescription}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-xs">
            {hasReviews ? (
              <>
                <Star
                  className="h-3.5 w-3.5 text-amber-500"
                  fill="currentColor"
                  aria-hidden="true"
                />
                <span className="font-medium text-ink-900">
                  {Number(rating).toFixed(1)}
                </span>
                <span className="font-mono text-[10.5px] text-ink-500">
                  ({totalReviews})
                </span>
              </>
            ) : (
              <span className="rounded-full border border-paper-line px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-500">
                {t("service.common.new")}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-paper-line pt-3">
          <div>
            {hasPrice ? (
              <>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-500">
                  {t("service.catalogue.from")}
                </p>
                <p className="mt-0.5 text-base font-medium tracking-[-0.01em] text-brand-800">
                  {minPriceLabel}
                  <span className="ml-1 align-middle font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    EUR
                  </span>
                </p>
                {maxPriceLabel && (
                  <p className="font-mono text-[9.5px] text-ink-500">
                    {t("service.catalogue.upTo", "up to {price}", {
                      price: maxPriceLabel,
                    })}
                  </p>
                )}
              </>
            ) : isFree ? (
              <p className="text-base font-medium text-ink-900">
                {t("service.common.free")}
              </p>
            ) : (
              <p className="text-[12.5px] font-medium text-ink-500">
                {t("service.catalogue.priceOnRequest")}
              </p>
            )}
          </div>

          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper-line text-ink-900 transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-white"
            aria-hidden="true"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </>
  );

  const cardClassName =
    "flex h-full flex-col overflow-hidden rounded-2xl border border-paper-line bg-white transition-colors duration-300 group-hover:border-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

  return (
    <article className="group relative h-full w-full">
      {isDummy ? (
        <div className={cardClassName}>{cardContent}</div>
      ) : (
        <Link
          to={`/service/${id}`}
          className={cardClassName}
          aria-label={
            serviceProvider
              ? t(
                  "service.catalogue.viewProviderAria",
                  "View {title} from {provider}",
                  { title: displayTitle, provider: serviceProvider },
                )
              : t("service.catalogue.viewAria", "View {title}", {
                  title: displayTitle,
                })
          }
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
              ? t(
                  "service.catalogue.removeAria",
                  "Remove {title} from favourites",
                  { title: displayTitle },
                )
              : t("service.catalogue.saveAria", "Save {title} to favourites", {
                  title: displayTitle,
                })
          }
          title={
            isFavorite
              ? t("service.catalogue.remove")
              : t("service.catalogue.save")
          }
          className={`absolute right-2.5 top-2.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-wait disabled:opacity-70 ${
            isFavorite
              ? "border-red-200 bg-white text-red-600"
              : "border-transparent bg-white/90 text-ink-700 hover:bg-white hover:text-ink-950"
          }`}
        >
          <Heart
            className="h-4 w-4"
            fill={isFavorite ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      )}
    </article>
  );
};

export default ServiceCard;
