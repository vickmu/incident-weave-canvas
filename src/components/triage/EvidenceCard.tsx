import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play, RotateCw } from "lucide-react";
import type { AlertCard, Card, LogsCard, MessageCard, QueryCard } from "@/lib/triage-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = { card: AlertCard | QueryCard | MessageCard | LogsCard; update: (patch: Partial<Card>) => void };

const field = "w-full rounded-md border border-border bg-background px-2 py-1 text-xs outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const clock = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function Pill({ children, danger }: { children: string; danger?: boolean }) {
  return (
    <span className={cn("rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold", danger ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success")}>
      {children}
    </span>
  );
}

function Alert({ card, update }: { card: AlertCard; update: Props["update"] }) {
  const firing = card.state === "Firing";
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Pill danger={firing}>{firing ? "FIRING" : "RECOVERED"}</Pill>
        <span className="text-xs text-muted-foreground">{card.source}</span>
        <Button size="xs" variant="outline" className="ml-auto" onClick={() => update(firing ? { state: "Recovered", stopped: clock() } : { state: "Firing", stopped: "" } as Partial<AlertCard>)}>
          {firing ? "Mark recovered" : "Reopen"}
        </Button>
      </div>
      <p className="text-sm">{card.condition}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-md border border-border p-2"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Threshold</p><p className="text-lg font-semibold">{card.threshold}</p></div>
        <div className="rounded-md border border-border p-2"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Peak</p><p className="text-lg font-semibold text-destructive">{card.peak}</p></div>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span>Started <b className="font-mono">{card.started}</b></span>
        <span>{card.stopped ? <>Stopped <b className="font-mono">{card.stopped}</b></> : <span className="text-destructive">Still firing</span>}</span>
      </div>
      <pre data-canvas-scroll className="max-h-20 overflow-auto whitespace-pre-wrap rounded-md bg-secondary p-2 font-mono text-[10px] text-muted-foreground">{card.monitor}</pre>
    </div>
  );
}

function Query({ card, update }: { card: QueryCard; update: Props["update"] }) {
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const rerun = () => {
    setRunning(true);
    timer.current = setTimeout(() => {
      setRunning(false);
      update({ lastRun: clock(), runs: card.runs + 1 } as Partial<QueryCard>);
    }, 900);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px]">{card.language}</span>
        <span className="truncate">{card.source}</span>
        <Button size="xs" className="ml-auto" onClick={rerun} disabled={running}>
          {running ? <RotateCw className="animate-spin" /> : <Play />} {running ? "Running…" : "Re-run"}
        </Button>
      </div>
      <textarea aria-label="Query" spellCheck={false} className={cn(field, "h-24 resize-y font-mono text-[11px]")} value={card.query} onChange={(e) => update({ query: e.target.value } as Partial<QueryCard>)} />
      <div data-canvas-scroll className={cn("overflow-auto rounded-md border border-border", running && "opacity-50")}>
        <table className="w-full text-xs">
          <thead className="bg-secondary text-left text-muted-foreground"><tr>{card.columns.map((c) => <th key={c} className="px-2 py-1 font-mono font-medium">{c}</th>)}</tr></thead>
          <tbody>{card.rows.map((row, i) => <tr key={i} className="border-t border-border">{row.map((v, j) => <td key={j} className="px-2 py-1 font-mono">{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="text-[10px] text-muted-foreground">Last run {card.lastRun} · {card.runs} {card.runs === 1 ? "run" : "runs"} · demo results</p>
    </div>
  );
}

function Message({ card }: { card: MessageCard }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs">
        <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">{card.origin}</span>
        <span className="truncate text-muted-foreground">{card.channel}</span>
      </div>
      <blockquote className="border-l-2 border-primary pl-3 text-sm leading-relaxed">{card.text}</blockquote>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{card.author} · {card.sent}</span>
        <a href={card.link} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline">Open <ExternalLink className="size-3" /></a>
      </div>
    </div>
  );
}

function Logs({ card, update }: { card: LogsCard; update: Props["update"] }) {
  const [showStack, setShowStack] = useState(true);
  return (
    <div className="space-y-2">
      <input aria-label="Log filter" className={cn(field, "font-mono text-[11px]")} value={card.filter} onChange={(e) => update({ filter: e.target.value } as Partial<LogsCard>)} />
      <div data-canvas-scroll className="max-h-44 space-y-1 overflow-auto rounded-md bg-secondary p-2 font-mono text-[10px]">
        {card.lines.map((line, i) => (
          <div key={i} className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2">
            <span className="text-muted-foreground">{line.t.slice(0, 8)}</span>
            <span className={cn("font-semibold", line.level === "ERROR" ? "text-destructive" : line.level === "WARN" ? "text-foreground" : "text-muted-foreground")}>{line.level}</span>
            <span><span className="text-muted-foreground">{line.svc}</span> {line.msg}</span>
          </div>
        ))}
      </div>
      <button className="text-xs font-medium text-primary hover:underline" onClick={() => setShowStack(!showStack)}>{showStack ? "Hide stack trace" : "Show stack trace"}</button>
      {showStack && <pre data-canvas-scroll className="max-h-32 overflow-auto rounded-md border border-destructive/30 bg-destructive/5 p-2 font-mono text-[10px] text-destructive">{card.stack}</pre>}
    </div>
  );
}

export function EvidenceCard({ card, update }: Props) {
  switch (card.kind) {
    case "alert": return <Alert card={card} update={update} />;
    case "query": return <Query card={card} update={update} />;
    case "message": return <Message card={card} />;
    case "logs": return <Logs card={card} update={update} />;
  }
}
