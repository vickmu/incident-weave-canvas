<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Canvas data is realistic demo data in src/lib/triage-data.ts; why: user chose demo data first, real Jira/PagerDuty APIs swap in later.
- AI calls live in server routes src/routes/api/{chat,speech,transcribe}.ts via @lovable.dev/ai-gateway; why: chat streams text, speech returns WAV for <audio>, transcribe takes multipart.
- Agent personas (Triage, Trace, Code) are defined in src/lib/ai.server.ts; why: one place to tune how agents divide work.
- Canvases and standalone component views share in-memory state through WorkspaceProvider; why: edits and active-canvas selection stay synchronized during client navigation.

- Compose chat transcripts and composers with installed AI Elements; why: streaming Markdown, scroll behavior and accessible inputs stay consistent across views.
- Keep simulated token fetch jobs and concurrent agent activity in WorkspaceProvider, scoped to the originating canvas; why: navigation must not move results into another incident.
- Use semantic light-panel and dark-frame tokens in the global stylesheet; why: canvas cards and standalone views share one consistent theme.

- Chat threads live in WorkspaceProvider and persist to localStorage (parseSavedChats restores them); why: user chose to keep chats in this browser.
- Chat collapse is controlled by each page while ChatPanel stays mounted; why: drafts and running replies survive hiding the panel.
- Composer triggers and slash commands are defined in src/lib/chat-commands.ts; why: card mentions and command parsing can be tested independently of chat rendering.
- Render PR status and file changes through shared PullRequestCode components using diffLines against a stored base revision; why: canvas and standalone references stay consistent and edits recompute the diff without confusing file changes with repository-wide PR totals.
- Canvas wheel zoom must leave textareas and data-canvas-scroll regions to native scrolling; why: code changes and editors must scroll independently of the canvas.
- Keep board grouping and bounds in canvas-layout, initialize demo boards with that layout, and measure card heights for explicit rearrangement; why: cards remain freely draggable while Arrange and Fit restore a readable, non-overlapping overview.
- Preserve workspace context identity through stableBrowserContext's browser-only symbol registry; why: preview hot updates and lazy route modules must share the existing provider without storing workspace values globally or on the server.
- Follow-through cards use shared editable controls on canvas and standalone pages; postmortem generation is deterministic in postmortem.ts and scopes transcripts to the active canvas; why: tasks retain their source findings and exports never invent confirmed causes or mix incidents.
- Hypothesis attachments reuse sourceIds and select token/trace records from the current canvas; why: both views, chat references and postmortem exports share the same evidence without duplicating records.
- Alert, query result, message snippet and logs cards render through EvidenceCard on canvas and standalone views; query re-runs are simulated against demo results; why: one shared component keeps both views consistent until real data sources are connected.
- Brand marks live in BrandLogos.tsx and use --brand-* tokens; PagerDuty paging is simulated by PageOnCall against the demo ON_CALL schedule; query diagrams derive bars from numeric result columns in query-chart.ts; why: one place to swap in real PagerDuty and query APIs later.
- Agents generate cards as ```card JSON blocks (schema in CARD_INSTRUCTIONS, ai.server.ts); chat-cards.ts validates them against newCard defaults with ids derived from the message, and GeneratedCard previews them with Add to canvas; why: replies stay plain text in saved chats while malformed AI output can never break a card.
