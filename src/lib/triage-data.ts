export type CardKind =
  "jira" | "token" | "corr" | "pagerduty" | "graph" | "fpti" | "code" | "compare" | "note" | "actions" | "hypothesis" | "runbook" | "alert" | "query" | "message" | "logs";
export type ChartType = "area" | "line" | "bar" | "dotted";

export interface CardBase {
  id: string;
  kind: CardKind;
  x: number;
  y: number;
  title: string;
}
export interface JiraCard extends CardBase {
  kind: "jira";
  key: string;
  status: "To Do" | "In Progress" | "In Review" | "Done";
  assignee: string;
  priority: string;
  summary: string;
}
export interface TokenCard extends CardBase {
  kind: "token";
  token: string;
  amount: string;
  merchant: string;
  events: { t: string; step: string; ok: boolean }[];
}
export interface CorrCard extends CardBase {
  kind: "corr";
  corrId: string;
  spans: { svc: string; start: number; dur: number; err?: boolean }[];
}
export interface PagerCard extends CardBase {
  kind: "pagerduty";
  severity: "P1" | "P2" | "P3";
  service: string;
  time: string;
  acked: boolean;
  resolved: boolean;
  /** Time the on-call responder was paged; empty when nobody has been paged. */
  pagedAt?: string;
}
export interface GraphCard extends CardBase {
  kind: "graph";
  metric: string;
  unit: string;
  series: number[];
  threshold: number;
  chartType: ChartType;
}
export interface FptiCard extends CardBase {
  kind: "fpti";
  rows: { page: string; views: number; conv: number; prev: number }[];
}
export interface PullRequest {
  number: number;
  title: string;
  state: "Open" | "Draft" | "Merged" | "Closed";
  additions: number;
  deletions: number;
}
export interface CodeCard extends CardBase {
  kind: "code";
  file: string;
  lang: string;
  code: string;
  previousCode?: string;
  repo: string;
  branch: string;
  pr: PullRequest;
}
export interface CompareCard extends CardBase {
  kind: "compare";
  leftId?: string;
  rightId?: string;
}
export interface NoteCard extends CardBase {
  kind: "note";
  body: string;
  author: string;
  updated: string;
}
export interface ActionItem {
  id: string;
  text: string;
  owner: string;
  status: "To do" | "In progress" | "Done";
  sourceIds: string[];
}
export interface ActionsCard extends CardBase {
  kind: "actions";
  items: ActionItem[];
}
export interface HypothesisCard extends CardBase {
  kind: "hypothesis";
  theory: string;
  state: "Investigating" | "Confirmed" | "Ruled out";
  evidence: string;
  sourceIds: string[];
}
export interface RunbookCard extends CardBase {
  kind: "runbook";
  failure: string;
  steps: { id: string; text: string; done: boolean }[];
}
export interface AlertCard extends CardBase {
  kind: "alert";
  source: "PagerDuty" | "Datadog";
  monitor: string;
  condition: string;
  threshold: string;
  peak: string;
  started: string;
  stopped: string;
  state: "Firing" | "Recovered";
  pagedAt?: string;
}
export interface QueryCard extends CardBase {
  kind: "query";
  language: "SQL" | "Logs";
  source: string;
  query: string;
  columns: string[];
  rows: string[][];
  lastRun: string;
  runs: number;
}
export interface MessageCard extends CardBase {
  kind: "message";
  origin: "Slack" | "Customer report";
  channel: string;
  author: string;
  sent: string;
  text: string;
  link: string;
}
export interface LogLine {
  t: string;
  level: "ERROR" | "WARN" | "INFO";
  svc: string;
  msg: string;
}
export interface LogsCard extends CardBase {
  kind: "logs";
  filter: string;
  lines: LogLine[];
  stack: string;
}
export type Card =
  | AlertCard
  | QueryCard
  | MessageCard
  | LogsCard
  | JiraCard
  | TokenCard
  | CorrCard
  | PagerCard
  | GraphCard
  | FptiCard
  | CodeCard
  | CompareCard
  | NoteCard
  | ActionsCard
  | HypothesisCard
  | RunbookCard;
export interface Link {
  from: string;
  to: string;
}

