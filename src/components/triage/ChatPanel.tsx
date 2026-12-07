import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Mic, Send, Square, Play, Pause, Loader2, X, Volume2, VolumeX, Bot } from "lucide-react";
import type { Card } from "@/lib/triage-data";
import { refLabel } from "@/lib/triage-data";
import { cn } from "@/lib/utils";

export type Agent = "Triage" | "Trace" | "Code";
interface Msg { id: string; role: "user" | "assistant"; content: string; refs: string[]; agent?: Agent }
const AGENT_TONE: Record<Agent, string> = { Triage: "bg-primary/20 text-primary", Trace: "bg-info/20 text-info", Code: "bg-success/20 text-success" };

function AudioButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  useEffect(() => () => { audio.current?.pause(); if (url.current) URL.revokeObjectURL(url.current); }, []);
  const toggle = async () => {
    if (state === "playing") { audio.current?.pause(); setState("idle"); return; }
    if (!url.current) {
      setState("loading");
      const plain = text.replace(/```[\s\S]*?```/g, " code block omitted. ").replace(/[*_#`>]/g, "").slice(0, 3500);
      const response = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: plain }) });
      if (!response.ok) { setState("idle"); return; }
      url.current = URL.createObjectURL(await response.blob());
      audio.current = new Audio(url.current);
      audio.current.onended = () => setState("idle");
    }
    await audio.current?.play(); setState("playing");
  };
  return (
    <button onClick={toggle} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground">
      {state === "loading" ? <Loader2 className="h-3 w-3 animate-spin" /> : state === "playing" ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      {state === "playing" ? "Pause audio" : "Play audio"}
    </button>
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
}

export function ChatPanel({ cards, pendingRefs, setPendingRefs, incident, defaultAgent = "Triage", title = "Incident agents", emptyMessage, placeholder = "Ask about selected items…", suggestions = [] }: ChatPanelProps) {
  const [agent, setAgent] = useState<Agent>(defaultAgent);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceOut, setVoiceOut] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [msgs]);

  const label = (id: string) => { const card = cards.find((item) => item.id === id); return card ? refLabel(card) : "removed"; };

  const send = async (text: string) => {
    const trimmed = text.trim(); if (!trimmed || busy) return;
    const refs = pendingRefs;
    const user: Msg = { id: crypto.randomUUID(), role: "user", content: trimmed, refs };
    const reply: Msg = { id: crypto.randomUUID(), role: "assistant", content: "", refs: [], agent };
    const history = [...msgs, user];
    setMsgs([...history, reply]); setInput(""); setPendingRefs([]); setBusy(true);
    const allRefs = Array.from(new Set(history.flatMap((message) => message.refs)));
    const context = JSON.stringify(cards.filter((card) => allRefs.includes(card.id)).map(({ x: _x, y: _y, ...rest }) => rest));
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ agent, incident, context, messages: history.map((message) => ({ role: message.role, content: message.refs.length ? `${message.content}\n[refs: ${message.refs.map(label).join(", ")}]` : message.content })) }) });
      if (!response.ok || !response.body) throw new Error("bad");
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let accumulated = "";
      for (;;) { const { done, value } = await reader.read(); if (done) break; accumulated += decoder.decode(value, { stream: true });
        setMsgs((current) => current.map((message) => (message.id === reply.id ? { ...message, content: accumulated } : message))); }
      if (voiceOut && accumulated) setMsgs((current) => current.map((message) => (message.id === reply.id ? { ...message, autoplay: true } as Msg : message)));
    } catch {
      setMsgs((current) => current.map((message) => (message.id === reply.id ? { ...message, content: "_The agent could not answer. Try again._" } : message)));
    } finally { setBusy(false); }
  };

  const toggleMic = async () => {
    if (recording) { rec.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream); const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (event) => chunks.push(event.data);
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop()); setRecording(false); setTranscribing(true);
        const formData = new FormData(); formData.append("audio", new Blob(chunks, { type: mediaRecorder.mimeType }), "speech.webm");
        const response = await fetch("/api/transcribe", { method: "POST", body: formData }).catch(() => null);
        const json = response?.ok ? ((await response.json()) as { text?: string }) : {};
        setTranscribing(false);
        if (json.text) void send(json.text);
      };
      rec.current = mediaRecorder; mediaRecorder.start(); setRecording(true);
    } catch { setRecording(false); }
  };

  return (
    <aside aria-label={title} className="flex h-full w-[380px] shrink-0 flex-col border-l border-border bg-sidebar">
      <div className="border-b border-border px-4 py-3">
        <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        <div className="flex items-center gap-1">
          {(["Triage", "Trace", "Code"] as Agent[]).map((item) => (
            <button key={item} onClick={() => setAgent(item)} aria-pressed={agent === item} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold transition", agent === item ? AGENT_TONE[item] + " ring-1 ring-current" : "bg-secondary text-muted-foreground hover:text-foreground")}>{item}</button>
          ))}
          <button onClick={() => setVoiceOut(!voiceOut)} aria-label={voiceOut ? "Turn off spoken replies" : "Turn on spoken replies"} title="Spoken replies" className={cn("rounded p-1", voiceOut ? "text-primary" : "text-muted-foreground")}>
            {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto p-4">
        {msgs.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            <Bot className="mb-2 h-5 w-5 text-primary" />
            <p>{emptyMessage ?? <>Select cards on the canvas, press <span className="text-foreground">Reference in chat</span>, then ask the <span className="text-foreground">{agent}</span> agent. Use the mic to speak your question.</>}</p>
            {suggestions.length > 0 && <div className="mt-3 space-y-2">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => void send(suggestion)} className="block w-full rounded-md bg-secondary px-3 py-2 text-left text-xs text-foreground hover:bg-accent">{suggestion}</button>)}</div>}
          </div>
        )}
        {msgs.map((message) => (
          <div key={message.id} className={cn("flex flex-col", message.role === "user" ? "items-end" : "items-start")}>
            {message.agent && <span className={cn("mb-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", AGENT_TONE[message.agent])}>{message.agent}</span>}
            <div className={cn("max-w-[95%] rounded-lg px-3 py-2 text-sm", message.role === "user" ? "bg-primary/15" : "bg-card")}>
              {message.refs.length > 0 && <div className="mb-1 flex flex-wrap gap-1">{message.refs.map((ref) => <span key={ref} className="rounded bg-info/20 px-1.5 font-mono text-[11px] text-info">@{label(ref)}</span>)}</div>}
              {message.role === "assistant" ? (
                message.content ? <div className="prose prose-sm prose-invert max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-background [&_pre]:p-2 [&_pre]:font-mono [&_pre]:text-xs [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-4"><ReactMarkdown>{message.content}</ReactMarkdown></div>
                  : <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : <p className="whitespace-pre-wrap">{message.content}</p>}
              {message.role === "assistant" && message.content && !(busy && message === msgs[msgs.length - 1]) && <AutoAudio text={message.content} auto={"autoplay" in message} />}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-border p-3">
        {pendingRefs.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {pendingRefs.map((ref) => (
              <span key={ref} className="inline-flex items-center gap-1 rounded bg-info/20 px-1.5 py-0.5 font-mono text-[11px] text-info">@{label(ref)}
                <button aria-label={`Remove reference ${label(ref)}`} onClick={() => setPendingRefs(pendingRefs.filter((item) => item !== ref))}><X className="h-3 w-3" /></button></span>
            ))}
          </div>
        )}
        <form onSubmit={(event) => { event.preventDefault(); void send(input); }} className="flex items-center gap-2">
          <button type="button" onClick={toggleMic} disabled={transcribing} aria-label={recording ? "Stop recording" : "Speak"} className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", recording ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-secondary text-foreground hover:text-primary")}>
            {transcribing ? <Loader2 className="h-4 w-4 animate-spin" /> : recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder={placeholder} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:ring-1 focus:ring-ring" />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </aside>
  );
}

function AutoAudio({ text, auto }: { text: string; auto: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { if (auto) wrap.current?.querySelector("button")?.click(); }, [auto]);
  return <div ref={wrap}><AudioButton text={text} /></div>;
}
