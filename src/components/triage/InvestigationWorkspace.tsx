import { Loader2, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Canvas } from "./Canvas";
import { ChatPanel } from "./ChatPanel";
import { IncidentHeader } from "./IncidentHeader";
import { WorkspaceSidebar } from "./WorkspaceSidebar";
import { useWorkspace } from "./WorkspaceContext";
import { newCard, type Card, type CardKind } from "@/lib/triage-data";
import { taskFromFinding } from "@/lib/postmortem";
import { PostmortemExport } from "./PostmortemExport";
import { arrangeBoard } from "@/lib/canvas-layout";

export function InvestigationWorkspace({ threadId }: { threadId?: string }) {
  const {
    activeCanvas,
    setActiveCards,
    setActiveLinks,
    updateCard,
    fetchJobs,
    agentJobs,
    chats,
    createChat,
    setActiveCanvasId,
  } = useWorkspace();
  const navigate = useNavigate();
  const openChat = (id: string) =>
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  const thread = chats.find((chat) => chat.id === threadId);
  useEffect(() => {
    if (thread && thread.canvasId !== activeCanvas.id) setActiveCanvasId(thread.canvasId);
  }, [thread, activeCanvas.id, setActiveCanvasId]);
  const canvasChats = chats.filter((chat) => chat.canvasId === activeCanvas.id);
  const shownChatId =
    thread && thread.canvasId === activeCanvas.id
      ? thread.id
      : threadId
        ? undefined
        : canvasChats[0]?.id;
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingRefs, setPendingRefs] = useState<string[]>([]);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const add = (kind: CardKind, x: number, y: number) => {
    const card = newCard(kind, x, y);
    const [from, rightId] = selected;
    const next: Card =
      card.kind === "compare" && from && rightId ? { ...card, leftId: from, rightId } : card;
    setActiveCards((cards) => [...cards, next]);
    if (from) setActiveLinks((links) => [...links, { from, to: card.id }]);
    setSelected([card.id]);
  };
  return (
    <div className={`workspace-layout app-frame${chatCollapsed ? " chat-collapsed" : ""}`}>
      <WorkspaceSidebar
        chats={canvasChats.map((chat) => ({
          id: chat.id,
          title: chat.title,
          running: chat.messages.some((message) => message.running),
        }))}
        {...(shownChatId ? { activeChatId: shownChatId } : {})}
        onNewChat={() => openChat(createChat())}
      />
      <section className="canvas-panel flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl bg-card">
        <IncidentHeader />
        <main className="relative min-h-0 flex-1">
          <div className="absolute right-4 bottom-24 z-10"><PostmortemExport /></div>
          <Canvas
            key={activeCanvas.id}
            loadingTokens={fetchJobs
              .filter((job) => job.canvasId === activeCanvas.id && job.state === "running")
              .flatMap((job) => job.tokens.slice(job.completed))}
            cards={activeCanvas.cards}
            links={activeCanvas.links}
            selected={selected}
            setSelected={setSelected}
            onMove={(id, x, y) => updateCard(id, { x, y })}
            onUpdate={updateCard}
            onArrange={(cards) => setActiveCards(() => cards)}
            onCreateTasks={() => {
              const findings = activeCanvas.cards.filter((card) => selected.includes(card.id));
              if (!findings.length) return;
              const actions = newCard("actions", 1560, 40);
              if (actions.kind !== "actions") return;
              setActiveCards((cards) => arrangeBoard([...cards, { ...actions, title: "Actions from findings", items: findings.map(taskFromFinding) }]));
              setSelected([actions.id]);
            }}
            onDrop={add}
            onRemove={(id) => {
              setActiveCards((cards) => cards.filter((card) => card.id !== id));
              setActiveLinks((links) => links.filter((link) => link.from !== id && link.to !== id));
              setSelected((ids) => ids.filter((item) => item !== id));
            }}
            onReference={() => {
              setChatCollapsed(false);
              setPendingRefs([...new Set([...pendingRefs, ...selected])]);
              setSelected([]);
            }}
          />
          <div className="pointer-events-none absolute right-4 top-4 w-52 space-y-2">
            {[
              ...fetchJobs
                .filter((job) => job.canvasId === activeCanvas.id)
                .map((job) => ({
                  id: job.id,
                  agent: "Token fetcher",
                  state: job.state,
                  progress: `${job.completed}/${job.tokens.length}`,
                })),
              ...agentJobs.filter((job) => job.canvasId === activeCanvas.id),
            ]
              .sort((a, b) => Number(b.state === "running") - Number(a.state === "running"))
              .slice(0, 4)
              .map((job) => (
                <div
                  key={job.id}
                  className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs shadow-sm"
                >
                  {job.state === "running" ? (
                    <Loader2 className="h-3 w-3 animate-spin text-info" />
                  ) : (
                    <Check className="h-3 w-3 text-success" />
                  )}
                  <span className="font-medium">{job.agent}</span>
                  <span className="ml-auto text-muted-foreground">{job.progress}</span>
                </div>
              ))}
          </div>
        </main>
      </section>
      <div className="agent-panel">
        <ChatPanel
          collapsed={chatCollapsed}
          onToggleCollapse={() => setChatCollapsed((value) => !value)}
          cards={activeCanvas.cards}
          pendingRefs={pendingRefs}
          setPendingRefs={setPendingRefs}
          incident={activeCanvas.name}
          {...(shownChatId ? { chatId: shownChatId } : {})}
          onChatChange={openChat}
        />
      </div>
    </div>
  );
}
