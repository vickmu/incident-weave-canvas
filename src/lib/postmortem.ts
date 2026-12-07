import { spokenText } from "./chat-cards";
import {
  KIND_LABEL,
  githubPullUrl,
  refLabel,
  type Card,
  type InvestigationCanvas,
  type ActionItem,
} from "./triage-data";
import type { ChatThread } from "@/components/triage/WorkspaceContext";
import { attachmentLabel } from "./hypothesis-attachments";

export function taskFromFinding(card: Card): ActionItem {
  return {
    id: crypto.randomUUID(),
    text: `Follow up: ${card.kind === "hypothesis" ? card.theory || card.title : card.title}`,
    owner: "",
    status: "To do",
    sourceIds: [card.id],
  };
}

export function canvasPostmortem(canvas: InvestigationCanvas, chats: ChatThread[]): string {
  const hypotheses = canvas.cards.filter((card) => card.kind === "hypothesis");
  const tasks = canvas.cards
    .filter((card) => card.kind === "actions")
    .flatMap((card) => card.items);
  const incidentChats = chats.filter((chat) => chat.canvasId === canvas.id);
  const lines = [
    `# Postmortem · ${canvas.name}`,
    "",
    "> Draft from demo incident records and recorded chats. Review before sharing; hypotheses are not automatically verified.",
    "",
    "## Investigation summary",
    "",
    `${canvas.cards.length} canvas objects · ${tasks.filter((task) => task.status === "Done").length}/${tasks.length} actions complete · ${hypotheses.filter((card) => card.state === "Confirmed").length} confirmed hypotheses`,
    "",
    "## Hypotheses",
    "",
  ];
  hypotheses.forEach((card) =>
    lines.push(
      `### ${card.state} · ${card.title}`,
      card.theory,
      `Evidence: ${card.evidence || "Not recorded"}`,
      `Attachments: ${
        card.sourceIds
          .map((id) => canvas.cards.find((item) => item.id === id))
          .map((item) => (item ? attachmentLabel(item) : "Removed record"))
          .join(", ") || "None"
      }`,
      "",
    ),
  );
  if (!hypotheses.length) lines.push("No hypotheses recorded.", "");
  lines.push("## Owned action items", "");
  tasks.forEach((task) =>
    lines.push(
      `- [${task.status === "Done" ? "x" : " "}] ${task.text} — Owner: ${task.owner || "Unassigned"} · ${task.status}`,
      `  Sources: ${
        task.sourceIds
          .map((id) => canvas.cards.find((card) => card.id === id))
          .map((card) => (card ? refLabel(card) : "Removed record"))
          .join(", ") || "Not recorded"
      }`,
    ),
  );
  if (!tasks.length) lines.push("No actions recorded.");
  lines.push("", "## Canvas findings", "");
  canvas.cards.forEach((card) => {
    lines.push(`### ${KIND_LABEL[card.kind]} · ${card.title}`);
    switch (card.kind) {
      case "jira":
        lines.push(`${card.key} · ${card.status} · ${card.assignee}`, card.summary);
        break;
      case "pagerduty":
        lines.push(
          `${card.service} · ${card.severity} · ${card.resolved ? "Resolved" : card.acked ? "Acknowledged" : "Triggered"} at ${card.time}`,
          card.pagedAt ? `Paged on-call at ${card.pagedAt}` : "On-call not paged from the canvas",
        );
        break;
      case "token":
        lines.push(
          `${card.token} · ${card.merchant} · ${card.amount}`,
          ...card.events.map(
            (event) => `- ${event.t} ${event.step}: ${event.ok ? "Completed" : "Failed"}`,
          ),
        );
        break;
      case "corr":
        lines.push(
          `Correlation: ${card.corrId}`,
          ...card.spans.map(
            (span) => `- ${span.svc}: ${span.dur} ms${span.err ? " · Failed" : ""}`,
          ),
        );
        break;
      case "graph":
        lines.push(
          `${card.metric}: latest ${card.series.at(-1) ?? 0}${card.unit}, peak ${Math.max(0, ...card.series)}${card.unit}, threshold ${card.threshold}${card.unit}`,
        );
        break;
      case "fpti":
        lines.push(
          ...card.rows.map(
            (row) =>
              `- ${row.page}: ${row.views} views, ${row.conv}% conversion (previous ${row.prev}%)`,
          ),
        );
        break;
      case "note":
        lines.push(card.body);
        break;
      case "code":
        lines.push(
          `[PR #${card.pr.number}](${githubPullUrl(card)}) · ${card.pr.state} · +${card.pr.additions} / -${card.pr.deletions}`,
          `File: ${card.file}`,
        );
        break;
      case "runbook":
        lines.push(
          `Failure: ${card.failure}`,
          ...card.steps.map((step) => `- [${step.done ? "x" : " "}] ${step.text}`),
        );
        break;
      case "alert":
        lines.push(`${card.source} · ${card.state} · threshold ${card.threshold}, peak ${card.peak}`, `Started ${card.started}${card.stopped ? `, stopped ${card.stopped}` : ", still firing"}`, ...(card.pagedAt ? [`Paged on-call at ${card.pagedAt}`] : []));
        break;
      case "query":
        lines.push(`${card.language} on ${card.source} · last run ${card.lastRun}`, "```", card.query, "```", `| ${card.columns.join(" | ")} |`, ...card.rows.map((row) => `| ${row.join(" | ")} |`));
        break;
      case "message":
        lines.push(`${card.origin} · ${card.channel} · ${card.author} at ${card.sent}`, `> ${card.text}`);
        break;
      case "logs":
        lines.push(`Filter: ${card.filter}`, ...card.lines.map((line) => `- ${line.t} ${line.level} ${line.svc}: ${line.msg}`));
        break;
      case "compare":
        lines.push(
          `Compared: ${[card.leftId, card.rightId]
            .map((id) => canvas.cards.find((item) => item.id === id))
            .map((item) => (item ? refLabel(item) : "Not selected"))
            .join(" vs ")}`,
        );
        break;
      default:
        break;
    }
    lines.push("");
  });
  lines.push("## Incident chats", "");
  if (!incidentChats.length) lines.push("No chat findings recorded.");
  incidentChats.forEach((chat) => {
    lines.push(`### ${chat.title}`);
    chat.messages.forEach((message) =>
      lines.push(
        `**${message.role === "user" ? "Responder" : message.agent || "Agent"}${message.running ? " (incomplete)" : ""}:**`,
        spokenText(message.parts.map((part) => part.text).join("\n")),
        "",
      ),
    );
  });
  return lines.join("\n");
}
