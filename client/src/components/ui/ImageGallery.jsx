import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import PLACEHOLDER from "../../assets/placeholders/placeholder.png";
import { useT } from "../../i18n";
import ModalPortal from "./ModalPortal";

const isVideoAsset = (asset = {}) =>
  asset.mediaType === "video" ||
  String(asset.key || "")
    .toLowerCase()
    .includes("video") ||
  /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "");

const ImageGallery = ({ assets = [], title, showEmpty = false }) => {
  const t = useT();
  const resolvedTitle = title || t("public.gallery.defaultTitle", "Service");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const mainImages = Array.isArray(assets)
    ? assets.filter((a) => a?.url && !a.thumb)
    : [];

  const hasImages = mainImages.length > 0;
  const extras = mainImages.slice(1, 3);
  const remaining = Math.max(mainImages.length - 3, 0);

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
    if (!isLightboxOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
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

  const renderAsset = (asset, { alt, eager = false, controls = false }) => {
    if (isVideoAsset(asset)) {
      return (
        <video
          src={asset.url}
          className="h-full w-full object-cover"
          muted
          playsInline
          controls={controls}
          preload="metadata"
        />
      );
    }
    return (
      <img
        src={getSafeUrl(asset.url)}
        onError={(event) => {
          event.currentTarget.src = PLACEHOLDER;
        }}
        loading={eager ? "eager" : "lazy"}
        className="h-full w-full object-cover"
        alt={alt}
      />
    );
  };

  if (!hasImages) {
    if (!showEmpty) return null;
    return (
      <div className="flex h-[220px] items-center justify-center rounded-2xl border border-dashed border-paper-line bg-paper-subtle text-[13px] text-ink-500">
        {t("public.gallery.noImages", "No images available")}
      </div>
    );
  }

  return (
    <>
      <div
        className={
          extras.length > 0
            ? "grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
            : "grid grid-cols-1"
        }
      >
        {/* Main image */}
        <button
          type="button"
          onClick={() => openLightbox(0)}
          aria-label={t(
            "public.gallery.openImage",
            "Open image {index} of {total} in full screen",
            { index: 1, total: mainImages.length },
          )}
          className="group relative h-[240px] w-full cursor-pointer overflow-hidden rounded-xl bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-inset sm:h-[340px] lg:h-[380px]"
        >
          {renderAsset(mainImages[0], {
            alt: t("public.gallery.imageAlt", "{title} — image {index}", {
              title: resolvedTitle,
              index: 1,
            }),
            eager: true,
          })}

          {isVideoAsset(mainImages[0]) && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-fixed-white">
              <Maximize2 size={20} aria-hidden="true" />
            </span>
          )}

          {mainImages.length > 1 && (
            <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-900 sm:hidden">
              {t("public.gallery.more", "+{count} photos", {
                count: mainImages.length - 1,
              })}
            </span>
          )}
        </button>

        {/* Side thumbnails: two at most, never an empty grid cell. */}
        {extras.length > 0 && (
          <div
            className={`hidden gap-2 sm:grid sm:h-[340px] lg:h-[380px] ${
              extras.length > 1 ? "sm:grid-rows-2" : "sm:grid-rows-1"
            }`}
          >
            {extras.map((asset, index) => {
              const isLast = index === extras.length - 1;
              return (
                <button
                  type="button"
                  key={`${asset.url}-${index}`}
                  onClick={() => openLightbox(index + 1)}
                  aria-label={t(
                    "public.gallery.openImage",
                    "Open image {index} of {total} in full screen",
                    { index: index + 2, total: mainImages.length },
                  )}
                  className="group relative cursor-pointer overflow-hidden rounded-xl bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-inset"
                >
                  {renderAsset(asset, {
                    alt: t(
                      "public.gallery.imageAlt",
                      "{title} — image {index}",
                      { title: resolvedTitle, index: index + 2 },
                    ),
                  })}

                  {isVideoAsset(asset) && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-fixed-white">
                      <Maximize2 size={18} aria-hidden="true" />
                    </span>
                  )}

                  {isLast && remaining > 0 && (
                    <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-[12px] font-medium text-fixed-white">
                      <Maximize2 size={20} className="mb-1" aria-hidden="true" />
                      {t("public.gallery.more", "+{count} photos", {
                        count: remaining,
                      })}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {isLightboxOpen && (
        <ModalPortal>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(
            "public.gallery.dialogLabel",
            "Image gallery, image {index} of {total}",
            { index: activePhotoIdx + 1, total: mainImages.length },
          )}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto overscroll-contain bg-black/95 p-4"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label={t("public.gallery.close", "Close image gallery")}
            className="absolute right-6 top-6 z-[110] rounded-full p-2 text-fixed-white hover:bg-fixed-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fixed-white"
          >
            <X size={32} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={showPrevious}
            aria-label={t("public.gallery.previous", "Previous image")}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full p-2 text-fixed-white transition hover:bg-fixed-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fixed-white"
          >
            <ChevronLeft size={48} aria-hidden="true" />
          </button>

          <div className="flex h-full max-h-[85vh] w-full max-w-5xl items-center justify-center">
            {isVideoAsset(mainImages[activePhotoIdx]) ? (
              <video
                src={mainImages[activePhotoIdx]?.url}
                className="max-h-full max-w-full rounded-lg shadow-2xl"
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={getSafeUrl(mainImages[activePhotoIdx]?.url)}
                onError={(event) => {
                  event.currentTarget.src = PLACEHOLDER;
                }}
                className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                alt={t(
                  "public.gallery.fullAlt",
                  "{title} — full size image {index}",
                  { title: resolvedTitle, index: activePhotoIdx + 1 },
                )}
              />
            )}
          </div>

          <button
            type="button"
            onClick={showNext}
            aria-label={t("public.gallery.next", "Next image")}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-2 text-fixed-white transition hover:bg-fixed-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fixed-white"
          >
            <ChevronRight size={48} aria-hidden="true" />
          </button>
        </div>
        </ModalPortal>
      )}
    </>
  );
};

export default ImageGallery;
