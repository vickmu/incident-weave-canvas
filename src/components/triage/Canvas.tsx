import { useEffect, useRef, useState, type ComponentType } from "react";
import { PagerDutyLogo } from "./BrandLogos";
import {
  Siren,
  Database,
  MessageSquareQuote,
  ScrollText,
  Github,
  GitCompare,
  LineChart,
  Link2,
  Ticket,
  CreditCard,
  Table2,
  X,
  Minus,
  Plus,
  MessageSquarePlus,
  Maximize2,
  FileText,
  ChevronDown,
  ChevronUp,
  LayoutDashboard,
  Scan,
  ListTodo,
  Pin,
  BookOpen,
} from "lucide-react";
import { Link as RouterLink } from "@tanstack/react-router";
import type { Card, CardKind, Link } from "@/lib/triage-data";
import { KIND_LABEL } from "@/lib/triage-data";
import { CardBody } from "./CardBody";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { arrangeBoard, boardBounds } from "@/lib/canvas-layout";

export const KIND_ICON: Record<CardKind, ComponentType<{ className?: string }>> = {
  jira: Ticket,
  token: CreditCard,
  corr: Link2,
  pagerduty: PagerDutyLogo,
  graph: LineChart,
  fpti: Table2,
  code: Github,
  compare: GitCompare,
  note: FileText,
  actions: ListTodo,
  hypothesis: Pin,
  runbook: BookOpen,
  alert: Siren,
  query: Database,
  message: MessageSquareQuote,
  logs: ScrollText,
};
const CARD_W = 320;
const CODE_CARD_W = 600;
const widthOf = (kind: CardKind) => (kind === "code" ? CODE_CARD_W : CARD_W);

interface Props {
  cards: Card[];
  links: Link[];
  selected: string[];
  setSelected: (ids: string[]) => void;
  onMove: (id: string, x: number, y: number) => void;
  onUpdate: (id: string, patch: Partial<Card>) => void;
  onDrop: (kind: CardKind, x: number, y: number) => void;
  onRemove: (id: string) => void;
  onReference: () => void;
  onArrange: (cards: Card[]) => void;
  onCreateTasks: () => void;
  loadingTokens?: string[];
}

