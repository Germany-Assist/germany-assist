import React, { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useT } from "../i18n";
import serviceProviderApis from "../api/serviceProviderApis";

/**
 * Legacy provider timeline URL. Timelines now live inside the provider
 * dashboard, so resolve the owning service and forward the deep link there.
 */
const ProviderTimeline = () => {
  const t = useT();
  const { id: timelineId } = useParams();
  const [serviceId, setServiceId] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await serviceProviderApis.viewTimeline(timelineId, 0);
        if (!active) return;
        const resolvedServiceId =
          data?.serviceId || data?.posts?.serviceId || null;
        if (resolvedServiceId) setServiceId(resolvedServiceId);
        else setFailed(true);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [timelineId]);

  if (serviceId) {
    return (
      <Navigate
        to={`/dashboard/services/${serviceId}/timelines/${timelineId}`}
        replace
      />
    );
  }

  if (failed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper-subtle px-6 text-center">
        <p className="m-0 text-sm text-ink-600">
          {t("provider.timeline.redirectFailed")}
        </p>
        <Link
          to="/dashboard/services"
          className="ga-btn ga-btn-secondary"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {t("provider.timeline.backToServices")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-subtle">
      <div className="flex flex-col items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-500">
        <Loader2
          className="animate-spin motion-reduce:animate-none"
          size={20}
          aria-hidden="true"
        />
        {t("provider.timeline.loading")}
      </div>
    </div>
  );
};

export default ProviderTimeline;
