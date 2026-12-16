import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Printer,
  Search,
  X,
} from "lucide-react";
import { useT } from "../../i18n";

function sectionText(t, section) {
  return [
    t(section.titleKey),
    t(section.summaryKey),
    section.noteKey ? t(section.noteKey) : "",
    ...section.steps.flatMap((step) => [t(step.leadKey), t(step.textKey)]),
  ]
    .join(" ")
    .toLowerCase();
}

function DocNav({ groups, activeId, onNavigate }) {
  const t = useT();
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.id}>
          <p className="px-3 font-sans text-xs font-semibold text-ink-500">
            {t(group.titleKey)}
          </p>
          <ul className="mt-1.5 space-y-0.5">
            {group.sections.map((section) => {
              const active = section.id === activeId;
              return (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    onClick={onNavigate}
                    aria-current={active ? "location" : undefined}
                    className={`flex min-h-11 items-center border-s-2 px-3 py-1.5 text-[13px] leading-snug transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                      active
                        ? "border-brand-700 bg-paper-subtle font-medium text-brand-800"
                        : "border-transparent text-ink-600 hover:border-ink-300 hover:text-ink-950"
                    }`}
                  >
                    {t(section.titleKey)}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function ActionDocs({ config }) {
  const t = useT();
  const { groups } = config;
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(
    groups[0]?.sections[0]?.id || "",
  );
  const [contentsOpen, setContentsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const copyTimer = useRef(null);
  const searchId = useId();
  const contentsId = useId();

  const allSections = useMemo(
    () => groups.flatMap((group) => group.sections),
    [groups],
  );
  const totalSteps = useMemo(
    () => allSections.reduce((sum, section) => sum + section.steps.length, 0),
    [allSections],
  );

  const filteredGroups = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return groups;
    return groups
      .map((group) => ({
        ...group,
        sections: group.sections.filter((section) => {
          const haystack = sectionText(t, section);
          return tokens.every((token) => haystack.includes(token));
        }),
      }))
      .filter((group) => group.sections.length > 0);
  }, [groups, query, t]);

  const visibleSections = useMemo(
    () => filteredGroups.flatMap((group) => group.sections),
    [filteredGroups],
  );
  const matchedCount = visibleSections.length;
  const searching = query.trim().length > 0;

  useEffect(() => {
    if (!searching || !visibleSections.length) return;
    if (!visibleSections.some((section) => section.id === activeId)) {
      setActiveId(visibleSections[0].id);
    }
  }, [activeId, searching, visibleSections]);

  const visibleKey = visibleSections.map((section) => section.id).join(",");

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    if (!visibleSections.some((section) => section.id === hash)) return;
    setActiveId(hash);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const nodes = Array.from(
      document.querySelectorAll("[data-doc-section]"),
    );
    if (!nodes.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top,
          );
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -62% 0px", threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [visibleKey]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  const copyLink = async (id) => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard access can be denied; the anchor still works in the URL bar.
    }
    setCopiedId(id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="mx-auto w-full max-w-6xl text-start pb-4">
      <header className="border-b border-paper-line pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">{t(config.eyebrowKey)}</p>
            <h1 className="display-lg mt-2">{t(config.titleKey)}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
              {t(config.summaryKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary shrink-0 print:hidden"
          >
            <Printer size={16} aria-hidden="true" />
            {t("docs.print")}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs font-medium text-ink-500">
          <span>
            {t("docs.guideCount", "{count} guides", {
              count: allSections.length,
            })}
          </span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-paper-line sm:block" />
          <span>
            {t("docs.stepCount", "{count} steps", { count: totalSteps })}
          </span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-paper-line sm:block" />
          <span>{t(config.scopeKey)}</span>
        </div>
      </header>

      <div className="mt-6 print:hidden">
        <label htmlFor={searchId} className="sr-only">
          {t("docs.search")}
        </label>
        <div className="relative max-w-xl">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-3.5 my-auto text-ink-400"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("docs.searchPlaceholder")}
            className="field ps-10 pe-24 [&::-webkit-search-cancel-button]:hidden"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute inset-y-0 end-1.5 my-auto inline-flex h-11 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-ink-500 hover:bg-paper-subtle hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X size={13} aria-hidden="true" />
              {t("docs.clear")}
            </button>
          )}
        </div>
        <p
          role="status"
          aria-live="polite"
          className="mt-2 min-h-6 text-[12px] text-ink-500"
        >
          {searching
            ? t("docs.matchCount", "{count} of {total} guides match", {
                count: matchedCount,
                total: allSections.length,
              })
            : ""}
        </p>
      </div>

      <div className="mt-2 lg:hidden print:hidden">
        <button
          type="button"
          onClick={() => setContentsOpen((open) => !open)}
          aria-expanded={contentsOpen}
          aria-controls={contentsId}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-ink-300 bg-white px-4 text-left text-[13px] font-medium text-ink-800 transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {t("docs.contents")}
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`text-ink-500 transition-transform ${
              contentsOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {contentsOpen && (
          <div
            id={contentsId}
            className="mt-2 rounded-xl border border-paper-line bg-white p-3"
          >
            <DocNav
              groups={filteredGroups}
              activeId={activeId}
              onNavigate={() => setContentsOpen(false)}
            />
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-10 lg:mt-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:block print:hidden">
          <nav
            aria-label={t("docs.navLabel")}
            className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pe-2"
          >
            <p className="mb-3 px-3 font-sans text-xs font-semibold text-ink-500">
              {t("docs.contents")}
            </p>
            <DocNav groups={filteredGroups} activeId={activeId} />
          </nav>
        </aside>

        <article className="min-w-0">
          {matchedCount === 0 ? (
            <div className="rounded-2xl border border-paper-line bg-white px-6 py-12 text-center">
              <p className="text-[15px] font-medium text-ink-950">
                {t("docs.noResultsTitle", "No guide matches “{query}”", {
                  query: query.trim(),
                })}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-500">
                {t("docs.noResultsText")}
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="btn-secondary mt-5"
              >
                {t("docs.clearSearch")}
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {filteredGroups.map((group) => (
                <div key={group.id}>
                  <p className="eyebrow border-b border-paper-line pb-3">
                    {t(group.titleKey)}
                  </p>
                  <div className="mt-8 space-y-12">
                    {group.sections.map((section) => {
                      const Icon = section.icon;
                      return (
                        <section
                          key={section.id}
                          id={section.id}
                          data-doc-section
                          className="scroll-mt-28"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-paper-line bg-paper-subtle text-brand-700">
                              <Icon
                                size={17}
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                            </span>
                            <div className="min-w-0">
                              <h2 className="text-[21px] font-semibold leading-tight tracking-[-0.01em] text-ink-950">
                                {t(section.titleKey)}
                              </h2>
                              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-600">
                                {t(section.summaryKey)}
                              </p>
                            </div>
                          </div>

                          <ol className="mt-5 ps-[13px] sm:ps-[50px]">
                            {section.steps.map((step, index) => {
                              const last = index === section.steps.length - 1;
                              return (
                                <li
                                  key={step.leadKey}
                                  className="relative flex gap-3.5 pb-5 last:pb-0"
                                >
                                  {!last && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute bottom-0 start-[13px] top-7 w-px bg-paper-line"
                                    />
                                  )}
                                  <span className="relative z-10 mt-0.5 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border border-brand-300 bg-white font-sans text-xs font-semibold tabular-nums text-brand-800">
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                  <div className="min-w-0 pt-0.5">
                                    <p className="text-[14px] font-medium leading-snug text-ink-950">
                                      {t(step.leadKey)}
                                    </p>
                                    <p className="mt-1 text-[14px] leading-relaxed text-ink-600">
                                      {t(step.textKey)}
                                    </p>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>

                          {section.noteKey && (
                            <p className="mt-4 border-s-2 border-brand-300 bg-paper-subtle px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-700 sm:ms-[50px]">
                              {t(section.noteKey)}
                            </p>
                          )}

                          <div className="mt-5 flex flex-wrap items-center gap-2 sm:ms-[50px]">
                            <Link
                              to={section.link.to}
                              className="btn-secondary"
                            >
                              {t("docs.openPage")}
                              <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => copyLink(section.id)}
                              className="btn-ghost print:hidden"
                            >
                              {copiedId === section.id ? (
                                <Check
                                  size={15}
                                  aria-hidden="true"
                                  className="text-emerald-700"
                                />
                              ) : (
                                <Copy size={15} aria-hidden="true" />
                              )}
                              {copiedId === section.id
                                ? t("docs.copied")
                                : t("docs.copyLink")}
                            </button>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {config.help && (
            <div className="mt-14 border-t border-paper-line pt-6 print:hidden">
              <p className="text-[14px] font-medium text-ink-950">
                {t(config.help.titleKey)}
              </p>
              <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-ink-600">
                {t(config.help.textKey)}
              </p>
              <Link to={config.help.to} className="btn-secondary mt-4">
                {t(config.help.labelKey)}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </article>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {copiedId ? t("docs.copied") : ""}
      </span>
    </div>
  );
}
