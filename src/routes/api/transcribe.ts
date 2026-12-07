import { createFileRoute } from "@tanstack/react-router";
import { transcribeAudio } from "@lovable.dev/ai-gateway";

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData().catch(() => null);
        const file = form?.get("audio");
        if (!(file instanceof Blob) || file.size === 0 || file.size > 20_000_000) return Response.json({ error: "No audio" }, { status: 400 });
        try {
          const r = await transcribeAudio({ model: "openai/gpt-transcribe", file, response_format: "json" });
          const text = typeof r === "string" ? r : r.text;
          return Response.json({ text });
        } catch (e) {
          console.error(e);
          return Response.json({ error: "Transcription failed" }, { status: 502 });
        }
      },
    },
  },
});