/** Demo PagerDuty on-call schedule per service. */
export const ON_CALL: Record<string, { responder: string; policy: string }> = {
  "checkout-api": { responder: "Vick Almuallem", policy: "Checkout · Primary" },
  "acquirer-eu": { responder: "S. Lindqvist", policy: "Payments EU · Primary" },
};
export function onCallFor(service: string) {
  return ON_CALL[service] ?? { responder: "J. Rivera", policy: "Platform · Primary" };
}

export function githubFileUrl(card: CodeCard): string {
  const lastLine = card.code.split("\n").length;
  return `https://github.com/${card.repo}/blob/${card.branch}/${card.file}#L1-L${lastLine}`;
}

export function githubPullUrl(card: CodeCard): string {
  return `https://github.com/${card.repo}/pull/${card.pr.number}`;
}
export interface InvestigationCanvas {
  id: string;
  name: string;
  cards: Card[];
  links: Link[];
}

export const CARD_KINDS: CardKind[] = [
  "jira",
  "token",
  "corr",
  "pagerduty",
  "graph",
  "fpti",
  "code",
  "compare",
  "note",
  "actions", "hypothesis", "runbook",
  "alert", "query", "message", "logs",
];
export function isCardKind(value: string): value is CardKind {
  return CARD_KINDS.includes(value as CardKind);
}

export const KIND_LABEL: Record<CardKind, string> = {
  jira: "Jira ticket",
  token: "Checkout token",
  corr: "Correlation ID",
  pagerduty: "PagerDuty alert",
  graph: "Graph",
  fpti: "FPTI data",
  code: "Code",
  compare: "Comparison",
  note: "Markdown note",
  actions: "Action items",
  hypothesis: "Pinned hypothesis",
  runbook: "Runbook",
  alert: "Alert",
  query: "Query result",
  message: "Message snippet",
  logs: "Logs and errors",
};

export function refLabel(c: Card): string {
  switch (c.kind) {
    case "jira":
      return c.key;
    case "token":
      return c.token.slice(0, 8) + "…";
    case "corr":
      return "corr " + c.corrId;
    case "pagerduty":
      return `${c.severity} ${c.service}`;
    case "code":
      return `${c.repo}#${c.pr.number}`;
    default:
      return c.title;
  }
}

const errSeries = [0.4, 0.5, 0.4, 0.6, 0.5, 0.7, 0.6, 1.1, 2.4, 4.8, 7.9, 9.3, 8.7, 9.6, 10.2, 9.1];

const CAPTURE_CLIENT_BEFORE_JAVA = `public final class CaptureClient {
  private final AcquirerClient acquirer;
  private final RetryPolicy retryPolicy;

  public CaptureClient(AcquirerClient acquirer) {
    this.acquirer = acquirer;
    this.retryPolicy = RetryPolicy.builder()
        .maxAttempts(5)
        .timeout(Duration.ofSeconds(3))
        .build();
  }

  public CaptureResult capture(Authorization auth) {
    CaptureRequest request = new CaptureRequest(
        auth.id(),
        auth.amount(),
        auth.currency()
    );

    // Retries currently reuse the request without an idempotency key.
    return retryPolicy.execute(() -> acquirer.capture(request));
  }
}`;

const CAPTURE_CLIENT_JAVA = CAPTURE_CLIENT_BEFORE_JAVA
  .replace(".maxAttempts(5)", ".maxAttempts(3)")
  .replace("        auth.currency()", "        auth.currency(),\n        auth.id() // Stable idempotency key across retries")
  .replace("    // Retries currently reuse the request without an idempotency key.", "    // Every retry uses the same idempotency key.");

const TRIAGE_NOTE_MD = `**Symptom:** duplicate auth holds when \`acquirer-eu\` times out.

- Retries reuse the same \`CaptureRequest\` with no idempotency key
- p99 latency crossed 2.5 s at 03:48; 5xx rate is 9.6 %
- Buyer impact: ~31 390 confirmations reached checkout:confirm

### Next steps

1. Add idempotency keys in \`payments-core\`
2. Cap retries at 3 with jittered backoff
3. Re-check FPTI conversion once the fix ships`;

