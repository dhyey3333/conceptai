"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, House, NotebookPen, Plus, Trash, X } from "lucide-react";
import { fetchStatus, refreshStatus, type ServerStatus } from "@/lib/api";
import { store } from "@/lib/store";
import { useLists } from "@/lib/useLists";
import { cn, modelLabel, timeAgo } from "@/lib/utils";
import { Logo } from "@/components/ui";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const { lessons, notes } = useLists();
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [storage, setStorage] = useState<string>("");
  useEffect(() => {
    void fetchStatus().then(setStatus);
    void store.backendName().then((n) => setStorage(n === "supabase" ? "Synced to Supabase" : "Saved in this browser"));
  }, []);
  // The Python helper takes a few seconds to start with the app: ask again until it is up.
  const pythonStarting = !!status?.python?.starting;
  useEffect(() => {
    if (!pythonStarting) return;
    const t = setTimeout(() => void refreshStatus().then(setStatus), 4000);
    return () => clearTimeout(t);
  }, [status, pythonStarting]);

  const remove = async (kind: "lesson" | "note", id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;
    if (kind === "lesson") await store.deleteLesson(id);
    else await store.deleteNote(id);
  };

  return (
    <nav className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="flex h-14 items-center gap-2.5 px-5" aria-label="ConceptAI, dashboard">
        <Logo size={20} />
        <span className="text-[16px] font-medium tracking-[-0.015em]">ConceptAI</span>
      </Link>

      <div className="px-3 pt-1">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-fg transition duration-150 hover:-translate-y-px hover:border-fg/30 active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none"
        >
          <Plus size={16} className="text-accent" /> New lesson
        </Link>
      </div>

      <div className="mt-4 space-y-0.5 px-3">
        <NavLink href="/" icon={<House size={16} />} active={path === "/"} onClick={onNavigate}>
          Dashboard
        </NavLink>
        <NavLink href="/notes" icon={<NotebookPen size={16} />} active={path.startsWith("/notes")} onClick={onNavigate}>
          Exam notes
        </NavLink>
      </div>

      <div className="mt-5 min-h-0 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        <Section title="Recent lessons" empty={lessons?.length === 0 ? "Lessons you start appear here." : null}>
          {lessons?.slice(0, 30).map((l) => (
            <ListRow
              key={l.id}
              href={`/learn/${l.id}`}
              active={path === `/learn/${l.id}`}
              title={l.title}
              meta={`${l.sample ? "Sample · " : l.subject ? `${l.subject} · ` : ""}${timeAgo(l.updatedAt)}`}
              icon={<BookOpen size={14} />}
              onDelete={() => remove("lesson", l.id, l.title)}
              onClick={onNavigate}
            />
          ))}
        </Section>
        <Section title="Saved notes" empty={notes?.length === 0 ? "Generated notes are saved here." : null}>
          {notes?.slice(0, 30).map((n) => (
            <ListRow
              key={n.id}
              href={`/notes/${n.id}`}
              active={path === `/notes/${n.id}`}
              title={n.title}
              meta={timeAgo(n.updatedAt)}
              icon={<NotebookPen size={14} />}
              onDelete={() => remove("note", n.id, n.title)}
              onClick={onNavigate}
            />
          ))}
        </Section>
      </div>

      <div className="space-y-1.5 border-t border-line px-5 py-4 text-[12px] text-muted">
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", status?.llm.configured ? "bg-ok" : status ? "bg-warn" : "bg-subtle")} />
          {status?.llm.configured ? (
            <span
              className="truncate"
              title={[
                status.llm.fast ? `Easy topics: ${modelLabel(status.llm.fast.model)}` : status.llm.model,
                status.llm.fallback ? `If it can't answer: ${status.llm.fallback}` : "",
              ]
                .filter(Boolean)
                .join("\n")}
            >
              AI: {status.llm.provider === "anthropic" ? modelLabel(status.llm.model) : `${providerName(status.llm.provider)} · ${status.llm.model}`}
              {status.llm.fast ? ` + ${modelLabel(status.llm.fast.model).replace(/^Claude /, "")}` : ""}
            </span>
          ) : status ? (
            <span>AI not configured (samples only)</span>
          ) : (
            <span>Checking AI…</span>
          )}
        </div>
        {status?.llm.problem && <div className="text-danger">{status.llm.problem}</div>}
        <div className="flex items-center gap-2" title="Exact maths checks (SymPy), real algorithm traces, running the Python code lessons show, and OCR for scanned PDFs">
          <span className={cn("h-2 w-2 rounded-full", status?.python?.up ? "bg-ok" : pythonStarting ? "animate-pulse bg-warn" : "bg-subtle")} />
          Python tools: {status?.python?.up ? "on" : pythonStarting ? "starting…" : "off"}
        </div>
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", status?.tts.configured ? "bg-ok" : "bg-subtle")} />
          Voice: {status?.tts.configured ? (status.tts.provider === "local" ? "natural (offline)" : `AI (${status.tts.provider})`) : status?.tts.downloading ? "browser (natural voice downloading)" : "browser"}
        </div>
        {status?.llm.configured && (
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", status.llm.research === "off" ? "bg-subtle" : "bg-ok")} />
            Research: {status.llm.research === "web" ? "web search" : status.llm.research === "wikipedia" ? "Wikipedia" : "off"}
          </div>
        )}
        {storage && (
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-subtle" />
            {storage}
          </div>
        )}
      </div>
    </nav>
  );
}

