import { createFileRoute } from "@tanstack/react-router";
import { generateSpeech } from "@lovable.dev/ai-gateway";
import { z } from "zod";

export const Route = createFileRoute("/api/speech")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const p = z.object({ text: z.string().min(1).max(4000) }).safeParse(await request.json().catch(() => null));
        if (!p.success) return new Response("Bad request", { status: 400 });
        try {
          const r = await generateSpeech({
            model: "google/gemini-3.1-flash-tts-preview",
            contents: [{ role: "user", parts: [{ text: p.data.text }] }],
            generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } },
          });
          return r.toResponse({ headers: { "cache-control": "no-store" } });
        } catch (e) {
          console.error(e);
          return new Response("Speech failed", { status: 502 });
        }
      },
    },
  },
});
