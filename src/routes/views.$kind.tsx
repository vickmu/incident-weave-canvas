import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChatPanel, type Agent } from "@/components/triage/ChatPanel";
import { IncidentHeader } from "@/components/triage/IncidentHeader";
import { RecordDetail } from "@/components/triage/RecordDetail";
import { useWorkspace } from "@/components/triage/WorkspaceContext";
import {
  CARD_KINDS,
  KIND_LABEL,
  isCardKind,
  newCard,
  refLabel,
  type Card,
  type CardKind,
} from "@/lib/triage-data";
import { cn } from "@/lib/utils";

const DEFAULT_AGENT: Record<CardKind, Agent> = {
  jira: "Triage",
  token: "Trace",
  corr: "Trace",
  pagerduty: "Triage",
  graph: "Triage",
  fpti: "Triage",
  code: "Code",
  compare: "Triage",
  note: "Triage",
  actions: "Triage", hypothesis: "Triage", runbook: "Triage",
  alert: "Triage", query: "Trace", message: "Triage", logs: "Trace",
};
const SUGGESTIONS: Record<CardKind, string[]> = {
  jira: [
    "Summarize this ticket and suggest next steps",
    "What should be added before moving this to review?",
  ],
  token: ["Where did this checkout fail?", "Explain the timing of the failed capture"],
  corr: ["Which span is the likely bottleneck?", "Summarize this trace for the incident channel"],
  pagerduty: ["Assess the impact of this alert", "What should the responder do next?"],
  graph: ["Describe the anomaly in this metric", "Is this metric above its threshold?"],
  fpti: ["Which checkout step needs attention?", "Summarize the conversion changes"],
  code: ["Explain the bug in this code", "Propose a safer capture retry implementation"],
  compare: ["Compare these two items", "What do these items suggest about the root cause?"],
  note: ["Summarize this note for the incident channel", "Turn this note into action items"],
  actions: ["Review these tasks for missing owners", "Prioritize these incident actions"],
  hypothesis: ["What evidence would confirm this hypothesis?", "What checks would rule out this theory?"],
  runbook: ["Which runbook step should we check next?", "Review these mitigation steps"],
  alert: ["How long did this alert fire above threshold?", "Which service does this alert point to?"],
  query: ["What do these query results show?", "Suggest a follow-up query"],
  message: ["How does this report relate to the incident?", "Draft a reply to this message"],
  logs: ["Explain this stack trace", "Which log line shows the root failure?"],
};

