import { useEffect, useId, useRef, useState } from "react";
import {
  composerTrigger,
  CHAT_COMMANDS,
  DEFAULT_CHAT_AGENT,
  showsAgentChip,
} from "@/lib/chat-commands";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Tool, ToolHeader, ToolContent } from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useWorkspace, type Agent, type ChatMsg } from "./WorkspaceContext";
import { extractTokens } from "@/lib/token-demo";
import {
  Mic,
  ArrowUp,
  Square,
  Play,
  Pause,
  Loader2,
  X,
  Volume2,
  VolumeX,
  Plus,
  History,
  PanelRightClose,
  PanelRightOpen,
  AtSign,
  Slash,
  Bot,
} from "lucide-react";
import type { Card } from "@/lib/triage-data";
import { refLabel } from "@/lib/triage-data";
import { splitReply, spokenText } from "@/lib/chat-cards";
import { GeneratedCard } from "./GeneratedCard";
import { cn } from "@/lib/utils";

export type { Agent };
type Msg = ChatMsg;
const textOf = (message: Msg) => message.parts.map((part) => part.text).join("");
const speechOf = (message: Msg) => spokenText(textOf(message));

function AudioButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  useEffect(
    () => () => {
      audio.current?.pause();
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );
  const toggle = async () => {
    if (state === "playing") {
      audio.current?.pause();
      setState("idle");
      return;
    }
    if (!url.current) {
      setState("loading");
      const plain = text
        .replace(/```[\s\S]*?```/g, " code block omitted. ")
        .replace(/[*_#`>]/g, "")
        .slice(0, 3500);
      const response = await fetch("/api/speech", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: plain }),
      });
      if (!response.ok) {
        setState("idle");
        return;
      }
      url.current = URL.createObjectURL(await response.blob());
      audio.current = new Audio(url.current);
      audio.current.onended = () => setState("idle");
    }
    await audio.current?.play();
    setState("playing");
  };
  return (
    <Button
      onClick={toggle}
      variant="outline"
      size="sm"
      className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
    >
      {state === "loading" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : state === "playing" ? (
        <Pause className="h-3 w-3" />
      ) : (
        <Play className="h-3 w-3" />
      )}
      {state === "playing" ? "Pause audio" : "Play audio"}
    </Button>
  );
}

