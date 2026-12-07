import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { extractTokens, sampleToken } from "@/lib/token-demo";
import { arrangeBoard } from "@/lib/canvas-layout";
import { stableBrowserContext } from "@/lib/stable-context";
import { initialCanvases, type Card, type InvestigationCanvas, type Link } from "@/lib/triage-data";

export interface FetchJob {
  id: string;
  canvasId: string;
  tokens: string[];
  completed: number;
  state: "running" | "done";
}

export interface AgentJob {
  id: string;
  canvasId: string;
  agent: string;
  state: "running" | "done" | "failed";
  progress: string;
}

export type Agent = "Triage" | "Trace" | "Code";
export interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  parts: { type: "text"; text: string }[];
  refs: string[];
  agent?: Agent;
  autoplay?: boolean;
  fetching?: "running" | "done";
  running?: boolean;
}
export interface ChatThread {
  id: string;
  canvasId: string;
  title: string;
  messages: ChatMsg[];
  agent?: Agent;
}
export const CHATS_STORAGE_KEY = "triage-canvas.chats.v1";

/** Restores saved chats, dropping in-flight state that cannot resume after a reload. */
export function parseSavedChats(raw: string | null): ChatThread[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return (data as ChatThread[])
      .filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages))
      .map((chat) => ({
        ...chat,
        messages: chat.messages.map((message) => {
          const { running: _running, autoplay: _autoplay, ...rest } = message;
          return rest.fetching === "running" ? { ...rest, fetching: "done" as const } : rest;
        }),
      }));
  } catch {
    return [];
  }
}

interface WorkspaceValue {
  chats: ChatThread[];
  createChat: (canvasId?: string, agent?: Agent) => string;
  setChatMessages: (id: string, updater: (messages: ChatMsg[]) => ChatMsg[]) => void;
  setChatAgent: (id: string, agent: Agent) => void;
  agentJobs: AgentJob[];
  setAgentJob: (job: AgentJob) => void;
  fetchJobs: FetchJob[];
  fetchTokens: (text: string) => Promise<string[]>;
  canvases: InvestigationCanvas[];
  activeCanvas: InvestigationCanvas;
  setActiveCanvasId: (id: string) => void;
  createCanvas: () => void;
  renameActiveCanvas: (name: string) => void;
  setActiveCards: (updater: (cards: Card[]) => Card[]) => void;
  setActiveLinks: (updater: (links: Link[]) => Link[]) => void;
  updateCard: (id: string, patch: Partial<Card>) => void;
}

