export function composerTrigger(text: string, caret: number) {
  const match = /(?:^|\s)([@/])([^\s@/]*)$/.exec(text.slice(0, caret));
  if (!match?.[1]) return null;
  return {
    symbol: match[1],
    query: (match[2] ?? "").toLowerCase(),
    start: caret - (match[2]?.length ?? 0) - 1,
    end: caret,
  };
}

export const CHAT_COMMANDS = [
  { id: "triage", label: "/triage", description: "Triage agent", agent: "Triage" as const },
  { id: "trace", label: "/trace", description: "Trace agent", agent: "Trace" as const },
  { id: "code", label: "/code", description: "Code agent", agent: "Code" as const },
  {
    id: "summarize",
    label: "/summarize",
    description: "Summarize the incident",
    prompt: "Summarize the incident",
  },
  { id: "create", label: "/create", description: "Generate a card for the canvas", prompt: "Create a " },
  { id: "tokens", label: "/tokens", description: "Fetch checkout tokens", prompt: "Pull " },
  { id: "new-chat", label: "/new-chat", description: "Start a new chat" },
];

// The chat always starts with the Triage agent; /trace and /code switch it.
export const DEFAULT_CHAT_AGENT = "Triage";

// The composer chip is only shown once the agent differs from the default.
export const showsAgentChip = (agent: string) => agent !== DEFAULT_CHAT_AGENT;
