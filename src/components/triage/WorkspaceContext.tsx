import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { extractTokens, sampleToken } from "@/lib/token-demo";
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

interface WorkspaceValue {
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

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [agentJobs, setAgentJobs] = useState<AgentJob[]>([]);
  const setAgentJob = useCallback((job: AgentJob) => {
    setAgentJobs((jobs) =>
      jobs.some((item) => item.id === job.id)
        ? jobs.map((item) => (item.id === job.id ? job : item))
        : [...jobs, job],
    );
  }, []);
  const [fetchJobs, setFetchJobs] = useState<FetchJob[]>([]);
  const [canvases, setCanvases] = useState<InvestigationCanvas[]>(initialCanvases);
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
