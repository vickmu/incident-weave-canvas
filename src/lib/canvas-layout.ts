import type { Card, CardKind } from "./triage-data";

export const CARD_WIDTH = 320;
export const CODE_WIDTH = 600;
export const CARD_GAP = 40;
const DEFAULT_HEIGHT: Record<CardKind, number> = {
  pagerduty: 150,
  jira: 220,
  token: 70,
  corr: 290,
  graph: 270,
  fpti: 180,
  code: 410,
  compare: 210,
  note: 330,
  actions: 520,
  hypothesis: 660,
  runbook: 520,
  alert: 340,
  query: 400,
  message: 220,
  logs: 420,
};

export function cardHeight(card: Card, heights: Record<string, number> = {}) {
  return heights[card.id] ?? DEFAULT_HEIGHT[card.kind];
}

/** Separate incident context, investigation evidence, and charts/code without a rigid grid. */
export function arrangeBoard(cards: Card[], heights: Record<string, number> = {}): Card[] {
  const positions = new Map<string, { x: number; y: number }>();
  let contextY = 40;
  for (const kind of ["pagerduty", "jira", "token", "note"] as const) {
    const group = cards.filter((card) => card.kind === kind);
    if (kind === "token" && group.length) {
      group.forEach((card) => positions.set(card.id, { x: 40, y: contextY }));
      contextY += (heights["token-group"] ?? 60 + group.length * 80) + CARD_GAP;
    } else {
      group.forEach((card) => {
        positions.set(card.id, { x: 40, y: contextY });
        contextY += cardHeight(card, heights) + CARD_GAP;
      });
    }
  }
  let evidenceY = 40;
  for (const kind of ["corr", "compare", "fpti"] as const) {
    cards
      .filter((card) => card.kind === kind)
      .forEach((card) => {
        positions.set(card.id, { x: 420, y: evidenceY });
        evidenceY += cardHeight(card, heights) + CARD_GAP;
      });
  }
  const graphs = cards.filter((card) => card.kind === "graph");
  let chartY = 40;
  for (let index = 0; index < graphs.length; index += 2) {
    const row = graphs.slice(index, index + 2);
    row.forEach((card, column) => positions.set(card.id, { x: 800 + column * 360, y: chartY }));
    chartY += Math.max(...row.map((card) => cardHeight(card, heights))) + CARD_GAP;
  }
  cards
    .filter((card) => card.kind === "code")
    .forEach((card) => {
      positions.set(card.id, { x: 800, y: chartY });
      chartY += cardHeight(card, heights) + CARD_GAP;
    });
  let followUpY = 40;
  for (const kind of ["hypothesis", "actions", "runbook"] as const) {
    cards
      .filter((card) => card.kind === kind)
      .forEach((card) => {
        positions.set(card.id, { x: 1560, y: followUpY });
        followUpY += cardHeight(card, heights) + CARD_GAP;
      });
  }
  let signalY = 40;
  for (const kind of ["alert", "message", "query", "logs"] as const) {
    cards
      .filter((card) => card.kind === kind)
      .forEach((card) => {
        positions.set(card.id, { x: 1920, y: signalY });
        signalY += cardHeight(card, heights) + CARD_GAP;
      });
  }
  return cards.map((card) => ({ ...card, ...positions.get(card.id) }));
}

export function boardBounds(cards: Card[], heights: Record<string, number> = {}) {
  if (!cards.length) return { x: 0, y: 0, width: 600, height: 400 };
  const x = Math.min(...cards.map((card) => card.x));
  const y = Math.min(...cards.map((card) => card.y));
  return {
    x,
    y,
    width:
      Math.max(
        ...cards.map(
          (card) =>
            card.x + (card.kind === "code" ? CODE_WIDTH : card.kind === "token" ? 340 : CARD_WIDTH),
        ),
      ) - x,
    height:
      Math.max(
        ...cards.map(
          (card) =>
            card.y +
            (card.kind === "token"
              ? (heights["token-group"] ??
                60 + cards.filter((item) => item.kind === "token").length * 80)
              : cardHeight(card, heights)),
        ),
      ) - y,
  };
}
