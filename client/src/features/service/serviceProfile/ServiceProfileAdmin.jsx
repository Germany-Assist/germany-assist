import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileEdit,
  Globe,
  History,
  Loader2,
  Mail,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import adminApis from "../../../api/adminApis";
import ImageGallery from "../../../components/ui/ImageGallery";
import NavigationBar from "../../../components/ui/NavigationBar";
import StatusModal from "../../../components/ui/StatusModal";
import { formatPrice } from "./formatPrice";
import { useT } from "../../../i18n/index.jsx";
import { Button } from "../../Dashboard/clientUi";
import AdminServiceReviewInsights from "./AdminServiceReviewInsights";

const getServiceStatus = (service, t) => {
  if (service.isPaused) {
    return {
      label: t("admin.status.paused"),
      pill: "border-amber-500/30 bg-amber-500/10 text-amber-700",
      dot: "bg-amber-500",
      icon: PauseCircle,
    };
  }

  switch (service.status) {
    case "approved":
      return {
        label: t("admin.status.approved"),
        pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
        dot: "bg-emerald-500",
        icon: CheckCircle2,
      };
    case "rejected":
      return {
        label: t("admin.status.rejected"),
        pill: "border-rose-500/30 bg-rose-500/10 text-rose-700",
        dot: "bg-rose-500",
        icon: ShieldAlert,
      };
    case "pending":
      return {
        label: t("admin.status.pendingReview"),
        pill: "border-amber-500/30 bg-amber-500/10 text-amber-700",
        dot: "bg-amber-500",
        icon: Clock,
      };
    case "draft":
      return {
        label: t("admin.status.draft"),
        pill: "border-ink-300 bg-ink-100 text-ink-600",
        dot: "bg-ink-400",
        icon: FileEdit,
      };
    case "archived":
      return {
        label: t("admin.status.archived"),
        pill: "border-ink-300 bg-ink-100 text-ink-600",
        dot: "bg-ink-400",
        icon: RotateCcw,
      };
    default:
      return {
        label: service.status || t("admin.status.unknown"),
        pill: "border-ink-300 bg-ink-100 text-ink-600",
        dot: "bg-ink-400",
        icon: Clock,
      };
  }
};

