import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeCheck, Heart, Loader2, Star } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import { formatEuro } from "./serviceCatalogUtils";
import { getCategoryIcon, localizeCategoryLabel } from "./serviceCategories";

const ServiceCard = ({
  data = {},
  isDummy = false,
  dummyProfileImage,
  favorite = false,
  onFavoriteClick,
}) => {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const [isFavorite, setIsFavorite] = useState(Boolean(favorite));
  const [favoritePending, setFavoritePending] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setIsFavorite(Boolean(favorite));
  }, [favorite]);

  useEffect(() => {
    setImageFailed(false);
  }, [data.image, dummyProfileImage]);

  const {
    id,
    serviceProvider,
    serviceProviderVerified = false,
    image,
    title,
    description,
    rating = 0,
    totalReviews = 0,
    categoryTitle,
    categoryLabel,
    variants = null,
    timelines = null,
  } = data;

  const displayTitle = title || t("service.catalogue.untitled");
  const displayDescription =
    description || t("service.catalogue.noDescription");
  const displayProvider =
    serviceProvider || t("service.profile.defaultProvider");
  const verified = serviceProviderVerified === true;
  const imageSrc = dummyProfileImage || image;
  const showImageFallback = !imageSrc || imageFailed;
  const CategoryIcon = getCategoryIcon(categoryTitle);
  const displayCategory =
    categoryTitle || categoryLabel
      ? localizeCategoryLabel(t, {
          title: categoryTitle,
          label: categoryLabel,
        })
      : "";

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

    setFavoriteError("");
    setFavoritePending(true);
    try {
      const response = await onFavoriteClick();
      if (response?.authRequired) {
        const next = `${location.pathname}${location.search || ""}`;
        navigate(`/signin?next=${encodeURIComponent(next)}`);
        return;
      }
      if (!response) {
        setFavoriteError(
          t(
            "service.catalogue.favoriteError",
            "We couldn't update your favourites. Please try again.",
          ),
        );
        return;
      }
      setIsFavorite((current) => !current);
    } catch (error) {
      console.error(error);
      setFavoriteError(
        t(
          "service.catalogue.favoriteError",
          "We couldn't update your favourites. Please try again.",
        ),
      );
    } finally {
      setFavoritePending(false);
    }
  };

  const imageAlt = serviceProvider
    ? t("service.catalogue.imageAlt", "{title} by {provider}", {
        title: displayTitle,
        provider: serviceProvider,
      })
    : displayTitle;

  const cardContent = (
    <>
      <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
        {showImageFallback ? (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-800"
            aria-hidden="true"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-200 bg-white">
              <CategoryIcon
                className="h-[18px] w-[18px]"
                strokeWidth={1.5}
              />
            </span>
            {displayCategory && (
              <span className="max-w-[80%] truncate font-mono text-[12px] uppercase tracking-[0.1em] text-ink-500">
                {displayCategory}
              </span>
            )}
          </div>
        ) : (
          <img
            src={imageSrc}
            alt={imageAlt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            onError={() => setImageFailed(true)}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex-1">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span
              className="truncate text-[12px] font-medium leading-snug text-ink-600"
              title={displayProvider}
            >
              {displayProvider}
            </span>
            {verified && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-brand-800">
                <BadgeCheck
                  className="h-3.5 w-3.5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                {t("service.catalogue.verified", "Verified")}
              </span>
            )}
          </div>
          <h3 className="mt-2 line-clamp-2 break-words text-[15px] font-medium leading-snug tracking-[-0.01em] text-ink-900 transition-colors group-hover:text-ink-600">
            {displayTitle}
          </h3>
          <p className="mt-1.5 line-clamp-2 break-words text-[13px] leading-relaxed text-ink-500">
            {displayDescription}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-[13px]">
            {hasReviews ? (
              <>
                <span className="sr-only">
                  {t(
                    "service.catalogue.ratingAria",
                    "Rated {rating} out of 5 from {count} reviews",
                    {
                      rating: Number(rating).toFixed(1),
                      count: Number(totalReviews),
                    },
                  )}
                </span>
                <span
                  className="flex items-center gap-1.5"
                  aria-hidden="true"
                >
                  <Star
                    className="h-3.5 w-3.5 text-amber-500"
                    fill="currentColor"
                  />
                  <span className="font-medium text-ink-900">
                    {Number(rating).toFixed(1)}
                  </span>
                  <span className="font-mono text-[12px] text-ink-500">
                    ({totalReviews})
                  </span>
                </span>
              </>
            ) : (
              <span className="rounded-full border border-paper-line px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-ink-500">
                {t("service.common.new")}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-paper-line pt-3">
          <div>
            {hasPrice ? (
              <>
                <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-ink-500">
                  {t("service.catalogue.from")}
                </p>
                <p className="mt-0.5 text-base font-medium tracking-[-0.01em] text-brand-800">
                  {minPriceLabel}
                </p>
                {maxPriceLabel && (
                  <p className="font-mono text-[12px] text-ink-500">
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
              <p className="text-[13px] font-medium text-ink-500">
                {t("service.catalogue.priceOnRequest")}
              </p>
            )}
          </div>

          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper-line text-ink-900 transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-white"
            aria-hidden="true"
          >
            <ArrowRight className="h-4 w-4" />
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
          aria-busy={favoritePending}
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
          {favoritePending ? (
            <Loader2
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : (
            <Heart
              className="h-4 w-4"
              fill={isFavorite ? "currentColor" : "none"}
              aria-hidden="true"
            />
          )}
        </button>
      )}

      {favoriteError && (
        <p
          role="alert"
          className="absolute right-2.5 top-14 z-20 w-max max-w-[210px] rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-left text-[12px] leading-snug text-red-800 shadow-lift"
        >
          {favoriteError}
        </p>
      )}
    </article>
  );
};

export default ServiceCard;
