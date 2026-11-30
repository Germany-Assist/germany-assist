import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import PLACEHOLDER from "../../assets/placeholders/placeholder.png";
import { useT } from "../../i18n";

const isVideoAsset = (asset = {}) =>
  asset.mediaType === "video" ||
  String(asset.key || "")
    .toLowerCase()
    .includes("video") ||
  /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "");

const ImageGallery = ({ assets = [], title }) => {
  const t = useT();
  const resolvedTitle = title || t("public.gallery.defaultTitle", "Service");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const mainImages = Array.isArray(assets)
    ? assets.filter((a) => a?.url && !a.thumb)
    : [];

  const hasImages = mainImages.length > 0;

  const openLightbox = (idx) => {
    if (!hasImages) return;
    setActivePhotoIdx(idx);
    setIsLightboxOpen(true);
  };

  const showPrevious = useCallback(() => {
    setActivePhotoIdx((prev) =>
      prev === 0 ? mainImages.length - 1 : prev - 1,
    );
  }, [mainImages.length]);

  const showNext = useCallback(() => {
    setActivePhotoIdx((prev) =>
      prev === mainImages.length - 1 ? 0 : prev + 1,
    );
  }, [mainImages.length]);

  // Body scroll lock + keyboard navigation
  useEffect(() => {
    document.body.style.overflow = isLightboxOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isLightboxOpen]);

  useEffect(() => {
    if (!isLightboxOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsLightboxOpen(false);
      if (event.key === "ArrowLeft") showPrevious();
      if (event.key === "ArrowRight") showNext();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, showPrevious, showNext]);

  const getSafeUrl = (url) => url || PLACEHOLDER;

  return (
    <>
      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 grid-rows-2 gap-3 h-[300px] md:h-[500px] rounded-2xl overflow-hidden mb-4">
        {/* Main Image or Placeholder */}
        <button
          type="button"
          onClick={() => openLightbox(0)}
          disabled={!hasImages}
          aria-label={
            hasImages
              ? t(
                  "public.gallery.openImage",
                  "Open image {index} of {total} in full screen",
                  {
                    index: 1,
                    total: mainImages.length,
                  },
                )
              : t("public.gallery.noImagesAria", "No service images available")
          }
          className="md:col-span-2 md:row-span-2 relative group cursor-pointer overflow-hidden min-h-[300px] bg-gray-100 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-inset disabled:cursor-default"
        >
          {hasImages && isVideoAsset(mainImages[0]) ? (
            <video
              src={mainImages[0].url}
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
          ) : (
            <img
              src={getSafeUrl(mainImages[0]?.url)}
              onError={(e) => {
                e.currentTarget.src = PLACEHOLDER;
              }}
              className="w-full h-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
              alt={
                hasImages
                  ? t("public.gallery.imageAlt", "{title} — image {index}", {
                      title: resolvedTitle,
                      index: 1,
                    })
                  : t("public.gallery.noImages", "No images available")
              }
            />
          )}

          {!hasImages && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm font-medium">
              {t("public.gallery.noImages", "No images available")}
            </div>
          )}
        </button>

        {/* Secondary Tiles (only if images exist) */}
        {hasImages &&
          mainImages.slice(1, 5).map((img, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => openLightbox(idx + 1)}
              aria-label={t(
                "public.gallery.openImage",
                "Open image {index} of {total} in full screen",
                { index: idx + 2, total: mainImages.length },
              )}
              className="hidden md:block relative group cursor-pointer overflow-hidden border-l border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-inset"
            >
              {isVideoAsset(img) ? (
                <video
                  src={img.url}
                  className="w-full h-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={getSafeUrl(img.url)}
                  onError={(e) => {
                    e.currentTarget.src = PLACEHOLDER;
                  }}
                  className="w-full h-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
                  alt={t("public.gallery.imageAlt", "{title} — image {index}", {
                    title: resolvedTitle,
                    index: idx + 2,
                  })}
                />
              )}
              {isVideoAsset(img) && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white">
                  <Maximize2 size={18} aria-hidden="true" />
                </span>
              )}
              {idx === 3 && mainImages.length > 5 && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white font-bold">
                  <Maximize2 size={24} className="mb-2" aria-hidden="true" />
                  <span>
                    {t("public.gallery.more", "+{count} photos", {
                      count: mainImages.length - 5,
                    })}
                  </span>
                </div>
              )}
            </button>
          ))}
      </div>

      {/* Lightbox */}
      {isLightboxOpen && hasImages && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(
            "public.gallery.dialogLabel",
            "Image gallery, image {index} of {total}",
            { index: activePhotoIdx + 1, total: mainImages.length },
          )}
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label={t("public.gallery.close", "Close image gallery")}
            className="absolute top-6 right-6 text-white p-2 hover:bg-white/10 rounded-full z-[110] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={32} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={showPrevious}
            aria-label={t("public.gallery.previous", "Previous image")}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white p-2 hover:bg-white/10 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronLeft size={48} aria-hidden="true" />
          </button>

          <div className="max-w-5xl max-h-[85vh] w-full h-full flex items-center justify-center">
            {isVideoAsset(mainImages[activePhotoIdx]) ? (
              <video
                src={mainImages[activePhotoIdx]?.url}
                className="max-w-full max-h-full rounded-lg shadow-2xl"
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={getSafeUrl(mainImages[activePhotoIdx]?.url)}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER;
                }}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                alt={t(
                  "public.gallery.fullAlt",
                  "{title} — full size image {index}",
                  {
                    title: resolvedTitle,
                    index: activePhotoIdx + 1,
                  },
                )}
              />
            )}
          </div>

          <button
            type="button"
            onClick={showNext}
            aria-label={t("public.gallery.next", "Next image")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white p-2 hover:bg-white/10 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronRight size={48} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
};

export default ImageGallery;
