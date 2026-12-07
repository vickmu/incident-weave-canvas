import { useState } from "react";
import { Plus, Trash2, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { ActionsCard, HypothesisCard, RunbookCard, Card } from "@/lib/triage-data";
import { refLabel } from "@/lib/triage-data";
import { HypothesisAttachments } from "./HypothesisAttachments";

const field =
  "w-full min-w-0 rounded-md border border-input bg-card px-2 py-1.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring";
export function FollowThroughCard({
  card,
  cards,
  update,
}: {
  card: ActionsCard | HypothesisCard | RunbookCard;
  cards: Card[];
  update: (patch: Partial<Card>) => void;
}) {
  const [draft, setDraft] = useState("");
  const sources = (ids: string[]) => (
    <div className="flex flex-wrap gap-1 text-[10px] text-info">
      {ids.map((id) => {
        const source = cards.find((item) => item.id === id);
        return <span key={id}>{source ? refLabel(source) : "Removed record"}</span>;
      })}
    </div>
  );
  return (
    <div
      className="space-y-3 text-xs"
      data-canvas-scroll
      onPointerDown={(event) => event.stopPropagation()}
    >
      <input
        aria-label="Card title"
        className={field}
        value={card.title}
        onChange={(event) => update({ title: event.target.value })}
      />
      {card.kind === "hypothesis" ? (
        <>
          <p className="flex items-center gap-1 text-muted-foreground">
            <Pin className="h-3 w-3" />
            Pinned theory
          </p>
          <textarea
            aria-label="Theory"
            placeholder="What might be causing the failure?"
            className={`${field} min-h-20 resize-y`}
            value={card.theory}
            onChange={(event) => update({ theory: event.target.value })}
          />
          <label className="block text-muted-foreground">
            State
            <select
              aria-label="Hypothesis state"
              className={`${field} mt-1`}
              value={card.state}
              onChange={(event) => update({ state: event.target.value as HypothesisCard["state"] })}
            >
              {["Investigating", "Confirmed", "Ruled out"].map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
          </label>
          <textarea
            aria-label="Hypothesis evidence"
            placeholder="Evidence and checks"
            className={`${field} min-h-16 resize-y`}
            value={card.evidence}
            onChange={(event) => update({ evidence: event.target.value })}
          />
          <HypothesisAttachments cards={cards} ids={card.sourceIds} onChange={(sourceIds) => update({ sourceIds })} />
        </>
      ) : card.kind === "actions" ? (
        <>
          <p className="text-muted-foreground">
            {card.items.filter((item) => item.status === "Done").length}/{card.items.length}{" "}
            complete
          </p>
          <div className="max-h-64 space-y-3 overflow-auto overscroll-contain touch-auto">
            {card.items.map((item) => (
              <div key={item.id} className="space-y-2 border-b border-border pb-3">
                <div className="flex items-start gap-1">
                  <textarea
                    aria-label="Action task"
                    className={`${field} min-h-14 resize-y`}
                    value={item.text}
                    onChange={(event) =>
                      update({
                        items: card.items.map((task) =>
                          task.id === item.id ? { ...task, text: event.target.value } : task,
                        ),
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remove task"
                    onClick={() =>
                      update({ items: card.items.filter((task) => task.id !== item.id) })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    aria-label="Task owner"
                    placeholder="Owner"
                    className={field}
                    value={item.owner}
                    onChange={(event) =>
                      update({
                        items: card.items.map((task) =>
                          task.id === item.id ? { ...task, owner: event.target.value } : task,
                        ),
                      })
                    }
                  />
                  <select
                    aria-label="Task status"
                    className={field}
                    value={item.status}
                    onChange={(event) =>
                      update({
                        items: card.items.map((task) =>
                          task.id === item.id
                            ? { ...task, status: event.target.value as typeof item.status }
                            : task,
                        ),
                      })
                    }
                  >
                    {["To do", "In progress", "Done"].map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </div>
                {sources(item.sourceIds)}
              </div>
            ))}
          </div>
          <form
            className="flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              update({
                items: [
                  ...card.items,
                  {
                    id: crypto.randomUUID(),
                    text: draft.trim(),
                    owner: "",
                    status: "To do",
                    sourceIds: [],
                  },
                ],
              });
              setDraft("");
            }}
          >
            <input
              aria-label="New action item"
              placeholder="New task…"
              className={field}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              size="icon-sm"
              variant="outline"
              aria-label="Add task"
              disabled={!draft.trim()}
            >
              <Plus />
            </Button>
          </form>
        </>
      ) : (
        <>
          <input
            aria-label="Failure type"
            className={field}
            value={card.failure}
            onChange={(event) => update({ failure: event.target.value })}
          />
          <p className="text-muted-foreground">
            {card.steps.filter((step) => step.done).length}/{card.steps.length} steps checked
          </p>
          <div className="max-h-64 space-y-3 overflow-auto touch-auto overscroll-contain">
            {card.steps.map((step) => (
              <div key={step.id} className="flex items-start gap-2">
                <Checkbox
                  aria-label={`Complete: ${step.text}`}
                  checked={step.done}
                  onCheckedChange={(checked) =>
                    update({
                      steps: card.steps.map((item) =>
                        item.id === step.id ? { ...item, done: checked === true } : item,
                      ),
                    })
                  }
                />
                <textarea
                  aria-label="Runbook step"
                  className={`${field} h-14 resize-y`}
                  value={step.text}
                  onChange={(event) =>
                    update({
                      steps: card.steps.map((item) =>
                        item.id === step.id ? { ...item, text: event.target.value } : item,
                      ),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Remove step"
                  onClick={() =>
                    update({ steps: card.steps.filter((item) => item.id !== step.id) })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
          <form
            className="flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              update({
                steps: [
                  ...card.steps,
                  { id: crypto.randomUUID(), text: draft.trim(), done: false },
                ],
              });
              setDraft("");
            }}
          >
            <input
              aria-label="New runbook step"
              placeholder="Add a step…"
              className={field}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              size="icon-sm"
              variant="outline"
              aria-label="Add step"
              disabled={!draft.trim()}
            >
              <Plus />
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
