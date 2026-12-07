import { CARD_KINDS, newCard, type Card, type CardKind } from "./triage-data";

/** Kinds agents may generate from chat (compare needs existing cards, so it is left out). */
export const GENERATABLE_KINDS = CARD_KINDS.filter((kind) => kind !== "compare");

const ENUMS: Record<string, string[]> = {
  status: ["To Do", "In Progress", "In Review", "Done", "To do", "In progress"],
  severity: ["P1", "P2", "P3"],
  chartType: ["area", "line", "bar", "dotted"],
  state: ["Open", "Draft", "Merged", "Closed", "Investigating", "Confirmed", "Ruled out", "Firing", "Recovered"],
  source: ["PagerDuty", "Datadog"],
  origin: ["Slack", "Customer report"],
  language: ["SQL", "Logs"],
  level: ["ERROR", "WARN", "INFO"],
};

/** True when value has the same shape as the template (the kind's default card). */
function conforms(value: unknown, template: unknown, key = ""): boolean {
  if (Array.isArray(template)) {
    if (!Array.isArray(value)) return false;
    if (!template.length) return value.length === 0;
    return value.every((item) => conforms(item, template[0], key));
  }
  if (template && typeof template === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const record = value as Record<string, unknown>;
    return Object.entries(template).every(([k, t]) => k in record && conforms(record[k], t, k));
  }
  if (typeof value !== typeof template) return false;
  const allowed = ENUMS[key];
  return !(allowed && typeof value === "string" && !allowed.includes(value));
}

/** Build a safe card from an agent's JSON: unknown or malformed fields fall back to defaults. */
export function cardFromDraft(raw: unknown, id: string): Card | null {
  if (!raw || typeof raw !== "object") return null;
  const draft = raw as Record<string, unknown>;
  const kind = draft["kind"];
  if (typeof kind !== "string" || !(GENERATABLE_KINDS as string[]).includes(kind)) return null;
  const base = newCard(kind as CardKind, 0, 0) as unknown as Record<string, unknown>;
  const result: Record<string, unknown> = { ...base, id };
  for (const [key, template] of Object.entries(base)) {
    if (key === "id" || key === "x" || key === "y" || key === "kind") continue;
    const value = draft[key];
    if (value !== undefined && conforms(value, template, key)) result[key] = value;
  }
  if (kind === "code" && typeof draft["code"] === "string") result["previousCode"] = draft["previousCode"] ?? draft["code"];
  return result as unknown as Card;
}

export type ChatSegment = { type: "text"; text: string } | { type: "card"; card: Card } | { type: "pending" };

/** Split an agent reply into Markdown and ```card JSON blocks; an unfinished block shows as pending. */
export function splitReply(text: string, messageId: string): ChatSegment[] {
  const segments: ChatSegment[] = [];
  const pattern = /```card\s*\n([\s\S]*?)```/g;
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const before = text.slice(last, match.index);
    if (before.trim()) segments.push({ type: "text", text: before });
    let card: Card | null = null;
    try {
      card = cardFromDraft(JSON.parse(match[1] ?? ""), `ai-${messageId}-${index++}`);
    } catch {
      card = null;
    }
    if (card) segments.push({ type: "card", card });
    last = (match.index ?? 0) + match[0].length;
  }
  const rest = text.slice(last);
  const open = rest.indexOf("```card");
  const tail = open >= 0 ? rest.slice(0, open) : rest;
  if (tail.trim()) segments.push({ type: "text", text: tail });
  if (open >= 0) segments.push({ type: "pending" });
  return segments;
}

/** Reply text without card blocks, for speech and exports. */
export function spokenText(text: string): string {
  return text.replace(/```card[\s\S]*?(```|$)/g, "").trim();
}
