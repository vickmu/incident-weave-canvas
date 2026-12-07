import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { AlertTriangle, BarChart3, Check, CheckCircle2, Copy, ExternalLink, Eye, FileText, GitBranch, Github, GitPullRequest, Pencil, RefreshCw, XCircle } from "lucide-react";
import type { Card, ChartType, GraphCard, JiraCard } from "@/lib/triage-data";
import { githubFileUrl, githubPullUrl, KIND_LABEL, refLabel } from "@/lib/triage-data";
import { cn } from "@/lib/utils";
import { KIND_ICON } from "./Canvas";
import { CardBody, Sparkline } from "./CardBody";

const JIRA_FLOW: JiraCard["status"][] = ["To Do", "In Progress", "In Review", "Done"];

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { void navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground">
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : label}
    </button>
  );
}

function Metric({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return <div className="rounded-lg border border-border bg-background/50 p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p><p className={cn("mt-1 font-mono text-xl font-semibold", danger ? "text-destructive" : "text-foreground")}>{value}</p></div>;
}

function TraceWaterfall({ card }: { card: Extract<Card, { kind: "corr" }> }) {
  const total = Math.max(...card.spans.map((span) => span.start + span.dur));
  return (
    <div className="rounded-lg border border-border bg-background/40 p-5">
      <div className="mb-5 flex items-center justify-between text-xs text-muted-foreground"><span>Service</span><span>0 ms</span><span>{total} ms</span></div>
      <div className="space-y-4">
        {card.spans.map((span) => (
          <div key={span.svc} className="grid grid-cols-[130px_1fr_90px] items-center gap-4">
            <div><p className="font-mono text-sm">{span.svc}</p><p className="text-[11px] text-muted-foreground">starts at {span.start} ms</p></div>
            <div className="relative h-7 rounded bg-muted/70">
              <div className={cn("absolute flex h-7 items-center rounded px-2 font-mono text-[10px]", span.err ? "bg-destructive/80 text-destructive-foreground" : "bg-info/70 text-primary-foreground")}
                style={{ left: `${(span.start / total) * 100}%`, width: `${Math.max(4, (span.dur / total) * 100)}%` }}>{span.dur} ms</div>
            </div>
            <span className={cn("text-right text-xs", span.err ? "text-destructive" : "text-muted-foreground")}>{span.err ? "Failed" : "OK"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RecordDetail({ card, cards, onUpdate }: { card: Card; cards: Card[]; onUpdate: (id: string, patch: Partial<Card>) => void }) {
  const Icon = KIND_ICON[card.kind];
  const update = (patch: Partial<Card>) => onUpdate(card.id, patch);

  return (
    <div className={cn("mx-auto w-full", card.kind === "code" ? "max-w-none p-4 lg:p-6" : "max-w-5xl p-6 lg:p-8")}>
      <div className="mb-6 flex items-start gap-4 border-b border-border pb-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{KIND_LABEL[card.kind]}</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">{card.title}</h2>
          {refLabel(card) !== card.title && <p className="mt-1 font-mono text-sm text-muted-foreground">{refLabel(card)}</p>}
        </div>
      </div>

      {card.kind === "jira" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Metric label="Ticket" value={card.key} />
            <Metric label="Priority" value={card.priority} danger={card.priority === "Highest"} />
            <Metric label="Assignee" value={card.assignee} />
          </div>
          <section className="rounded-lg border border-border bg-background/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Workflow status</p><p className="mt-1 text-sm">Move the ticket as triage progresses.</p></div>
              <select aria-label="Jira status" value={card.status} onChange={(event) => update({ status: event.target.value as JiraCard["status"] })} className="rounded-md border border-info/40 bg-info/10 px-3 py-2 text-sm font-medium text-info">
                {JIRA_FLOW.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            <div className="mt-5 grid grid-cols-4 gap-2">{JIRA_FLOW.map((status, index) => <div key={status} className={cn("rounded px-2 py-2 text-center text-xs", index <= JIRA_FLOW.indexOf(card.status) ? "bg-info/20 text-info" : "bg-muted text-muted-foreground")}>{status}</div>)}</div>
          </section>
          <section><h3 className="mb-2 text-sm font-semibold">Summary</h3><p className="rounded-lg border border-border bg-background/40 p-5 leading-relaxed text-muted-foreground">{card.summary}</p></section>
        </div>
      )}

      {card.kind === "token" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3"><Metric label="Amount" value={card.amount} /><Metric label="Merchant" value={card.merchant} /><Metric label="Failed steps" value={String(card.events.filter((event) => !event.ok).length)} danger /></div>
          <section className="rounded-lg border border-border bg-background/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">Checkout token</p><p className="mt-1 font-mono text-lg">{card.token}</p></div><CopyButton value={card.token} label="Copy token" /></div>
          </section>
          <section><h3 className="mb-3 text-sm font-semibold">Payment timeline</h3><ol className="space-y-0">{card.events.map((event, index) => (
            <li key={event.t} className="relative flex gap-4 pb-6 last:pb-0">
              {index < card.events.length - 1 && <span className="absolute bottom-0 left-[11px] top-6 w-px bg-border" />}
              {event.ok ? <CheckCircle2 className="relative z-10 h-6 w-6 shrink-0 bg-card text-success" /> : <XCircle className="relative z-10 h-6 w-6 shrink-0 bg-card text-destructive" />}
              <div className="flex flex-1 flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/40 px-4 py-3"><div><p className="font-medium">{event.step}</p><p className={cn("mt-0.5 text-xs", event.ok ? "text-success" : "text-destructive")}>{event.ok ? "Completed" : "Failed"}</p></div><time className="font-mono text-xs text-muted-foreground">{event.t}</time></div>
            </li>
          ))}</ol></section>
        </div>
      )}

      {card.kind === "corr" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3"><Metric label="Correlation ID" value={card.corrId} /><Metric label="Total duration" value={`${Math.max(...card.spans.map((span) => span.start + span.dur))} ms`} danger /><Metric label="Services" value={String(card.spans.length)} /></div>
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Request waterfall</h3><CopyButton value={card.corrId} label="Copy ID" /></div>
          <TraceWaterfall card={card} />
          {card.spans.some((span) => span.err) && <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"><AlertTriangle className="h-4 w-4" /> {card.spans.find((span) => span.err)?.svc} is the failing span in this request.</p>}
        </div>
      )}

      {card.kind === "pagerduty" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3"><Metric label="Severity" value={card.severity} danger={!card.resolved} /><Metric label="Service" value={card.service} /><Metric label="Triggered at" value={card.time} /></div>
          <section className={cn("rounded-lg border p-6", card.resolved ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/10")}>
            <p className={cn("font-mono text-sm font-semibold", card.resolved ? "text-success" : "text-destructive")}>{card.resolved ? "RESOLVED" : card.acked ? "ACKNOWLEDGED" : "TRIGGERED"}</p>
            <p className="mt-2 text-xl font-semibold">{card.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">Alert actions update the same card on the active incident canvas.</p>
            <div className="mt-5 flex gap-2">
              {!card.acked && <button onClick={() => update({ acked: true })} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Acknowledge alert</button>}
              {card.acked && !card.resolved && <button onClick={() => update({ resolved: true })} className="rounded-md border border-success px-4 py-2 text-sm font-semibold text-success">Resolve incident</button>}
              {card.resolved && <span className="inline-flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" /> No further action needed</span>}
            </div>
          </section>
        </div>
      )}

      {card.kind === "graph" && <GraphDetail key={card.id} card={card} onUpdate={update} />}

      {card.kind === "fpti" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3"><Metric label="Pages tracked" value={String(card.rows.length)} /><Metric label="Total views" value={card.rows.reduce((sum, row) => sum + row.views, 0).toLocaleString()} /><Metric label="Largest conversion drop" value={`${Math.min(...card.rows.map((row) => row.conv - row.prev)).toFixed(1)} pts`} danger /></div>
          <section className="overflow-hidden rounded-lg border border-border"><table className="w-full text-sm"><thead className="bg-secondary text-left text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Checkout page</th><th className="px-5 py-3 font-medium">Views</th><th className="px-5 py-3 font-medium">Conversion</th><th className="px-5 py-3 text-right font-medium">Change</th></tr></thead><tbody>{card.rows.map((row) => { const delta = row.conv - row.prev; return <tr key={row.page} className="border-t border-border bg-background/30"><td className="px-5 py-4 font-mono text-xs">{row.page}</td><td className="px-5 py-4 font-mono">{row.views.toLocaleString()}</td><td className="px-5 py-4 font-mono">{row.conv}% <span className="text-xs text-muted-foreground">from {row.prev}%</span></td><td className={cn("px-5 py-4 text-right font-mono font-semibold", delta < -2 ? "text-destructive" : "text-success")}>{delta > 0 ? "+" : ""}{delta.toFixed(1)} pts</td></tr>; })}</tbody></table></section>
        </div>
      )}

      {card.kind === "code" && <CodeReference card={card} onUpdate={update} />}

      {card.kind === "note" && <NoteDetail card={card} onUpdate={update} />}

      {card.kind === "compare" && (
        <Comparison card={card} cards={cards} onUpdate={onUpdate} />
      )}
    </div>
  );
}

function GraphDetail({ card, onUpdate }: { card: GraphCard; onUpdate: (patch: Partial<Card>) => void }) {
  const [data, setData] = useState(card.series.join(", "));
  const chartTypes: { value: ChartType; label: string }[] = [{ value: "area", label: "Area" }, { value: "line", label: "Line" }, { value: "bar", label: "Bars" }, { value: "dotted", label: "Dotted" }];

  const applyData = () => {
    const series = data.split(",").map((value) => Number(value.trim())).filter((value) => Number.isFinite(value));
    if (series.length >= 2) onUpdate({ series });
  };

  const regenerate = () => {
    let value = Math.max(1, card.threshold * 0.35);
    const series = Array.from({ length: 16 }, (_, index) => {
      const spike = index > 8 ? card.threshold * (0.7 + Math.random() * 1.2) : 0;
      value = Math.max(0, value * 0.75 + Math.random() * card.threshold * 0.3 + spike * 0.35);
      return Math.round(value * 100) / 100;
    });
    setData(series.join(", "));
    onUpdate({ series });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3"><Metric label="Latest" value={`${card.series[card.series.length - 1] ?? 0}${card.unit}`} danger /><Metric label="Peak" value={`${Math.max(...card.series)}${card.unit}`} danger /><Metric label="Threshold" value={`${card.threshold}${card.unit}`} /></div>
      <section className="rounded-lg border border-border bg-background/40 p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{card.metric}</h3><p className="text-xs text-muted-foreground">Recent measurements against alert threshold</p></div><div className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /><span className="font-mono text-xs text-destructive">Threshold {card.threshold}{card.unit}</span></div></div>
        <Sparkline series={card.series} threshold={card.threshold} variant={card.chartType} w={760} h={280} />
      </section>
      <section className="rounded-lg border border-border bg-background/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold">Dynamic chart</h3><p className="mt-1 text-xs text-muted-foreground">Change the display or edit the comma-separated data points.</p></div><button onClick={regenerate} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-medium hover:border-primary hover:text-primary"><RefreshCw className="h-3.5 w-3.5" /> Generate series</button></div>
        <div className="mt-4 grid grid-cols-4 gap-2" aria-label="Chart type">{chartTypes.map((type) => <button key={type.value} onClick={() => onUpdate({ chartType: type.value })} aria-pressed={card.chartType === type.value} className={cn("rounded-md border px-3 py-2 text-xs font-medium", card.chartType === type.value ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>{type.label}</button>)}</div>
        <form onSubmit={(event) => { event.preventDefault(); applyData(); }} className="mt-4 grid gap-4 sm:grid-cols-[1fr_140px_auto]">
          <label className="text-xs text-muted-foreground">Data points<input value={data} onChange={(event) => setData(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none focus:ring-1 focus:ring-ring" /></label>
          <label className="text-xs text-muted-foreground">Threshold<input type="number" value={card.threshold} onChange={(event) => onUpdate({ threshold: Number(event.target.value) || 0 })} className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none focus:ring-1 focus:ring-ring" /></label>
          <button type="submit" className="mt-5 h-10 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground">Apply data</button>
        </form>
      </section>
    </div>
  );
}

function NoteDetail({ card, onUpdate }: { card: Extract<Card, { kind: "note" }>; onUpdate: (patch: Partial<Card>) => void }) {
  const [editing, setEditing] = useState(false);
  const words = card.body.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3"><Metric label="Author" value={card.author} /><Metric label="Updated" value={card.updated} /><Metric label="Words" value={String(words)} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border border-border bg-secondary/60 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><FileText className="h-4 w-4" /> Markdown note</p>
          <p className="mt-1 text-xs text-muted-foreground">Write the source or read the rendered note — the canvas card follows.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditing((current) => !current)} aria-pressed={editing}
            className={cn("inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium", editing ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
            {editing ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />} {editing ? "Preview" : "Edit"}
          </button>
          <CopyButton value={card.body} label="Copy Markdown" />
        </div>
      </div>
      {editing ? (
        <div className="-mt-5 grid overflow-hidden rounded-b-lg border border-t-0 border-border bg-background lg:grid-cols-2">
          <div className="flex min-w-0 flex-col border-border lg:border-r">
            <label className="border-b border-border px-4 py-2 text-xs text-muted-foreground">Title
              <input value={card.title} onChange={(event) => onUpdate({ title: event.target.value })} className="mt-1.5 h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring" />
            </label>
            <textarea aria-label="Markdown source" spellCheck={false} value={card.body} onChange={(event) => onUpdate({ body: event.target.value })}
              className="h-[520px] w-full flex-1 resize-y bg-transparent p-5 font-mono text-sm leading-7 text-foreground outline-none focus:ring-1 focus:ring-ring" />
          </div>
          <div aria-label="Markdown preview" className="markdown-body min-w-0 p-5"><ReactMarkdown>{card.body}</ReactMarkdown></div>
        </div>
      ) : (
        <div className="-mt-5 rounded-b-lg border border-t-0 border-border bg-background p-6">
          <div className="markdown-body max-w-3xl"><ReactMarkdown>{card.body}</ReactMarkdown></div>
        </div>
      )}
    </div>
  );
}

function CodeReference({ card, onUpdate }: { card: Extract<Card, { kind: "code" }>; onUpdate: (patch: Partial<Card>) => void }) {
  const fileUrl = githubFileUrl(card);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-lg border border-border bg-background/40 p-4"><p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><Github className="h-4 w-4" /> GitHub repository</p><a href={`https://github.com/${card.repo}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 font-mono text-sm text-info hover:underline">{card.repo}<ExternalLink className="h-3.5 w-3.5" /></a><p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground"><GitBranch className="h-3.5 w-3.5" /> {card.branch}</p></section>
        <section className="rounded-lg border border-border bg-background/40 p-4"><div className="flex items-center justify-between gap-2"><p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><GitPullRequest className="h-4 w-4" /> Pull request</p><span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", card.pr.state === "Open" ? "bg-success/15 text-success" : card.pr.state === "Merged" ? "bg-info/15 text-info" : "bg-muted text-muted-foreground")}>{card.pr.state}</span></div><a href={githubPullUrl(card)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 font-medium hover:text-info hover:underline">#{card.pr.number} · {card.pr.title}<ExternalLink className="h-3.5 w-3.5 shrink-0" /></a><p className="mt-2 font-mono text-xs"><span className="text-success">+{card.pr.additions}</span> <span className="text-destructive">−{card.pr.deletions}</span></p></section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border border-border bg-secondary/60 p-4"><div className="min-w-0"><a href={fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono text-sm text-info hover:underline"><Github className="h-4 w-4 shrink-0" /><span className="truncate">{card.file}</span><ExternalLink className="h-3.5 w-3.5 shrink-0" /></a><p className="mt-1 text-xs text-muted-foreground">GitHub reference · lines 1–{card.code.split("\n").length} · included with its PR context in chat.</p></div><div className="flex items-center gap-2"><a href={fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"><Github className="h-3.5 w-3.5" /> View on GitHub</a><span className="rounded bg-success/15 px-2 py-1 font-mono text-xs uppercase text-success">{card.lang}</span><CopyButton value={card.code} label="Copy code" /></div></div>
      <div className="-mt-5 grid grid-cols-[44px_1fr] overflow-hidden rounded-b-lg border border-t-0 border-border bg-background">
        <pre aria-hidden className="border-r border-border bg-secondary/60 px-2 py-6 text-right font-mono text-base leading-8 text-muted-foreground">{card.code.split("\n").map((_, index) => `${index + 1}\n`).join("")}</pre>
        <textarea aria-label="Code editor" spellCheck={false} wrap="off" value={card.code} onChange={(event) => onUpdate({ code: event.target.value })} className="h-[620px] min-h-[55vh] w-full resize-y bg-transparent px-4 py-6 font-mono text-base leading-8 text-success outline-none focus:ring-1 focus:ring-ring" />
      </div>
    </div>
  );
}

function Comparison({ card, cards, onUpdate }: { card: Extract<Card, { kind: "compare" }>; cards: Card[]; onUpdate: (id: string, patch: Partial<Card>) => void }) {
  const options = cards.filter((item) => item.kind !== "compare");
  const sides = [{ key: "leftId" as const, label: "Left item" }, { key: "rightId" as const, label: "Right item" }];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {sides.map((side) => {
        const selectedId = card[side.key];
        const selected = cards.find((item) => item.id === selectedId);
        return (
          <section key={side.key} className="min-w-0 rounded-lg border border-border bg-background/40 p-4">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor={`compare-${side.key}`}>{side.label}</label>
            <select id={`compare-${side.key}`} value={selectedId ?? ""} onChange={(event) => onUpdate(card.id, { [side.key]: event.target.value } as Partial<Card>)} className="mt-2 w-full rounded-md border border-border bg-card px-3 py-2 text-sm">
              <option value="">Choose a component…</option>{options.map((option) => <option key={option.id} value={option.id}>{KIND_LABEL[option.kind]} · {refLabel(option)}</option>)}
            </select>
            {selected ? <div className="mt-4 rounded-lg border border-border bg-card p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">{KIND_LABEL[selected.kind]}</p><CardBody card={selected} all={cards} update={(patch) => onUpdate(selected.id, patch)} /></div> : <p className="mt-8 text-center text-sm text-muted-foreground">Select an item to compare.</p>}
          </section>
        );
      })}
    </div>
  );
}