const ServiceProfileAdmin = () => {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusModalCon, setStatusModalCon] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await adminApis.getServiceProfile(id);
        setData(res);
      } catch (err) {
        console.error("Admin Fetch Error:", err);
        setError(
          err.response?.data?.message ||
            t("service.adminProfile.internalError"),
        );
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, t]);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <Loader2 className="animate-spin text-ink-900" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <StatusModal
        isOpen={true}
        onClose={() => navigate(-1)}
        type={"error"}
        message={error}
        buttonText={t("common.close")}
      />
    );
  }

  const executeStatusUpdate = async (
    status,
    rejectionReason = undefined,
    isPaused = undefined,
  ) => {
    try {
      const payload = { status, rejectionReason };
      if (typeof isPaused === "boolean") payload.isPaused = isPaused;
      await adminApis.updateServiceStatus(id, payload);

      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          ...(status ? { status } : {}),
          ...(typeof isPaused === "boolean" ? { isPaused } : {}),
          ...(status && typeof isPaused !== "boolean"
            ? { isPaused: false }
            : {}),
          ...(status === "rejected"
            ? { rejectionReason: rejectionReason || prev.rejectionReason }
            : {}),
        };
      });

      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.services.statusUpdated", undefined, {
          status: getServiceStatus(
            { status: status || "approved", isPaused: Boolean(isPaused) },
            t,
          ).label,
        }),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        title: t("admin.services.updateFailed"),
        message: err?.response?.data?.message || t("admin.common.serverError"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    }
  };

  const executeRestore = async () => {
    try {
      await adminApis.restoreService(id);
      setData((prev) =>
        prev ? { ...prev, status: "approved", isPaused: false } : prev,
      );
      setStatusModalCon({
        isOpen: true,
        type: "success",
        message: t("admin.services.restored"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    } catch (err) {
      setStatusModalCon({
        isOpen: true,
        type: "error",
        title: t("admin.services.updateFailed"),
        message: err?.response?.data?.message || t("admin.common.serverError"),
        buttonText: t("common.close"),
        onClose: () => setStatusModalCon(null),
      });
    }
  };

  const handleApproveClick = () => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.confirmStatus", undefined, {
        status: getServiceStatus({ status: "approved" }, t).label,
      }),
      buttonText: t("admin.services.confirmApproval"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: () => executeStatusUpdate("approved"),
      onClose: () => setStatusModalCon(null),
    });
  };

  const handleServiceRejection = () => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.rejectPrompt"),
      showInput: true,
      inputPlaceholder: t("admin.common.enterReason"),
      buttonText: t("admin.services.rejectService"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: (reason) => executeStatusUpdate("rejected", reason),
      onClose: () => setStatusModalCon(null),
    });
  };

  const handlePauseToggle = () => {
    const nextPaused = !data.isPaused;
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.confirmStatus", undefined, {
        status: getServiceStatus(
          nextPaused ? { status: "approved", isPaused: true } : { status: "approved" },
          t,
        ).label,
      }),
      buttonText: nextPaused
        ? t("admin.services.confirmPause")
        : t("admin.services.confirmResume"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: () => executeStatusUpdate(undefined, undefined, nextPaused),
      onClose: () => setStatusModalCon(null),
      title: nextPaused
        ? t("admin.services.pause")
        : t("admin.services.resume"),
    });
  };

  const handleRestoreClick = () => {
    setStatusModalCon({
      isOpen: true,
      type: "operation",
      message: t("admin.services.restorePrompt"),
      buttonText: t("admin.services.restore"),
      secondaryButtonText: t("common.cancel"),
      onConfirm: executeRestore,
      onClose: () => setStatusModalCon(null),
    });
  };

  const handleViewRejection = () => {
    setStatusModalCon({
      isOpen: true,
      type: "info",
      title: t("admin.services.rejectionHistory"),
      message:
        data.rejectionReason || t("admin.services.noRejectionReason"),
      buttonText: t("common.close"),
      onClose: () => setStatusModalCon(null),
    });
  };

  /* -------------------- Data Normalization -------------------- */
  // Handle both lowercase 'assets' and uppercase 'Assets' from Sequelize aliases
  const galleryAssets =
    (data.assets || data.Assets || []).length > 0
      ? data.assets || data.Assets
      : [
          {
            url: "https://via.placeholder.com/1200x600?text=No+Media+Uploaded",
            mediaType: "image",
          },
        ];

  const options =
    data.type === "oneTime"
      ? data.variants || data.Variants || []
      : data.timelines || data.Timelines || [];

  const statusMeta = getServiceStatus(data, t);
  const StatusIcon = statusMeta.icon;
  const providerId = data.serviceProvider?.id ?? data.ServiceProvider?.id;
  const providerName =
    data.serviceProvider?.name ||
    data.ServiceProvider?.name ||
    t("admin.services.unknownProvider");

  return (
    <div className="min-h-screen bg-paper text-ink-950 pb-20 relative transition-colors duration-500">
      <NavigationBar />

      {/* Breadcrumb Header */}
      <nav className="border-b border-paper-line bg-paper-subtle backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 text-sm">
            <span className="text-ink-500 font-bold uppercase text-[10px] tracking-widest">
              {t("service.adminProfile.console")}
            </span>
            <ChevronRight size={14} className="text-ink-600" />
            <span className="text-ink-950 font-bold tracking-tight">
              {t("service.adminProfile.reviewing", "Reviewing: {category}", {
                category:
                  data.category?.label ||
                  t("service.adminProfile.serviceFallback"),
              })}
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full">
            <ShieldCheck size={14} className="text-amber-500" />
            <span className="text-[10px] font-semibold uppercase text-amber-500 tracking-tight">
              {t("service.adminProfile.auditMode")}
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Title & Provider */}
        <div className="mb-10">
          <h1 className="text-5xl md:text-7xl font-semibold tracking-tight capitalize mb-4">
            {data.title}
          </h1>
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-ink-900/20 flex items-center justify-center text-ink-900 font-bold text-xs">
                {(data.serviceProvider?.name || data.ServiceProvider?.name)
                  ?.charAt(0)
                  ?.toUpperCase() || "—"}
              </div>
              <span className="text-ink-500 font-bold uppercase text-[10px] tracking-[0.2em]">
                {t("service.profile.by")}{" "}
                {providerId ? (
                  <Link
                    to={`/service-provider/${providerId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-sm text-ink-950 underline-offset-4 hover:text-brand-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    {providerName}
                    <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only">
                      {" "}
                      ({t("admin.serviceReview.providerLinkHint")})
                    </span>
                  </Link>
                ) : (
                  <span className="text-ink-950">{providerName}</span>
                )}
              </span>
            </div>
            {(data.serviceProvider?.email || data.ServiceProvider?.email) && (
              <div className="flex items-center gap-4 text-ink-500 border-l border-ink-200 pl-6">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase">
                  <Mail size={12} />{" "}
                  {data.serviceProvider?.email || data.ServiceProvider?.email}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Review Decision */}
        <section
          aria-labelledby="admin-review-heading"
          className="mb-12 rounded-2xl border border-paper-line bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-3">
              <p className="eyebrow" id="admin-review-heading">
                {t("service.adminProfile.reviewTitle")}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] ${statusMeta.pill}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                    aria-hidden="true"
                  />
                  <StatusIcon size={13} aria-hidden="true" />
                  {statusMeta.label}
                </span>
                {data.status === "pending" && (
                  <span className="text-sm text-ink-500">
                    {t("service.adminProfile.pendingHint")}
                  </span>
                )}
              </div>
              {data.status === "rejected" && data.rejectionReason && (
                <p className="max-w-2xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">
                  {t("admin.services.reason", undefined, {
                    reason: data.rejectionReason,
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {data.status === "pending" && (
                <Button icon={ShieldCheck} onClick={handleApproveClick}>
                  {t("admin.services.approve")}
                </Button>
              )}
              {data.status === "approved" && (
                <Button
                  variant="secondary"
                  icon={data.isPaused ? PlayCircle : PauseCircle}
                  onClick={handlePauseToggle}
                >
                  {data.isPaused
                    ? t("admin.services.resume")
                    : t("admin.services.pause")}
                </Button>
              )}
              {data.status !== "draft" && (
                <Button
                  variant="danger-outline"
                  onClick={handleServiceRejection}
                >
                  {t("admin.services.reject")}
                </Button>
              )}
              {data.rejectionReason && (
                <Button
                  variant="ghost"
                  icon={History}
                  onClick={handleViewRejection}
                >
                  {t("admin.services.history")}
                </Button>
              )}
              {data.status === "archived" && (
                <Button icon={RotateCcw} onClick={handleRestoreClick}>
                  {t("admin.services.restore")}
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Media Section - The Gallery works here now */}
        <div className="rounded-2xl overflow-hidden shadow-2xl border border-paper-line mb-16 aspect-video lg:aspect-auto">
          <ImageGallery assets={galleryAssets} />
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          <div className="lg:col-span-2 space-y-16">
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-ink-900 mb-8 flex items-center gap-2">
                {t("service.adminProfile.description")}
              </h3>
              <p className="text-ink-600 text-xl md:text-2xl font-light leading-relaxed whitespace-pre-line break-words">
                {data.description}
              </p>
            </section>

            <section className="pt-10 border-t border-paper-line ">
              <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500 mb-6">
                {t("service.adminProfile.metrics")}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div>
                  <p className="text-4xl font-semibold">{data.views || 0}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                    {t("service.adminProfile.views")}
                  </p>
                </div>
                <div>
                  <p className="text-4xl font-semibold text-amber-500">
                    {data.rating || 0}★
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                    {t("service.adminProfile.avgRating")}
                  </p>
                </div>
                {data.status !== "pending" && (
                  <div>
                    <p className="text-4xl font-semibold">
                      {data.totalReviews || 0}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                      {t("service.adminProfile.totalReviews")}
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Sticky Sidebar - Simplified for Admin */}
          <aside className="lg:col-span-1">
            <div className="sticky top-24 bg-white border border-paper-line rounded-2xl p-8 shadow-xl">
              <div className="mb-8">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-900 mb-2">
                  {t("service.sp.priceConfigs")}
                </p>
                <h2 className="text-2xl font-semibold uppercase">
                  {data.type === "oneTime"
                    ? t("service.sp.fixedVariants")
                    : t("service.sp.timelineBased")}
                </h2>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {options.map((option) => (
                  <div
                    key={option.id}
                    className="p-5 rounded-2xl border border-paper-line bg-light-50 "
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-bold tracking-tight leading-tight">
                        {option.label}
                      </span>
                      <span className="text-lg font-semibold text-emerald-500">
                        {formatPrice(option.price, t("service.common.free"))}
                      </span>
                    </div>

                    {data.type === "timeline" && (
                      <div className="text-[9px] font-bold text-ink-500 uppercase flex items-center gap-2">
                        {new Date(option.startDate).toLocaleDateString()} —{" "}
                        {new Date(option.endDate).toLocaleDateString()}
                      </div>
                    )}

                    {option.isArchived && (
                      <span className="inline-block mt-2 px-2 py-0.5 bg-red-500/10 text-red-500 text-[8px] font-semibold uppercase rounded-md">
                        {t("service.adminProfile.archived")}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-8 border-t border-paper-line ">
                <div className="flex items-center gap-3 text-ink-500">
                  <Globe size={14} />
                  <span className="text-[10px] font-semibold uppercase tracking-widest">
                    {t("service.adminProfile.publicProfile")}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <AdminServiceReviewInsights
          insights={data.reviewInsights}
          serviceStatus={data.status}
          serviceCategoryId={data.category?.id}
          serviceTitle={data.title}
        />
      </main>

      <StatusModal
        {...statusModalCon}
        onClose={() => setStatusModalCon(null)}
      />
    </div>
  );
};

export default ServiceProfileAdmin;
