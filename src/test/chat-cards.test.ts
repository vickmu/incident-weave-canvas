import { describe, expect, it } from "vitest";
import { cardFromDraft, splitReply, spokenText } from "@/lib/chat-cards";

describe("chat-generated cards", () => {
  it("builds a card from an agent block and keeps valid fields", () => {
    const reply = 'Here it is.\n```card\n{"kind":"logs","title":"edge-gw 502s","filter":"service:edge-gw","lines":[{"t":"04:20:01.000","level":"ERROR","svc":"edge-gw","msg":"upstream 502"}]}\n```\nDone.';
    const segments = splitReply(reply, "m1");
    expect(segments.map((s) => s.type)).toEqual(["text", "card", "text"]);
    const card = segments[1];
    expect(card?.type === "card" && card.card.kind === "logs" && card.card.lines[0]?.msg).toBe("upstream 502");
    expect(card?.type === "card" && card.card.id).toBe("ai-m1-0");
  });
  it("falls back to defaults for malformed fields and rejects unknown kinds", () => {
    const card = cardFromDraft({ kind: "pagerduty", severity: "P9", title: "Spike" }, "x");
    expect(card?.kind === "pagerduty" && card.severity).toBe("P2");
    expect(card?.title).toBe("Spike");
    expect(cardFromDraft({ kind: "spreadsheet" }, "y")).toBeNull();
  });
  it("shows an unfinished block as pending and leaves it out of speech", () => {
    expect(splitReply('Working\n```card\n{"kind":', "m").at(-1)?.type).toBe("pending");
    expect(spokenText('Hi\n```card\n{"kind":"note"}\n```')).toBe("Hi");
  });
});
