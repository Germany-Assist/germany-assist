import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import PLACEHOLDER from "../../assets/placeholders/placeholder.png";

const ImageGallery = ({ assets = [], title = "Service" }) => {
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
              ? `Open image 1 of ${mainImages.length} in full screen`
              : "No service images available"
          }
          className="md:col-span-2 md:row-span-2 relative group cursor-pointer overflow-hidden min-h-[300px] bg-gray-100 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset disabled:cursor-default"
        >
          <img
            src={getSafeUrl(mainImages[0]?.url)}
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER;
            }}
            className="w-full h-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
            alt={hasImages ? `${title} — image 1` : "No images available"}
          />

          {!hasImages && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm font-medium">
              No images available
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
              aria-label={`Open image ${idx + 2} of ${mainImages.length} in full screen`}
              className="hidden md:block relative group cursor-pointer overflow-hidden border-l border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
            >
              <img
                src={getSafeUrl(img.url)}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER;
                }}
                className="w-full h-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
                alt={`${title} — image ${idx + 2}`}
              />
              {idx === 3 && mainImages.length > 5 && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white font-bold">
                  <Maximize2 size={24} className="mb-2" aria-hidden="true" />
                  <span>+{mainImages.length - 5} photos</span>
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
          aria-label={`Image gallery, image ${activePhotoIdx + 1} of ${mainImages.length}`}
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close image gallery"
            className="absolute top-6 right-6 text-white p-2 hover:bg-white/10 rounded-full z-[110] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={32} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous image"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white p-2 hover:bg-white/10 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronLeft size={48} aria-hidden="true" />
          </button>

          <div className="max-w-5xl max-h-[85vh] w-full h-full flex items-center justify-center">
            <img
              src={getSafeUrl(mainImages[activePhotoIdx]?.url)}
              onError={(e) => {
                e.currentTarget.src = PLACEHOLDER;
              }}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              alt={`${title} — full size image ${activePhotoIdx + 1}`}
            />
          </div>

          <button
            type="button"
            onClick={showNext}
            aria-label="Next image"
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
