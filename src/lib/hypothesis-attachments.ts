import type { Card, TokenCard, CorrCard } from "./triage-data";

export function attachmentLabel(card: Card): string {
  return card.kind === "token" ? card.token : card.kind === "corr" ? card.corrId : card.title;
}

export function hypothesisCandidates(cards: Card[], query = ""): (TokenCard | CorrCard)[] {
  const search = query.trim().toLowerCase();
  return cards.filter(
    (card): card is TokenCard | CorrCard =>
      (card.kind === "token" || card.kind === "corr") &&
      `${attachmentLabel(card)} ${card.title}`.toLowerCase().includes(search),
  );
}

export function toggleHypothesisAttachment(ids: string[], card: Card, checked: boolean): string[] {
  if (card.kind !== "token" && card.kind !== "corr") return ids;
  return checked ? [...new Set([...ids, card.id])] : ids.filter((id) => id !== card.id);
}
