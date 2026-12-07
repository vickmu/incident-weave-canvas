import { createFileRoute } from "@tanstack/react-router";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { AGENTS, CARD_INSTRUCTIONS } from "@/lib/ai.server";

const Body = z.object({
  agent: z.enum(["Triage", "Trace", "Code"]),
  incident: z.string().max(160).optional(),
  context: z.string().max(40000),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) })).min(1).max(60),
});

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Bad request", { status: 400 });
        const { agent, incident, context, messages } = parsed.data;
        const enc = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(ctrl) {
            try {
              const s = await streamResponse({
                model: "openai/gpt-6-astra",
                instructions: `${AGENTS[agent]}\n${CARD_INSTRUCTIONS}\nIncident: ${incident || "INC-4821 · Checkout failures EU"}.\nThe user referenced these canvas items (JSON):\n${context || "(none)"}`,
                input: messages.map((m) => ({ role: m.role, content: m.content })),
              });
              for await (const ev of s) {
                if (ev.type === "response.output_text.delta") ctrl.enqueue(enc.encode(ev.delta));
              }
            } catch (e) {
              console.error(e);
              const msg = e instanceof GatewayError && e.code === "payment_required" ? "AI credits are exhausted." : "The agent could not answer right now.";
              ctrl.enqueue(enc.encode(`\n\n_${msg}_`));
            }
            ctrl.close();
          },
        });
        return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      },
    },
  },
});
