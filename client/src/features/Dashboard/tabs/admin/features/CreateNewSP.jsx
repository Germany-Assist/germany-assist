import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Phone, Lock, ArrowLeft } from "lucide-react";
import { createServiceProvider } from "../../../../../api/adminApis";
import StatusModal from "../../../../../components/ui/StatusModal";
import { getErrorMessage } from "../../../../../api/errorMessages";
import { useT } from "../../../../../i18n";

const EMPTY_FORM = {
  name: "",
  about: "",
  description: "",
  email: "",
  phone_number: "",
  password: "",
};

const CreateNewSP = () => {
  const t = useT();
  const navigate = useNavigate();
  const [statusCon, setStatusCon] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validate = () => {
    if (formData.name.trim().length < 3)
      return t("admin.provider.validation.name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      return t("admin.provider.validation.email");
    if (formData.password) {
      if (formData.password.length < 8)
        return t("admin.provider.validation.passwordLength");
      if (
        !/[A-Z]/.test(formData.password) ||
        !/[a-z]/.test(formData.password) ||
        !/[0-9]/.test(formData.password) ||
        !/[^a-zA-Z0-9]/.test(formData.password)
      )
        return t("admin.provider.validation.passwordStrength");
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const validation = validate();
    if (validation) {
      setStatusCon({
        isOpen: true,
        type: "error",
        message: validation,
        buttonText: t("common.close"),
        onClose() {
          setStatusCon(null);
        },
      });
      return;
    }
    setSaving(true);
    try {
      await createServiceProvider({
        name: formData.name.trim(),
        about: formData.about.trim(),
        description: formData.description.trim(),
        email: formData.email.trim(),
        phone_number: formData.phone_number.trim(),
        password: formData.password,
      });
      setStatusCon({
        isOpen: true,
        message: t("admin.provider.created"),
        buttonText: t("common.close"),
        onClose() {
          setStatusCon(null);
          navigate("/dashboard/service-providers");
        },
      });
      setFormData(EMPTY_FORM);
    } catch (error) {
      setStatusCon({
        isOpen: true,
        type: "error",
        message: getErrorMessage(error),
        buttonText: t("common.close"),
        onClose() {
          setStatusCon(null);
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink-950 transition-colors duration-500">
      <StatusModal {...statusCon} />
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-paper-line bg-white px-4 py-3 sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Link
            to="/dashboard/service-providers"
            aria-label={t("common.back", "Back")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white transition-colors hover:border-brand-600"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <h2 className="text-sm font-semibold break-words">
            {t("admin.provider.newTitle")}
          </h2>
        </div>
        <button
          type="submit"
          form="create-provider-form"
          disabled={saving}
          className="rounded-full bg-solid-strong px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-solid active:scale-95 disabled:opacity-50 sm:px-8"
        >
          {saving ? t("provider.common.saving") : t("admin.provider.save")}
        </button>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <header className="mb-8 sm:mb-12">
          <h1 className="mb-4 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("admin.provider.companyProfile")}
          </h1>
          <p className="text-ink-500 text-base sm:text-lg font-light max-w-2xl">
            {t("admin.provider.intro")}
          </p>
        </header>

        <form
          id="create-provider-form"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-16"
        >
          {/* Left Column: Basic Identity */}
          <div className="lg:col-span-2 space-y-10">
            {/* Identity Group */}
            <section className="space-y-6">
              <h3 className="w-fit border-b border-paper-line pb-2 text-sm font-semibold text-ink-900">
                {t("admin.provider.generalIdentity")}
              </h3>

              <div className="space-y-2">
                <label
                  htmlFor="provider-name"
                  className="text-[13px] font-medium text-ink-700"
                >
                  {t("admin.provider.organizationName")}
                </label>
                <input
                  id="provider-name"
                  name="name"
                  required
                  minLength={3}
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full min-w-0 rounded-2xl border border-ink-300 bg-white px-4 py-3 text-2xl font-semibold text-ink-950 outline-none placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 sm:text-3xl"
                  placeholder={t("admin.provider.namePlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="provider-about"
                  className="text-[13px] font-medium text-ink-700"
                >
                  {t("admin.provider.tagline")}
                </label>
                <input
                  id="provider-about"
                  name="about"
                  value={formData.about}
                  onChange={handleChange}
                  className="w-full min-w-0 rounded-2xl border border-ink-300 bg-white px-4 py-3 text-lg font-normal text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 sm:text-xl"
                  placeholder={t("admin.provider.taglinePlaceholder")}
                />
              </div>

              <div className="space-y-2 pt-4">
                <label
                  htmlFor="provider-description"
                  className="text-[13px] font-medium text-ink-700"
                >
                  {t("admin.provider.description")}
                </label>
                <textarea
                  id="provider-description"
                  name="description"
                  rows="8"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full min-w-0 resize-none rounded-3xl border border-ink-300 bg-white p-4 text-base leading-relaxed text-ink-900 outline-none placeholder:text-ink-400 transition-all focus:border-brand-700 focus:ring-1 focus:ring-brand-700 sm:p-6 sm:text-lg"
                  placeholder={t("admin.provider.descriptionPlaceholder")}
                />
              </div>
            </section>
          </div>

          {/* Right Column: Contact & Security */}
          <div className="lg:col-span-1 space-y-10">
            <section className="space-y-8 bg-paper-subtle p-5 sm:p-8 rounded-2xl border border-paper-line ">
              <h3 className="text-sm font-semibold text-ink-900">
                {t("admin.provider.contactDetails")}
              </h3>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label
                    htmlFor="provider-email"
                    className="flex items-center gap-2 text-[13px] font-medium text-ink-700"
                  >
                    <Mail size={12} /> {t("common.email")}
                  </label>
                  <input
                    id="provider-email"
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-ink-300 bg-white px-3.5 py-2.5 text-sm text-ink-950 outline-none placeholder:text-ink-400 transition-all focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="provider-phone"
                    className="flex items-center gap-2 text-[13px] font-medium text-ink-700"
                  >
                    <Phone size={12} /> {t("common.phone")}
                  </label>
                  <input
                    id="provider-phone"
                    type="text"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-ink-300 bg-white px-3.5 py-2.5 text-sm text-ink-950 outline-none placeholder:text-ink-400 transition-all focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                  />
                </div>
              </div>

              <div className="pt-6">
                <h3 className="mb-6 text-sm font-semibold text-red-700">
                  {t("admin.provider.security")}
                </h3>
                <div className="space-y-1">
                  <label
                    htmlFor="provider-password"
                    className="flex items-center gap-2 text-[13px] font-medium text-ink-700"
                  >
                    <Lock size={12} /> {t("common.password")}
                  </label>
                  <input
                    id="provider-password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-ink-300 bg-white px-3.5 py-2.5 text-sm text-ink-950 outline-none placeholder:text-ink-400 transition-all focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                  />
                </div>
              </div>
            </section>

            <div className="px-4">
              <p className="text-xs leading-relaxed text-ink-600">
                {t("admin.provider.disclaimer")}
              </p>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default CreateNewSP;