export function providerName(p?: string) {
  return p === "anthropic" ? "Claude" : p === "ollama" ? "Ollama" : p === "openai" ? "OpenAI-compatible" : (p ?? "");
}

function NavLink({ href, icon, active, children, onClick }: { href: string; icon: React.ReactNode; active: boolean; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition",
        active ? "bg-fg/[0.06] font-medium text-fg" : "text-muted hover:bg-fg/[0.04] hover:text-fg",
      )}
    >
      {icon}
      {children}
    </Link>
  );
}

function Section({ title, children, empty }: { title: string; children: React.ReactNode; empty: string | null }) {
  return (
    <div>
      <h2 className="mb-1 px-2.5 text-[12px] font-medium text-subtle">{title}</h2>
      <div className="space-y-px">{children}</div>
      {empty && <p className="px-2.5 py-1 text-[12px] leading-relaxed text-subtle">{empty}</p>}
    </div>
  );
}

function ListRow({
  href,
  active,
  title,
  meta,
  icon,
  onDelete,
  onClick,
}: {
  href: string;
  active: boolean;
  title: string;
  meta: string;
  icon: React.ReactNode;
  onDelete: () => void;
  onClick?: () => void;
}) {
  return (
    <div className={cn("group relative rounded-lg transition", active ? "bg-fg/[0.06]" : "hover:bg-fg/[0.04]")}>
      <Link href={href} onClick={onClick} className="flex items-start gap-2.5 px-2.5 py-2 pr-9">
        <span className={cn("mt-0.5", active ? "text-accent" : "text-subtle")}>{icon}</span>
        <span className="min-w-0">
          <span className={cn("block truncate text-[13px]", active ? "font-medium text-fg" : "text-fg/85")}>{title}</span>
          <span className="block truncate text-[12px] text-subtle">{meta}</span>
        </span>
      </Link>
      <button
        aria-label={`Delete ${title}`}
        onClick={onDelete}
        className="absolute right-1.5 top-2 grid h-7 w-7 place-items-center rounded-md text-subtle opacity-0 transition hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
      >
        <Trash size={13} />
      </button>
    </div>
  );
}

export function MobileClose({ onClick }: { onClick: () => void }) {
  return (
    <button aria-label="Close menu" onClick={onClick} className="absolute right-2 top-1.5 grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg">
      <X size={18} />
    </button>
  );
}
