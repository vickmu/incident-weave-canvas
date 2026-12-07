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
      const r = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: plain }) });
      if (!r.ok) { setState("idle"); return; }
      url.current = URL.createObjectURL(await r.blob());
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

export function ChatPanel({ cards, pendingRefs, setPendingRefs }: { cards: Card[]; pendingRefs: string[]; setPendingRefs: (r: string[]) => void }) {
  const [agent, setAgent] = useState<Agent>("Triage");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceOut, setVoiceOut] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [msgs]);

  const label = (id: string) => { const c = cards.find((x) => x.id === id); return c ? refLabel(c) : "removed"; };

  const send = async (text: string) => {
    const t = text.trim(); if (!t || busy) return;
    const refs = pendingRefs;
    const user: Msg = { id: crypto.randomUUID(), role: "user", content: t, refs };
    const reply: Msg = { id: crypto.randomUUID(), role: "assistant", content: "", refs: [], agent };
    const history = [...msgs, user];
    setMsgs([...history, reply]); setInput(""); setPendingRefs([]); setBusy(true);
    const allRefs = Array.from(new Set(history.flatMap((m) => m.refs)));
    const context = JSON.stringify(cards.filter((c) => allRefs.includes(c.id)).map(({ x: _x, y: _y, ...rest }) => rest));
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ agent, context, messages: history.map((m) => ({ role: m.role, content: m.refs.length ? `${m.content}\n[refs: ${m.refs.map(label).join(", ")}]` : m.content })) }) });
      if (!r.ok || !r.body) throw new Error("bad");
      const reader = r.body.getReader(); const dec = new TextDecoder(); let acc = "";
      for (;;) { const { done, value } = await reader.read(); if (done) break; acc += dec.decode(value, { stream: true });
        setMsgs((m) => m.map((x) => (x.id === reply.id ? { ...x, content: acc } : x))); }
      if (voiceOut && acc) setMsgs((m) => m.map((x) => (x.id === reply.id ? { ...x, autoplay: true } as Msg : x)));
    } catch {
      setMsgs((m) => m.map((x) => (x.id === reply.id ? { ...x, content: "_The agent could not answer. Try again._" } : x)));
    } finally { setBusy(false); }
  };

  const toggleMic = async () => {
    if (recording) { rec.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); setRecording(false); setTranscribing(true);
        const fd = new FormData(); fd.append("audio", new Blob(chunks, { type: mr.mimeType }), "speech.webm");
        const r = await fetch("/api/transcribe", { method: "POST", body: fd }).catch(() => null);
        const j = r?.ok ? ((await r.json()) as { text?: string }) : {};
        setTranscribing(false);
        if (j.text) void send(j.text);
      };
      rec.current = mr; mr.start(); setRecording(true);
    } catch { setRecording(false); }
  };

  return (
    <aside className="flex h-full w-[380px] shrink-0 flex-col border-l border-border bg-sidebar">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Agents</span>
        {(["Triage", "Trace", "Code"] as Agent[]).map((a) => (
          <button key={a} onClick={() => setAgent(a)} aria-pressed={agent === a} className={cn("rounded-full px-3 py-1 text-xs font-semibold transition", agent === a ? AGENT_TONE[a] + " ring-1 ring-current" : "bg-secondary text-muted-foreground hover:text-foreground")}>{a}</button>
        ))}
        <button onClick={() => setVoiceOut(!voiceOut)} aria-label={voiceOut ? "Turn off spoken replies" : "Turn on spoken replies"} title="Spoken replies" className={cn("ml-auto rounded p-1", voiceOut ? "text-primary" : "text-muted-foreground")}>
          {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>
      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto p-4">
        {msgs.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            <Bot className="mb-2 h-5 w-5 text-primary" />
            Select cards on the canvas, press <span className="text-foreground">Reference in chat</span>, then ask the <span className="text-foreground">{agent}</span> agent. Use the mic to speak your question.
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
            {m.agent && <span className={cn("mb-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", AGENT_TONE[m.agent])}>{m.agent}</span>}
            <div className={cn("max-w-[95%] rounded-lg px-3 py-2 text-sm", m.role === "user" ? "bg-primary/15" : "bg-card")}>
              {m.refs.length > 0 && <div className="mb-1 flex flex-wrap gap-1">{m.refs.map((r) => <span key={r} className="rounded bg-info/20 px-1.5 font-mono text-[11px] text-info">@{label(r)}</span>)}</div>}
              {m.role === "assistant" ? (
                m.content ? <div className="prose prose-sm prose-invert max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-background [&_pre]:p-2 [&_pre]:font-mono [&_pre]:text-xs [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                  : <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : <p className="whitespace-pre-wrap">{m.content}</p>}
              {m.role === "assistant" && m.content && !(busy && m === msgs[msgs.length - 1]) && <AutoAudio text={m.content} auto={"autoplay" in m} />}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-border p-3">
        {pendingRefs.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {pendingRefs.map((r) => (
              <span key={r} className="inline-flex items-center gap-1 rounded bg-info/20 px-1.5 py-0.5 font-mono text-[11px] text-info">@{label(r)}
                <button aria-label={`Remove reference ${label(r)}`} onClick={() => setPendingRefs(pendingRefs.filter((x) => x !== r))}><X className="h-3 w-3" /></button></span>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="flex items-center gap-2">
          <button type="button" onClick={toggleMic} disabled={transcribing} aria-label={recording ? "Stop recording" : "Speak"} className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", recording ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-secondary text-foreground hover:text-primary")}>
            {transcribing ? <Loader2 className="h-4 w-4 animate-spin" /> : recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about selected items…" className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:ring-1 focus:ring-ring" />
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
