import React, { useMemo } from "react";
import {
  Upload,
  X,
  Star,
  Video,
  Image as ImageIcon,
} from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";
import { isVideoAsset } from "../listingOptions";

const MAX_IMAGES = 5;
const MAX_VIDEOS = 1;

/**
 * Cover image (required) plus an optional gallery. The first image doubles as
 * the listing thumbnail, so it gets a 4:3 preview.
 */
const MediaPicker = ({ data, onUpdate, onAssetDeleted }) => {
  const t = useT();
  const assets = useMemo(() => data.assets || [], [data.assets]);
  /* The cover is always an image; videos can live in the gallery but never
   * become the thumbnail. */
  const highlighted = useMemo(
    () => assets.find((asset) => !isVideoAsset(asset)) || assets[0] || null,
    [assets],
  );
  const highlightedIsVideo = highlighted ? isVideoAsset(highlighted) : false;

  const counts = useMemo(
    () =>
      assets.reduce(
        (acc, asset) => {
          if (isVideoAsset(asset)) acc.videos += 1;
          else acc.images += 1;
          return acc;
        },
        { images: 0, videos: 0 },
      ),
    [assets],
  );

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    let images = counts.images;
    let videos = counts.videos;
    const additions = [];

    files.forEach((file) => {
      const video = file.type.startsWith("video/");
      if (video && videos >= MAX_VIDEOS) return;
      if (!video && images >= MAX_IMAGES) return;
      if (video) videos += 1;
      else images += 1;
      additions.push({
        file,
        url: URL.createObjectURL(file),
        mediaType: video ? "video" : "image",
        key: video
          ? "serviceProfileGalleryVideo"
          : "serviceProfileGalleryImage",
        isExisting: false,
      });
    });

    if (additions.length > 0) {
      onUpdate({ assets: [...assets, ...additions] });
    }
    event.target.value = "";
  };

  const removeAsset = (asset) => {
    if (asset.isExisting && asset.name) {
      onAssetDeleted(asset.name);
    }
    onUpdate({
      assets: assets.filter((item) => item !== asset),
    });
  };

  const highlightAsset = (asset) => {
    onUpdate({
      assets: [asset, ...assets.filter((item) => item !== asset)],
    });
  };

  const canAddImage = counts.images < MAX_IMAGES;
  const canAddVideo = counts.videos < MAX_VIDEOS;
  const canUpload = canAddImage || canAddVideo;

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-[13px] font-medium text-ink-900">
          {t("service.create.details.cover")}{" "}
          <span className="text-red-500">*</span>
        </label>

        {highlighted ? (
          <div className="group relative max-w-[420px] overflow-hidden rounded-xl border border-paper-line bg-paper-subtle">
            {highlightedIsVideo ? (
              <video
                src={highlighted.url}
                className="aspect-[4/3] w-full object-cover"
                muted
                controls
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={highlighted.url}
                className="aspect-[4/3] w-full object-cover"
                alt={t("service.create.details.coverAlt")}
              />
            )}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-solid px-2.5 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-white">
              <Star size={10} /> {t("service.create.details.coverBadge")}
            </span>
            <button
              type="button"
              onClick={() => removeAsset(highlighted)}
              aria-label={t("service.create.details.removeImage")}
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink-700 opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <label className="flex aspect-[4/3] w-full max-w-[420px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-paper-line text-ink-400 transition-colors hover:border-brand-700 hover:text-ink-700">
            <ImageIcon size={24} />
            <span className="font-mono text-[12px] uppercase tracking-[0.08em]">
              {t("service.create.details.uploadCover")}
            </span>
            <span className="text-[12px] text-ink-500">
              {t("service.create.details.coverHint")}
            </span>
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={handleFiles}
            />
          </label>
        )}

        {!counts.images ? (
          <p className="mt-2 text-[12px] text-amber-700">
            {t("service.create.details.coverRequired")}
          </p>
        ) : null}
      </div>

      {counts.images > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[13px] font-medium text-ink-900">
              {t("service.create.details.gallery")}
            </label>
            <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-500">
              {counts.images}/{MAX_IMAGES}{" "}
              {t("service.create.details.images")} · {counts.videos}/
              {MAX_VIDEOS} {t("service.create.details.videos")}
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed text-ink-500">
            {t("service.create.details.galleryHint")}
          </p>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {assets.map((asset, index) => {
              const video = isVideoAsset(asset);
              return (
                <div
                  key={`${asset.name || asset.url}-${index}`}
                  className={`group relative aspect-square overflow-hidden rounded-xl border ${
                    index === 0 ? "border-ink-900" : "border-paper-line"
                  }`}
                >
                  {video ? (
                    <video
                      src={asset.url}
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img
                      src={asset.url}
                      className="h-full w-full object-cover"
                      alt={t("service.create.details.galleryAlt")}
                    />
                  )}

                  <div className="absolute left-2 top-2 flex items-center gap-1">
                    {video ? (
                      <span className="rounded-full bg-black/70 p-1 text-fixed-white">
                        <Video size={11} />
                      </span>
                    ) : null}
                    {index === 0 && (
                      <span className="rounded-full bg-solid px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-white">
                        {t("service.create.details.coverBadge")}
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/75 to-transparent p-2 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                    {index !== 0 && !video && (
                      <button
                        type="button"
                        onClick={() => highlightAsset(asset)}
                        className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 font-mono text-[12px] uppercase tracking-[0.06em] text-ink-900 hover:bg-white"
                      >
                        <Star size={11} />{" "}
                        {t("service.create.details.showFirst")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeAsset(asset)}
                      aria-label={t("service.create.details.removeImage")}
                      className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              );
            })}

            {canUpload && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-paper-line text-ink-400 transition-colors hover:border-brand-700 hover:text-ink-700">
                <Upload size={20} />
                <span className="px-2 text-center font-mono text-[12px] uppercase tracking-[0.06em]">
                  {t("service.create.details.addMedia")}
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept={[
                    canAddImage ? "image/*" : "",
                    canAddVideo ? "video/*" : "",
                  ]
                    .filter(Boolean)
                    .join(",")}
                  multiple
                  onChange={handleFiles}
                />
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaPicker;
