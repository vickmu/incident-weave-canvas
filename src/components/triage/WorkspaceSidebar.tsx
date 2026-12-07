import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, Plus, Settings, Layers, MessageSquare, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWorkspace } from "./WorkspaceContext";

export interface ChatNavItem {
  id: string;
  title: string;
  running: boolean;
}
export function WorkspaceSidebar({
  chats = [],
  activeChatId,
  onNewChat,
}: {
  chats?: ChatNavItem[];
  activeChatId?: string;
  onNewChat?: () => void;
}) {
  const { canvases, activeCanvas, setActiveCanvasId, createCanvas, renameActiveCanvas } =
    useWorkspace();
  const [query, setQuery] = useState("");
  const [settings, setSettings] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  return (
    <aside className="workspace-sidebar flex min-w-0 flex-col gap-1 px-3 py-2 text-sidebar-foreground">
      <Link
        to="/"
        className="mb-5 flex items-center gap-2 px-2 text-sm font-semibold text-sidebar-primary"
      >
        <span className="grid h-7 w-7 place-items-center rounded-md bg-card text-foreground">
          <Layers className="h-4 w-4" />
        </span>
        Triage Canvas
      </Link>
      <label className="mb-5 flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2">
        <Search className="h-3.5 w-3.5 shrink-0" />
        <input
          aria-label="Search workspace"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          className="min-w-0 flex-1 bg-transparent text-xs outline-none"
        />
      </label>
      <p className="mb-1 px-2 text-[11px] text-sidebar-foreground/60">Canvases</p>
      {canvases
        .filter((canvas) => canvas.name.toLowerCase().includes(query.toLowerCase()))
        .map((canvas) => (
          <div
            key={canvas.id}
            className={cn(
              "flex min-w-0 items-center rounded-lg",
              canvas.id === activeCanvas.id && "bg-sidebar-accent text-sidebar-primary",
            )}
          >
            <Button
              variant="ghost"
              className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-2 py-2 text-left text-xs hover:bg-sidebar-accent hover:text-sidebar-primary"
              aria-pressed={canvas.id === activeCanvas.id}
              onClick={() => setActiveCanvasId(canvas.id)}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  canvas.id === activeCanvas.id ? "bg-destructive" : "bg-sidebar-foreground/30",
                )}
              />
              <span className="truncate">{canvas.name.replace(" · ", " ")}</span>
            </Button>
            {canvas.id === activeCanvas.id && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 hover:bg-sidebar-accent"
                title="Rename canvas"
                aria-label="Rename canvas"
                onClick={() => {
                  setName(canvas.name);
                  setEditing(true);
                }}
              >
                <Pencil className="h-3 w-3" />
              </Button>
            )}
          </div>
        ))}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            renameActiveCanvas(name);
            setEditing(false);
          }}
          className="flex gap-1"
        >
          <input
            autoFocus
            aria-label="Canvas name"
            className="w-full min-w-0 rounded bg-sidebar-accent px-2 text-xs"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" variant="ghost" size="icon" aria-label="Save canvas name">
            <Check />
          </Button>
        </form>
      )}
      <Button
        variant="ghost"
        onClick={createCanvas}
        className="justify-start px-2 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-primary"
      >
        <Plus className="h-3 w-3" />
        New canvas
      </Button>
      <div className="mt-6 mb-1 flex items-center justify-between px-2">
        <p className="text-[11px] text-sidebar-foreground/60">Chats</p>
        <MessageSquare className="h-3 w-3 text-sidebar-foreground/50" />
      </div>
      {chats
        .filter((chat) => chat.title.toLowerCase().includes(query.toLowerCase()))
        .map((chat) => (
          <Link
            key={chat.id}
            to="/chat/$threadId"
            params={{ threadId: chat.id }}
            className={cn(
              "flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-xs",
              activeChatId === chat.id && "bg-sidebar-accent text-sidebar-primary",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                chat.running ? "animate-pulse bg-info" : "bg-sidebar-foreground/20",
              )}
            />
            <span className="truncate">{chat.title}</span>
          </Link>
        ))}
      <Button
        variant="ghost"
        onClick={onNewChat}
        disabled={!onNewChat}
        title={onNewChat ? "Create a conversation" : "Waiting for the chat history saving choice"}
        className="justify-start px-2 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-primary"
      >
        <Plus className="h-3 w-3" />
        New chat
      </Button>
      <div className="mt-auto pt-8">
        <Button
          variant="ghost"
          onClick={() => setSettings(true)}
          className="w-full justify-start px-2 text-xs hover:bg-sidebar-accent hover:text-sidebar-primary"
        >
          <Settings className="h-4 w-4" />
          Settings
        </Button>
        <div className="mt-2 flex items-center gap-2 border-t border-sidebar-border px-2 pt-3 text-xs">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-sidebar-accent text-sidebar-primary">
            MO
          </span>
          <span>M. Okafor</span>
        </div>
      </div>
      {settings && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Workspace settings"
          className="fixed inset-0 z-50 grid place-items-center bg-sidebar/60 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-foreground">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Workspace settings</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSettings(false)}
                aria-label="Close settings"
              >
                <X />
              </Button>
            </div>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Data source</dt>
                <dd>Realistic sample records</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Presence</dt>
                <dd>Preview only · live collaboration later</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Workspace</dt>
                <dd>{activeCanvas.name}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </aside>
  );
}
