import { useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Calculator, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { slugFromHref, type NegocioDoc } from "@/data/negocio";

const TOOL_KEY = "__tool__";

// Estilos do Markdown com as cores do PontoFlow (sem plugin de tipografia).
const md = {
  h1: (p: React.ComponentProps<"h1">) => <h1 className="mt-2 mb-4 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl" {...p} />,
  h2: (p: React.ComponentProps<"h2">) => <h2 className="mt-8 mb-3 border-b border-border pb-2 font-heading text-xl font-semibold tracking-tight text-foreground" {...p} />,
  h3: (p: React.ComponentProps<"h3">) => <h3 className="mt-6 mb-2 text-base font-semibold text-foreground" {...p} />,
  p: (p: React.ComponentProps<"p">) => <p className="my-3 text-[14.5px] leading-relaxed text-foreground/90" {...p} />,
  ul: (p: React.ComponentProps<"ul">) => <ul className="my-3 list-disc space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-foreground/90 marker:text-[#b8431f]" {...p} />,
  ol: (p: React.ComponentProps<"ol">) => <ol className="my-3 list-decimal space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-foreground/90 marker:text-[#b8431f]" {...p} />,
  li: (p: React.ComponentProps<"li">) => <li className="pl-1" {...p} />,
  strong: (p: React.ComponentProps<"strong">) => <strong className="font-semibold text-foreground" {...p} />,
  blockquote: (p: React.ComponentProps<"blockquote">) => <blockquote className="my-4 rounded-r-md border-l-2 border-[#b8431f] bg-muted/60 px-4 py-2 text-sm text-muted-foreground" {...p} />,
  hr: () => <hr className="my-8 border-border" />,
  code: (p: React.ComponentProps<"code">) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-[13px] text-foreground" {...p} />,
  pre: (p: React.ComponentProps<"pre">) => <pre className="my-4 overflow-x-auto rounded-md border border-border bg-card p-4 font-mono text-[13px] leading-relaxed" {...p} />,
  table: (p: React.ComponentProps<"table">) => <div className="my-4 overflow-x-auto rounded-md border border-border"><table className="w-full border-collapse text-left text-sm" {...p} /></div>,
  thead: (p: React.ComponentProps<"thead">) => <thead className="bg-muted/70" {...p} />,
  th: (p: React.ComponentProps<"th">) => <th className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground" {...p} />,
  td: (p: React.ComponentProps<"td">) => <td className="border-b border-border px-3 py-2 align-top text-foreground/90" {...p} />,
};

export default function DocViewer({ docs, emptyLabel, tool }: { docs: NegocioDoc[]; emptyLabel: string; tool?: { title: string; content: ReactNode } }) {
  const [slug, setSlug] = useState(docs[0]?.slug ?? "");
  const showingTool = !!tool && slug === TOOL_KEY;
  const current = docs.find((doc) => doc.slug === slug) ?? docs[0];
  const groups = useMemo(() => {
    const map = new Map<string, NegocioDoc[]>();
    for (const doc of docs) {
      const list = map.get(doc.group) ?? [];
      list.push(doc);
      map.set(doc.group, list);
    }
    return [...map.entries()];
  }, [docs]);

  if (!current && !showingTool) return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;

  function openHref(href: string | undefined) {
    const target = slugFromHref(href ?? "");
    if (target && docs.some((doc) => doc.slug === target)) {
      setSlug(target);
      document.getElementById("doc-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return true;
    }
    return false;
  }

  return <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
    <aside className="lg:sticky lg:top-6 lg:self-start">
      <nav className="rounded-md border border-border bg-card p-3" aria-label="Documentos">
        {tool ? <div className="mb-3 border-b border-border pb-3">
          <p className="px-2 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Ferramentas</p>
          <button type="button" onClick={() => setSlug(TOOL_KEY)} aria-current={showingTool ? "page" : undefined} className={cn("flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] leading-snug transition-colors", showingTool ? "bg-[#b8431f]/10 font-semibold text-[#b8431f] dark:text-[#e8a48b]" : "text-foreground/80 hover:bg-muted")}>
            <Calculator className="mt-0.5 size-3.5 shrink-0 opacity-70" aria-hidden="true" /><span>{tool.title}</span>
          </button>
        </div> : null}
        {groups.map(([group, list]) => <div key={group} className="mb-3 last:mb-0">
          <p className="px-2 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{group}</p>
          <div className="space-y-0.5">
            {list.map((doc) => <button key={doc.slug} type="button" onClick={() => setSlug(doc.slug)} aria-current={doc.slug === current.slug ? "page" : undefined} className={cn("flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] leading-snug transition-colors", doc.slug === current.slug ? "bg-[#b8431f]/10 font-semibold text-[#b8431f] dark:text-[#e8a48b]" : "text-foreground/80 hover:bg-muted")}>
              <FileText className="mt-0.5 size-3.5 shrink-0 opacity-70" aria-hidden="true" /><span>{doc.title}</span>
            </button>)}
          </div>
        </div>)}
      </nav>
    </aside>
    {showingTool && tool ? <div id="doc-top" className="min-w-0">{tool.content}</div> : <article id="doc-top" className="min-w-0 rounded-md border border-border bg-card px-5 py-6 sm:px-8 sm:py-8">
      {current ? <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          ...md,
          a: ({ href, children, ...rest }) => {
            if (href && !href.startsWith("http") && !href.startsWith("#")) {
              return <button type="button" className="font-medium text-[#b8431f] underline underline-offset-2 hover:opacity-80 dark:text-[#e8a48b]"
                onClick={() => { if (!openHref(href)) window.open(href, "_blank", "noopener"); }}>{children}</button>;
            }
            return <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel={href?.startsWith("http") ? "noopener noreferrer" : undefined} className="font-medium text-[#b8431f] underline underline-offset-2 hover:opacity-80 dark:text-[#e8a48b]" {...rest}>{children}</a>;
          },
        }}
      >{current.content}</ReactMarkdown> : null}
    </article>}
  </div>;
}
