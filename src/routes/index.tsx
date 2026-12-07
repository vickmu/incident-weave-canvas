import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { Canvas, KIND_ICON } from "@/components/triage/Canvas";
import { ChatPanel } from "@/components/triage/ChatPanel";
import { initialCards, initialLinks, newCard, KIND_LABEL, type Card, type CardKind, type Link } from "@/lib/triage-data";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "INC-4821 · Triage Canvas" },
    { name: "description", content: "Collaborative triage canvas for Jira, checkout tokens, PagerDuty alerts and traces, with AI agents and voice." },
    { property: "og:title", content: "Triage Canvas" },
    { property: "og:description", content: "Collaborative incident triage canvas with AI agents and voice." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const KINDS: CardKind[] = ["jira", "token", "corr", "pagerduty", "graph", "fpti", "code", "compare"];
const PEOPLE = [{ i: "MO", c: "bg-primary text-primary-foreground" }, { i: "SL", c: "bg-info text-primary-foreground" }, { i: "JR", c: "bg-success text-primary-foreground" }];

function Index() {
  const [cards, setCards] = useState<Card[]>(initialCards);
  const [links, setLinks] = useState<Link[]>(initialLinks);
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingRefs, setPendingRefs] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const add = (kind: CardKind, x: number, y: number) => {
    const c = newCard(kind, x, y);
    setCards((cs) => [...cs, c]);
    if (selected[0]) { const from = selected[0]; setLinks((l) => [...l, { from, to: c.id }]); }
    if (kind === "compare" && selected.length >= 2) setCards((cs) => cs.map((x) => (x.id === c.id ? { ...x, leftId: selected[0], rightId: selected[1] } as Card : x)));
    setSelected([c.id]);
  };

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border px-4">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-destructive" aria-hidden />
        <h1 className="truncate text-base font-semibold"><span className="font-mono text-primary">INC-4821</span> Checkout failures EU</h1>
        <span className="rounded bg-destructive/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-destructive">SEV-1</span>
        <div className="ml-auto flex -space-x-2">
          {PEOPLE.map((p) => <span key={p.i} className={`grid h-8 w-8 place-items-center rounded-full border-2 border-background text-xs font-bold ${p.c}`}>{p.i}</span>)}
        </div>
        <button onClick={() => { void navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? "Link copied" : "Share"}
        </button>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Components" className="w-52 shrink-0 space-y-1 border-r border-border bg-sidebar p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Components</p>
          {KINDS.map((k) => { const Icon = KIND_ICON[k]; return (
            <button key={k} draggable onDragStart={(e) => e.dataTransfer.setData("text/kind", k)} onClick={() => add(k, 120 + Math.random() * 400, 520 + Math.random() * 120)}
              className="flex w-full cursor-grab items-center gap-2.5 rounded-md px-2 py-2 text-sm hover:bg-sidebar-accent">
              <Icon className="h-4 w-4 text-primary" /> {KIND_LABEL[k]}
            </button>); })}
          <p className="px-2 pt-3 text-[11px] leading-relaxed text-muted-foreground">Drag onto the canvas or click to add. New items link to the selected card.</p>
        </nav>
        <main className="min-w-0 flex-1">
          <Canvas cards={cards} links={links} selected={selected} setSelected={setSelected}
            onMove={(id, x, y) => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, x, y } : c)))}
            onUpdate={(id, p) => setCards((cs) => cs.map((c) => (c.id === id ? ({ ...c, ...p } as Card) : c)))}
            onDrop={add}
            onRemove={(id) => { setCards((cs) => cs.filter((c) => c.id !== id)); setLinks((l) => l.filter((x) => x.from !== id && x.to !== id)); setSelected(selected.filter((s) => s !== id)); }}
            onReference={() => { setPendingRefs(Array.from(new Set([...pendingRefs, ...selected]))); setSelected([]); }} />
        </main>
        <ChatPanel cards={cards} pendingRefs={pendingRefs} setPendingRefs={setPendingRefs} />
      </div>
    </div>
  );
}
