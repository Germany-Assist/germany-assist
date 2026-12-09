import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import {
  BookOpen,
  Download,
  ExternalLink,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import { fetchPlatformReadme } from "../../../../api/docsApi";
import { useT } from "../../../../i18n/index.jsx";
import { Button, ErrorState, Card } from "../../clientUi";

const GITHUB_URL =
  "https://github.com/Germany-Assist/germany-assist/blob/main/readme.md";

const markdownComponents = {
  h1: (props) => (
    <h1
      className="display-lg mt-2 text-[2rem] leading-tight text-ink-950 sm:text-[2.6rem]"
      {...props}
    />
  ),
  h2: (props) => (
    <h2
      className="mt-12 scroll-mt-28 border-t border-paper-line pt-8 font-display text-2xl text-ink-950 sm:text-3xl"
      {...props}
    />
  ),
  h3: (props) => (
    <h3
      className="mt-8 scroll-mt-28 text-lg font-semibold text-ink-950"
      {...props}
    />
  ),
  h4: (props) => (
    <h4
      className="mt-6 scroll-mt-28 text-base font-semibold text-ink-900"
      {...props}
    />
  ),
  p: (props) => (
    <p className="mt-4 text-[15px] leading-relaxed text-ink-600" {...props} />
  ),
  a: ({ href, ...props }) => {
    const external = /^https?:/i.test(String(href || ""));
    return (
      <a
        className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
        href={href}
        {...props}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      />
    );
  },
  ul: (props) => (
    <ul
      className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink-600"
      {...props}
    />
  ),
  ol: (props) => (
    <ol
      className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-ink-600"
      {...props}
    />
  ),
  li: (props) => <li className="pl-1" {...props} />,
  strong: (props) => (
    <strong className="font-semibold text-ink-900" {...props} />
  ),
  blockquote: (props) => (
    <blockquote
      className="mt-5 border-l-2 border-brand-300 bg-paper-subtle px-4 py-3 text-[15px] leading-relaxed text-ink-600"
      {...props}
    />
  ),
  hr: () => <hr className="my-10 border-paper-line" />,
  code: ({ className, children, ...props }) => {
    const isBlock = /language-/.test(className || "");
    if (isBlock) {
      return (
        <code
          className={`${className || ""} font-mono text-[13px] leading-relaxed text-ink-50`}
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded bg-paper-subtle px-1.5 py-0.5 font-mono text-[0.85em] text-ink-900"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre: (props) => (
    <pre
      className="mt-5 overflow-x-auto rounded-xl bg-ink-950 p-4 text-ink-50"
      {...props}
    />
  ),
  table: (props) => (
    <div className="mt-5 max-w-full overflow-x-auto rounded-xl border border-paper-line">
      <table className="min-w-full text-left text-sm" {...props} />
    </div>
  ),
  thead: (props) => <thead className="bg-paper-subtle" {...props} />,
  th: (props) => (
    <th
      className="whitespace-nowrap border-b border-paper-line px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-700"
      {...props}
    />
  ),
  td: (props) => (
    <td
      className="border-b border-paper-line px-3 py-2.5 align-top text-ink-600 last:border-b-0"
      {...props}
    />
  ),
  tr: (props) => <tr className="last:[&>td]:border-b-0" {...props} />,
  img: (props) => (
    <img
      className="mt-5 max-w-full rounded-xl border border-paper-line"
      loading="lazy"
      {...props}
    />
  ),
  input: (props) => (
    <input
      className="mr-2 h-4 w-4 rounded border-ink-300 text-brand-700"
      {...props}
      disabled
    />
  ),
};

function useTableOfContents(content) {
  const [toc, setToc] = useState([]);
  useEffect(() => {
    // rehype-slug writes the ids; read them after render so the TOC always
    // matches the anchors instead of duplicating the slug algorithm.
    const frame = window.requestAnimationFrame(() => {
      const nodes = Array.from(
        document.querySelectorAll("article.platform-docs h2[id]"),
      );
      setToc(
        nodes.map((node) => ({
          id: node.id,
          label: node.textContent?.replace(/^#+\s*/, "") || node.id,
        })),
      );
    });
    return () => window.cancelAnimationFrame(frame);
  }, [content]);
  return toc;
}

export default function AdminDocumentation() {
  const t = useT();
  const [state, setState] = useState({
    loading: true,
    error: null,
    content: "",
    updatedAt: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const articleRef = useRef(null);
  const toc = useTableOfContents(state.content);

  useEffect(() => {
    let cancelled = false;
    setState((current) => ({ ...current, loading: true, error: null }));
    fetchPlatformReadme()
      .then((data) => {
        if (cancelled) return;
        setState({
          loading: false,
          error: null,
          content: data?.content || "",
          updatedAt: data?.updatedAt || null,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setState((current) => ({
          ...current,
          loading: false,
          error,
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const updatedLabel = useMemo(() => {
    if (!state.updatedAt) return null;
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(state.updatedAt));
  }, [state.updatedAt]);

  const download = () => {
    const blob = new Blob([state.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "germany-assist-readme.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 border-b border-paper-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-700">
            {t("admin.docs.eyebrow", "Super admin")}
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-600">
            {t(
              "admin.docs.description",
              "The complete product and operations guide, rendered from the repository README.",
            )}
          </p>
          {updatedLabel && (
            <p className="mt-2 text-xs text-ink-500">
              {t("admin.docs.updated", "Updated {date}", { date: updatedLabel })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button
            variant="secondary"
            onClick={download}
            disabled={!state.content}
          >
            <Download size={16} aria-hidden="true" />
            {t("admin.docs.download", "Download Markdown")}
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            {t("admin.docs.print", "Print")}
          </Button>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-paper-line px-4 text-sm font-semibold text-ink-700 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ExternalLink size={16} aria-hidden="true" />
            {t("admin.docs.github", "Open on GitHub")}
          </a>
        </div>
      </header>

      {state.loading && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-2xl border border-paper-line bg-white px-5 py-8 text-sm text-ink-600"
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          {t("admin.docs.loading", "Loading documentation…")}
        </div>
      )}

      {!state.loading && state.error && (
        <ErrorState
          title={t("admin.docs.loadError", "Documentation could not be loaded.")}
          message={
            state.error?.response?.data?.message ||
            t(
              "admin.docs.loadErrorHint",
              "Check that the server can read readme.md, then try again.",
            )
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {!state.loading && !state.error && !state.content && (
        <Card className="p-6 text-sm text-ink-600">
          {t("admin.docs.empty", "Documentation is empty.")}
        </Card>
      )}

      {!state.loading && !state.error && state.content && (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_240px]">
          <article
            ref={articleRef}
            className="platform-docs min-w-0 rounded-2xl border border-paper-line bg-white p-5 sm:p-8 print:border-0 print:p-0"
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeSlug]}
              components={markdownComponents}
            >
              {state.content}
            </ReactMarkdown>
          </article>

          {toc.length > 0 && (
            <aside className="hidden xl:block print:hidden">
              <nav
                aria-label={t("admin.docs.toc", "On this page")}
                className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-paper-line bg-white p-4"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-500">
                  {t("admin.docs.toc", "On this page")}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block rounded px-2 py-1 text-[13px] leading-snug text-ink-600 hover:bg-paper-subtle hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