export const DEMO_ALERT: Omit<AlertCard, "id" | "x" | "y"> = {
  kind: "alert", title: "acquirer-eu capture errors", source: "Datadog",
  monitor: "avg(last_5m):sum:acquirer.capture.errors{region:eu} / sum:acquirer.capture.requests{region:eu}",
  condition: "Error rate above threshold for 5 min", threshold: "> 5 %", peak: "10.2 %",
  started: "03:52", stopped: "04:46", state: "Recovered",
};
export const DEMO_QUERY: Omit<QueryCard, "id" | "x" | "y"> = {
  kind: "query", title: "Failed captures by merchant", language: "SQL", source: "payments-warehouse",
  query: "SELECT merchant, COUNT(*) AS failed, ROUND(AVG(latency_ms)) AS avg_ms\nFROM captures\nWHERE region = 'EU' AND status = 'TIMEOUT'\n  AND created_at > now() - interval '1 hour'\nGROUP BY merchant\nORDER BY failed DESC\nLIMIT 4;",
  columns: ["merchant", "failed", "avg_ms"],
  rows: [["Zalando DE", "1 284", "3 012"], ["Bol.com NL", "962", "2 948"], ["Fnac FR", "611", "3 105"], ["Allegro PL", "407", "2 877"]],
  lastRun: "04:31", runs: 1,
};
export const DEMO_MESSAGE: Omit<MessageCard, "id" | "x" | "y"> = {
  kind: "message", title: "Merchant report", origin: "Slack", channel: "#merchant-escalations",
  author: "Priya Raman (Zalando TAM)", sent: "04:06",
  text: "Zalando is seeing buyers charged twice after a spinning checkout button. At least 40 support tickets in the last 20 minutes, all EU cards.",
  link: "https://slack.com/app_redirect?channel=merchant-escalations",
};
export const DEMO_LOGS: Omit<LogsCard, "id" | "x" | "y"> = {
  kind: "logs", title: "payments-core errors", filter: "service:payments-core status:error region:eu",
  lines: [
    { t: "04:19:47.990", level: "ERROR", svc: "payments-core", msg: "Capture failed: acquirer-eu timed out after 3000 ms" },
    { t: "04:19:48.012", level: "WARN", svc: "payments-core", msg: "Retrying capture (attempt 2/5) without idempotency key" },
    { t: "04:19:51.034", level: "ERROR", svc: "acquirer-eu", msg: "Duplicate authorization hold for auth_9F2KQ" },
    { t: "04:19:51.101", level: "INFO", svc: "checkout-api", msg: "Returned 502 to client" },
  ],
  stack: "java.net.SocketTimeoutException: Read timed out\n  at com.payments.acquirer.AcquirerClient.capture(AcquirerClient.java:88)\n  at com.payments.retry.RetryPolicy.execute(RetryPolicy.java:41)\n  at com.payments.acquirer.CaptureClient.capture(CaptureClient.java:21)\n  at com.payments.checkout.CaptureService.complete(CaptureService.java:57)",
};

