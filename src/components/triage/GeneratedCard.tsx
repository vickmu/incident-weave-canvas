import { Check, Plus } from "lucide-react";
import type { Card } from "@/lib/triage-data";
import { KIND_LABEL } from "@/lib/triage-data";
import { CARD_WIDTH, CARD_GAP } from "@/lib/canvas-layout";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./WorkspaceContext";
import { CardBody } from "./CardBody";
import { KIND_ICON } from "./Canvas";

/** A card an agent generated in chat: preview plus "Add to canvas". */
export function GeneratedCard({ card }: { card: Card }) {
  const { activeCanvas, setActiveCards } = useWorkspace();
  const added = activeCanvas.cards.some((item) => item.id === card.id);
  const Icon = KIND_ICON[card.kind];
  const add = () =>
    setActiveCards((cards) => {
      if (cards.some((item) => item.id === card.id)) return cards;
      const right = Math.max(0, ...cards.map((item) => item.x + (item.kind === "code" ? 600 : CARD_WIDTH)));
      return [...cards, { ...card, x: right + CARD_GAP, y: 40 }];
    });
  return (
    <div data-testid="generated-card" className="my-2 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="size-3.5 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{KIND_LABEL[card.kind]}</p>
            <p className="truncate text-sm font-medium">{card.title}</p>
          </div>
        </div>
        <Button size="xs" variant={added ? "secondary" : "default"} onClick={add} disabled={added}>
          {added ? <Check /> : <Plus />} {added ? "On canvas" : "Add to canvas"}
        </Button>
      </div>
      <div inert className="max-h-64 overflow-hidden p-3 text-sm [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">
        <CardBody card={card} all={activeCanvas.cards} update={() => {}} />
      </div>
    </div>
  );
}
