import React, { useState } from "react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { uploadProfileImage } from "../../../../api/profile";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import { InlineNotice } from "../../../Dashboard/clientUi";

const AdminProfile = () => {
  const t = useT();
  const { profile, setProfile } = useProfile();
  const [notice, setNotice] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setNotice(null);
    if (!file.type?.startsWith("image/")) {
      setNotice({ tone: "error", message: t("admin.profile.imageTypeError") });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setNotice({ tone: "error", message: t("admin.profile.imageSizeError") });
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await uploadProfileImage(formData);
      const url = res?.publicUrls?.[0]?.url || res?.publicUrls?.[0];
      if (!url) {
        throw new Error(t("admin.profile.imageUploadError"));
      }
      setProfile((current) =>
        current ? { ...current, image: String(url).split("?")[0] } : current,
      );
      setNotice({ tone: "success", message: t("admin.profile.imageUpdated") });
    } catch (err) {
      setNotice({
        tone: "error",
        message: getErrorMessage(err, t("admin.profile.imageUploadError")),
      });
    } finally {
      setUploading(false);
    }
  };

  if (!profile) return null;
  const initials =
    `${profile.firstName?.[0] || ""}${profile.lastName?.[0] || ""}`
      .toUpperCase() || "?";

  return (
    <div className="flex-1 flex h-full justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full p-5 sm:p-8 flex flex-col md:flex-row gap-8">
        {/* Left: Avatar & Info */}
        <div className="md:w-1/3 flex flex-col items-center">
          <div className="relative w-48 h-48 sm:w-64 sm:h-64">
            <div className="w-full h-full rounded-full overflow-hidden shadow-lg border-4 border-paper hover:scale-105 transition-transform">
              {profile.image ? (
                <img
                  src={profile.image}
                  alt={t("admin.profile.avatarAlt")}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500 text-3xl font-bold">
                  {initials}
                </div>
              )}
            </div>
            <label
              className={`absolute bottom-0 right-0 bg-ink-500 text-white p-2 rounded-full cursor-pointer shadow-md hover:bg-solid transition ${
                uploading ? "opacity-50" : ""
              }`}
              aria-label={t("admin.profile.changeAvatar")}
            >
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                disabled={uploading}
              />
              ✏️
            </label>
          </div>

          <h2 className="mt-4 text-2xl font-bold text-gray-800">
            {profile.firstName} {profile.lastName}
          </h2>
          <p className="text-gray-500">{profile.role}</p>
          <p
            className={`mt-1 font-medium ${
              profile.isVerified ? "text-green-500" : "text-red-500"
            }`}
          >
            {profile.isVerified
              ? t("home.verified")
              : t("admin.status.notVerified")}
          </p>
        </div>

        {/* Right: Read-only Info */}
        <div className="md:w-2/3 flex flex-col justify-start">
          <h3 className="text-2xl font-semibold text-gray-700 mb-4">
            {t("admin.profile.details")}
          </h3>
          {notice && (
            <div className="mb-4">
              <InlineNotice tone={notice.tone}>{notice.message}</InlineNotice>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-700">
            <div className="flex flex-col">
              <span className="text-gray-500 text-sm mb-1">
                {t("common.firstName")}
              </span>
              <span className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50">
                {profile.firstName}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-gray-500 text-sm mb-1">
                {t("common.lastName")}
              </span>
              <span className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50">
                {profile.lastName}
              </span>
            </div>

            <div className="flex flex-col md:col-span-2">
              <span className="text-gray-500 text-sm mb-1">
                {t("common.email")}
              </span>
              <span className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 break-all">
                {profile.email}
              </span>
            </div>

            <div className="flex flex-col md:col-span-2">
              <span className="text-gray-500 text-sm mb-1">
                {t("admin.profile.dob")}
              </span>
              <span className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50">
                {profile.dob || "N/A"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfile;