const WorkspaceContext = stableBrowserContext<WorkspaceValue | null>("workspace", null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [agentJobs, setAgentJobs] = useState<AgentJob[]>([]);
  const setAgentJob = useCallback((job: AgentJob) => {
    setAgentJobs((jobs) =>
      jobs.some((item) => item.id === job.id)
        ? jobs.map((item) => (item.id === job.id ? job : item))
        : [...jobs, job],
    );
  }, []);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [chatsLoaded, setChatsLoaded] = useState(false);
  useEffect(() => {
    setChats(parseSavedChats(window.localStorage.getItem(CHATS_STORAGE_KEY)));
    setChatsLoaded(true);
  }, []);
  useEffect(() => {
    if (chatsLoaded) window.localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  }, [chats, chatsLoaded]);
  const [fetchJobs, setFetchJobs] = useState<FetchJob[]>([]);
  const [canvases, setCanvases] = useState<InvestigationCanvas[]>(() =>
    initialCanvases.map((canvas) => ({ ...canvas, cards: arrangeBoard(canvas.cards) })),
  );
  const [activeCanvasId, setActiveCanvasId] = useState(initialCanvases[0]?.id ?? "");
  const activeCanvas =
    canvases.find((canvas) => canvas.id === activeCanvasId) ?? canvases[0] ?? initialCanvases[0];

  if (!activeCanvas) throw new Error("Workspace requires a canvas");

  const updateActive = useCallback(
    (updater: (canvas: InvestigationCanvas) => InvestigationCanvas) => {
      setCanvases((current) =>
        current.map((canvas) => (canvas.id === activeCanvasId ? updater(canvas) : canvas)),
      );
    },
    [activeCanvasId],
  );

  const createChat = useCallback(
    (canvasId?: string, agent?: Agent) => {
      const id = `chat-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
      const target = canvasId ?? activeCanvasId;
      setChats((current) => [
        ...current,
        { id, canvasId: target, title: "New chat", messages: [], ...(agent ? { agent } : {}) },
      ]);
      return id;
    },
    [activeCanvasId],
  );

  const setChatAgent = useCallback((id: string, agent: Agent) => {
    setChats((current) => current.map((chat) => (chat.id === id ? { ...chat, agent } : chat)));
  }, []);

  const setChatMessages = useCallback(
    (id: string, updater: (messages: ChatMsg[]) => ChatMsg[]) => {
      setChats((current) =>
        current.map((chat) => {
          if (chat.id !== id) return chat;
          const messages = updater(chat.messages);
          const first = messages.find((message) => message.role === "user");
          const title =
            chat.title === "New chat" && first
              ? first.parts
                  .map((part) => part.text)
                  .join("")
                  .slice(0, 48)
              : chat.title;
          return { ...chat, title, messages };
        }),
      );
    },
    [],
  );

  const createCanvas = useCallback(() => {
    const id = `canvas-${Date.now().toString(36)}`;
    setCanvases((current) => [
      ...current,
      { id, name: `INC-${4830 + current.length} · New investigation`, cards: [], links: [] },
    ]);
    setActiveCanvasId(id);
  }, []);

  const renameActiveCanvas = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (clean) updateActive((canvas) => ({ ...canvas, name: clean }));
    },
    [updateActive],
  );

  const setActiveCards = useCallback(
    (updater: (cards: Card[]) => Card[]) => {
      updateActive((canvas) => ({ ...canvas, cards: updater(canvas.cards) }));
    },
    [updateActive],
  );

  const setActiveLinks = useCallback(
    (updater: (links: Link[]) => Link[]) => {
      updateActive((canvas) => ({ ...canvas, links: updater(canvas.links) }));
    },
    [updateActive],
  );

  const updateCard = useCallback(
    (id: string, patch: Partial<Card>) => {
      setActiveCards((cards) =>
        cards.map((card) => (card.id === id ? ({ ...card, ...patch } as Card) : card)),
      );
    },
    [setActiveCards],
  );

  const fetchTokens = useCallback(
    async (text: string) => {
      const existing = new Set(
        activeCanvas.cards.filter((card) => card.kind === "token").map((card) => card.token),
      );
      const queued = new Set(
        fetchJobs
          .filter((job) => job.canvasId === activeCanvasId && job.state === "running")
          .flatMap((job) => job.tokens),
      );
      const tokens = extractTokens(text).filter(
        (token) => !existing.has(token) && !queued.has(token),
      );
      if (!tokens.length) return [];
      const id = crypto.randomUUID();
      const canvasId = activeCanvasId;
      setFetchJobs((jobs) => [...jobs, { id, canvasId, tokens, completed: 0, state: "running" }]);
      for (const [index, token] of tokens.entries()) {
        await new Promise((resolve) => setTimeout(resolve, 1100));
        const card = sampleToken(token);
        setCanvases((canvases) =>
          canvases.map((canvas) =>
            canvas.id === canvasId ? { ...canvas, cards: [...canvas.cards, card] } : canvas,
          ),
        );
        setFetchJobs((jobs) =>
          jobs.map((job) =>
            job.id === id
              ? {
                  ...job,
                  completed: index + 1,
                  state: index + 1 === tokens.length ? "done" : "running",
                }
              : job,
          ),
        );
      }
      return tokens;
    },
    [activeCanvas.cards, activeCanvasId, fetchJobs],
  );

  const value = useMemo(
    () => ({
      chats,
      createChat,
      setChatMessages,
      setChatAgent,
      agentJobs,
      setAgentJob,
      fetchJobs,
      fetchTokens,
      canvases,
      activeCanvas,
      setActiveCanvasId,
      createCanvas,
      renameActiveCanvas,
      setActiveCards,
      setActiveLinks,
      updateCard,
    }),
    [
      chats,
      createChat,
      setChatMessages,
      setChatAgent,
      agentJobs,
      setAgentJob,
      fetchJobs,
      fetchTokens,
      canvases,
      activeCanvas,
      createCanvas,
      renameActiveCanvas,
      setActiveCards,
      setActiveLinks,
      updateCard,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
