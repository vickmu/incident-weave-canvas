import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Paperclip, X, CreditCard, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Card } from "@/lib/triage-data";
import {
  attachmentLabel,
  hypothesisCandidates,
  toggleHypothesisAttachment,
} from "@/lib/hypothesis-attachments";

export function HypothesisAttachments({
  cards,
  ids,
  onChange,
}: {
  cards: Card[];
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const candidates = hypothesisCandidates(cards, query);
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">Attachments · {ids.length}</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button size="xs" variant="outline" aria-label="Attach tokens or correlation IDs">
              <Paperclip />
              Attach
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80 max-w-[calc(100vw-2rem)] space-y-3"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-semibold">Tokens & correlation IDs</p>
            <input
              aria-label="Search hypothesis attachments"
              placeholder="Search canvas tokens or IDs…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-md border border-input bg-card px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
            <div className="max-h-60 space-y-1 overflow-auto overscroll-contain">
              {candidates.map((card) => (
                <label
                  key={card.id}
                  className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-2 hover:bg-muted"
                >
                  <Checkbox
                    aria-label={`Attach ${attachmentLabel(card)}`}
                    checked={ids.includes(card.id)}
                    onCheckedChange={(checked) =>
                      onChange(toggleHypothesisAttachment(ids, card, checked === true))
                    }
                  />
                  <span className="min-w-0 text-xs">
                    <span className="block break-all font-medium">{attachmentLabel(card)}</span>
                    <span className="text-muted-foreground">
                      {card.kind === "token" ? "Checkout token" : "Correlation ID"} · {card.title}
                    </span>
                  </span>
                </label>
              ))}
              {!candidates.length && (
                <p className="py-3 text-xs text-muted-foreground">
                  {hypothesisCandidates(cards).length
                    ? "No matching records."
                    : "No tokens or correlation IDs on this canvas yet."}
                </p>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <div
        className="max-h-28 space-y-1 overflow-auto overscroll-contain touch-auto"
        aria-label="Hypothesis attachments"
      >
        {ids.map((id) => {
          const card = cards.find((item) => item.id === id);
          const Icon = card?.kind === "token" ? CreditCard : Link2;
          return (
            <div key={id} className="flex items-center gap-1 rounded-md bg-muted/50 px-2 py-1">
              <Icon className="h-3 w-3 shrink-0 text-muted-foreground" />
              {card ? (
                <Link
                  to="/views/$kind"
                  params={{ kind: card.kind }}
                  search={{ card: card.id }}
                  title={attachmentLabel(card)}
                  className="min-w-0 flex-1 break-all text-[11px] text-info hover:underline"
                >
                  {attachmentLabel(card)}
                </Link>
              ) : (
                <span className="min-w-0 flex-1 text-xs text-muted-foreground">Removed record</span>
              )}
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Detach ${card ? attachmentLabel(card) : "removed record"}`}
                onClick={() => onChange(ids.filter((item) => item !== id))}
              >
                <X />
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
