import { useState } from "react";
import {
  FileCode2,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CodeCard, PullRequest } from "@/lib/triage-data";
import { codeDiff } from "@/lib/code-diff";
import { cn } from "@/lib/utils";

export function PullRequestStatus({ pr }: { pr: PullRequest }) {
  const Icon =
    pr.state === "Merged"
      ? GitMerge
      : pr.state === "Closed"
        ? GitPullRequestClosed
        : pr.state === "Draft"
          ? GitPullRequestDraft
          : GitPullRequest;
  return (
    <span
      aria-label={`PR status: ${pr.state}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold",
        pr.state === "Open"
          ? "bg-success/10 text-success"
          : pr.state === "Merged"
            ? "bg-info/10 text-info"
            : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="h-3 w-3" />
      {pr.state}
    </span>
  );
}

export function PullRequestChanges({ pr }: { pr: PullRequest }) {
  return (
    <span
      aria-label={`${pr.additions} additions, ${pr.deletions} deletions in this pull request`}
      className="inline-flex shrink-0 gap-2 text-xs font-semibold"
    >
      <span className="text-success">+{pr.additions}</span>
      <span className="text-destructive">−{pr.deletions}</span>
    </span>
  );
}

export function PullRequestCode({
  card,
  onUpdate,
  compact = false,
}: {
  card: CodeCard;
  onUpdate: (code: string) => void;
  compact?: boolean;
}) {
  const [view, setView] = useState<"changes" | "code">(
    card.previousCode === undefined ? "code" : "changes",
  );
  const hasDiff = card.previousCode !== undefined;
  const lines = codeDiff(card.previousCode ?? card.code, card.code);
  return (
    <div
      data-canvas-scroll
      className="min-w-0 overflow-hidden rounded-lg border border-border bg-card"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/60 px-3 py-2">
        <div className="flex gap-1" role="group" aria-label="Code display">
          <Button
            size="xs"
            variant={view === "changes" ? "secondary" : "ghost"}
            disabled={!hasDiff}
            aria-pressed={view === "changes"}
            onClick={() => setView("changes")}
          >
            <GitPullRequest className="h-3 w-3" />
            Changes
          </Button>
          <Button
            size="xs"
            variant={view === "code" ? "secondary" : "ghost"}
            aria-pressed={view === "code"}
            onClick={() => setView("code")}
          >
            <FileCode2 className="h-3 w-3" />
            Code
          </Button>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {hasDiff ? "File changes · demo" : "Code reference"}
        </span>
      </div>
      {view === "changes" ? (
        <div
          role="region"
          aria-label="Pull request code changes"
          tabIndex={0}
          className={cn(
            "touch-auto overflow-auto overscroll-contain font-mono text-xs leading-6",
            compact ? "h-48" : "max-h-[620px] min-h-80",
          )}
        >
          <div className="min-w-max py-2">
            {lines.map((line, index) => (
              <div
                key={index}
                data-diff-kind={line.kind}
                className={cn(
                  "flex pr-4",
                  line.kind === "added"
                    ? "bg-success/10"
                    : line.kind === "removed"
                      ? "bg-destructive/10"
                      : "text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className="w-9 shrink-0 select-none text-right text-muted-foreground"
                >
                  {line.before ?? ""}
                </span>
                <span
                  aria-hidden
                  className="w-9 shrink-0 select-none text-right text-muted-foreground"
                >
                  {line.after ?? ""}
                </span>
                <span
                  className={cn(
                    "w-7 shrink-0 text-center",
                    line.kind === "added"
                      ? "text-success"
                      : line.kind === "removed"
                        ? "text-destructive"
                        : "text-muted-foreground",
                  )}
                >
                  {line.kind === "added" ? "+" : line.kind === "removed" ? "−" : " "}
                </span>
                <code className="whitespace-pre">{line.text || " "}</code>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <textarea
          aria-label={compact ? "Code" : "Code editor"}
          spellCheck={false}
          wrap="off"
          value={card.code}
          onChange={(event) => onUpdate(event.target.value)}
          className={cn(
            "block w-full touch-auto resize-y overscroll-contain bg-card p-3 font-mono text-xs leading-6 text-foreground outline-none focus:ring-1 focus:ring-ring",
            compact ? "h-48" : "h-[620px] min-h-[55vh] text-sm leading-8",
          )}
        />
      )}
    </div>
  );
}