export function Canvas({
  cards,
  links,
  selected,
  setSelected,
  onMove,
  onUpdate,
  onDrop,
  onRemove,
  onReference,
  onArrange,
  onCreateTasks,
  loadingTokens = [],
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 12, y: 16, z: 0.8 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const drag = useRef<{
    type: "pan" | "card";
    id?: string;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
  } | null>(null);
  const [tokensExpanded, setTokensExpanded] = useState(false);
  const tokens = cards.filter((c) => c.kind === "token");
  const [heights, setHeights] = useState<Record<string, number>>({});
  const fitRef = useRef<() => void>(() => {});

  const measuredHeights = () => {
    const measured = { ...heights };
    ref.current?.querySelectorAll<HTMLElement>("[data-card-id]").forEach((element) => {
      const id = element.dataset["cardId"];
      if (id) measured[id] = element.offsetHeight;
    });
    const tokenGroup = ref.current?.querySelector<HTMLElement>("[data-token-group]");
    if (tokenGroup) measured["token-group"] = tokenGroup.offsetHeight;
    return measured;
  };
  const fitCards = (items = cards) => {
    const element = ref.current;
    if (!element) return;
    const bounds = boardBounds(items, measuredHeights());
    const z = Math.min(
      0.9,
      Math.max(
        0.2,
        Math.min(
          (element.clientWidth - 48) / bounds.width,
          (element.clientHeight - 136) / bounds.height,
        ),
      ),
    );
    setView({
      z,
      x: (element.clientWidth - bounds.width * z) / 2 - bounds.x * z,
      y: 56 - bounds.y * z,
    });
  };
  fitRef.current = () => fitCards();
  useEffect(() => {
    const frame = requestAnimationFrame(() => fitRef.current());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.target instanceof Element && e.target.closest("textarea, [data-canvas-scroll]")) return;
      e.preventDefault();
      const v = viewRef.current;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const z = Math.min(2, Math.max(0.2, v.z * Math.exp(-dy * 0.0015)));
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left,
        py = e.clientY - r.top;
      const k = z / v.z;
      setView({ z, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = (f: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = r.width / 2,
      py = r.height / 2;
    setView((v) => {
      const z = Math.min(2, Math.max(0.2, v.z * f));
      const k = z / v.z;
      return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  };

  const toWorld = (cx: number, cy: number) => {
    const el = ref.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.type === "pan")
      setView((v) => ({ ...v, x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy }));
    else if (d.id)
      onMove(d.id, d.ox + (e.clientX - d.sx) / view.z, d.oy + (e.clientY - d.sy) / view.z);
  };

  const center = (id: string) => {
    const c = cards.find((x) => x.id === id);
    return c ? { x: c.x + widthOf(c.kind) / 2, y: c.y + (heights[id] ?? 140) / 2 } : null;
  };

  return (
    <div
      ref={ref}
      data-testid="canvas"
      className="canvas-grid relative h-full w-full touch-none overflow-clip bg-background select-none"
      style={{
        backgroundSize: `${22 * view.z}px ${22 * view.z}px`,
        backgroundPosition: `${view.x}px ${view.y}px`,
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset["layer"]) {
          setSelected([]);
          drag.current = { type: "pan", sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => {
        drag.current = null;
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        const k = e.dataTransfer.getData("text/kind") as CardKind;
        if (k) {
          const p = toWorld(e.clientX, e.clientY);
          onDrop(k, p.x - widthOf(k) / 2, p.y - 40);
        }
      }}
    >
      <div
        data-layer="1"
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}
      >
        <svg
          className="pointer-events-none absolute left-0 top-0 overflow-visible"
          width={1}
          height={1}
        >
          {links.map((l) => {
            const a = center(l.from),
              b = center(l.to);
            if (!a || !b) return null;
            const mx = (a.x + b.x) / 2;
            return (
              <path
                key={l.from + l.to}
                d={`M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`}
                fill="none"
                className="stroke-primary/40"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            );
          })}
        </svg>
        {(tokens.length > 0 || loadingTokens.length > 0) && (
          <div
            data-token-group
            className="absolute w-[340px] rounded-2xl border border-dashed border-border p-3"
            style={{ left: tokens[0]?.x ?? 40, top: tokens[0]?.y ?? 45 }}
          >
            <div
              className="mb-3 flex items-center justify-between text-xs font-semibold text-muted-foreground"
              onPointerDown={(e) => {
                e.stopPropagation();
                const c = tokens[0];
                if (!c) return;
                drag.current = {
                  type: "card",
                  id: c.id,
                  sx: e.clientX,
                  sy: e.clientY,
                  ox: c.x,
                  oy: c.y,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={onPointerMove}
              onPointerUp={() => {
                drag.current = null;
              }}
            >
              Checkout tokens · {tokens.length + loadingTokens.length}
              <Button
                variant="ghost"
                size="icon"
                aria-label={tokensExpanded ? "Collapse tokens" : "Expand tokens"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setTokensExpanded(!tokensExpanded)}
              >
                {tokensExpanded ? <ChevronUp /> : <ChevronDown />}
              </Button>
            </div>
            <div className="space-y-2">
              {tokens.map((c) => (
                <div
                  key={c.id}
                  data-testid="card-token"
                  className={cn(
                    "rounded-xl border bg-card p-3",
                    selected.includes(c.id) ? "border-info ring-2 ring-info/20" : "border-border",
                  )}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelected(e.shiftKey ? [...new Set([...selected, c.id])] : [c.id]);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{c.token}</span>
                    <span
                      className={cn(
                        "text-[10px]",
                        c.events.some((e) => !e.ok) ? "text-destructive" : "text-success",
                      )}
                    >
                      {c.events.some((e) => !e.ok) ? "Capture failed" : "Completed"}
                    </span>
                    <RouterLink
                      to="/views/$kind"
                      params={{ kind: "token" }}
                      search={{ card: c.id }}
                      title="Open token"
                      aria-label={`Open ${c.token}`}
                    >
                      <Maximize2 className="h-3 w-3 text-muted-foreground" />
                    </RouterLink>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5"
                      aria-label={`Remove ${c.token}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(c.id);
                      }}
                    >
                      <X />
                    </Button>
                  </div>
                  {tokensExpanded && (
                    <div className="mt-3 border-t border-border pt-3">
                      <CardBody card={c} all={cards} update={(p) => onUpdate(c.id, p)} />
                    </div>
                  )}
                </div>
              ))}
              {loadingTokens.map((token) => (
                <div key={token} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">Fetching… {token}</p>
                  <div className="mt-3 h-2 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-2 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          </div>
        )}
        {cards
          .filter((c) => c.kind !== "token")
          .map((c) => {
            const Icon = KIND_ICON[c.kind];
            const isSel = selected.includes(c.id);
            return (
              <div
                key={c.id}
                data-testid={`card-${c.kind}`}
                data-card-id={c.id}
                ref={(el) => {
                  if (el && heights[c.id] !== el.offsetHeight)
                    setHeights((h) => ({ ...h, [c.id]: el.offsetHeight }));
                }}
                className={cn(
                  "absolute canvas-card absolute rounded-2xl border bg-card text-sm transition-shadow",
                  isSel ? "border-info ring-2 ring-info/30" : "border-border",
                )}
                style={{ left: c.x, top: c.y, width: widthOf(c.kind) }}
              >
                <div
                  className="flex cursor-grab items-center gap-2 rounded-t-lg border-b border-border bg-card px-4 py-3 active:cursor-grabbing"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelected(
                      e.shiftKey || e.metaKey
                        ? isSel
                          ? selected.filter((s) => s !== c.id)
                          : [...selected, c.id]
                        : isSel
                          ? selected
                          : [c.id],
                    );
                    drag.current = {
                      type: "card",
                      id: c.id,
                      sx: e.clientX,
                      sy: e.clientY,
                      ox: c.x,
                      oy: c.y,
                    };
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={onPointerMove}
                  onPointerUp={() => {
                    drag.current = null;
                  }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {KIND_LABEL[c.kind]}
                    {c.kind === "pagerduty" ? ` · ${c.time}` : ""}
                  </span>
                  <RouterLink
                    to="/views/$kind"
                    params={{ kind: c.kind }}
                    search={{ card: c.id }}
                    aria-label={`Open ${KIND_LABEL[c.kind]} in full view`}
                    title="Open full view"
                    onPointerDown={(e) => e.stopPropagation()}
                    className="ml-auto text-muted-foreground hover:text-primary"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </RouterLink>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${KIND_LABEL[c.kind]}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onRemove(c.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div
                  className="p-4"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (!isSel) setSelected(e.shiftKey ? [...selected, c.id] : [c.id]);
                  }}
                >
                  <CardBody card={c} all={cards} update={(p) => onUpdate(c.id, p)} />
                </div>
              </div>
            );
          })}
      </div>
      <div className="absolute left-4 top-4 flex gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          disabled={!cards.length}
          title="Arrange cards by investigation group"
          aria-label="Organize canvas"
          onClick={() => {
            const arranged = arrangeBoard(cards, measuredHeights());
            onArrange(arranged);
            fitCards(arranged);
          }}
        >
          <LayoutDashboard className="h-4 w-4" />
          Arrange
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          title="Fit all cards"
          aria-label="Fit all cards"
          onClick={() => fitCards()}
        >
          <Scan className="h-4 w-4" />
        </Button>
      </div>
      {cards.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">
          Drag a component from the left to start triaging.
        </div>
      )}
      {selected.length > 0 && (
        <div className="absolute bottom-24 left-1/2 flex max-w-[95%] -translate-x-1/2 flex-wrap justify-center gap-2">
          <Button
            onClick={onCreateTasks}
            variant="outline"
            className="rounded-full bg-card"
            title="Turn selected findings into tasks"
          >
            <ListTodo />
            Create tasks
          </Button>
          <Button
            onClick={onReference}
            className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xl"
          >
            <MessageSquarePlus className="h-4 w-4" /> {selected.length} selected · Reference in chat
          </Button>
        </div>
      )}
      <div
        className="dock absolute bottom-4 left-1/2 flex max-w-[95%] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-card p-2"
        aria-label="Components"
      >
        {(
          [
            "pagerduty",
            "jira",
            "token",
            "corr",
            "graph",
            "fpti",
            "code",
            "compare",
            "note",
            "actions",
            "hypothesis",
            "runbook",
            "alert",
            "query",
            "message",
            "logs",
          ] as CardKind[]
        ).map((kind) => {
          const Icon = KIND_ICON[kind];
          const label = {
            pagerduty: "Alert",
            jira: "Ticket",
            token: "Token",
            corr: "Trace",
            graph: "Graph",
            fpti: "Data",
            code: "Code",
            compare: "Compare",
            note: "Note",
            actions: "Actions",
            hypothesis: "Hypothesis",
            runbook: "Runbook",
            alert: "Monitor",
            query: "Query",
            message: "Message",
            logs: "Logs",
          }[kind];
          return (
            <Button
              key={kind}
              variant="ghost"
              size="icon"
              title={label}
              aria-label={`Add ${KIND_LABEL[kind]}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/kind", kind)}
              onClick={() => {
                const el = ref.current;
                if (!el) return;
                const r = el.getBoundingClientRect();
                const p = toWorld(r.left + r.width / 2, r.top + r.height / 2);
                onDrop(kind, p.x - widthOf(kind) / 2, p.y - 60);
              }}
              className="shrink-0 rounded-full"
            >
              <Icon />
            </Button>
          );
        })}
        <span className="mx-1 h-6 border-l border-border" />
        <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)}>
          <Minus />
        </Button>
        <span className="w-10 shrink-0 text-center text-xs">{Math.round(view.z * 100)}%</span>
        <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => zoomBy(1.2)}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}