interface ChatPanelProps {
  cards: Card[];
  pendingRefs: string[];
  setPendingRefs: (refs: string[]) => void;
  incident: string;
  defaultAgent?: Agent;
  title?: string;
  emptyMessage?: string;
  placeholder?: string;
  suggestions?: string[];
  chatId?: string;
  onChatChange?: (id: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function ChatPanel({
  cards,
  pendingRefs,
  setPendingRefs,
  incident,
  defaultAgent = "Triage",
  title = "Incident agents",
  emptyMessage,
  placeholder = "Ask, or paste tokens to add…",
  suggestions = [],
  chatId,
  onChatChange,
  collapsed = false,
  onToggleCollapse,
}: ChatPanelProps) {
  const {
    fetchTokens,
    activeCanvas,
    setAgentJob,
    chats,
    createChat,
    setChatMessages,
    setChatAgent,
  } = useWorkspace();
  const [agent, setAgentState] = useState<Agent>(defaultAgent);
  const [localId, setLocalId] = useState<string | undefined>();
  const currentId = chatId ?? localId;
  // The active agent belongs to the chat, so it survives opening another chat or a reload.
  const seededFrom = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (seededFrom.current === currentId) return;
    seededFrom.current = currentId;
    setAgentState(chats.find((chat) => chat.id === currentId)?.agent ?? defaultAgent);
  }, [currentId, chats, defaultAgent]);
  const setAgent = (next: Agent) => {
    setAgentState(next);
    if (currentId) setChatAgent(currentId, next);
  };
  const canvasChats = chats.filter((chat) => chat.canvasId === activeCanvas.id);
  const msgs = chats.find((chat) => chat.id === currentId)?.messages ?? [];
  const openChat = (id: string) => {
    setLocalId(id);
    onChatChange?.(id);
    if (collapsed) onToggleCollapse?.();
  };
  const [input, setInput] = useState("");
  const [caret, setCaret] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [activeOption, setActiveOption] = useState(0);
  const optionsId = useId();
  const trigger = dismissed ? null : composerTrigger(input, caret);
  const options =
    trigger?.symbol === "@"
      ? cards
          .filter((card) => `${refLabel(card)} ${card.title}`.toLowerCase().includes(trigger.query))
          .map((card) => ({ id: card.id, label: refLabel(card), description: card.title }))
      : trigger
        ? CHAT_COMMANDS.filter((command) => command.id.includes(trigger.query))
        : [];
  const [running, setRunning] = useState<Agent[]>([]);
  const busy = running.includes(agent);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceOut, setVoiceOut] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const replaceTrigger = (replacement: string) => {
    if (!trigger) return;
    const next = input.slice(0, trigger.start) + replacement + input.slice(trigger.end);
    const position = trigger.start + replacement.length;
    setInput(next);
    setCaret(position);
    setDismissed(true);
    requestAnimationFrame(() => {
      composer.current?.focus();
      composer.current?.setSelectionRange(position, position);
    });
  };
  const pickOption = (id: string) => {
    if (trigger?.symbol === "@") {
      setPendingRefs([...new Set([...pendingRefs, id])]);
      replaceTrigger("");
      return;
    }
    const command = CHAT_COMMANDS.find((item) => item.id === id);
    if (!command) return;
    if ("agent" in command) setAgent(command.agent);
    if (command.id === "new-chat") openChat(createChat());
    replaceTrigger("prompt" in command ? command.prompt : "");
  };
  const insertTrigger = (symbol: string) => {
    const position = composer.current?.selectionStart ?? input.length;
    const prefix = position > 0 && !/\s/.test(input[position - 1] ?? "") ? " " : "";
    const next = input.slice(0, position) + prefix + symbol + input.slice(position);
    const end = position + prefix.length + 1;
    setInput(next);
    setCaret(end);
    setDismissed(false);
    setActiveOption(0);
    requestAnimationFrame(() => {
      composer.current?.focus();
      composer.current?.setSelectionRange(end, end);
    });
  };
  useEffect(() => {
    composer.current?.focus();
  }, []);

  const label = (id: string) => {
    const card = cards.find((item) => item.id === id);
    return card ? refLabel(card) : "removed";
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    let threadId = currentId;
    if (!threadId || !chats.some((chat) => chat.id === threadId)) {
      threadId = createChat(undefined, agent);
      openChat(threadId);
    }
    const target = threadId;
    const setMsgs = (next: Msg[] | ((messages: Msg[]) => Msg[])) =>
      setChatMessages(target, typeof next === "function" ? next : () => next);
    const refs = pendingRefs;
    const user: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      parts: [{ type: "text", text: trimmed }],
      refs,
    };
    const reply: Msg = {
      id: crypto.randomUUID(),
      role: "assistant",
      parts: [{ type: "text", text: "" }],
      refs: [],
      agent,
      running: true,
    };
    const history = [...msgs, user];
    setMsgs([...history, reply]);
    setInput("");
    setPendingRefs([]);
    setRunning((current) => [...current, agent]);
    composer.current?.focus();
    const tokens = extractTokens(trimmed);
    if (tokens.length) {
      setMsgs((current) =>
        current.map((message) =>
          message.id === reply.id ? { ...message, fetching: "running" } : message,
        ),
      );
      const added = await fetchTokens(trimmed);
      setMsgs((current) =>
        current.map((message) =>
          message.id === reply.id
            ? {
                ...message,
                fetching: "done",
                parts: [
                  {
                    type: "text",
                    text: added.length
                      ? `Added ${added.length} sample checkout token${added.length === 1 ? "" : "s"} to this canvas. Expand the group to inspect payment events.`
                      : "Those tokens are already on this canvas or fetching.",
                  },
                ],
              }
            : message,
        ),
      );
      setRunning((current) => current.filter((item) => item !== agent));
      setMsgs((current) =>
        current.map((message) =>
          message.id === reply.id ? { ...message, running: false } : message,
        ),
      );
      composer.current?.focus();
      return;
    }
    const job = {
      id: reply.id,
      canvasId: activeCanvas.id,
      agent: `${agent} agent`,
      state: "running" as const,
      progress: "Thinking…",
    };
    setAgentJob(job);
    const allRefs = Array.from(new Set(history.flatMap((message) => message.refs)));
    const context = JSON.stringify(
      cards.filter((card) => allRefs.includes(card.id)).map(({ x: _x, y: _y, ...rest }) => rest),
    );
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agent,
          incident,
          context,
          messages: history.map((message) => ({
            role: message.role,
            content: message.refs.length
              ? `${textOf(message)}\n[refs: ${message.refs.map(label).join(", ")}]`
              : textOf(message),
          })),
        }),
      });
      if (!response.ok || !response.body) throw new Error("bad");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAgentJob({ ...job, progress: "Writing…" });
        accumulated += decoder.decode(value, { stream: true });
        setMsgs((current) =>
          current.map((message) =>
            message.id === reply.id
              ? { ...message, parts: [{ type: "text", text: accumulated }] }
              : message,
          ),
        );
      }
      setAgentJob({ ...job, state: "done", progress: "Done" });
      if (voiceOut && accumulated)
        setMsgs((current) =>
          current.map((message) =>
            message.id === reply.id ? ({ ...message, autoplay: true } as Msg) : message,
          ),
        );
    } catch {
      setAgentJob({ ...job, state: "failed", progress: "Failed" });
      setMsgs((current) =>
        current.map((message) =>
          message.id === reply.id
            ? {
                ...message,
                parts: [{ type: "text", text: "_The agent could not answer. Try again._" }],
              }
            : message,
        ),
      );
    } finally {
      setRunning((current) => current.filter((item) => item !== agent));
      setMsgs((current) =>
        current.map((message) =>
          message.id === reply.id ? { ...message, running: false } : message,
        ),
      );
      composer.current?.focus();
    }
  };

  const toggleMic = async () => {
    if (recording) {
      rec.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (event) => chunks.push(event.data);
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        setTranscribing(true);
        const formData = new FormData();
        formData.append("audio", new Blob(chunks, { type: mediaRecorder.mimeType }), "speech.webm");
        const response = await fetch("/api/transcribe", { method: "POST", body: formData }).catch(
          () => null,
        );
        const json = response?.ok ? ((await response.json()) as { text?: string }) : {};
        setTranscribing(false);
        if (json.text) void send(json.text);
      };
      rec.current = mediaRecorder;
      mediaRecorder.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const recents = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Recent chats" title="Recent chats">
          <History className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>Recent chats</DropdownMenuLabel>
        {canvasChats.length === 0 && <DropdownMenuItem disabled>No recent chats</DropdownMenuItem>}
        {[...canvasChats].reverse().map((chat) => (
          <DropdownMenuItem key={chat.id} onSelect={() => openChat(chat.id)}>
            <span className="min-w-0 flex-1 truncate">{chat.title}</span>
            {chat.messages.some((message) => message.running) && (
              <Loader2 className="h-3 w-3 animate-spin text-info" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (collapsed)
    return (
      <aside
        aria-label={`${title} collapsed`}
        className="flex h-full items-center gap-2 border-l border-border bg-card p-2 md:flex-col"
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label="Expand chat"
          title="Expand chat"
          aria-expanded={false}
        >
          <PanelRightOpen className="h-4 w-4" />
        </Button>
        {recents}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => openChat(createChat())}
          aria-label="New chat"
          title="New chat"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </aside>
    );

  return (
    <aside
      aria-label={title}
      className="flex h-full w-full shrink-0 flex-col border-l border-border bg-card"
    >
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-center gap-1">
          <span
            className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground"
            title={chats.find((chat) => chat.id === currentId)?.title ?? title}
          >
            {chats.find((chat) => chat.id === currentId)?.title ?? title}
          </span>
          {recents}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openChat(createChat())}
            aria-label="New chat"
            title="New chat"
          >
            <Plus className="h-3 w-3" />
          </Button>
          {onToggleCollapse && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Collapse chat"
              title="Collapse chat"
              aria-expanded={true}
            >
              <PanelRightClose className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <Conversation className="min-h-0">
        <ConversationContent className="gap-6 p-5">
          {msgs.length === 0 && (
            <div className="py-8">
              <h2 className="text-lg font-semibold">What are we investigating?</h2>
              {emptyMessage && <p className="mt-2 text-sm text-muted-foreground">{emptyMessage}</p>}
              <div className="mt-5 space-y-2">
                {(suggestions.length
                  ? suggestions
                  : ["Pull EC-2PL88310QA017 and EC-9RT55120MZ442", "Create a logs card for the acquirer-eu timeouts", "Summarize the incident"]
                ).map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    className="h-auto w-full justify-start whitespace-normal rounded-xl px-3 py-3 text-left text-xs"
                    onClick={() => void send(suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((message) => (
            <Message key={message.id} from={message.role}>
              {message.agent && (
                <span className="text-xs font-medium text-info">
                  {message.fetching ? "Token fetcher" : message.agent + " agent"}
                </span>
              )}
              <MessageContent
                className={
                  message.role === "user"
                    ? "rounded-2xl bg-secondary text-secondary-foreground"
                    : "w-full"
                }
              >
                {message.refs.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {message.refs.map((id) => (
                      <span
                        key={id}
                        className="rounded-md bg-accent px-2 py-1 text-[10px] text-info"
                      >
                        @{label(id)}
                      </span>
                    ))}
                  </div>
                )}
                {message.fetching && (
                  <Tool defaultOpen={false}>
                    <ToolHeader
                      type="tool-token-fetcher"
                      title="Fetch checkout tokens"
                      state={
                        message.fetching === "running" ? "input-available" : "output-available"
                      }
                    />
                    <ToolContent>
                      <p className="text-xs text-muted-foreground">
                        {message.fetching === "running"
                          ? "Fetching sample checkout records…"
                          : "Sample checkout records added or already present."}
                      </p>
                    </ToolContent>
                  </Tool>
                )}
                {message.parts.map((part, index) =>
                  part.text ? (
                    message.role === "assistant" ? (
                      splitReply(part.text, message.id).map((segment, i) =>
                        segment.type === "text" ? (
                          <MessageResponse key={`${index}-${i}`}>{segment.text}</MessageResponse>
                        ) : segment.type === "card" ? (
                          <GeneratedCard key={segment.card.id} card={segment.card} />
                        ) : (
                          <Shimmer key={`${index}-${i}`}>Generating card…</Shimmer>
                        ),
                      )
                    ) : (
                      <p key={index} className="whitespace-pre-wrap break-words">
                        {part.text}
                      </p>
                    )
                  ) : (
                    <Shimmer key={index}>{message.fetching ? "Fetching…" : "Thinking…"}</Shimmer>
                  ),
                )}
                {message.role === "assistant" && textOf(message) && !message.running && (
                  <AutoAudio text={speechOf(message)} auto={message.autoplay ?? false} />
                )}
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="relative border-t border-border p-3">
        {trigger && (
          <div
            id={optionsId}
            role="listbox"
            aria-label={trigger.symbol === "@" ? "Card references" : "Chat commands"}
            className="absolute bottom-full left-3 right-3 z-20 max-h-64 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-sm"
          >
            {options.length === 0 && (
              <p className="p-3 text-xs text-muted-foreground">No matches</p>
            )}
            {options.map((option, index) => (
              <Button
                key={option.id}
                id={`${optionsId}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeOption}
                variant="ghost"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pickOption(option.id)}
                className={cn(
                  "h-auto w-full flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left",
                  index === activeOption && "bg-accent",
                )}
              >
                <span className="max-w-full break-words text-xs font-medium">{option.label}</span>
                <span className="max-w-full break-words text-[11px] text-muted-foreground">
                  {option.description}
                </span>
              </Button>
            ))}
          </div>
        )}
        {pendingRefs.length > 0 && (
          <>
            <p className="mb-2 text-xs text-muted-foreground">
              {pendingRefs.length} cards referenced
            </p>
            <div className="mb-2 flex flex-wrap gap-1">
              {pendingRefs.map((ref) => (
                <span
                  key={ref}
                  className="inline-flex items-center gap-1 rounded bg-info/20 px-1.5 py-0.5 text-[11px] text-info"
                >
                  @{label(ref)}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5"
                    aria-label={`Remove reference ${label(ref)}`}
                    onClick={() => setPendingRefs(pendingRefs.filter((item) => item !== ref))}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </span>
              ))}
            </div>
          </>
        )}
        <PromptInput
          onSubmit={({ text }) => send(text)}
          className="[&_[data-slot=input-group]]:rounded-2xl"
        >
          <PromptInputTextarea
            ref={composer}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setCaret(event.target.selectionStart);
              setDismissed(false);
              setActiveOption(0);
            }}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            aria-controls={trigger ? optionsId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={
              trigger && options[activeOption] ? `${optionsId}-${activeOption}` : undefined
            }
            onKeyDown={(event) => {
              if (!trigger || event.nativeEvent.isComposing) return;
              if (event.key === "Escape") {
                event.preventDefault();
                setDismissed(true);
              } else if (options.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                event.preventDefault();
                setActiveOption(
                  (value) =>
                    (value + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length,
                );
              } else if ((event.key === "Enter" && !event.shiftKey) || event.key === "Tab") {
                const option = options[activeOption];
                if (option) {
                  event.preventDefault();
                  pickOption(option.id);
                }
              }
            }}
            placeholder={placeholder}
            className="min-h-20 px-3 text-sm"
            aria-label="Chat message"
          />
          <PromptInputFooter>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Reference a card"
              title="Reference a card (@)"
              onClick={() => insertTrigger("@")}
            >
              <AtSign className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Chat commands"
              title="Chat commands (/)"
              onClick={() => insertTrigger("/")}
            >
              <Slash className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleMic}
              disabled={transcribing}
              aria-label={recording ? "Stop recording" : "Speak"}
              className={cn(
                "rounded-full",
                recording && "animate-pulse bg-destructive text-destructive-foreground",
              )}
            >
              {transcribing ? (
                <Loader2 className="animate-spin" />
              ) : recording ? (
                <Square />
              ) : (
                <Mic />
              )}
            </Button>
            <div className="mr-auto flex min-w-0 items-center gap-2">
              {showsAgentChip(agent) && (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-info/30 bg-info/10 py-1 pl-2 pr-1 text-[11px] font-medium text-info">
                  <Bot className="h-3 w-3 shrink-0" />
                  {agent}
                  {running.includes(agent) && <Loader2 className="h-3 w-3 shrink-0 animate-spin" />}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setAgent(DEFAULT_CHAT_AGENT)}
                    aria-label={`Switch back to ${DEFAULT_CHAT_AGENT} agent`}
                    title={`Switch back to ${DEFAULT_CHAT_AGENT}`}
                    className="h-4 w-4 shrink-0 rounded-full text-info hover:bg-info/20 hover:text-info"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setVoiceOut(!voiceOut)}
              aria-label={voiceOut ? "Turn off spoken replies" : "Turn on spoken replies"}
              title="Spoken replies"
              className={voiceOut ? "text-primary" : "text-muted-foreground"}
            >
              {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <PromptInputSubmit
              aria-label="Send"
              status={busy ? "submitted" : "ready"}
              disabled={busy || !input.trim()}
              className="rounded-full"
            >
              {busy ? <Loader2 className="animate-spin" /> : <ArrowUp />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
      </div>
    </aside>
  );
}

function AutoAudio({ text, auto }: { text: string; auto: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (auto) wrap.current?.querySelector("button")?.click();
  }, [auto]);
  return (
    <div ref={wrap}>
      <AudioButton text={text} />
    </div>
  );
}
