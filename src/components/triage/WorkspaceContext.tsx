import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { initialCanvases, type Card, type InvestigationCanvas, type Link } from "@/lib/triage-data";

interface WorkspaceValue {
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
  const [canvases, setCanvases] = useState<InvestigationCanvas[]>(initialCanvases);
  const [activeCanvasId, setActiveCanvasId] = useState(initialCanvases[0]?.id ?? "");
  const activeCanvas = canvases.find((canvas) => canvas.id === activeCanvasId) ?? canvases[0] ?? initialCanvases[0]!;

  const updateActive = useCallback((updater: (canvas: InvestigationCanvas) => InvestigationCanvas) => {
    setCanvases((current) => current.map((canvas) => (canvas.id === activeCanvasId ? updater(canvas) : canvas)));
  }, [activeCanvasId]);

  const createCanvas = useCallback(() => {
    const id = `canvas-${Date.now().toString(36)}`;
    setCanvases((current) => [...current, { id, name: `INC-${4830 + current.length} · New investigation`, cards: [], links: [] }]);
    setActiveCanvasId(id);
  }, []);

  const renameActiveCanvas = useCallback((name: string) => {
    const clean = name.trim();
    if (clean) updateActive((canvas) => ({ ...canvas, name: clean }));
  }, [updateActive]);

  const setActiveCards = useCallback((updater: (cards: Card[]) => Card[]) => {
    updateActive((canvas) => ({ ...canvas, cards: updater(canvas.cards) }));
  }, [updateActive]);

  const setActiveLinks = useCallback((updater: (links: Link[]) => Link[]) => {
    updateActive((canvas) => ({ ...canvas, links: updater(canvas.links) }));
  }, [updateActive]);

  const updateCard = useCallback((id: string, patch: Partial<Card>) => {
    setActiveCards((cards) => cards.map((card) => (card.id === id ? ({ ...card, ...patch } as Card) : card)));
  }, [setActiveCards]);

  const value = useMemo(() => ({
    canvases, activeCanvas, setActiveCanvasId, createCanvas, renameActiveCanvas, setActiveCards, setActiveLinks, updateCard,
  }), [canvases, activeCanvas, createCanvas, renameActiveCanvas, setActiveCards, setActiveLinks, updateCard]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
