import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ExternalLink, FileText, Star } from "lucide-react";
import { SOURCES, getSourceLabel } from "../data/sources.js";
import { useT } from "../../../i18n/index.jsx";

const sourceLabel = (id, t) => getSourceLabel(id, t);
const sourceHref = (id) =>
  SOURCES[id]?.url || "https://www.make-it-in-germany.com/de/";

export default function PathStep({ step, done, onToggle }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <li
      className={`rounded-xl border transition-colors ${
        done ? "border-paper-line bg-ink-50" : "border-paper-line bg-white"
      }`}
    >
      <div className="flex items-start gap-2 p-3 sm:p-4">
        <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
          <span className="sr-only">
            {done
              ? t(
                  "service.paths.step.markIncomplete",
                  "Mark {title} not complete",
                  { title: step.title },
                )
              : t("service.paths.step.markComplete", "Mark {title} complete", {
                  title: step.title,
                })}
          </span>
          <input
            type="checkbox"
            checked={done}
            onChange={() => onToggle(step.id)}
            className="h-5 w-5 rounded border-ink-300 text-ink-900 accent-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          />
        </label>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-start justify-between gap-3 rounded-lg py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <span className="min-w-0">
            <span
              className={`block text-sm font-semibold ${
                done ? "text-ink-950" : "text-ink-950"
              }`}
            >
              {step.title}
              {step.optional && (
                <span className="ml-2 inline-flex align-middle rounded-full border border-paper-line bg-paper-subtle px-2 py-0.5 text-xs font-semibold text-ink-600">
                  {t("common.optional")}
                </span>
              )}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
              <span className="inline-flex items-center gap-1 font-semibold text-ink-950">
                <Star className="h-3 w-3" aria-hidden="true" />
                {step.xp} XP
              </span>
              {step.documents.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  {step.documents.length === 1
                    ? t("service.paths.step.documentsOne", "{count} document", {
                        count: 1,
                      })
                    : t(
                        "service.paths.step.documentsMany",
                        "{count} documents",
                        { count: step.documents.length },
                      )}
                </span>
              )}
              {done && (
                <span className="font-medium text-emerald-700">
                  {t("service.paths.step.done")}
                </span>
              )}
            </span>
          </span>
          <ChevronDown
            className={`mt-1 h-4 w-4 shrink-0 text-ink-500 transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {open && (
        <div className="border-t border-paper-line px-4 pb-4 pt-3 sm:px-5">
          <p className="text-sm leading-relaxed text-ink-600">{step.body}</p>

          {step.documents.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-ink-600">
                {t("service.paths.step.documentsTitle")}
              </h4>
              <ul className="mt-2 space-y-1.5">
                {step.documents.map((document) => (
                  <li
                    key={document}
                    className="flex items-start gap-2 text-sm text-ink-700"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-solid"
                      aria-hidden="true"
                    />
                    <span>{document}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {step.sourceIds.map((sourceId) => (
              <OfficialSourceLink key={sourceId} sourceId={sourceId} />
            ))}
            {step.serviceCategory && (
              <Link
                to={`/services?category=${step.serviceCategory}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("service.paths.step.findHelp")}
              </Link>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function OfficialSourceLink({ sourceId }) {
  const t = useT();
  return (
    <a
      href={sourceHref(sourceId)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg text-xs font-semibold text-ink-950 underline decoration-ink-300 underline-offset-2 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      {sourceLabel(sourceId, t) || t("service.paths.step.sourceFallback")}
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
    </a>
  );
}