export const initialCards: Card[] = [
  { ...DEMO_ALERT, id: "c16", x: 1960, y: 40 },
  { ...DEMO_QUERY, id: "c17", x: 1960, y: 420 },
  { ...DEMO_MESSAGE, id: "c18", x: 1960, y: 860 },
  { ...DEMO_LOGS, id: "c19", x: 1960, y: 1120 },
  { id: "c13", kind: "actions", x: 1560, y: 40, title: "Incident follow-up", items: [
    { id: "a1", text: "Review capture idempotency fix", owner: "Vick Almuallem", status: "In progress", sourceIds: ["c8"] },
    { id: "a2", text: "Validate conversion after mitigation", owner: "S. Lindqvist", status: "To do", sourceIds: ["c7"] },
  ] },
  { id: "c14", kind: "hypothesis", x: 1560, y: 420, title: "Retry amplification", theory: "Acquirer timeouts trigger retries without a stable idempotency key.", state: "Investigating", evidence: "Capture timeout and retry metrics rise together; verify against the deployed revision.", sourceIds: ["c5", "c8"] },
  { id: "c15", kind: "runbook", x: 1560, y: 800, title: "Capture timeout response", failure: "Checkout capture timeouts", steps: [
    { id: "r1", text: "Check acquirer latency and checkout error rate", done: true },
    { id: "r2", text: "Compare failing tokens with correlation traces", done: false },
    { id: "r3", text: "Review retry limits and idempotency keys", done: false },
    { id: "r4", text: "Validate mitigation against conversion and duplicate holds", done: false },
  ] },
  {
    id: "c1",
    kind: "pagerduty",
    x: 60,
    y: 40,
    title: "P1 checkout-api 5xx spike",
    severity: "P1",
    service: "checkout-api",
    time: "04:12",
    acked: false,
    resolved: false,
  },
  {
    id: "c2",
    kind: "jira",
    x: 360,
    y: 40,
    title: "Payment capture timeout",
    key: "PAY-2231",
    status: "In Progress",
    assignee: "Vick Almuallem",
    priority: "Highest",
    summary:
      "Capture calls to acquirer-eu exceed 3s and are retried, producing duplicate auth holds.",
  },
  {
    id: "c3",
    kind: "token",
    x: 60,
    y: 290,
    title: "Failed checkout",
    token: "EC-7XK29481LM203",
    amount: "€142.80",
    merchant: "Zalando DE",
    events: [
      { t: "04:11:02.114", step: "Create order", ok: true },
      { t: "04:11:04.880", step: "Buyer approval", ok: true },
      { t: "04:11:05.021", step: "Risk check", ok: true },
      { t: "04:11:08.302", step: "Capture (acquirer-eu)", ok: false },
    ],
  },
  {
    id: "c4",
    kind: "graph",
    x: 360,
    y: 300,
    title: "Error rate",
    metric: "checkout-api 5xx",
    unit: "%",
    series: errSeries,
    threshold: 2,
    chartType: "area",
  },
  {
    id: "c5",
    kind: "corr",
    x: 660,
    y: 40,
    title: "Trace",
    corrId: "9f3a1c",
    spans: [
      { svc: "edge-gw", start: 0, dur: 3420 },
      { svc: "checkout-api", start: 40, dur: 3360 },
      { svc: "risk-svc", start: 120, dur: 180 },
      { svc: "payments-core", start: 330, dur: 3050 },
      { svc: "acquirer-eu", start: 380, dur: 3000, err: true },
    ],
  },
  { id: "c6", kind: "compare", x: 660, y: 330, title: "Comparison", leftId: "c3", rightId: "c5" },
  {
    id: "c7",
    kind: "fpti",
    x: 960,
    y: 40,
    title: "FPTI funnel · EU",
    rows: [
      { page: "checkout:review", views: 48210, conv: 91.2, prev: 92.0 },
      { page: "checkout:payment", views: 43970, conv: 71.4, prev: 88.6 },
      { page: "checkout:confirm", views: 31390, conv: 97.9, prev: 98.1 },
    ],
  },
  {
    id: "c8",
    kind: "code",
    x: 960,
    y: 330,
    title: "Capture client",
    file: "payments-core/src/main/java/com/payments/acquirer/CaptureClient.java",
    lang: "java",
    repo: "payments/payments-core",
    branch: "fix/idempotent-capture",
    pr: {
      number: 2437,
      title: "Make capture retries idempotent",
      state: "Open",
      additions: 48,
      deletions: 9,
    },
    code: CAPTURE_CLIENT_JAVA,
    previousCode: CAPTURE_CLIENT_BEFORE_JAVA,
  },
  {
    id: "c9",
    kind: "note",
    x: 660,
    y: 620,
    title: "Capture retry hypothesis",
    author: "Vick Almuallem",
    updated: "04:26",
    body: TRIAGE_NOTE_MD,
  },
  {
    id: "c10",
    kind: "graph",
    x: 500,
    y: 440,
    title: "Capture p99 latency",
    metric: "payments-core capture p99",
    unit: "ms",
    series: [420, 440, 430, 480, 510, 680, 940, 1420, 2100, 2640, 3010, 3180, 3090, 3220, 3150, 3280],
    threshold: 2500,
    chartType: "line",
  },
  {
    id: "c11",
    kind: "graph",
    x: 500,
    y: 700,
    title: "Capture retries",
    metric: "acquirer-eu retries per minute",
    unit: "/min",
    series: [12, 15, 11, 18, 14, 22, 38, 76, 124, 188, 246, 281, 264, 302, 289, 318],
    threshold: 100,
    chartType: "bar",
  },
  {
    id: "c12",
    kind: "graph",
    x: 40,
    y: 720,
    title: "Acquirer timeouts",
    metric: "acquirer-eu timeout rate",
    unit: "%",
    series: [0.1, 0.2, 0.1, 0.2, 0.3, 0.4, 0.8, 1.2, 2.1, 3.6, 5.2, 6.4, 6.1, 7.2, 6.8, 7.6],
    threshold: 1,
    chartType: "dotted",
  },
];
export const initialLinks: Link[] = [
  { from: "c1", to: "c2" },
  { from: "c2", to: "c5" },
  { from: "c3", to: "c5" },
  { from: "c1", to: "c4" },
  { from: "c2", to: "c8" },
];

