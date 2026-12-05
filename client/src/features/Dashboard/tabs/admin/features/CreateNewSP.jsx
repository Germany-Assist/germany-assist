import React, { useState } from "react";
import {
  Mail,
  Phone,
  Lock,
  Building2,
  Info,
  FileText,
  ArrowLeft,
} from "lucide-react";
import { createServiceProvider } from "../../../../../api/adminApis";
import StatusModal from "../../../../../components/ui/StatusModal";
import { getErrorMessage } from "../../../../../api/errorMessages";
import { useT } from "../../../../../i18n";

const CreateNewSP = () => {
  const t = useT();
  const [statusCon, setStatusCon] = useState(null);
  const [formData, setFormData] = useState({
    name: "King Technology",
    about: "We build scalable enterprise solutions...",
    description:
      "We build scalable enterprise solutions with cutting-edge technology, serving clients globally since 2015.",
    email: "sample@provider.com",
    phone_number: "+1 (555) 123-4567",
    password: "Aa@123456",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await createServiceProvider(formData);
      if (res)
        setStatusCon({
          isOpen: true,
          message: t("admin.provider.created"),
          buttonText: t("common.close"),
          onClose() {
            setStatusCon(null);
          },
        });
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
    }
  };

  return (
    <div className="min-h-screen bg-white text-ink-950 transition-colors duration-500">
      <StatusModal {...statusCon} />
      {/* Top Navigation Bar */}
      <nav className="border-b border-paper-line px-8 py-4 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-paper-subtle rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-sm font-semibold uppercase tracking-widest">
            {t("admin.provider.newTitle")}
          </h2>
        </div>
        <button
          onClick={handleSubmit}
          className="bg-solid-strong text-white px-8 py-2.5 rounded-full text-xs font-semibold uppercase tracking-widest hover:bg-solid hover:text-white transition-all active:scale-95 shadow-lg shadow-ink-200 "
        >
          {t("admin.provider.save")}
        </button>
      </nav>

      <main className="max-w-5xl mx-auto px-8 py-12">
        <header className="mb-12">
          <h1 className="text-5xl font-semibold tracking-tight uppercase mb-4">
            {t("admin.provider.companyProfile")}
          </h1>
          <p className="text-ink-500 text-lg font-light max-w-2xl">
            {t("admin.provider.intro")}
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-3 gap-16"
        >
          {/* Left Column: Basic Identity */}
          <div className="lg:col-span-2 space-y-10">
            {/* Identity Group */}
            <section className="space-y-6">
              <h3 className="text-xs font-semibold uppercase tracking-tight text-ink-900 border-b border-ink-200 pb-2 w-fit">
                {t("admin.provider.generalIdentity")}
              </h3>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500">
                  {t("admin.provider.organizationName")}
                </label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full text-3xl font-bold bg-transparent border-none outline-none focus:ring-0 placeholder:text-ink-200 p-0"
                  placeholder={t("admin.provider.namePlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500">
                  {t("admin.provider.tagline")}
                </label>
                <input
                  name="about"
                  value={formData.about}
                  onChange={handleChange}
                  className="w-full text-xl font-light bg-transparent border-none outline-none focus:ring-0 text-ink-600 p-0"
                  placeholder={t("admin.provider.taglinePlaceholder")}
                />
              </div>

              <div className="space-y-2 pt-4">
                <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500">
                  {t("admin.provider.description")}
                </label>
                <textarea
                  name="description"
                  rows="8"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full text-lg font-light bg-paper-subtle rounded-3xl p-6 border border-paper-line focus:border-brand-700 outline-none transition-all resize-none leading-relaxed"
                  placeholder={t("admin.provider.descriptionPlaceholder")}
                />
              </div>
            </section>
          </div>

          {/* Right Column: Contact & Security */}
          <div className="lg:col-span-1 space-y-10">
            <section className="space-y-8 bg-paper-subtle p-8 rounded-2xl border border-paper-line ">
              <h3 className="text-xs font-semibold uppercase tracking-tight text-ink-900">
                {t("admin.provider.contactDetails")}
              </h3>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500 flex items-center gap-2">
                    <Mail size={12} /> {t("common.email")}
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-paper-line py-2 outline-none focus:border-brand-700 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500 flex items-center gap-2">
                    <Phone size={12} /> {t("common.phone")}
                  </label>
                  <input
                    type="text"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-paper-line py-2 outline-none focus:border-brand-700 transition-all"
                  />
                </div>
              </div>

              <div className="pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-tight text-red-500 mb-6">
                  {t("admin.provider.security")}
                </h3>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-ink-500 flex items-center gap-2">
                    <Lock size={12} /> {t("common.password")}
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-paper-line py-2 outline-none focus:border-brand-700 transition-all"
                  />
                </div>
              </div>
            </section>

            <div className="px-4">
              <p className="text-[10px] text-ink-500 leading-relaxed italic">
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
