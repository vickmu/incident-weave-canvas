import { createFileRoute } from "@tanstack/react-router";
import { InvestigationWorkspace } from "@/components/triage/InvestigationWorkspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "INC-4821 · Triage Canvas" },
      {
        name: "description",
        content:
          "Switch between incident canvases for Jira, checkout tokens, PagerDuty alerts and traces, with AI agents and voice.",
      },
      { property: "og:title", content: "Triage Canvas" },
      {
        property: "og:description",
        content: "Multiple collaborative incident canvases with AI agents and voice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <InvestigationWorkspace />;
}
