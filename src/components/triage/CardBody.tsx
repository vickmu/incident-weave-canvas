import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ExternalLink, Github, Pencil, Eye } from "lucide-react";
import type { Card, ChartType, JiraCard, NoteCard } from "@/lib/triage-data";
import { githubFileUrl, githubPullUrl, KIND_LABEL, refLabel } from "@/lib/triage-data";
import { cn } from "@/lib/utils";
import { PullRequestChanges, PullRequestCode, PullRequestStatus } from "./PullRequestCode";
import { FollowThroughCard } from "./FollowThroughCard";
import { EvidenceCard } from "./EvidenceCard";
import { PageOnCall } from "./PageOnCall";

const JIRA_FLOW: JiraCard["status"][] = ["To Do", "In Progress", "In Review", "Done"];

export function Sparkline({
  series,
  threshold,
  w = 240,
  h = 70,
  variant = "area",
}: {
  series: number[];
  threshold: number;
  w?: number;
  h?: number;
  variant?: ChartType;
}) {
  const max = Math.max(...series, threshold, 1) * 1.1;
  const pts = series
    .map((v, i) => `${(i / Math.max(1, series.length - 1)) * w},${h - (v / max) * h}`)
    .join(" ");
  const ty = h - (threshold / max) * h;
  const barWidth = w / Math.max(1, series.length);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      className="block h-auto max-w-full"
      role="img"
      aria-label={`${variant} time series chart`}
      data-chart-type={variant}
    >
      <line
        x1={0}
        x2={w}
        y1={ty}
        y2={ty}
        className="stroke-destructive"
        strokeDasharray="4 3"
        strokeWidth={1}
      />
      {variant === "bar" ? (
        series.map((value, index) => {
          const barHeight = Math.max(1, (value / max) * h);
          return (
            <rect
              key={index}
              x={index * barWidth + 1}
              y={h - barHeight}
              width={Math.max(1, barWidth - 2)}
              height={barHeight}
              rx={1}
              className="fill-info/70"
            />
          );
        })
      ) : (
        <>
          {variant === "area" && (
            <polyline points={`0,${h} ${pts} ${w},${h}`} className="fill-info/15" />
          )}
          <polyline
            points={pts}
            fill="none"
            className="stroke-info"
            strokeWidth={variant === "dotted" ? 3 : 2}
            strokeDasharray={variant === "dotted" ? "1 6" : undefined}
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

function Waterfall({
  spans,
}: {
  spans: { svc: string; start: number; dur: number; err?: boolean }[];
}) {
  const total = Math.max(...spans.map((s) => s.start + s.dur));
  return (
    <div className="space-y-1">
      {spans.map((s) => (
        <div
          key={s.svc}
          className="grid grid-cols-[86px_1fr] items-center gap-2 font-mono text-[10px]"
        >
          <span className="truncate text-muted-foreground">{s.svc}</span>
          <div className="relative h-3 rounded-sm bg-muted">
            <div
              className={cn("absolute h-3 rounded-sm", s.err ? "bg-destructive" : "bg-info")}
              style={{
                left: `${(s.start / total) * 100}%`,
                width: `${Math.max(2, (s.dur / total) * 100)}%`,
              }}
            />
          </div>
        </div>
      ))}
      <p className="pt-1 font-mono text-[10px] text-muted-foreground">total {total} ms</p>
    </div>
  );
}

function summary(c: Card): string {
  switch (c.kind) {
    case "token":
      return `${c.events.filter((e) => !e.ok).length} failed step`;
    case "corr":
      return `${c.spans.reduce((a, s) => Math.max(a, s.start + s.dur), 0)} ms`;
    case "graph":
      return `peak ${Math.max(...c.series)}${c.unit}`;
    case "jira":
      return c.status;
    case "pagerduty":
      return c.acked ? "acked" : "triggered";
    default:
      return "";
  }
}

function NotePreview({ card, update }: { card: NoteCard; update: (patch: Partial<Card>) => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium leading-snug">{card.title}</p>
        <button
          onClick={() => setEditing((current) => !current)}
          onPointerDown={(e) => e.stopPropagation()}
          className="inline-flex shrink-0 items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground hover:text-foreground"
        >
          {editing ? <Eye className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}{" "}
          {editing ? "Preview" : "Edit"}
        </button>
      </div>
      {editing ? (
        <textarea
          aria-label="Markdown source"
          spellCheck={false}
          value={card.body}
          onChange={(e) => update({ body: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-40 w-full resize-y rounded bg-background p-3 font-mono text-xs leading-6 text-foreground outline-hidden focus:ring-1 focus:ring-ring"
        />
      ) : (
        <div className="markdown-body max-h-44 overflow-y-auto rounded bg-background p-3">
          <ReactMarkdown>{card.body}</ReactMarkdown>
        </div>
      )}
      <p className="font-mono text-[10px] text-muted-foreground">
        {card.author} · updated {card.updated}
      </p>
    </div>
  );
}

export function CardBody({
  card,
  all,
  update,
}: {
  card: Card;
  all: Card[];
  update: (patch: Partial<Card>) => void;
}) {
  switch (card.kind) {
    case "actions":
    case "hypothesis":
    case "runbook":
      return <FollowThroughCard key={card.id} card={card} cards={all} update={update} />;
    case "alert":
    case "query":
    case "message":
    case "logs":
      return <EvidenceCard card={card} update={update} />;
    case "pagerduty":
      return (
        <div className="space-y-2">
          <p className="font-medium leading-snug">{card.title}</p>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                card.resolved ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive",
              )}
            >
              {card.resolved ? "RESOLVED" : card.acked ? "ACKNOWLEDGED" : "TRIGGERED"}
            </span>
            <div className="ml-auto flex gap-1">
              {!card.acked && (
                <button
                  onClick={() => update({ acked: true })}
                  className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground"
                >
                  Ack
                </button>
              )}
              {card.acked && !card.resolved && (
                <button
                  onClick={() => update({ resolved: true })}
                  className="rounded border border-success px-2 py-0.5 text-xs text-success"
                >
                  Resolve
                </button>
              )}
            </div>
          </div>
          {!card.resolved && <PageOnCall service={card.service} pagedAt={card.pagedAt} onPage={(pagedAt) => update({ pagedAt })} />}
        </div>
      );
    case "jira": {
      const idx = JIRA_FLOW.indexOf(card.status);
      return (
        <div className="space-y-2">
          <p className="font-mono text-xs text-info">{card.key}</p>
          <p className="font-medium leading-snug">{card.title}</p>
          <p className="text-xs text-muted-foreground">{card.summary}</p>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {card.assignee} · {card.priority}
            </span>
            <button
              onClick={() => update({ status: JIRA_FLOW[(idx + 1) % JIRA_FLOW.length] ?? "To Do" })}
              title="Move to next status"
              className="rounded-full bg-info/20 px-2 py-0.5 font-medium text-info"
            >
              {card.status} →
            </button>
          </div>
        </div>
      );
    }
    case "token":
      return (
        <div className="space-y-2">
          <p className="font-mono text-sm">{card.token}</p>
          <p className="text-xs text-muted-foreground">
            {card.merchant} · {card.amount}
          </p>
          <ol className="space-y-1">
            {card.events.map((e) => (
              <li key={e.t} className="grid grid-cols-[10px_1fr_auto] items-center gap-2 text-xs">
                <span
                  className={cn("h-2 w-2 rounded-full", e.ok ? "bg-success" : "bg-destructive")}
                />
                <span className="truncate">{e.step}</span>
                <span className="font-mono text-[10px] text-muted-foreground">{e.t.slice(3)}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "corr":
      return (
        <div className="space-y-3">
          <p className="font-semibold">
            Correlation trace{" "}
            <span className="text-xs font-normal text-muted-foreground">{card.corrId}</span>
          </p>
          <p className="text-3xl font-bold">
            {Math.max(...card.spans.map((span) => span.start + span.dur)).toLocaleString()}{" "}
            <span className="text-lg">ms</span>
          </p>
          <Waterfall spans={card.spans} />
        </div>
      );
    case "graph":
      return (
        <div className="space-y-1">
          <p className="font-semibold">{card.title}</p>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold">
              {card.series[card.series.length - 1]}
              {card.unit}
            </span>
            <span className="rounded-full bg-destructive/10 px-2 py-1 text-xs text-destructive">
              ↑ {((card.series.at(-1) ?? 0) - (card.series[0] ?? 0)).toFixed(1)} pts
            </span>
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            {card.metric} · threshold {card.threshold}
            {card.unit} · {card.chartType}
          </p>
          <Sparkline series={card.series} threshold={card.threshold} variant={card.chartType} />
        </div>
      );
    case "fpti":
      return (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="font-normal">Page</th>
              <th className="font-normal">Views</th>
              <th className="text-right font-normal">Conv.</th>
            </tr>
          </thead>
          <tbody>
            {card.rows.map((r) => {
              const d = r.conv - r.prev;
              return (
                <tr key={r.page} className="font-mono">
                  <td className="py-0.5 pr-2 text-[10px]">{r.page}</td>
                  <td>{r.views.toLocaleString()}</td>
                  <td className={cn("text-right", d < -2 ? "text-destructive" : "text-foreground")}>
                    {r.conv}%{" "}
                    <span className="text-[10px]">
                      ({d > 0 ? "+" : ""}
                      {d.toFixed(1)})
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      );
    case "code":
      return (
        <div className="space-y-2">
          <a
            href={githubFileUrl(card)}
            target="_blank"
            rel="noreferrer"
            aria-label="Open GitHub code reference"
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 font-mono text-[10px] text-info hover:underline"
          >
            <Github className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{card.file}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
            <span className="truncate text-muted-foreground">{card.repo}</span>
            <a
              href={githubPullUrl(card)}
              target="_blank"
              rel="noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              className="shrink-0 text-info hover:underline"
            >
              PR #{card.pr.number}
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PullRequestStatus pr={card.pr} />
            <PullRequestChanges pr={card.pr} />
          </div>
          <PullRequestCode card={card} onUpdate={(code) => update({ code })} compact />
        </div>
      );
    case "note":
      return <NotePreview card={card} update={update} />;
    case "compare": {
      const options = all.filter((c) => c.kind !== "compare");
      const left = all.find((c) => c.id === card.leftId);
      const right = all.find((c) => c.id === card.rightId);
      const sel = (val: string | undefined, key: "leftId" | "rightId") => (
        <select
          aria-label={key === "leftId" ? "Left item" : "Right item"}
          value={val ?? ""}
          onChange={(e) => update({ [key]: e.target.value } as Partial<Card>)}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full truncate rounded border border-border bg-background px-1 py-0.5 text-xs"
        >
          <option value="">Pick…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {refLabel(o)}
            </option>
          ))}
        </select>
      );
      return (
        <div className="grid grid-cols-2 gap-2">
          {[
            { c: left, k: "leftId" as const, v: card.leftId },
            { c: right, k: "rightId" as const, v: card.rightId },
          ].map(({ c, k, v }) => (
            <div key={k} className="min-w-0 space-y-1 rounded bg-background/60 p-2">
              {sel(v, k)}
              {c ? (
                <>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {KIND_LABEL[c.kind]}
                  </p>
                  <p className="truncate font-mono text-xs">{refLabel(c)}</p>
                  <p className="font-mono text-xs text-primary">{summary(c) || "—"}</p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">Nothing picked</p>
              )}
            </div>
          ))}
        </div>
      );
    }
  }
}