export const initialCanvases: InvestigationCanvas[] = [
  {
    id: "inc-4821",
    name: "INC-4821 · Checkout failures EU",
    cards: initialCards.map((card) => {
      const positions: Record<string, [number, number]> = {
        c1: [450, 950],
        c2: [450, 1200],
        c3: [40, 35],
        c4: [440, 180],
        c5: [140, 440],
        c6: [40, 950],
        c7: [1100, 40],
        c8: [1100, 350],
        c9: [1100, 740],
      };
      const position = positions[card.id];
      return position ? { ...card, x: position[0], y: position[1] } : card;
    }),
    links: initialLinks,
  },
  {
    id: "inc-4817",
    name: "INC-4817 · Acquirer latency",
    cards: [
      {
        id: "d1",
        kind: "pagerduty",
        x: 60,
        y: 40,
        title: "P2 acquirer-eu latency p99 > 2.5s",
        severity: "P2",
        service: "acquirer-eu",
        time: "03:48",
        acked: true,
        resolved: false,
      },
      {
        id: "d2",
        kind: "jira",
        x: 360,
        y: 40,
        title: "Add capture idempotency keys",
        key: "PAY-2218",
        status: "In Review",
        assignee: "S. Lindqvist",
        priority: "High",
        summary:
          "Prevent duplicate auth holds when the acquirer times out and payments-core retries.",
      },
      {
        id: "d3",
        kind: "graph",
        x: 60,
        y: 290,
        title: "p99 latency",
        metric: "acquirer-eu p99",
        unit: "ms",
        series: [410, 430, 420, 460, 450, 900, 1800, 2600, 3100, 2950, 3020, 2800],
        threshold: 1500,
        chartType: "bar",
      },
      {
        id: "d4",
        kind: "corr",
        x: 360,
        y: 310,
        title: "Slow trace",
        corrId: "71bd90",
        spans: [
          { svc: "edge-gw", start: 0, dur: 2860 },
          { svc: "checkout-api", start: 30, dur: 2790 },
          { svc: "payments-core", start: 180, dur: 2550 },
          { svc: "acquirer-eu", start: 240, dur: 2420, err: true },
        ],
      },
      {
        id: "d5",
        kind: "code",
        x: 660,
        y: 40,
        title: "Capture client",
        file: "payments-core/src/main/java/com/payments/acquirer/CaptureClient.java",
        lang: "java",
        repo: "payments/payments-core",
        branch: "fix/idempotent-capture",
        pr: {
          number: 2429,
          title: "Add capture idempotency keys",
          state: "Draft",
          additions: 31,
          deletions: 6,
        },
        code: CAPTURE_CLIENT_JAVA,
        previousCode: CAPTURE_CLIENT_BEFORE_JAVA,
      },
      {
        id: "d6",
        kind: "note",
        x: 660,
        y: 620,
        title: "Acquirer latency note",
        author: "S. Lindqvist",
        updated: "03:55",
        body: TRIAGE_NOTE_MD,
      },
      {
        id: "d7",
        kind: "graph",
        x: 60,
        y: 620,
        title: "Acquirer queue depth",
        metric: "acquirer-eu pending captures",
        unit: " jobs",
        series: [24, 28, 26, 32, 45, 62, 96, 145, 220, 312, 386, 428],
        threshold: 200,
        chartType: "area",
      },
      {
        id: "d8",
        kind: "graph",
        x: 360,
        y: 650,
        title: "Capture timeout rate",
        metric: "acquirer-eu timed-out requests",
        unit: "%",
        series: [0.1, 0.1, 0.2, 0.2, 0.4, 0.7, 1.2, 2.4, 3.7, 4.6, 4.2, 4.8],
        threshold: 1,
        chartType: "dotted",
      },
    ],
    links: [
      { from: "d1", to: "d2" },
      { from: "d1", to: "d3" },
      { from: "d2", to: "d5" },
    ],
  },
];

