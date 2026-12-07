export type CardKind = "jira" | "token" | "corr" | "pagerduty" | "graph" | "fpti" | "code" | "compare";

export interface CardBase { id: string; kind: CardKind; x: number; y: number; title: string }
export interface JiraCard extends CardBase { kind: "jira"; key: string; status: "To Do" | "In Progress" | "In Review" | "Done"; assignee: string; priority: string; summary: string }
export interface TokenCard extends CardBase { kind: "token"; token: string; amount: string; merchant: string; events: { t: string; step: string; ok: boolean }[] }
export interface CorrCard extends CardBase { kind: "corr"; corrId: string; spans: { svc: string; start: number; dur: number; err?: boolean }[] }
export interface PagerCard extends CardBase { kind: "pagerduty"; severity: "P1" | "P2" | "P3"; service: string; time: string; acked: boolean; resolved: boolean }
export interface GraphCard extends CardBase { kind: "graph"; metric: string; unit: string; series: number[]; threshold: number }
export interface FptiCard extends CardBase { kind: "fpti"; rows: { page: string; views: number; conv: number; prev: number }[] }
export interface CodeCard extends CardBase { kind: "code"; file: string; lang: string; code: string }
export interface CompareCard extends CardBase { kind: "compare"; leftId?: string; rightId?: string }
export type Card = JiraCard | TokenCard | CorrCard | PagerCard | GraphCard | FptiCard | CodeCard | CompareCard;
export interface Link { from: string; to: string }

export const KIND_LABEL: Record<CardKind, string> = {
  jira: "Jira ticket", token: "Checkout token", corr: "Correlation ID", pagerduty: "PagerDuty alert",
  graph: "Graph", fpti: "FPTI data", code: "Code", compare: "Comparison",
};

export function refLabel(c: Card): string {
  switch (c.kind) {
    case "jira": return c.key;
    case "token": return c.token.slice(0, 8) + "…";
    case "corr": return "corr " + c.corrId;
    case "pagerduty": return `${c.severity} ${c.service}`;
    default: return c.title;
  }
}

const errSeries = [0.4, 0.5, 0.4, 0.6, 0.5, 0.7, 0.6, 1.1, 2.4, 4.8, 7.9, 9.3, 8.7, 9.6, 10.2, 9.1];

export const initialCards: Card[] = [
  { id: "c1", kind: "pagerduty", x: 60, y: 40, title: "P1 checkout-api 5xx spike", severity: "P1", service: "checkout-api", time: "04:12", acked: false, resolved: false },
  { id: "c2", kind: "jira", x: 360, y: 40, title: "Payment capture timeout", key: "PAY-2231", status: "In Progress", assignee: "M. Okafor", priority: "Highest", summary: "Capture calls to acquirer-eu exceed 3s and are retried, producing duplicate auth holds." },
  { id: "c3", kind: "token", x: 60, y: 290, title: "Failed checkout", token: "EC-7XK29481LM203", amount: "€142.80", merchant: "Zalando DE", events: [
    { t: "04:11:02.114", step: "Create order", ok: true }, { t: "04:11:04.880", step: "Buyer approval", ok: true },
    { t: "04:11:05.021", step: "Risk check", ok: true }, { t: "04:11:08.302", step: "Capture (acquirer-eu)", ok: false } ] },
  { id: "c4", kind: "graph", x: 360, y: 300, title: "Error rate", metric: "checkout-api 5xx", unit: "%", series: errSeries, threshold: 2 },
  { id: "c5", kind: "corr", x: 660, y: 40, title: "Trace", corrId: "9f3a1c", spans: [
    { svc: "edge-gw", start: 0, dur: 3420 }, { svc: "checkout-api", start: 40, dur: 3360 },
    { svc: "risk-svc", start: 120, dur: 180 }, { svc: "payments-core", start: 330, dur: 3050 },
    { svc: "acquirer-eu", start: 380, dur: 3000, err: true } ] },
  { id: "c6", kind: "compare", x: 660, y: 330, title: "Comparison", leftId: "c3", rightId: "c5" },
];
export const initialLinks: Link[] = [ { from: "c1", to: "c2" }, { from: "c2", to: "c5" }, { from: "c3", to: "c5" }, { from: "c1", to: "c4" } ];

let n = 100;
export function newCard(kind: CardKind, x: number, y: number): Card {
  const id = `c${++n}-${Date.now().toString(36)}`;
  const base = { id, x, y };
  switch (kind) {
    case "jira": return { ...base, kind, title: "Retry storm on capture", key: `PAY-${2240 + n}`, status: "To Do", assignee: "Unassigned", priority: "High", summary: "Investigate retry policy on payments-core → acquirer-eu." };
    case "token": return { ...base, kind, title: "Checkout session", token: `EC-${Math.random().toString(36).slice(2, 7).toUpperCase()}${n}NQ88`, amount: "€58.10", merchant: "Bol.com NL", events: [
      { t: "04:19:40.002", step: "Create order", ok: true }, { t: "04:19:43.511", step: "Buyer approval", ok: true }, { t: "04:19:47.990", step: "Capture (acquirer-eu)", ok: false } ] };
    case "corr": return { ...base, kind, title: "Trace", corrId: Math.random().toString(16).slice(2, 8), spans: [
      { svc: "edge-gw", start: 0, dur: 820 }, { svc: "checkout-api", start: 30, dur: 780 }, { svc: "payments-core", start: 200, dur: 590 }, { svc: "acquirer-eu", start: 240, dur: 520 } ] };
    case "pagerduty": return { ...base, kind, title: "P2 acquirer-eu latency p99 > 2.5s", severity: "P2", service: "acquirer-eu", time: "04:21", acked: false, resolved: false };
    case "graph": return { ...base, kind, title: "p99 latency", metric: "acquirer-eu p99", unit: "ms", series: [410, 430, 420, 460, 450, 900, 1800, 2600, 3100, 2950, 3020, 2800], threshold: 1500 };
    case "fpti": return { ...base, kind, title: "FPTI funnel · EU", rows: [
      { page: "checkout:review", views: 48210, conv: 91.2, prev: 92.0 }, { page: "checkout:payment", views: 43970, conv: 71.4, prev: 88.6 }, { page: "checkout:confirm", views: 31390, conv: 97.9, prev: 98.1 } ] };
    case "code": return { ...base, kind, title: "Capture client", file: "payments-core/src/acquirer/capture.ts", lang: "ts", code: `export async function capture(auth: Auth) {\n  return retry(() => acquirer.capture(auth), {\n    attempts: 5,\n    timeoutMs: 3000, // no idempotency key\n  });\n}` };
    case "compare": return { ...base, kind, title: "Comparison" };
  }
}
