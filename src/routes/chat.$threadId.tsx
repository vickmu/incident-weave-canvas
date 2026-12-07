import { createFileRoute } from "@tanstack/react-router";
import { InvestigationWorkspace } from "@/components/triage/InvestigationWorkspace";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Incident chat · Triage Canvas" },
      {
        name: "description",
        content:
          "An individual incident conversation with concurrent agents and referenced canvas objects.",
      },
      { property: "og:title", content: "Incident chat · Triage Canvas" },
      {
        property: "og:description",
        content: "Investigate checkout failures in a dedicated conversation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ThreadWorkspace,
});
function ThreadWorkspace() {
  const { threadId } = Route.useParams();
  return <InvestigationWorkspace threadId={threadId} />;
}
