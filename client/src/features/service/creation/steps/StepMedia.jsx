import React, { useMemo } from "react";
import {
  Upload,
  X,
  Star,
  Video,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";

const MAX_IMAGES = 5;
const MAX_VIDEOS = 1;

const isVideoAsset = (asset = {}) =>
  asset.mediaType === "video" ||
  String(asset.key || "")
    .toLowerCase()
    .includes("video") ||
  /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "");

const StepMedia = ({ data, onUpdate, onAssetDeleted, onBack, onNext }) => {
  const t = useT();
  const assets = useMemo(() => data.assets || [], [data.assets]);
  const highlighted = assets[0] || null;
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

  const hasImage = counts.images > 0;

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
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500 pb-10">
      <div>
        <h1 className="text-4xl font-bold text-ink-950 leading-tight">
          {t("service.create.media.title")}
        </h1>
        <p className="text-ink-500 mt-3 text-lg">
          {t("service.create.media.subtitle")}
        </p>
      </div>

      {/* Highlighted media */}
      <div className="space-y-4">
        <label className="block text-sm font-bold text-ink-700 ml-1">
          {t(
            "service.create.media.highlighted",
            "Highlighted media (shown first)",
          )}{" "}
          <span className="text-red-500">*</span>
        </label>
        {highlighted ? (
          <div className="relative max-w-[420px] rounded-2xl overflow-hidden group border border-zinc-200 bg-zinc-50 ">
            {highlightedIsVideo ? (
              <video
                src={highlighted.url}
                className="w-full h-52 object-cover"
                muted
                controls
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={highlighted.url}
                className="w-full h-52 object-cover"
                alt={t("service.create.media.profileAlt")}
              />
            )}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white">
              <Star size={10} /> {t("service.create.media.firstBadge", "First")}
            </span>
            <button
              type="button"
              onClick={() => removeAsset(highlighted)}
              aria-label={t("service.create.media.removeImage")}
              className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="border-2 border-dashed border-zinc-200 rounded-2xl h-40 max-w-[420px] flex flex-col items-center justify-center text-zinc-400">
            <ImageIcon size={22} />
            <span className="mt-2 text-xs font-bold uppercase tracking-widest">
              {t(
                "service.create.media.uploadFirst",
                "Upload your first photo or video",
              )}
            </span>
          </div>
        )}
        {!hasImage && (
          <p className="text-xs text-amber-600 ">
            {t(
              "service.create.media.imageRequired",
              "Add at least one image — it is used as the service thumbnail in search and social shares.",
            )}
          </p>
        )}
      </div>

      {/* Media library */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-sm font-bold text-ink-700 ml-1">
            {t("service.create.media.galleryOptional")}
          </label>
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            {counts.images}/{MAX_IMAGES}{" "}
            {t("service.create.media.images", "images")} · {counts.videos}/
            {MAX_VIDEOS} {t("service.create.media.videos", "video")}
          </span>
        </div>

        <p className="text-xs text-zinc-500 ">
          {t(
            "service.create.media.highlightHint",
            "Use “Show first” on any photo or video to make it the first media visitors see.",
          )}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {assets.map((asset, index) => {
            const video = isVideoAsset(asset);
            return (
              <div
                key={`${asset.name || asset.url}-${index}`}
                className={`relative aspect-square rounded-xl overflow-hidden group border ${
                  index === 0
                    ? "border-emerald-500 ring-2 ring-emerald-500/30"
                    : "border-zinc-200 "
                }`}
              >
                {video ? (
                  <video
                    src={asset.url}
                    className="w-full h-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={asset.url}
                    className="w-full h-full object-cover"
                    alt={t("service.create.media.galleryAlt")}
                  />
                )}

                <div className="absolute left-2 top-2 flex items-center gap-1">
                  {video ? (
                    <span className="rounded-full bg-black/70 p-1 text-white">
                      <Video size={11} />
                    </span>
                  ) : null}
                  {index === 0 && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                      {t("service.create.media.firstBadge", "First")}
                    </span>
                  )}
                </div>

                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/75 to-transparent p-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  {index !== 0 && (
                    <button
                      type="button"
                      onClick={() => highlightAsset(asset)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-900 hover:bg-white"
                    >
                      <Star size={11} />{" "}
                      {t("service.create.media.showFirst", "Show first")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAsset(asset)}
                    aria-label={t("service.create.media.removeImage")}
                    className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-500 text-white hover:bg-red-600"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            );
          })}

          {canUpload && (
            <label className="aspect-square border-2 border-dashed border-zinc-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-orange-500 transition-all text-zinc-400 gap-1">
              <Upload size={20} />
              <span className="text-[9px] font-semibold uppercase tracking-wider text-center px-2">
                {t("service.create.media.addMedia", "Add images or video")}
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

      <div className="flex gap-4 pt-6">
        <button
          type="button"
          onClick={onBack}
          aria-label={t("common.back")}
          className="p-4 rounded-2xl border border-zinc-200 text-ink-500 hover:bg-zinc-100 transition-all"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          type="button"
          disabled={!hasImage}
          onClick={onNext}
          className="flex-1 flex items-center justify-center gap-2 bg-ink-950 disabled:opacity-20 text-white font-bold py-4 rounded-2xl shadow-xl transition-all active:scale-95"
        >
          {t("service.create.media.next")} <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default StepMedia;
