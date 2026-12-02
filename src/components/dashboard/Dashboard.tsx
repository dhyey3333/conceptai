"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, TriangleAlert } from "lucide-react";
import { fetchStatus, type ServerStatus } from "@/lib/api";
import { DEPTHS, LANGUAGES, LEVELS, newId, type Depth, type Language, type Lesson, type Level } from "@/lib/lesson/types";
import { chooseTier, shouldResearch, type ResearchPref, type TierPref } from "@/lib/lesson/routing";
import { buildSampleLesson, SAMPLE_CARDS } from "@/lib/lesson/samples";
import { store } from "@/lib/store";
import { useLists } from "@/lib/useLists";
import { modelLabel, timeAgo } from "@/lib/utils";
import { Button, Segmented } from "@/components/ui";
import { renderLatex } from "@/lib/math/render";
import { SourceUpload, type Source } from "@/components/SourceUpload";

const EXAMPLES = [
  "Newton's laws of motion",
  "Ohm's law and circuits",
  "Integration by parts",
  "Photosynthesis",
  "Binary search",
  "Electromagnetic induction",
  "Supply and demand",
  "DNA replication",
  "Quadratic equations",
  "The French Revolution",
];

export function Dashboard() {
  const router = useRouter();
  const { lessons } = useLists();
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level>("senior");
  const [language, setLanguage] = useState<Language>("english");
  const [depth, setDepth] = useState<Depth>("standard");
  const [sources, setSources] = useState<Source[]>([]);
  const [tierPref, setTierPref] = useState<TierPref>("auto");
  const [researchPref, setResearchPref] = useState<ResearchPref>("auto");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    void fetchStatus().then(setStatus);
    inputRef.current?.focus();
  }, []);

  const llm = status?.llm.configured;
  const fast = status?.llm.fast;
  const researchMode = status?.llm.research ?? "off";
  const short = (m?: string) => modelLabel(m).replace(/^Claude /, "");
  // What this lesson will use, given the current choices.
  const plannedModel = chooseTier(tierPref, level) === "best" || !fast ? status?.llm.model : fast.model;
  const plannedResearch = researchMode !== "off" && shouldResearch(researchPref, level);

  // With material attached the topic box is optional: the lesson is planned from the document itself.
  const fromFile = sources[0] ? sources[0].name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() : "";

  const start = async (t = topic) => {
    const clean = t.trim() || fromFile;
    if (clean.length < 2 || busy) return;
    setBusy(true);
    const now = Date.now();
    const lesson: Lesson = {
      id: newId("l"),
      topic: clean.slice(0, 300),
      level,
      language,
      depth,
      sourceText: sources[0]?.text,
      sourceName: sources[0]?.name,
      tierPref,
      researchPref,
      status: "new",
      sections: {},
      qa: [],
      chat: [],
      ink: {},
      progress: { index: 0 },
      createdAt: now,
      updatedAt: now,
    };
    await store.saveLesson(lesson);
    router.push(`/learn/${lesson.id}?start=1`);
  };

  const openSample = async (id: string) => {
    const existing = await store.getLesson(id);
    if (!existing) {
      const l = buildSampleLesson(id);
      if (l) await store.saveLesson(l);
    }
    router.push(`/learn/${id}?start=1`);
  };

  const realLessons = lessons?.filter((l) => !l.sample) ?? [];

  return (
    <div className="mx-auto w-full max-w-[1040px] px-5 pb-20 pt-10 sm:px-10 sm:pt-14">
      <header className="max-w-[720px]">
        <h1 className="text-balance text-[32px] font-medium leading-[1.06] tracking-[-0.035em] sm:text-[44px]">
          An AI teacher for school, <span className="whitespace-nowrap">JEE-NEET</span> and college
        </h1>
        <p className="mt-4 max-w-[62ch] text-pretty text-[16px] leading-relaxed text-muted">
          Type a topic or attach your syllabus. ConceptAI explains it out loud, writes every step on a chalkboard, and stops
          whenever you ask a question. Lessons in English, Hinglish or Hindi.
        </p>
      </header>

      {status && !llm && (
        <div className="mt-6 flex max-w-[720px] items-start gap-3 rounded-xl border border-warn/30 bg-warn/[0.07] px-4 py-3 text-[13px] leading-relaxed text-fg">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" />
          <div>
            <b className="font-medium">No AI provider is set up yet.</b> The sample lessons below work right away. To teach any topic, copy{" "}
            <code className="rounded bg-fg/[0.06] px-1 font-mono text-[12px]">.env.example</code> to{" "}
            <code className="rounded bg-fg/[0.06] px-1 font-mono text-[12px]">.env.local</code>, set{" "}
            <code className="rounded bg-fg/[0.06] px-1 font-mono text-[12px]">LLM_PROVIDER</code> and{" "}
            <code className="rounded bg-fg/[0.06] px-1 font-mono text-[12px]">LLM_API_KEY</code> (or point it at a local Ollama), and restart the server.
          </div>
        </div>
      )}

      {/* The composer: one sheet with the topic on top, its settings below, the action at the bottom right. */}
      <form
        className="mt-8 rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(11_12_14/0.05),0_16px_40px_-28px_rgb(11_12_14/0.35)] transition-colors focus-within:border-fg/25"
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
      >
        <label htmlFor="topic" className="sr-only">
          Topic to learn
        </label>
        <textarea
          id="topic"
          ref={inputRef}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void start();
            }
          }}
          rows={2}
          maxLength={300}
          placeholder={fromFile ? `Teach me ${sources[0]?.name}, or type what to focus on` : "Faraday's law of electromagnetic induction"}
          className="block min-h-[88px] w-full resize-none bg-transparent px-5 pb-3 pt-5 text-[19px] leading-snug tracking-[-0.01em] text-fg placeholder:text-subtle focus:outline-none focus-visible:outline-none"
        />

        <div className="grid grid-cols-1 items-center gap-x-5 gap-y-3 border-t border-line px-5 py-4 sm:grid-cols-[72px_1fr] xl:grid-cols-[72px_auto_72px_1fr]">
          <Setting label="Level">
            <Segmented label="Level" value={level} onChange={setLevel} items={LEVELS.map((l) => ({ value: l.value, label: l.label, title: l.hint }))} />
          </Setting>
          <Setting label="Language">
            <Segmented label="Language" value={language} onChange={setLanguage} items={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))} />
          </Setting>
          <Setting label="Length">
            <Segmented
              label="Length"
              value={depth}
              onChange={setDepth}
              items={DEPTHS.filter((d) => d.value !== "full" || sources.length > 0).map((d) => ({ value: d.value, label: d.label, title: d.hint }))}
            />
          </Setting>
          {llm && researchMode !== "off" && (
            <Setting label="Research">
              <Segmented
                label="Research"
                value={researchPref}
                onChange={setResearchPref}
                items={[
                  { value: "auto", label: "Auto", title: "Look it up first for College and Advanced levels" },
                  { value: "on", label: "Always", title: researchMode === "web" ? "Search the web before teaching" : "Read Wikipedia before teaching" },
                  { value: "off", label: "Off" },
                ]}
              />
            </Setting>
          )}
          {llm && fast && (
            <Setting label="Teacher">
              <Segmented
                label="Teacher"
                value={tierPref}
                onChange={setTierPref}
                items={[
                  { value: "auto", label: "Auto", title: `${modelLabel(fast.model)} for School and JEE/NEET, ${modelLabel(status?.llm.model)} for College and Advanced` },
                  { value: "fast", label: short(fast.model), title: "Cheaper and faster" },
                  { value: "best", label: short(status?.llm.model), title: "Most capable" },
                ]}
              />
            </Setting>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-b-xl border-t border-line bg-surface-2 px-3 py-3 sm:px-4">
          <SourceUpload
            sources={sources}
            onChange={(next) => {
              // Material attached: teach all of it by default; removed: back to a normal lesson.
              if (next.length && !sources.length) setDepth("full");
              if (!next.length && depth === "full") setDepth("standard");
              setSources(next);
            }}
            label="Attach syllabus, PDF or slides"
          />
          {llm && (
            <p className="w-full min-w-0 px-1 text-[12px] leading-snug text-subtle sm:w-auto sm:flex-1 sm:px-0">
              Taught by <span className="font-mono text-[11.5px] text-muted">{modelLabel(plannedModel)}</span>
              {plannedResearch ? (researchMode === "web" ? ", researched on the web first" : ", researched on Wikipedia first") : ""}
              {tierPref === "auto" && fast ? ". Moves up to the stronger model if the topic turns out advanced." : ""}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full sm:ml-auto sm:w-auto"
            loading={busy}
            disabled={!llm || (topic.trim().length < 2 && !fromFile)}
            title={llm ? (topic.trim() || !fromFile ? "Start the lesson" : `Teach me ${sources[0]?.name}`) : "Set up an AI provider first"}
          >
            Start lesson <ArrowRight size={16} />
          </Button>
        </div>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[14px]">
        <span className="mr-2 text-subtle">Try</span>
        {EXAMPLES.map((ex, i) => (
          <span key={ex} className="inline-flex items-center">
            <button type="button" onClick={() => (llm ? void start(ex) : setTopic(ex))} className="link-draw py-1.5 text-muted transition-colors hover:text-fg">
              {ex}
            </button>
            {i < EXAMPLES.length - 1 && (
              <span aria-hidden className="px-1.5 text-subtle/60">
                ·
              </span>
            )}
          </span>
        ))}
      </div>

      {realLessons.length > 0 && (
        <section className="mt-16" aria-labelledby="continue">
          <SectionHead id="continue" title="Your lessons" />
          <ul className="overflow-hidden rounded-xl border border-line bg-surface">
            {realLessons.slice(0, 6).map((l) => (
              <li key={l.id} className="border-b border-line last:border-b-0">
                <Link href={`/learn/${l.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-2">
                  <BookOpen size={16} className="shrink-0 text-subtle group-hover:text-accent" />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{l.title}</span>
                  <span className="hidden shrink-0 text-[13px] text-subtle sm:inline">
                    {l.subject ? `${l.subject} · ` : ""}
                    {timeAgo(l.updatedAt)}
                  </span>
                  <ArrowRight size={15} className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-fg motion-reduce:transition-none" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16" aria-labelledby="samples">
        <SectionHead id="samples" title="Sample lessons" hint="These play right away, with no API key" />
        <div className="grid gap-4 sm:grid-cols-3">
          {SAMPLE_CARDS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => void openSample(s.id)}
              className="lift group flex flex-col overflow-hidden rounded-xl border border-line bg-surface text-left hover:border-fg/20"
            >
              <BoardThumb latex={s.formula} />
              <span className="flex flex-1 flex-col p-4">
                <span className="text-[12px] text-subtle">
                  {s.subject} · {s.parts} parts
                </span>
                <span className="mt-1 text-[16px] font-medium leading-snug tracking-[-0.01em]">{s.title}</span>
                <span className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{s.summary}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-medium text-accent">
                  Play lesson <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10" aria-labelledby="how">
        <h2 id="how" className="text-[20px] font-medium tracking-[-0.02em]">
          How a lesson runs
        </h2>
        <ol className="mt-6 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span className="font-mono text-[12px] text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-[15px] font-medium tracking-[-0.01em]">{step.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const STEPS = [
  { title: "You pick the topic", text: "Type it, or attach a syllabus, PDF or slides and it teaches from those." },
  { title: "It teaches on the board", text: "Each equation, graph and diagram is written as the teacher says it." },
  { title: "You interrupt", text: "Ask by voice or text: why, simpler, another example. It answers, then carries on." },
  { title: "You revise", text: "Exam notes with 2, 5, 10 and 15-mark answers, and practice questions with worked solutions." },
];

/** A small piece of the real board: the sample's key equation in chalk, rendered by the same KaTeX path. */
function BoardThumb({ latex }: { latex?: string }) {
  const html = useMemo(() => (latex ? renderLatex(latex, true) : ""), [latex]);
  const long = (latex?.length ?? 0) > 40;
  // Sized against the card's own width (container units), so a long reaction still fits a narrow card.
  return (
    <span className="zoom-in-frame on-board board-surface block h-[148px] border-b border-line [container-type:inline-size]">
      <span className="board-page grid h-full place-items-center overflow-hidden px-3">
        {html ? (
          <span className="b-math boxed !overflow-hidden" style={{ fontSize: long ? "clamp(8px, 3.7cqw, 13px)" : "clamp(18px, 8cqw, 26px)" }}>
            <span className="math-inner" style={long ? { padding: "6px 10px" } : undefined} dangerouslySetInnerHTML={{ __html: html }} />
          </span>
        ) : null}
      </span>
    </span>
  );
}

function Setting({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="text-[13px] text-muted">{label}</span>
      <div className="-mt-1.5 min-w-0 sm:mt-0">{children}</div>
    </>
  );
}

function SectionHead({ id, title, hint }: { id: string; title: string; hint?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="text-[20px] font-medium tracking-[-0.02em]">
        {title}
      </h2>
      {hint && <p className="text-[13px] text-subtle">{hint}</p>}
    </div>
  );
}
