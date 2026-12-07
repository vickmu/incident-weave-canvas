import { useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWorkspace } from "./WorkspaceContext";

export function CanvasTabs() {
  const { canvases, activeCanvas, setActiveCanvasId, createCanvas, renameActiveCanvas } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  const saveName = () => {
    renameActiveCanvas(name);
    setEditing(false);
  };

  return (
    <div className="flex h-12 shrink-0 items-center gap-1 overflow-x-auto border-b border-border bg-sidebar px-3">
      <span className="mr-2 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Canvases</span>
      {canvases.map((canvas) => {
        const active = canvas.id === activeCanvas.id;
        return (
          <div key={canvas.id} className={cn("flex shrink-0 items-center rounded-md border", active ? "border-primary/50 bg-primary/10" : "border-transparent hover:bg-sidebar-accent")}>
            {active && editing ? (
              <form className="flex items-center gap-1 p-1" onSubmit={(event) => { event.preventDefault(); saveName(); }}>
                <input autoFocus aria-label="Canvas name" value={name} onChange={(event) => setName(event.target.value)} onBlur={saveName}
                  className="h-7 w-64 rounded border border-primary bg-background px-2 text-xs outline-none" />
                <button type="submit" aria-label="Save canvas name" className="p-1 text-primary"><Check className="h-3.5 w-3.5" /></button>
              </form>
            ) : (
              <button onClick={() => setActiveCanvasId(canvas.id)} onDoubleClick={() => { setName(canvas.name); setEditing(true); }} aria-pressed={active}
                className="px-3 py-2 text-left text-xs font-medium">
                {canvas.name}<span className="ml-2 font-mono text-[10px] text-muted-foreground">{canvas.cards.length}</span>
              </button>
            )}
            {active && !editing && (
              <button aria-label="Rename canvas" onClick={() => { setName(canvas.name); setEditing(true); }} className="mr-1 rounded p-1 text-muted-foreground hover:text-foreground"><Pencil className="h-3 w-3" /></button>
            )}
          </div>
        );
      })}
      <button onClick={createCanvas} className="ml-1 flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary">
        <Plus className="h-3.5 w-3.5" /> New canvas
      </button>
    </div>
  );
}
