import { Globe } from "lucide-react";
import ServiceCard from "../../ServiceCard";
import { useT } from "../../../../i18n/index.jsx";

const LivePreview = ({ data }) => {
  const t = useT();
  const profileImg = data.assets?.find(
    (a) => a.key === "serviceProfileImage",
  )?.url;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between px-2">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
          <Globe className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
          {t("service.create.livePreview")}
        </span>
        <span
          className="h-1.5 w-1.5 rounded-full bg-ink-900"
          aria-hidden="true"
        />
      </div>
      <ServiceCard data={data} isDummy={true} dummyProfileImage={profileImg} />
    </div>
  );
};

export default LivePreview;