export const Route = createFileRoute("/views/$kind")({
  validateSearch: zodValidator(z.object({ card: z.string().optional() })),
  beforeLoad: ({ params }) => {
    if (!isCardKind(params.kind)) throw notFound();
  },
  head: ({ params }) => {
    const label = isCardKind(params.kind) ? KIND_LABEL[params.kind] : "Component";
    return {
      meta: [
        { title: `${label} view · Triage Canvas` },
        {
          name: "description",
          content: `Standalone ${label.toLowerCase()} investigation view with detailed controls and a dedicated AI chat.`,
        },
        { property: "og:title", content: `${label} view · Triage Canvas` },
        {
          property: "og:description",
          content: `Inspect and discuss ${label.toLowerCase()} records in the incident workspace.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ComponentView,
});

function ComponentView() {
  const { kind: rawKind } = Route.useParams();
  const { card: requestedCard } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { activeCanvas, setActiveCards, updateCard } = useWorkspace();
  const [chatCollapsed, setChatCollapsed] = useState(false);
  if (!isCardKind(rawKind)) return null;
  const kind = rawKind;
  const records = activeCanvas.cards.filter((card) => card.kind === kind);
  const selected = records.find((card) => card.id === requestedCard) ?? records[0];

  const addRecord = () => {
    const card = newCard(kind, 120, 120);
    setActiveCards((cards) => [...cards, card]);
    void navigate({ to: "/views/$kind", params: { kind }, search: { card: card.id } });
  };

  return (
    <div className="flex h-screen flex-col bg-card text-foreground">
      <IncidentHeader showCanvasSwitcher />
      <div className="flex min-h-0 flex-1 max-md:flex-col max-md:overflow-auto">
        <aside className="flex w-52 max-md:w-full shrink-0 flex-col overflow-y-auto border-r border-border bg-card p-3">
          <Link
            to="/"
            className="mb-4 flex items-center gap-2 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to canvas
          </Link>
          <label className="px-2 text-xs text-muted-foreground">
            View
            <select
              aria-label="Component view"
              value={kind}
              onChange={(e) => {
                if (isCardKind(e.target.value))
                  void navigate({
                    to: "/views/$kind",
                    params: { kind: e.target.value },
                    search: { card: undefined },
                  });
              }}
              className="mt-2 w-full rounded-lg border border-border bg-card p-2 text-sm text-foreground"
            >
              {CARD_KINDS.map((item) => (
                <option key={item} value={item}>
                  {KIND_LABEL[item]}
                </option>
              ))}
            </select>
          </label>
          <div className="my-4 border-t border-border" />
          <div className="flex items-center justify-between px-2 pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {KIND_LABEL[kind]} records
            </p>
            <span className="font-mono text-[10px] text-muted-foreground">{records.length}</span>
          </div>
          <div className="space-y-1">
            {records.map((record) => (
              <Link
                key={record.id}
                to="/views/$kind"
                params={{ kind }}
                search={{ card: record.id }}
                className={cn(
                  "block truncate rounded-md border px-3 py-2 text-xs",
                  selected?.id === record.id
                    ? "border-primary/40 bg-primary/10 text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-sidebar-accent",
                )}
              >
                {refLabel(record)}
              </Link>
            ))}
          </div>
          <Button
            onClick={addRecord}
            className="mt-3 flex items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5" /> Add {KIND_LABEL[kind]}
          </Button>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto max-md:overflow-visible">
          {selected ? (
            <RecordDetail card={selected} cards={activeCanvas.cards} onUpdate={updateCard} />
          ) : (
            <div className="grid h-full place-items-center p-8">
              <div className="max-w-sm text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Plus className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-xl font-semibold">
                  No {KIND_LABEL[kind].toLowerCase()} on this canvas
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Add one to start investigating with its dedicated view and chat.
                </p>
                <Button
                  onClick={addRecord}
                  className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Add {KIND_LABEL[kind]}
                </Button>
              </div>
            </div>
          )}
        </main>
        <div
          className={cn(
            "shrink-0 max-md:w-full",
            chatCollapsed ? "w-14 max-md:h-14" : "w-[340px] max-md:h-[470px]",
          )}
        >
          <StandaloneChat
            collapsed={chatCollapsed}
            onToggleCollapse={() => setChatCollapsed((value) => !value)}
            key={`${activeCanvas.id}-${selected?.id ?? kind}`}
            card={selected}
            cards={activeCanvas.cards}
            kind={kind}
            incident={activeCanvas.name}
          />
        </div>
      </div>
    </div>
  );
}

function StandaloneChat({
  card,
  cards,
  kind,
  incident,
  collapsed,
  onToggleCollapse,
}: {
  card: Card | undefined;
  cards: Card[];
  kind: CardKind;
  incident: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [pendingRefs, setPendingRefs] = useState<string[]>(card ? [card.id] : []);
  return (
    <ChatPanel
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      cards={cards}
      pendingRefs={pendingRefs}
      setPendingRefs={setPendingRefs}
      incident={incident}
      defaultAgent={DEFAULT_AGENT[kind]}
      title={`${KIND_LABEL[kind]} chat`}
      emptyMessage={
        card
          ? `${refLabel(card)} is referenced and ready to discuss. Ask by text or use the mic; every reply can be played as audio.`
          : `Add a ${KIND_LABEL[kind].toLowerCase()} or ask a general question about this incident.`
      }
      placeholder={`Ask about this ${KIND_LABEL[kind].toLowerCase()}…`}
      suggestions={SUGGESTIONS[kind]}
    />
  );
}
