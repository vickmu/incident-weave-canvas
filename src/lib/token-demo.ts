import { newCard, type TokenCard } from "./triage-data";

export function extractTokens(text: string): string[] {
  return [
    ...new Set((text.match(/\bEC-[A-Z0-9]{4,}\b/gi) ?? []).map((token) => token.toUpperCase())),
  ];
}

export function sampleToken(token: string): TokenCard {
  const template = newCard("token", 40, 35);
  if (template.kind !== "token") throw new Error("Invalid token template");
  const success = [...token].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3 === 0;
  return {
    ...template,
    token,
    title: success ? "Completed checkout" : "Failed checkout",
    amount: success ? "€89.50" : "€142.80",
    merchant: success ? "Bol.com NL" : "Zalando DE",
    events: template.events.map((event) => ({
      ...event,
      ok: event.step.includes("Capture") ? success : event.ok,
    })),
  };
}
