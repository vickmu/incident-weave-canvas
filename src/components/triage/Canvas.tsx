import { useEffect, useRef, useState } from "react";
import { Bell, Github, GitCompare, LineChart, Link2, Ticket, CreditCard, Table2, X, Minus, Plus, MessageSquarePlus, Maximize2, FileText } from "lucide-react";
import { Link as RouterLink } from "@tanstack/react-router";
import type { Card, CardKind, Link } from "@/lib/triage-data";
import { KIND_LABEL } from "@/lib/triage-data";
import { CardBody } from "./CardBody";
import { cn } from "@/lib/utils";

export const KIND_ICON: Record<CardKind, typeof Bell> = { jira: Ticket, token: CreditCard, corr: Link2, pagerduty: Bell, graph: LineChart, fpti: Table2, code: Github, compare: GitCompare, note: FileText };
const CARD_W = 270;
const CODE_CARD_W = 600;
const widthOf = (kind: CardKind) => (kind === "code" ? CODE_CARD_W : CARD_W);

interface Props {
  cards: Card[]; links: Link[]; selected: string[];
  setSelected: (ids: string[]) => void;
  onMove: (id: string, x: number, y: number) => void;
  onUpdate: (id: string, patch: Partial<Card>) => void;
  onDrop: (kind: CardKind, x: number, y: number) => void;
  onRemove: (id: string) => void;
  onReference: () => void;
}

export function Canvas({ cards, links, selected, setSelected, onMove, onUpdate, onDrop, onRemove, onReference }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 12, y: 16, z: 0.72 });
  const viewRef = useRef(view); viewRef.current = view;
  const drag = useRef<{ type: "pan" | "card"; id?: string; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const z = Math.min(2, Math.max(0.35, v.z * Math.exp(-dy * 0.0015)));
      const r = el.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; const k = z / v.z;
      setView({ z, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = (f: number) => { const el = ref.current; if (!el) return; const r = el.getBoundingClientRect(); const px = r.width / 2, py = r.height / 2;
    setView((v) => { const z = Math.min(2, Math.max(0.35, v.z * f)); const k = z / v.z; return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k }; }); };

  const toWorld = (cx: number, cy: number) => { const r = ref.current!.getBoundingClientRect(); return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }; };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    if (d.type === "pan") setView((v) => ({ ...v, x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy }));
    else if (d.id) onMove(d.id, d.ox + (e.clientX - d.sx) / view.z, d.oy + (e.clientY - d.sy) / view.z);
  };

  const center = (id: string) => { const c = cards.find((x) => x.id === id); return c ? { x: c.x + widthOf(c.kind) / 2, y: c.y + (heights[id] ?? 140) / 2 } : null; };

  return (
    <div ref={ref} data-testid="canvas" className="canvas-grid relative h-full w-full touch-none overflow-clip bg-background select-none"
      style={{ backgroundSize: `${22 * view.z}px ${22 * view.z}px`, backgroundPosition: `${view.x}px ${view.y}px` }}
      onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).dataset["layer"]) { setSelected([]); drag.current = { type: "pan", sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } }}
      onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { const k = e.dataTransfer.getData("text/kind") as CardKind; if (k) { const p = toWorld(e.clientX, e.clientY); onDrop(k, p.x - widthOf(k) / 2, p.y - 40); } }}>
      <div data-layer="1" className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={1} height={1}>
          {links.map((l) => { const a = center(l.from), b = center(l.to); if (!a || !b) return null; const mx = (a.x + b.x) / 2;
            return <path key={l.from + l.to} d={`M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`} fill="none" className="stroke-primary/40" strokeWidth={1.5} strokeDasharray="5 4" />; })}
        </svg>
        {cards.map((c) => {
          const Icon = KIND_ICON[c.kind]; const isSel = selected.includes(c.id);
          return (
            <div key={c.id} data-testid={`card-${c.kind}`} ref={(el) => { if (el && heights[c.id] !== el.offsetHeight) setHeights((h) => ({ ...h, [c.id]: el.offsetHeight })); }}
              className={cn("absolute rounded-lg border bg-card text-sm shadow-lg shadow-black/30 transition-shadow", isSel ? "border-primary ring-2 ring-primary/40" : "border-border")}
              style={{ left: c.x, top: c.y, width: widthOf(c.kind) }}>
              <div className="flex cursor-grab items-center gap-2 rounded-t-lg border-b border-border bg-secondary/60 px-3 py-1.5 active:cursor-grabbing"
                onPointerDown={(e) => { e.stopPropagation(); setSelected(e.shiftKey || e.metaKey ? (isSel ? selected.filter((s) => s !== c.id) : [...selected, c.id]) : isSel ? selected : [c.id]);
                  drag.current = { type: "card", id: c.id, sx: e.clientX, sy: e.clientY, ox: c.x, oy: c.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
                onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }}>
                <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{KIND_LABEL[c.kind]}{c.kind === "pagerduty" ? ` · ${c.time}` : ""}</span>
                <RouterLink to="/views/$kind" params={{ kind: c.kind }} search={{ card: c.id }} aria-label={`Open ${KIND_LABEL[c.kind]} in full view`} title="Open full view"
                  onPointerDown={(e) => e.stopPropagation()} className="ml-auto text-muted-foreground hover:text-primary"><Maximize2 className="h-3.5 w-3.5" /></RouterLink>
                <button aria-label={`Remove ${KIND_LABEL[c.kind]}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onRemove(c.id)} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
              </div>
              <div className="p-3" onPointerDown={(e) => { e.stopPropagation(); if (!isSel) setSelected(e.shiftKey ? [...selected, c.id] : [c.id]); }}>
                <CardBody card={c} all={cards} update={(p) => onUpdate(c.id, p)} />
              </div>
            </div>
          );
        })}
      </div>
      {cards.length === 0 && <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Drag a component from the left to start triaging.</div>}
      {selected.length > 0 && (
        <button onClick={onReference} className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xl">
          <MessageSquarePlus className="h-4 w-4" /> {selected.length} selected · Reference in chat
        </button>
      )}
      <div className="absolute bottom-5 right-5 flex items-center gap-1 rounded-md border border-border bg-card p-1 text-xs">
        <button aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)} className="p-1 hover:text-primary"><Minus className="h-3.5 w-3.5" /></button>
        <span className="w-10 text-center font-mono">{Math.round(view.z * 100)}%</span>
        <button aria-label="Zoom in" onClick={() => zoomBy(1.2)} className="p-1 hover:text-primary"><Plus className="h-3.5 w-3.5" /></button>
      </div>
      <p className="pointer-events-none absolute bottom-5 left-5 text-[11px] text-muted-foreground">Shift-click to multi-select · drag background to pan · scroll to zoom</p>
    </div>
  );
}
