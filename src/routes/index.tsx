import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Canvas, KIND_ICON } from "@/components/triage/Canvas";
import { CanvasTabs } from "@/components/triage/CanvasTabs";
import { ChatPanel } from "@/components/triage/ChatPanel";
import { IncidentHeader } from "@/components/triage/IncidentHeader";
import { useWorkspace } from "@/components/triage/WorkspaceContext";
import { newCard, KIND_LABEL, CARD_KINDS, type Card, type CardKind } from "@/lib/triage-data";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "INC-4821 · Triage Canvas" },
    { name: "description", content: "Switch between incident canvases for Jira, checkout tokens, PagerDuty alerts and traces, with AI agents and voice." },
    { property: "og:title", content: "Triage Canvas" },
    { property: "og:description", content: "Multiple collaborative incident canvases with AI agents and voice." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const { activeCanvas } = useWorkspace();
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <IncidentHeader />
      <CanvasTabs />
      <CanvasBoard key={activeCanvas.id} />
    </div>
  );
}

function CanvasBoard() {
  const { activeCanvas, setActiveCards, setActiveLinks, updateCard } = useWorkspace();
  const { cards, links } = activeCanvas;
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingRefs, setPendingRefs] = useState<string[]>([]);

  const add = (kind: CardKind, x: number, y: number) => {
    const card = newCard(kind, x, y);
    setActiveCards((current) => [...current, card]);
    if (selected[0]) {
      const from = selected[0];
      setActiveLinks((current) => [...current, { from, to: card.id }]);
    }
    if (kind === "compare" && selected.length >= 2) {
      setActiveCards((current) => current.map((item) => (item.id === card.id ? { ...item, leftId: selected[0], rightId: selected[1] } as Card : item)));
    }
    setSelected([card.id]);
  };

  return (
    <div className="flex min-h-0 flex-1">
      <nav aria-label="Components" className="w-52 shrink-0 space-y-1 overflow-y-auto border-r border-border bg-sidebar p-3">
        <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Components</p>
        {CARD_KINDS.map((kind) => { const Icon = KIND_ICON[kind]; return (
          <button key={kind} draggable onDragStart={(event) => event.dataTransfer.setData("text/kind", kind)} onClick={() => add(kind, 120 + Math.random() * 400, 520 + Math.random() * 120)}
            className="flex w-full cursor-grab items-center gap-2.5 rounded-md px-2 py-2 text-sm hover:bg-sidebar-accent">
            <Icon className="h-4 w-4 text-primary" /> {KIND_LABEL[kind]}
          </button>); })}
        <p className="px-2 pt-3 text-[11px] leading-relaxed text-muted-foreground">Drag onto the canvas or click to add. New items link to the selected card.</p>
      </nav>
      <main className="min-w-0 flex-1">
        <Canvas cards={cards} links={links} selected={selected} setSelected={setSelected}
          onMove={(id, x, y) => updateCard(id, { x, y })}
          onUpdate={updateCard}
          onDrop={add}
          onRemove={(id) => { setActiveCards((current) => current.filter((card) => card.id !== id)); setActiveLinks((current) => current.filter((link) => link.from !== id && link.to !== id)); setSelected(selected.filter((item) => item !== id)); }}
          onReference={() => { setPendingRefs(Array.from(new Set([...pendingRefs, ...selected]))); setSelected([]); }} />
      </main>
      <ChatPanel cards={cards} pendingRefs={pendingRefs} setPendingRefs={setPendingRefs} incident={activeCanvas.name} />
    </div>
  );
}