let n = 100;
export function newCard(kind: CardKind, x: number, y: number): Card {
  const id = `c${++n}-${Date.now().toString(36)}`;
  const base = { id, x, y };
  switch (kind) {
    case "alert":
      return { ...base, ...DEMO_ALERT, title: "New alert", state: "Firing", started: "now", stopped: "" };
    case "query":
      return { ...base, ...DEMO_QUERY };
    case "message":
      return { ...base, ...DEMO_MESSAGE };
    case "logs":
      return { ...base, ...DEMO_LOGS };
    case "actions":
      return { ...base, kind, title: "Action items", items: [] };
    case "hypothesis":
      return { ...base, kind, title: "Pinned hypothesis", theory: "", state: "Investigating", evidence: "", sourceIds: [] };
    case "runbook":
      return { ...base, kind, title: "Capture timeout response", failure: "Checkout capture timeouts", steps: [
        { id: "check-metrics", text: "Check acquirer latency and checkout error rate", done: false },
        { id: "trace-tokens", text: "Compare failing tokens with correlation traces", done: false },
        { id: "review-retries", text: "Review retry limits and idempotency keys", done: false },
        { id: "validate", text: "Validate mitigation against conversion and duplicate holds", done: false },
      ] };
    case "jira":
      return {
        ...base,
        kind,
        title: "Retry storm on capture",
        key: `PAY-${2240 + n}`,
        status: "To Do",
        assignee: "Unassigned",
        priority: "High",
        summary: "Investigate retry policy on payments-core → acquirer-eu.",
      };
    case "token":
      return {
        ...base,
        kind,
        title: "Checkout session",
        token: `EC-${Math.random().toString(36).slice(2, 7).toUpperCase()}${n}NQ88`,
        amount: "€58.10",
        merchant: "Bol.com NL",
        events: [
          { t: "04:19:40.002", step: "Create order", ok: true },
          { t: "04:19:43.511", step: "Buyer approval", ok: true },
          { t: "04:19:47.990", step: "Capture (acquirer-eu)", ok: false },
        ],
      };
    case "corr":
      return {
        ...base,
        kind,
        title: "Trace",
        corrId: Math.random().toString(16).slice(2, 8),
        spans: [
          { svc: "edge-gw", start: 0, dur: 820 },
          { svc: "checkout-api", start: 30, dur: 780 },
          { svc: "payments-core", start: 200, dur: 590 },
          { svc: "acquirer-eu", start: 240, dur: 520 },
        ],
      };
    case "pagerduty":
      return {
        ...base,
        kind,
        title: "P2 acquirer-eu latency p99 > 2.5s",
        severity: "P2",
        service: "acquirer-eu",
        time: "04:21",
        acked: false,
        resolved: false,
      };
    case "graph":
      return {
        ...base,
        kind,
        title: "p99 latency",
        metric: "acquirer-eu p99",
        unit: "ms",
        series: [410, 430, 420, 460, 450, 900, 1800, 2600, 3100, 2950, 3020, 2800],
        threshold: 1500,
        chartType: "line",
      };
    case "fpti":
      return {
        ...base,
        kind,
        title: "FPTI funnel · EU",
        rows: [
          { page: "checkout:review", views: 48210, conv: 91.2, prev: 92.0 },
          { page: "checkout:payment", views: 43970, conv: 71.4, prev: 88.6 },
          { page: "checkout:confirm", views: 31390, conv: 97.9, prev: 98.1 },
        ],
      };
    case "code":
      return {
        ...base,
        kind,
        title: "Capture client",
        file: "payments-core/src/main/java/com/payments/acquirer/CaptureClient.java",
        lang: "java",
        repo: "payments/payments-core",
        branch: "fix/capture-retries",
        pr: {
          number: 2400 + n,
          title: "Harden capture retry policy",
          state: "Draft",
          additions: 24,
          deletions: 7,
        },
        code: CAPTURE_CLIENT_JAVA,
        previousCode: CAPTURE_CLIENT_BEFORE_JAVA,
      };
    case "compare":
      return { ...base, kind, title: "Comparison" };
    case "note":
      return {
        ...base,
        kind,
        title: "Triage note",
        author: "You",
        updated: "now",
        body: "## Note\n\n- What we know\n- What to check next",
      };
  }
}
