import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./WorkspaceContext";

const PEOPLE = [
  { i: "VA", c: "bg-primary text-primary-foreground" },
  { i: "SL", c: "bg-info text-primary-foreground" },
  { i: "JR", c: "bg-success text-primary-foreground" },
];

export function IncidentHeader({ showCanvasSwitcher = false }: { showCanvasSwitcher?: boolean }) {
  const { activeCanvas, canvases, setActiveCanvasId } = useWorkspace();
  const [copied, setCopied] = useState(false);
  const [incidentId, ...titleParts] = activeCanvas.name.split(" · ");
  const title = titleParts.join(" · ") || "Investigation";

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
      <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Open active canvas">
        <span className="truncate text-base font-semibold">
          <span>{incidentId}</span> {title}
        </span>
      </Link>
      <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
        SEV-1
      </span>
      {showCanvasSwitcher && (
        <select
          aria-label="Active canvas"
          value={activeCanvas.id}
          onChange={(event) => setActiveCanvasId(event.target.value)}
          className="ml-2 h-8 max-w-56 rounded-md border border-border bg-card px-2 text-xs text-foreground"
        >
          {canvases.map((canvas) => (
            <option key={canvas.id} value={canvas.id}>
              {canvas.name}
            </option>
          ))}
        </select>
      )}
      <Link
        to="/views/$kind"
        params={{ kind: "jira" }}
        search={{ card: undefined }}
        className="ml-auto hidden shrink-0 text-xs text-muted-foreground hover:text-info 2xl:block"
      >
        Record views
      </Link>
      <div
        className="ml-auto hidden shrink-0 -space-x-2 lg:flex"
        title="Demo presence · multi-user sync coming later"
      >
        {PEOPLE.map((person) => (
          <span
            key={person.i}
            className={`grid h-8 w-8 place-items-center rounded-full border-2 border-background text-xs font-bold ${person.c}`}
          >
            {person.i}
          </span>
        ))}
      </div>
      <Button
        onClick={() => {
          void navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground"
      >
        {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{" "}
        {copied ? "Link copied" : "Share"}
      </Button>
    </header>
  );
}
